import { useCallback, useEffect, useMemo, useState } from "react";
import { usePresets } from "@/lib/use-presets";
import { waNumber } from "@/pages/chase";

// Front page WhatsApp chat box: pick a client, type a message, press the button and WhatsApp opens with it already typed.
// Numbers and first names come from Chase. Nothing is ever sent for me, I press send in WhatsApp.

const PINK = "#ff1f8e";
const BASE = (import.meta.env.BASE_URL || "/").replace(/\/$/, "");
const SIGN = "This message was sent from The Cyber Suite™ system.";

type Saved = { phone: string; firstName: string };
type Msg = { id: number; direction: "in" | "out"; body: string; status: string; createdAt: string };
type Thread = { phone: string; clientName: string; lastBody: string; unread: number };

const authHeaders = (): Record<string, string> => {
  let pw = "";
  try { pw = localStorage.getItem("cybersuite-pw") || ""; } catch { /* private mode */ }
  return { "Content-Type": "application/json", "x-app-password": pw, Authorization: "Bearer " + pw };
};

export function WhatsAppChatBox() {
  const { presets } = usePresets();
  const [saved, setSaved] = useState<Record<string, Saved>>({});
  const [client, setClient] = useState("");
  const [text, setText] = useState("");
  const [note, setNote] = useState("");
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [windowOpen, setWindowOpen] = useState(false);
  const [threads, setThreads] = useState<Thread[]>([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const pw = (() => { try { return localStorage.getItem("cybersuite-pw") || ""; } catch { return ""; } })();
    fetch(`${BASE}/api/client-whatsapp`, { headers: { "x-app-password": pw, Authorization: "Bearer " + pw } })
      .then((r) => (r.ok ? r.json() : { numbers: [] }))
      .then((d: { numbers: { clientName: string; phone: string; firstName: string }[] }) => {
        const m: Record<string, Saved> = {};
        for (const n of d.numbers || []) m[n.clientName.toLowerCase()] = { phone: n.phone, firstName: n.firstName };
        setSaved(m);
      })
      .catch(() => setNote("I could not load your client numbers."));
  }, []);

  const loadInbox = useCallback(async () => {
    try {
      const r = await fetch(`${BASE}/api/whatsapp/inbox`, { headers: authHeaders() });
      if (r.ok) setThreads(((await r.json()) as { threads: Thread[] }).threads || []);
    } catch { /* stays quiet */ }
  }, []);

  const loadThread = useCallback(async (name: string) => {
    if (!name) { setMsgs([]); setWindowOpen(false); return; }
    try {
      const r = await fetch(`${BASE}/api/whatsapp/thread/${encodeURIComponent(name)}`, { headers: authHeaders() });
      if (!r.ok) return;
      const d = (await r.json()) as { messages: Msg[]; windowOpen: boolean };
      setMsgs(d.messages || []);
      setWindowOpen(!!d.windowOpen);
    } catch { /* stays quiet */ }
  }, []);

  useEffect(() => {
    void loadInbox();
    void loadThread(client);
    const id = setInterval(() => { void loadInbox(); void loadThread(client); }, 15000);
    return () => clearInterval(id);
  }, [client, loadInbox, loadThread]);

  // Sends through the WhatsApp Business API, so it goes from my business number and the reply lands back here.
  const sendApi = async () => {
    if (!client) { setNote("Pick a client first."); return; }
    if (!text.trim()) { setNote("Type a message first."); return; }
    setBusy(true);
    try {
      const r = await fetch(`${BASE}/api/whatsapp/reply`, { method: "POST", headers: authHeaders(), body: JSON.stringify({ client, text: text.trim() }) });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "Could not send.");
      setText("");
      setNote("");
      await loadThread(client);
    } catch (e) {
      setNote(`${(e as Error).message} You can still use Open in WhatsApp.`);
    } finally {
      setBusy(false);
    }
  };

  const names = useMemo(() => presets.map((p) => p.name).sort((a, b) => a.localeCompare(b)), [presets]);

  const open = () => {
    if (!client) { setNote("Pick a client first."); return; }
    const s = saved[client.toLowerCase()];
    const num = waNumber(s?.phone || "");
    if (num.length < 11) { setNote(`${client} has no mobile number yet. Add it on the Chase page.`); return; }
    const typed = text.trim();
    const hi = s?.firstName?.trim() ? `Hi ${s.firstName.trim()}` : "Hi";
    const body = typed ? `${hi}, ${typed}\n\n${SIGN}` : "";
    window.open(`https://wa.me/${num}${body ? `?text=${encodeURIComponent(body)}` : ""}`, "_blank");
    setNote("");
  };

  const field: React.CSSProperties = { border: "4px solid #000", borderRadius: 4, padding: "10px 12px", fontSize: 16, background: "#fff", color: "#000", fontFamily: "'League Spartan', sans-serif", fontWeight: 700, width: "100%" };

  return (
    <section style={{ border: "4px solid #000", borderRadius: 4, boxShadow: `6px 6px 0 ${PINK}`, padding: 16, marginBottom: 32, background: "#fff" }}>
      <div style={{ fontFamily: "'League Spartan', sans-serif", fontWeight: 900, textTransform: "uppercase", fontSize: "1.3rem", marginBottom: 10 }}>
        WhatsApp <span style={{ color: PINK }}>chat box</span>
      </div>
      {threads.some((t) => t.unread > 0) && (
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 10 }}>
          {threads.filter((t) => t.unread > 0).map((t) => (
            <button key={t.phone} type="button" onClick={() => setClient(t.clientName || "")} disabled={!t.clientName} style={{ background: PINK, color: "#000", border: "3px solid #000", borderRadius: 999, padding: "4px 12px", fontWeight: 900, fontSize: 13, cursor: "pointer" }}>
              {t.clientName || t.phone} ({t.unread})
            </button>
          ))}
        </div>
      )}
      <div style={{ display: "grid", gap: 10 }}>
        <select value={client} onChange={(e) => { setClient(e.target.value); setNote(""); }} style={field}>
          <option value="">Pick a client</option>
          {names.map((n) => <option key={n} value={n}>{n}</option>)}
        </select>
        {client && msgs.length > 0 && (
          <div style={{ border: "4px solid #000", borderRadius: 4, padding: 10, maxHeight: 260, overflowY: "auto", display: "grid", gap: 6, background: "#fafafa" }}>
            {msgs.map((m) => (
              <div key={m.id} style={{ justifySelf: m.direction === "out" ? "end" : "start", maxWidth: "85%", background: m.direction === "out" ? PINK : "#000", color: m.direction === "out" ? "#000" : "#fff", borderRadius: 10, padding: "6px 10px", fontWeight: 700, fontSize: 14, whiteSpace: "pre-wrap" }}>
                {m.body}
              </div>
            ))}
          </div>
        )}
        {client && msgs.length > 0 && !windowOpen && (
          <div style={{ fontSize: 13, fontWeight: 800 }}>Their last reply was over 24 hours ago, so WhatsApp only lets an approved template through from here. Use Open in WhatsApp for a free message.</div>
        )}
        <textarea value={text} onChange={(e) => setText(e.target.value)} rows={3} placeholder="Type your message. Send from TCS goes from your business number. Open in WhatsApp uses your own phone." style={field} />
        <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
          <button
            type="button"
            disabled={busy}
            onClick={() => void sendApi()}
            style={{ background: PINK, color: "#000", border: "4px solid #000", borderRadius: 4, padding: "10px 20px", fontFamily: "'League Spartan', sans-serif", fontWeight: 900, textTransform: "uppercase", cursor: "pointer" }}
          >
            {busy ? "Sending" : "Send from TCS"}
          </button>
          <button
            type="button"
            onClick={open}
            style={{ background: "#000", color: PINK, border: "4px solid #000", borderRadius: 4, padding: "10px 20px", fontFamily: "'League Spartan', sans-serif", fontWeight: 900, textTransform: "uppercase", cursor: "pointer" }}
          >
            Open in WhatsApp
          </button>
          {note && <span style={{ fontWeight: 800, fontSize: 14 }}>{note}</span>}
        </div>
      </div>
    </section>
  );
}
