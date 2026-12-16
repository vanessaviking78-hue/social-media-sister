import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "wouter";
import { ArrowLeft, Loader2, Copy, Check, Trash2, Save, Inbox, CalendarClock } from "lucide-react";
import { toast } from "sonner";
import { usePresets } from "@/lib/use-presets";

const BASE = import.meta.env.BASE_URL || "/";
const PINK = "#ff208c";

function authHeaders(): Record<string, string> {
  const pw = localStorage.getItem("cybersuite-pw") || "";
  return { "Content-Type": "application/json", "x-app-password": pw, "Authorization": `Bearer ${pw}` };
}

type Beat = { start: number; end: number; label: string; say: string; onScreen: string };
type ReelPlan = {
  id: number;
  presetId: number;
  clientName: string;
  purpose: string;
  topic: string;
  lengthSecs: number;
  hook: string;
  hookAlternatives: string[];
  secondHook: string;
  beats: Beat[];
  caption: string;
  commentWord: string;
  hashtags: string[];
  clientNote: string;
  submitterName: string;
  status: "new" | "tweaked" | "scheduled" | "banked";
  videoUrl: string;
  rawVideoUrl?: string;
  seen: boolean;
  createdAt: string;
};

const PURPOSE_LABEL: Record<string, string> = { followers: "New followers", comments: "Comments", saves: "Saves", dms: "DMs" };
const STATUS_STYLE: Record<string, { bg: string; fg: string; label: string }> = {
  new: { bg: PINK, fg: "#fff", label: "New" },
  tweaked: { bg: "#fff", fg: "#000", label: "Tweaked" },
  scheduled: { bg: "rgba(255,255,255,0.15)", fg: "#fff", label: "Scheduled" },
  banked: { bg: "rgba(255,255,255,0.15)", fg: "#fff", label: "In Client Bank" },
};

const slugOf = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export default function ReelReview() {
  const { presets } = usePresets();
  const [plans, setPlans] = useState<ReelPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [openId, setOpenId] = useState<number | null>(null);
  const [filter, setFilter] = useState<"open" | "done">("open");
  const [copied, setCopied] = useState<string>("");

  const load = useCallback(() => {
    fetch(`${BASE}api/reel-plans`, { headers: authHeaders() })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("Could not load"))))
      .then((d) => setPlans(Array.isArray(d) ? d : []))
      .catch(() => toast.error("Could not load the reel plans."))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(); }, [load]);

  const shown = plans.filter((p) => (filter === "open" ? p.status === "new" || p.status === "tweaked" : p.status === "scheduled" || p.status === "banked"));
  const open = plans.find((p) => p.id === openId) || null;

  const copyLink = (name: string) => {
    const url = `${window.location.origin}/reel/${slugOf(name)}`;
    navigator.clipboard.writeText(url).then(() => {
      setCopied(name);
      setTimeout(() => setCopied(""), 1500);
    });
  };

  const patch = async (id: number, body: Record<string, unknown>) => {
    const r = await fetch(`${BASE}api/reel-plans/${id}`, { method: "PATCH", headers: authHeaders(), body: JSON.stringify(body) });
    if (!r.ok) throw new Error("Could not save");
    const updated = await r.json();
    setPlans((ps) => ps.map((p) => (p.id === id ? { ...p, ...updated } : p)));
    return updated as ReelPlan;
  };

  const unseen = useMemo(() => plans.filter((p) => !p.seen).length, [plans]);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="h-3 w-full" style={{ background: PINK }} />
      <div className="max-w-5xl mx-auto px-5 py-6">
        <Link href="/" className="inline-flex items-center gap-1 text-sm text-white/60 mb-4"><ArrowLeft className="w-4 h-4" /> Hub</Link>
        <div className="flex items-end justify-between mb-5">
          <h1 className="text-3xl font-black">Reel Review</h1>
          {unseen > 0 && <span className="rounded-full px-3 py-1 text-sm font-bold text-white" style={{ background: PINK }}>{unseen} new</span>}
        </div>

        <details className="mb-6 rounded-2xl border border-border/50 p-4">
          <summary className="font-black cursor-pointer">Client reel links</summary>
          <p className="text-sm text-white/60 mt-2 mb-3">Each client gets their own link. Their plan lands here when they press Submit.</p>
          <div className="grid sm:grid-cols-2 gap-2">
            {presets.map((p) => (
              <button key={p.id} onClick={() => copyLink(p.name)} className="flex items-center justify-between rounded-xl border border-border/50 px-3 py-2 text-left hover:border-pink-500/60">
                <span className="font-semibold truncate">{p.name}</span>
                {copied === p.name ? <Check className="w-4 h-4" style={{ color: PINK }} /> : <Copy className="w-4 h-4 text-white/40" />}
              </button>
            ))}
          </div>
        </details>

        <div className="flex gap-2 mb-4">
          {(["open", "done"] as const).map((f) => (
            <button key={f} onClick={() => setFilter(f)} className="rounded-full px-4 py-1.5 text-sm font-bold border-2"
              style={{ borderColor: filter === f ? "#fff" : "rgba(255,255,255,0.15)", background: filter === f ? "#fff" : "transparent", color: filter === f ? "#000" : "#fff" }}>
              {f === "open" ? "To do" : "Done"}
            </button>
          ))}
        </div>

        {loading ? (
          <Loader2 className="w-6 h-6 animate-spin text-white/40" />
        ) : shown.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border/60 p-10 text-center text-white/50"><Inbox className="w-8 h-8 mx-auto mb-2" />Nothing here yet.</div>
        ) : (
          <div className="grid md:grid-cols-[320px_1fr] gap-5">
            <div className="space-y-2">
              {shown.map((p) => {
                const st = STATUS_STYLE[p.status];
                return (
                  <button
                    key={p.id}
                    onClick={() => { setOpenId(p.id); if (!p.seen) void patch(p.id, { seen: true }).catch(() => {}); }}
                    className="w-full text-left rounded-xl border p-3"
                    style={{ borderColor: openId === p.id ? PINK : "rgba(255,255,255,0.15)" }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-black truncate">{p.clientName}</span>
                      <span className="rounded-full px-2 py-0.5 text-xs font-bold" style={{ background: st.bg, color: st.fg }}>{st.label}</span>
                    </div>
                    <div className="text-sm text-white/60 truncate">{PURPOSE_LABEL[p.purpose] || p.purpose}: {p.topic}</div>
                    <div className="text-xs text-white/40 mt-1">{new Date(p.createdAt).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</div>
                  </button>
                );
              })}
            </div>
            <div>
              {open ? <Editor key={open.id} plan={open} onPatch={patch} onChanged={load} onDeleted={() => { setOpenId(null); load(); }} /> : <div className="rounded-2xl border border-dashed border-border/60 p-10 text-center text-white/50">Pick a plan to tweak it.</div>}
            </div>
          </div>
        )}
      </div>
      <footer className="text-center text-xs text-white/50 py-6 border-t border-border/50 mt-8">© 2026 Very Vanessa Media Group Ltd. All rights reserved.</footer>
    </div>
  );
}

