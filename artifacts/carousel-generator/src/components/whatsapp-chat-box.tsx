import { useEffect, useMemo, useState } from "react";
import { usePresets } from "@/lib/use-presets";
import { waNumber } from "@/pages/chase";

// Front page WhatsApp chat box: pick a client, type a message, press the button and WhatsApp opens with it already typed.
// Numbers and first names come from Chase. Nothing is ever sent for me, I press send in WhatsApp.

const PINK = "#ff1f8e";
const BASE = (import.meta.env.BASE_URL || "/").replace(/\/$/, "");
const SIGN = "This message was sent from The Cyber Suite™ system.";

type Saved = { phone: string; firstName: string };

export function WhatsAppChatBox() {
  const { presets } = usePresets();
  const [saved, setSaved] = useState<Record<string, Saved>>({});
  const [client, setClient] = useState("");
  const [text, setText] = useState("");
  const [note, setNote] = useState("");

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
      <div style={{ display: "grid", gap: 10 }}>
        <select value={client} onChange={(e) => { setClient(e.target.value); setNote(""); }} style={field}>
          <option value="">Pick a client</option>
          {names.map((n) => <option key={n} value={n}>{n}</option>)}
        </select>
        <textarea value={text} onChange={(e) => setText(e.target.value)} rows={3} placeholder="Type your message. Leave it empty to just open their chat." style={field} />
        <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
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
