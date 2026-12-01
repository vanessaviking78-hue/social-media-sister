import { useCallback, useEffect, useRef, useState } from "react";
import { Loader2, Send, ImageIcon, X } from "lucide-react";

// The Chat tab inside a client's portal. They send a question or a request, it saves against their clinic
// and lands in Vanessa's Client Chat inbox. Her replies appear here.

type Msg = { id: number; sender: "client" | "admin"; kind: string; body: string; attachmentUrl: string | null; status: string; senderName: string; createdAt: string };

const DEFAULT_KINDS = ["Question", "Post request", "Photo or video", "Offer or event", "Change my details", "Something else"];

const STATUS_LABEL: Record<string, string> = { new: "Received", in_progress: "I'm on it", done: "Done" };

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result as string);
    r.onerror = reject;
    r.readAsDataURL(file);
  });
}

function when(iso: string): string {
  const d = new Date(iso);
  const today = new Date();
  const time = d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  if (d.toDateString() === today.toDateString()) return `Today ${time}`;
  return `${d.toLocaleDateString("en-GB", { day: "numeric", month: "short" })} ${time}`;
}

export default function PortalChat({ token, base, onUnread }: { token: string; base: string; onUnread?: (n: number) => void }) {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [kinds, setKinds] = useState<string[]>(DEFAULT_KINDS);
  const [kind, setKind] = useState("Question");
  const [draft, setDraft] = useState("");
  const [name, setName] = useState(() => {
    try { return localStorage.getItem("portal-chat-name") || ""; } catch { return ""; }
  });
  const [photo, setPhoto] = useState<File | null>(null);
  const [photoPrev, setPhotoPrev] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [err, setErr] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const lastCount = useRef(0);

  const load = useCallback(async () => {
    try {
      const r = await fetch(`${base}api/portal/${token}/chat`, { cache: "no-store" });
      if (!r.ok) throw new Error("bad");
      const d = await r.json();
      setMessages(d.messages || []);
      if (Array.isArray(d.kinds) && d.kinds.length) setKinds(d.kinds);
      if ((d.unread || 0) > 0) {
        void fetch(`${base}api/portal/${token}/chat/seen`, { method: "POST" }).then(() => onUnread?.(0)).catch(() => undefined);
      } else {
        onUnread?.(0);
      }
    } catch {
      /* keep what we have, try again on the next tick */
    } finally {
      setLoading(false);
    }
  }, [base, token, onUnread]);

  useEffect(() => {
    void load();
    const id = setInterval(() => void load(), 15000);
    return () => clearInterval(id);
  }, [load]);

  useEffect(() => {
    if (messages.length !== lastCount.current) {
      lastCount.current = messages.length;
      endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
    }
  }, [messages]);

  useEffect(() => {
    if (!photo) { setPhotoPrev(""); return; }
    const url = URL.createObjectURL(photo);
    setPhotoPrev(url);
    return () => URL.revokeObjectURL(url);
  }, [photo]);

  const send = async () => {
    setErr("");
    const text = draft.trim();
    if (!text && !photo) { setErr("Type a message first."); return; }
    setSending(true);
    try {
      let attachmentUrl: string | undefined;
      if (photo) {
        const base64 = await fileToBase64(photo);
        const up = await fetch(`${base}api/content/upload-image`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ images: [{ name: photo.name, base64 }] }),
        });
        if (!up.ok) throw new Error("The photo would not upload. Try a smaller one.");
        const ud = await up.json();
        attachmentUrl = ud.results?.[0]?.url;
        if (!attachmentUrl) throw new Error("The photo would not upload. Try again.");
      }
      const r = await fetch(`${base}api/portal/${token}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body: text, kind, attachmentUrl, senderName: name }),
      });
      if (!r.ok) {
        const d = await r.json().catch(() => ({}));
        throw new Error(d.error || "That did not send. Try again.");
      }
      try { if (name.trim()) localStorage.setItem("portal-chat-name", name.trim()); } catch { /* ignore */ }
      setDraft("");
      setPhoto(null);
      await load();
    } catch (e: any) {
      setErr(e?.message || "That did not send. Try again.");
    } finally {
      setSending(false);
    }
  };

  const inputCls = "w-full rounded-xl bg-zinc-900 border border-zinc-800 px-4 py-3 text-sm text-white outline-none focus:border-pink-600";

  return (
    <section>
      <h2 className="text-lg font-semibold mb-1">Chat with me</h2>
      <p className="text-sm text-zinc-400 mb-4">Ask me anything or tell me what you need. It goes straight to me and I will reply right here.</p>

      <div className="rounded-2xl border border-zinc-800 bg-zinc-950/60 p-3 mb-4 max-h-[26rem] overflow-y-auto space-y-3">
        {loading ? (
          <div className="py-10 flex justify-center"><Loader2 className="w-5 h-5 animate-spin text-zinc-500" /></div>
        ) : messages.length === 0 ? (
          <p className="text-sm text-zinc-500 text-center py-10">Nothing here yet. Send me your first message below.</p>
        ) : (
          messages.map((m) => {
            const mine = m.sender === "client";
            return (
              <div key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm ${mine ? "bg-[var(--accent)] text-white" : "bg-zinc-800 text-zinc-100"}`}>
                  {mine && m.kind !== "Question" && <div className="text-[10px] uppercase tracking-wide opacity-80 mb-1">{m.kind}</div>}
                  {m.attachmentUrl && (
                    <a href={m.attachmentUrl} target="_blank" rel="noopener noreferrer">
                      <img src={m.attachmentUrl} alt="Sent photo" className="rounded-lg mb-2 max-h-48" />
                    </a>
                  )}
                  {m.body && <p className="whitespace-pre-wrap break-words">{m.body}</p>}
                  <div className={`text-[10px] mt-1 opacity-70 ${mine ? "text-right" : ""}`}>
                    {when(m.createdAt)}
                    {mine && m.kind !== "Question" ? ` · ${STATUS_LABEL[m.status] || m.status}` : ""}
                  </div>
                </div>
              </div>
            );
          })
        )}
        <div ref={endRef} />
      </div>

      <div className="space-y-3">
        <div className="flex flex-wrap gap-2">
          {kinds.map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setKind(k)}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold border ${kind === k ? "bg-[var(--accent)] border-transparent text-white" : "bg-zinc-900 border-zinc-800 text-zinc-400"}`}
            >
              {k}
            </button>
          ))}
        </div>
        <textarea value={draft} onChange={(e) => setDraft(e.target.value)} rows={4} placeholder="Type your message here" className={inputCls + " resize-none"} />
        {photoPrev && (
          <div className="relative inline-block">
            <img src={photoPrev} alt="Attached" className="h-20 rounded-lg border border-zinc-800" />
            <button type="button" onClick={() => setPhoto(null)} className="absolute -top-2 -right-2 rounded-full bg-zinc-900 border border-zinc-700 p-1" aria-label="Remove photo"><X className="w-3 h-3" /></button>
          </div>
        )}
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name, so I know who it is" className={inputCls} />
        {err && <p className="text-sm text-red-400">{err}</p>}
        <div className="flex gap-2">
          <button type="button" onClick={() => fileRef.current?.click()} className="rounded-full border border-zinc-800 bg-zinc-900 px-4 text-zinc-300 flex items-center gap-1.5 text-sm" aria-label="Add a photo">
            <ImageIcon className="w-4 h-4" /> Photo
          </button>
          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => { setPhoto(e.target.files?.[0] || null); e.target.value = ""; }} />
          <button
            type="button"
            onClick={send}
            disabled={sending}
            className="flex-1 rounded-full bg-[var(--accent)] hover:brightness-110 disabled:opacity-60 text-white font-semibold py-3.5 flex items-center justify-center gap-2"
          >
            {sending ? <><Loader2 className="w-4 h-4 animate-spin" /> Sending</> : <><Send className="w-4 h-4" /> Send to Vanessa</>}
          </button>
        </div>
      </div>
    </section>
  );
}