function Editor({ plan, onPatch, onChanged, onDeleted }: {
  plan: ReelPlan;
  onPatch: (id: number, body: Record<string, unknown>) => Promise<ReelPlan>;
  onChanged: () => void;
  onDeleted: () => void;
}) {
  const [hook, setHook] = useState(plan.hook);
  const [secondHook, setSecondHook] = useState(plan.secondHook);
  const [beats, setBeats] = useState<Beat[]>(plan.beats);
  const [caption, setCaption] = useState(plan.caption);
  const [hashtags, setHashtags] = useState(plan.hashtags.join(" "));
  const [videoUrl, setVideoUrl] = useState(plan.videoUrl || "");
  const [when, setWhen] = useState("");
  const [busy, setBusy] = useState(false);

  const tagList = () => hashtags.split(/\s+/).filter(Boolean).slice(0, 5);

  const save = async () => {
    setBusy(true);
    try {
      await onPatch(plan.id, { hook, secondHook, beats, caption, hashtags: tagList(), videoUrl });
      toast.success("Saved");
    } catch { toast.error("Could not save"); }
    finally { setBusy(false); }
  };

  const send = async (destination: "bank" | "schedule") => {
    setBusy(true);
    try {
      await onPatch(plan.id, { hook, secondHook, beats, caption, hashtags: tagList(), videoUrl });
      const r = await fetch(`${BASE}api/reel-plans/${plan.id}/send`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({ destination, scheduledAt: when ? new Date(when).toISOString() : undefined }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "Could not send");
      toast.success(destination === "bank" ? "Sent to the Client Bank" : "Scheduled");
      onChanged();
    } catch (e: any) { toast.error(e.message || "Could not send"); }
    finally { setBusy(false); }
  };

  const remove = async () => {
    if (!window.confirm("Delete this plan for good?")) return;
    await fetch(`${BASE}api/reel-plans/${plan.id}`, { method: "DELETE", headers: authHeaders() });
    onDeleted();
  };

  const field = "w-full rounded-xl bg-white/5 border border-border/50 p-3 text-white focus:outline-none focus:border-pink-500/60";
  const finished = plan.status === "scheduled" || plan.status === "banked";

  return (
    <div className="space-y-4">
      <div>
        <div className="text-xs font-bold tracking-widest text-white/50">{plan.clientName.toUpperCase()} / {(PURPOSE_LABEL[plan.purpose] || plan.purpose).toUpperCase()} / {plan.lengthSecs}s</div>
        <div className="font-semibold">{plan.topic}</div>
        {plan.clientNote && <div className="mt-2 rounded-xl bg-white/10 text-white px-3 py-2 text-sm">Their note: {plan.clientNote}</div>}
      </div>

      <label className="block"><span className="text-xs font-bold text-white/50">HOOK</span>
        <textarea value={hook} onChange={(e) => { setHook(e.target.value); setBeats((b) => b.map((x, i) => (i === 0 ? { ...x, say: e.target.value } : x))); }} rows={2} className={field} />
      </label>
      <label className="block"><span className="text-xs font-bold text-white/50">SECOND HOOK</span>
        <textarea value={secondHook} onChange={(e) => setSecondHook(e.target.value)} rows={2} className={field} />
      </label>

      <div>
        <div className="text-xs font-bold text-white/50 mb-1">SCRIPT AND TIMINGS</div>
        <div className="space-y-2">
          {beats.map((b, i) => (
            <div key={i} className="rounded-xl border border-border/50 p-3">
              <div className="text-xs font-bold mb-1" style={{ color: PINK }}>{b.label.toUpperCase()}  {b.start} to {b.end} sec</div>
              <textarea value={b.say} rows={2} className={field} onChange={(e) => setBeats((bs) => bs.map((x, j) => (j === i ? { ...x, say: e.target.value } : x)))} />
              <input value={b.onScreen} placeholder="On screen text" className={`${field} mt-2`} onChange={(e) => setBeats((bs) => bs.map((x, j) => (j === i ? { ...x, onScreen: e.target.value } : x)))} />
            </div>
          ))}
        </div>
      </div>

      <label className="block"><span className="text-xs font-bold text-white/50">CAPTION</span>
        <textarea value={caption} onChange={(e) => setCaption(e.target.value)} rows={9} className={field} />
      </label>
      <label className="block"><span className="text-xs font-bold text-white/50">HASHTAGS (5)</span>
        <input value={hashtags} onChange={(e) => setHashtags(e.target.value)} className={field} />
      </label>
      {plan.rawVideoUrl && (
        <div className="rounded-xl border border-border/50 bg-white/5 p-3 space-y-2">
          <div className="text-xs font-bold text-white/50">THEIR FILMED VIDEO</div>
          <video src={plan.rawVideoUrl} controls playsInline className="w-full max-h-72 rounded-lg bg-black" />
          <a
            href={`${import.meta.env.BASE_URL || "/"}reels-on-wheels?plan=${plan.id}`}
            className="block text-center rounded-full py-2.5 font-black text-white"
            style={{ background: "#ff208c" }}
          >
            Edit in Reels on Wheels
          </a>
          <div className="text-xs text-white/50">Carries across their hook, caption and reply word. Press Save to plan on the last step and the finished reel fills in the link below.</div>
        </div>
      )}
      <label className="block"><span className="text-xs font-bold text-white/50">FINISHED VIDEO LINK (needed to schedule)</span>
        <input value={videoUrl} onChange={(e) => setVideoUrl(e.target.value)} placeholder="Paste the link once the reel is filmed and edited" className={field} />
      </label>

      <div className="flex flex-wrap items-center gap-3">
        <button onClick={save} disabled={busy} className="rounded-full px-5 py-2 font-bold border border-border/60 flex items-center gap-2 disabled:opacity-60"><Save className="w-4 h-4" /> Save</button>
        <button onClick={() => send("bank")} disabled={busy} className="rounded-full px-5 py-2 font-bold text-white flex items-center gap-2 disabled:opacity-60" style={{ background: PINK }}><Inbox className="w-4 h-4" /> Send to Client Bank</button>
        <div className="flex items-center gap-2">
          <input type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} className="rounded-xl bg-white/5 border border-border/50 px-3 py-2 text-white" />
          <button onClick={() => send("schedule")} disabled={busy || !when} className="rounded-full px-5 py-2 font-bold bg-white text-black flex items-center gap-2 disabled:opacity-40"><CalendarClock className="w-4 h-4" /> Schedule</button>
        </div>
        <button onClick={remove} className="ml-auto text-white/50 hover:text-white flex items-center gap-1 text-sm"><Trash2 className="w-4 h-4" /> Delete</button>
      </div>
      {finished && <div className="text-sm text-white/60">This one has already gone to {plan.status === "banked" ? "the Client Bank" : "the scheduler"}. Sending again makes a second copy.</div>}
    </div>
  );
}
