import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "wouter";
import { waNumber } from "./chase";

// cybersuite.com/client-chat : every message and request your clients send from their portal, saved in one place.
// Pick a clinic to read the conversation and reply, or open the Requests list to see everything still to do.

const PINK = "#ff2d95";
const BASE = (import.meta.env.BASE_URL || "/").replace(/\/$/, "");

type Msg = { id: number; presetId: number; clientName: string; sender: "client" | "admin"; kind: string; body: string; attachmentUrl: string | null; status: string; senderName: string; createdAt: string };
type Thread = { presetId: number; clientName: string; lastAt: string; unread: number; openCount: number; lastBody: string; lastSender: string };

const authHeaders = (): Record<string, string> => {
  const pw = localStorage.getItem("cybersuite-pw") || "";
  return { "x-app-password": pw, Authorization: "Bearer " + pw, "Content-Type": "application/json" };
};

function ago(iso: string): string {
  const mins = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs} hour${hrs === 1 ? "" : "s"} ago`;
  const days = Math.round(hrs / 24);
  return `${days} day${days === 1 ? "" : "s"} ago`;
}

const STATUS_LABEL: Record<string, string> = { new: "New", in_progress: "In progress", done: "Done" };

export default function ClientChatPage() {
  const [view, setView] = useState<"chats" | "requests">("chats");
  const [threads, setThreads] = useState<Thread[]>([]);
  const [requests, setRequests] = useState<Msg[]>([]);
  const [open, setOpen] = useState<{ presetId: number; name: string } | null>(null);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(true);
  const endRef = useRef<HTMLDivElement | null>(null);
  const [numbers, setNumbers] = useState<Record<string, string>>({});

  useEffect(() => {
    fetch(`${BASE}/api/client-whatsapp`, { headers: authHeaders() })
      .then((r) => (r.ok ? r.json() : { numbers: [] }))
      .then((d: { numbers: { clientName: string; phone: string }[] }) => {
        const m: Record<string, string> = {};
        for (const n of d.numbers || []) m[n.clientName.toLowerCase()] = n.phone;
        setNumbers(m);
      })
      .catch(() => { /* the button just stays hidden */ });
  }, []);

  const loadLists = useCallback(async () => {
    try {
      const [t, r] = await Promise.all([
        fetch(`${BASE}/api/client-chat/threads`, { headers: authHeaders() }),
        fetch(`${BASE}/api/client-chat/requests`, { headers: authHeaders() }),
      ]);
      if (!t.ok || !r.ok) throw new Error("bad");
      setThreads((await t.json()).threads || []);
      setRequests((await r.json()).items || []);
      setMsg("");
    } catch {
      setMsg("I could not load the chats. Refresh and try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  const loadThread = useCallback(async (presetId: number) => {
    try {
      const r = await fetch(`${BASE}/api/client-chat/${presetId}`, { headers: authHeaders() });
      if (!r.ok) throw new Error("bad");
      setMessages((await r.json()).messages || []);
    } catch {
      setMsg("I could not open that chat. Refresh and try again.");
    }
  }, []);

  useEffect(() => {
    loadLists();
    const id = setInterval(() => {
      loadLists();
      if (open) loadThread(open.presetId);
    }, 20000);
    return () => clearInterval(id);
  }, [loadLists, loadThread, open]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, open]);

  const openThread = async (presetId: number, name: string) => {
    setOpen({ presetId, name });
    setMessages([]);
    await loadThread(presetId);
    loadLists();
  };

  const reply = async () => {
    const text = draft.trim();
    if (!text || !open) return;
    setSending(true);
    setMsg("");
    try {
      const r = await fetch(`${BASE}/api/client-chat/${open.presetId}`, { method: "POST", headers: authHeaders(), body: JSON.stringify({ body: text }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || "Reply not sent");
      setDraft("");
      await loadThread(open.presetId);
      loadLists();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Reply not sent");
    } finally {
      setSending(false);
    }
  };

  const setStatus = async (m: Msg, status: string) => {
    await fetch(`${BASE}/api/client-chat/messages/${m.id}`, { method: "PATCH", headers: authHeaders(), body: JSON.stringify({ status }) });
    if (open) await loadThread(open.presetId);
    loadLists();
  };

  const totalUnread = threads.reduce((n, t) => n + t.unread, 0);

  const StatusButtons = ({ m }: { m: Msg }) => (
    <div className="stat">
      {(["new", "in_progress", "done"] as const).map((s) => (
        <button key={s} className={`sb${m.status === s ? " on" : ""}`} onClick={() => setStatus(m, s)}>{STATUS_LABEL[s]}</button>
      ))}
    </div>
  );

  return (
    <div className="cc">
      <style>{`
        .cc, .cc * { box-sizing: border-box; font-family: 'League Spartan', 'Helvetica Neue', Arial, sans-serif; }
        .cc { min-height: 100vh; background: #fff; color: #000; padding: 28px 5vw 60px; }
        .cc a { color: #000; }
        .cc .top { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; margin-bottom: 18px; }
        .cc h1 { margin: 0; font-weight: 900; font-size: clamp(34px, 6vw, 64px); text-transform: uppercase; letter-spacing: -0.02em; line-height: 0.9; }
        .cc h1 span { color: ${PINK}; }
        .cc .btns { display: flex; gap: 8px; flex-wrap: wrap; }
        .cc button, .cc .btn { border: 2px solid #000; background: #fff; color: #000; font-weight: 800; font-size: 14px; padding: 9px 14px; cursor: pointer; text-decoration: none; display: inline-block; }
        .cc button:hover, .cc .btn:hover { background: #000; color: #fff; }
        .cc .pink { background: ${PINK}; border-color: ${PINK}; color: #fff; }
        .cc .pink:hover { background: #000; border-color: #000; }
        .cc .on { background: #000; color: #fff; }
        .cc .note { border-left: 6px solid ${PINK}; background: #fff0f7; padding: 10px 14px; margin: 0 0 16px; font-size: 15px; font-weight: 600; }
        .cc .empty { padding: 30px 14px; color: #555; font-weight: 600; }
        .cc .row { border: 2px solid #000; margin-bottom: 12px; padding: 12px 14px; cursor: pointer; display: flex; justify-content: space-between; gap: 12px; align-items: center; }
        .cc .row.new { border-color: ${PINK}; box-shadow: 4px 4px 0 ${PINK}; }
        .cc .row b { font-weight: 900; font-size: 18px; }
        .cc .row p { margin: 4px 0 0; font-size: 15px; color: #444; font-weight: 500; }
        .cc .badge { background: ${PINK}; color: #fff; font-weight: 900; font-size: 13px; padding: 3px 9px; border-radius: 999px; white-space: nowrap; }
        .cc .badge.grey { background: #000; }
        .cc .conv { border: 2px solid #000; padding: 14px; max-height: 60vh; overflow-y: auto; background: #fafafa; }
        .cc .bubble { max-width: 82%; margin: 0 0 12px; padding: 10px 14px; border: 2px solid #000; background: #fff; font-size: 16px; line-height: 1.3; font-weight: 500; white-space: pre-wrap; word-break: break-word; }
        .cc .bubble.me { margin-left: auto; background: ${PINK}; border-color: ${PINK}; color: #fff; }
        .cc .meta { font-size: 12px; font-weight: 700; margin-bottom: 4px; opacity: 0.75; text-transform: uppercase; letter-spacing: 0.04em; }
        .cc .bubble img { max-width: 100%; max-height: 260px; display: block; margin-top: 8px; border: 2px solid #000; }
        .cc .stat { display: flex; gap: 6px; margin-top: 8px; flex-wrap: wrap; }
        .cc .sb { font-size: 12px; padding: 4px 9px; }
        .cc .compose { display: flex; gap: 8px; margin-top: 12px; align-items: flex-start; }
        .cc textarea { flex: 1; border: 2px solid #000; padding: 8px 10px; font-size: 15px; min-height: 52px; resize: vertical; font-family: inherit; }
      `}</style>

      <div className="top">
        <h1>Client Chat <span>{totalUnread > 0 ? `(${totalUnread})` : ""}</span></h1>
        <div className="btns">
          {open ? (
            <button onClick={() => { setOpen(null); loadLists(); }}>All chats</button>
          ) : (
            <>
              <button className={view === "chats" ? "on" : ""} onClick={() => setView("chats")}>Chats</button>
              <button className={view === "requests" ? "on" : ""} onClick={() => setView("requests")}>Requests to do ({requests.length})</button>
            </>
          )}
          <Link href="/hub" className="btn">Hub</Link>
        </div>
      </div>

      {msg && <p className="note">{msg}</p>}
      {loading && <div className="empty">Loading...</div>}

      {open && (
        <>
          <h2 style={{ margin: "0 0 10px", fontWeight: 900, display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
            {open.name}
            {waNumber(numbers[open.name.toLowerCase()] || "").length >= 11 ? (
              <a href={`https://wa.me/${waNumber(numbers[open.name.toLowerCase()])}`} target="_blank" rel="noopener noreferrer" style={{ background: "#000", color: "#fff", borderRadius: 999, padding: "6px 14px", fontSize: 13, fontWeight: 800, textDecoration: "none" }}>WhatsApp chat</a>
            ) : (
              <Link href="/chase" style={{ border: "2px solid #000", color: "#000", borderRadius: 999, padding: "4px 12px", fontSize: 13, fontWeight: 800, textDecoration: "none" }}>Add WhatsApp number</Link>
            )}
          </h2>
          <div className="conv">
            {messages.length === 0 && <div className="empty">No messages yet.</div>}
            {messages.map((m) => (
              <div key={m.id} className={`bubble${m.sender === "admin" ? " me" : ""}`}>
                <div className="meta">
                  {m.sender === "admin" ? "You" : m.senderName || open.name}
                  {m.sender === "client" ? ` · ${m.kind}` : ""} · {ago(m.createdAt)}
                  {m.sender === "client" && m.status !== "new" ? ` · ${STATUS_LABEL[m.status] || m.status}` : ""}
                </div>
                {m.body}
                {m.attachmentUrl && <a href={m.attachmentUrl} target="_blank" rel="noopener noreferrer"><img src={m.attachmentUrl} alt="Sent by client" /></a>}
                {m.sender === "client" && <StatusButtons m={m} />}
              </div>
            ))}
            <div ref={endRef} />
          </div>
          <div className="compose">
            <textarea placeholder={`Reply to ${open.name}`} value={draft} onChange={(e) => setDraft(e.target.value)} />
            <button className="pink" disabled={sending || !draft.trim()} onClick={reply}>{sending ? "Sending..." : "Send"}</button>
          </div>
        </>
      )}

      {!open && view === "chats" && !loading && (
        <>
          {threads.length === 0 && <div className="empty">No messages yet. When a client writes from their portal it lands here.</div>}
          {threads.map((t) => (
            <div key={t.presetId} className={`row${t.unread > 0 ? " new" : ""}`} onClick={() => openThread(t.presetId, t.clientName)}>
              <div>
                <b>{t.clientName}</b>
                <p>{t.lastSender === "admin" ? "You: " : ""}{(t.lastBody || "Sent a photo").slice(0, 110)} · {ago(t.lastAt)}</p>
              </div>
              <div style={{ display: "flex", gap: 6 }}>
                {t.unread > 0 && <span className="badge">{t.unread} new</span>}
                {t.openCount > 0 && <span className="badge grey">{t.openCount} to do</span>}
              </div>
            </div>
          ))}
        </>
      )}

      {!open && view === "requests" && !loading && (
        <>
          {requests.length === 0 && <div className="empty">Nothing to do. Every request is marked done.</div>}
          {requests.map((m) => (
            <div key={m.id} className="row" style={{ cursor: "default", display: "block" }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
                <b>{m.clientName} <span style={{ color: PINK }}>· {m.kind}</span></b>
                <span style={{ fontSize: 13, fontWeight: 700 }}>{ago(m.createdAt)}</span>
              </div>
              <p style={{ whiteSpace: "pre-wrap" }}>{m.body}</p>
              {m.attachmentUrl && <a href={m.attachmentUrl} target="_blank" rel="noopener noreferrer">Open photo</a>}
              <StatusButtons m={m} />
              <div style={{ marginTop: 8 }}>
                <button className="pink" onClick={() => { setView("chats"); openThread(m.presetId, m.clientName); }}>Open chat and reply</button>
              </div>
            </div>
          ))}
        </>
      )}
    </div>
  );
}
