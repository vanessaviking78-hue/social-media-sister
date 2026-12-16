import React, { useEffect, useMemo, useRef, useState } from "react";
import { Loader2, Send, CheckCircle2, Play, Pause, RotateCcw, X, FlipHorizontal, Users, MessageCircle, Bookmark, Send as SendIcon, Sparkles, Video, SwitchCamera, Download, Share2, Wand2 } from "lucide-react";
import { useLocation } from "wouter";
import { toast } from "sonner";

const BASE = import.meta.env.BASE_URL || "/";
const PINK = "#ff208c";

type Beat = { start: number; end: number; label: string; say: string; onScreen: string };
type Plan = {
  hook: string;
  hookAlternatives: string[];
  secondHook: string;
  beats: Beat[];
  caption: string;
  commentWord: string;
  hashtags: string[];
};
type ClientInfo = { clientName: string; logoUrl: string | null; accentColor: string; fontFamily: string | null; hasArea: boolean };

const PURPOSES = [
  { id: "followers", label: "New followers", sub: "Get strangers to follow me", icon: Users },
  { id: "comments", label: "Comments", sub: "Get people talking", icon: MessageCircle },
  { id: "saves", label: "Saves", sub: "Make it worth keeping", icon: Bookmark },
  { id: "dms", label: "DMs", sub: "Get it sent to a friend", icon: SendIcon },
] as const;

const LENGTHS = [15, 30, 45];

// ---------- Teleprompter ----------
function Teleprompter({ plan, lengthSecs, onClose }: { plan: Plan; lengthSecs: number; onClose: () => void }) {
  const [playing, setPlaying] = useState(false);
  const [mirror, setMirror] = useState(false);
  const [size, setSize] = useState(44);
  const [pace, setPace] = useState(1); // 1 = the reel's own length
  const [elapsed, setElapsed] = useState(0);
  const boxRef = useRef<HTMLDivElement | null>(null);
  const lastRef = useRef<number | null>(null);

  // The script scrolls over the length of the reel, so what you say lines up with the timings.
  useEffect(() => {
    if (!playing) { lastRef.current = null; return; }
    let raf = 0;
    const tick = (t: number) => {
      if (lastRef.current != null) {
        const dt = (t - lastRef.current) / 1000;
        setElapsed((e) => Math.min(lengthSecs / pace, e + dt));
      }
      lastRef.current = t;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, lengthSecs, pace]);

  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const total = el.scrollHeight - el.clientHeight;
    const progress = Math.min(1, elapsed / (lengthSecs / pace));
    el.scrollTop = total * progress;
    if (progress >= 1) setPlaying(false);
  }, [elapsed, lengthSecs, pace]);

  const reset = () => { setPlaying(false); setElapsed(0); if (boxRef.current) boxRef.current.scrollTop = 0; };

  return (
    <div className="fixed inset-0 z-50 bg-black text-white flex flex-col">
      <div className="flex items-center justify-between px-4 py-3 border-b border-white/15 text-sm">
        <span style={{ color: PINK }} className="font-bold tracking-wide">TELEPROMPTER</span>
        <span className="text-white/60">{Math.floor(elapsed)}s of {lengthSecs}s</span>
        <button onClick={onClose} aria-label="Close teleprompter" className="p-1"><X className="w-6 h-6" /></button>
      </div>
      <div
        ref={boxRef}
        className="flex-1 overflow-hidden px-6 md:px-20"
        style={{ transform: mirror ? "scaleX(-1)" : undefined }}
      >
        <div style={{ height: "35vh" }} />
        {plan.beats.map((b, i) => (
          <p
            key={i}
            className="font-bold leading-snug mb-8 text-center"
            style={{ fontSize: size, color: i === 0 ? PINK : "#fff" }}
          >
            {b.say}
          </p>
        ))}
        <div style={{ height: "60vh" }} />
      </div>
      <div className="border-t border-white/15 px-4 py-3 flex flex-wrap items-center justify-center gap-3 text-sm">
        <button onClick={() => setPlaying((p) => !p)} className="flex items-center gap-2 rounded-full px-5 py-2 font-bold" style={{ background: PINK }}>
          {playing ? <><Pause className="w-4 h-4" /> Pause</> : <><Play className="w-4 h-4" /> {elapsed > 0 ? "Resume" : "Start"}</>}
        </button>
        <button onClick={reset} className="flex items-center gap-1 rounded-full border border-white/30 px-4 py-2"><RotateCcw className="w-4 h-4" /> Restart</button>
        <button onClick={() => setMirror((m) => !m)} className={`flex items-center gap-1 rounded-full border px-4 py-2 ${mirror ? "border-pink-400 text-pink-300" : "border-white/30"}`}><FlipHorizontal className="w-4 h-4" /> Mirror</button>
        <label className="flex items-center gap-2">Text
          <input type="range" min={28} max={72} value={size} onChange={(e) => setSize(Number(e.target.value))} />
        </label>
        <label className="flex items-center gap-2">Pace
          <input type="range" min={0.6} max={1.6} step={0.1} value={pace} onChange={(e) => setPace(Number(e.target.value))} />
        </label>
      </div>
    </div>
  );
}


// ---------- Camera with the teleprompter on screen ----------
function CameraStudio({ plan, lengthSecs, accent, onClose, onSendVideo }: { plan: Plan; lengthSecs: number; accent: string; onClose: () => void; onSendVideo: (f: File, progress: (pct: number) => void) => Promise<void> }) {
  const [, navigate] = useLocation();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const boxRef = useRef<HTMLDivElement | null>(null);
  const posRef = useRef(0); // our own scroll position, because phones round tiny scrollTop steps to nothing
  const [facing, setFacing] = useState<"user" | "environment">("user");
  const [camError, setCamError] = useState("");
  const [countdown, setCountdown] = useState(0);
  const [recording, setRecording] = useState(false);
  const [paused, setPaused] = useState(false);
  const [secs, setSecs] = useState(0);
  const [take, setTake] = useState<File | null>(null);
  const [takeUrl, setTakeUrl] = useState("");
  const [teleOn, setTeleOn] = useState(true);
  const [size, setSize] = useState(30);
  const [pace, setPace] = useState(1);
  const [mirrorText, setMirrorText] = useState(false);
  const [sendState, setSendState] = useState<"idle" | "sending" | "sent" | "failed">("idle");
  const [sendPct, setSendPct] = useState(0);
  const [sendErr, setSendErr] = useState("");

  const script = useMemo(() => plan.beats.map((b) => b.say).join("\n\n"), [plan]);

  const stopStream = () => { streamRef.current?.getTracks().forEach((t) => t.stop()); streamRef.current = null; };

  const openCamera = async (f: "user" | "environment") => {
    setCamError("");
    stopStream();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: f, width: { ideal: 1080 }, height: { ideal: 1920 }, aspectRatio: { ideal: 9 / 16 } },
        audio: true,
      });
      streamRef.current = stream;
      if (videoRef.current) { videoRef.current.srcObject = stream; await videoRef.current.play().catch(() => {}); }
    } catch {
      setCamError("I could not open the camera. Tap the camera icon in the address bar and choose Allow for the camera and microphone, then try again.");
    }
  };

  useEffect(() => { if (!take) openCamera(facing); return stopStream; /* eslint-disable-next-line */ }, [facing, take]);
  useEffect(() => () => { if (takeUrl) URL.revokeObjectURL(takeUrl); }, [takeUrl]);

  // the script scrolls over the length of the reel while recording; tap it to pause
  useEffect(() => {
    if (!recording || paused) return;
    let raf = 0;
    let last = performance.now();
    const tick = (t: number) => {
      const el = boxRef.current;
      const dt = (t - last) / 1000;
      last = t;
      if (el) {
        const total = el.scrollHeight - el.clientHeight;
        posRef.current = Math.min(total, posRef.current + (total / (lengthSecs / pace)) * dt);
        el.scrollTop = posRef.current;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [recording, paused, lengthSecs, pace]);

  useEffect(() => {
    if (!recording) return;
    const t = setInterval(() => setSecs((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [recording]);

  const begin = () => {
    if (!streamRef.current) return;
    posRef.current = 0;
    if (boxRef.current) boxRef.current.scrollTop = 0;
    setCountdown(3);
    let n = 3;
    const t = setInterval(() => {
      n -= 1;
      if (n > 0) { setCountdown(n); return; }
      clearInterval(t);
      setCountdown(0);
      chunksRef.current = [];
      const types = ["video/mp4", "video/webm;codecs=vp9,opus", "video/webm"];
      const mimeType = types.find((m) => typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(m));
      const rec = new MediaRecorder(streamRef.current!, mimeType ? { mimeType } : undefined);
      rec.ondataavailable = (e) => e.data.size && chunksRef.current.push(e.data);
      rec.onstop = () => {
        const type = rec.mimeType || "video/mp4";
        const f = new File([new Blob(chunksRef.current, { type })], `reel.${type.includes("mp4") ? "mp4" : "webm"}`, { type });
        setTake(f);
        setTakeUrl(URL.createObjectURL(f));
      };
      rec.start(500);
      recRef.current = rec;
      setSecs(0);
      setPaused(false);
      setRecording(true);
    }, 1000);
  };
  const stop = () => { recRef.current?.stop(); setRecording(false); stopStream(); };
  const again = () => { if (takeUrl) URL.revokeObjectURL(takeUrl); setTake(null); setTakeUrl(""); setSecs(0); setSendState("idle"); };
  const sendToVanessa = async () => {
    if (!take) return;
    setSendState("sending"); setSendErr(""); setSendPct(0);
    try { await onSendVideo(take, setSendPct); setSendState("sent"); }
    catch (e: any) { setSendErr(e.message || "Could not send the video."); setSendState("failed"); }
  };

  const share = async () => {
    if (!take) return;
    try {
      if ((navigator as any).canShare?.({ files: [take] })) await (navigator as any).share({ files: [take], title: "My reel" });
      else toast.message("Sharing is not available here. Use Save instead.");
    } catch { /* cancelled */ }
  };
  const edit = () => {
    if (!take) return;
    (window as any).__rowIncoming = { file: take, script };
    navigate("/reels-on-wheels");
  };

  return (
    <div className="fixed inset-0 z-50 bg-black text-white flex flex-col">
      <div className="flex items-center justify-between px-4 py-3 text-sm">
        <button onClick={() => { stopStream(); onClose(); }} aria-label="Close camera" className="p-1"><X className="w-6 h-6" /></button>
        <span className="font-bold tabular-nums">{recording ? <span style={{ color: accent }}>REC </span> : null}{Math.floor(secs / 60)}:{String(secs % 60).padStart(2, "0")}</span>
        {!take ? (
          <button
            onClick={() => setTeleOn((v) => !v)}
            className="rounded-full px-4 py-1.5 font-bold border-2"
            style={{ borderColor: teleOn ? accent : "#ffffff55", background: teleOn ? accent : "transparent" }}
          >
            Teleprompter {teleOn ? "on" : "off"}
          </button>
        ) : <span className="w-6" />}
      </div>

      <div className="relative flex-1 min-h-0 mx-auto w-full" style={{ maxWidth: 520 }}>
        {!take ? (
          <>
            <video ref={videoRef} muted playsInline className="absolute inset-0 w-full h-full object-cover" style={{ transform: facing === "user" ? "scaleX(-1)" : undefined }} />
            {teleOn && (
              <div
                ref={boxRef}
                onClick={() => recording && setPaused((p) => !p)}
                className="absolute left-3 right-3 top-3 overflow-hidden rounded-2xl text-center font-bold leading-snug"
                style={{
                  height: "52%",
                  background: "rgba(0,0,0,.55)",
                  padding: "40px 16px 60px",
                  fontSize: size,
                  transform: mirrorText ? "scaleX(-1)" : undefined,
                  WebkitMaskImage: "linear-gradient(transparent,#000 14%,#000 82%,transparent)",
                  maskImage: "linear-gradient(transparent,#000 14%,#000 82%,transparent)",
                }}
              >
                {plan.beats.map((b, i) => (
                  <p key={i} className="mb-6" style={{ color: i === 0 ? accent : "#fff" }}>{b.say}</p>
                ))}
                <div style={{ height: "40vh" }} />
              </div>
            )}
            {teleOn && recording && (
              <div className="absolute left-0 right-0 text-center text-xs text-white/80" style={{ top: "calc(52% + 18px)" }}>{paused ? "Paused. Tap the words to carry on." : "Tap the words to pause."}</div>
            )}
            {countdown > 0 && <div className="absolute inset-0 flex items-center justify-center text-8xl font-black" style={{ color: accent, textShadow: "0 2px 12px #000" }}>{countdown}</div>}
            {camError && <div className="absolute inset-x-4 top-1/3 rounded-2xl bg-white text-black p-4 text-sm">{camError}</div>}
          </>
        ) : (
          <video src={takeUrl} controls playsInline className="absolute inset-0 w-full h-full object-contain bg-black" />
        )}
      </div>

      {!take ? (
        <div className="px-4 pt-3 pb-5 space-y-3">
          {teleOn && !recording && (
            <div className="flex flex-wrap items-center justify-center gap-4 text-sm">
              <label className="flex items-center gap-2">Text <input type="range" min={20} max={48} value={size} onChange={(e) => setSize(Number(e.target.value))} /></label>
              <label className="flex items-center gap-2">Pace <input type="range" min={0.6} max={1.6} step={0.1} value={pace} onChange={(e) => setPace(Number(e.target.value))} /></label>
              <button onClick={() => setMirrorText((m) => !m)} className={`rounded-full border px-3 py-1 ${mirrorText ? "border-pink-400 text-pink-300" : "border-white/30"}`}>Mirror words</button>
            </div>
          )}
          <div className="flex items-center justify-center gap-8">
            <button onClick={() => !recording && setFacing((f) => (f === "user" ? "environment" : "user"))} disabled={recording} aria-label="Flip camera" className="p-3 rounded-full border border-white/30 disabled:opacity-30"><SwitchCamera className="w-6 h-6" /></button>
            <button
              onClick={recording ? stop : begin}
              disabled={countdown > 0 || !!camError}
              aria-label={recording ? "Stop" : "Record"}
              className="w-20 h-20 rounded-full border-4 border-white flex items-center justify-center disabled:opacity-40"
            >
              <span style={{ display: "block", background: accent, width: recording ? 28 : 56, height: recording ? 28 : 56, borderRadius: recording ? 6 : 28 }} />
            </button>
            <span className="w-12" />
          </div>
        </div>
      ) : (
        <div className="px-4 pt-3 pb-5 space-y-2 mx-auto w-full" style={{ maxWidth: 520 }}>
          <button
            onClick={sendToVanessa}
            disabled={sendState === "sending" || sendState === "sent"}
            className="w-full rounded-full py-3 font-black flex items-center justify-center gap-2 disabled:opacity-70"
            style={{ background: accent }}
          >
            {sendState === "sending" ? <><Loader2 className="w-5 h-5 animate-spin" /> Sending {sendPct}%</> : sendState === "sent" ? <><CheckCircle2 className="w-5 h-5" /> Sent to Vanessa</> : <><Send className="w-5 h-5" /> Send to Vanessa</>}
          </button>
          {sendState === "failed" && <p className="text-center text-sm" style={{ color: "#ffb3d6" }}>{sendErr} You can still use Save or Share below.</p>}
          <button onClick={edit} className="w-full rounded-full py-3 font-black flex items-center justify-center gap-2 border-2 border-white/40"><Wand2 className="w-5 h-5" /> Make it look amazing</button>
          <div className="grid grid-cols-3 gap-2 text-sm font-bold">
            <a href={takeUrl} download={take.name} className="rounded-full border-2 border-white/40 py-2.5 flex items-center justify-center gap-1"><Download className="w-4 h-4" /> Save</a>
            <button onClick={share} className="rounded-full border-2 border-white/40 py-2.5 flex items-center justify-center gap-1"><Share2 className="w-4 h-4" /> Share</button>
            <button onClick={again} className="rounded-full border-2 border-white/40 py-2.5 flex items-center justify-center gap-1"><RotateCcw className="w-4 h-4" /> Again</button>
          </div>
          <p className="text-center text-xs text-white/60">Make it look amazing adds cuts, looks, captions and sparkle in Reels on Wheels.</p>
        </div>
      )}
    </div>
  );
}

// ---------- The page ----------
export default function ReelPlanner({ clientSlug }: { clientSlug: string }) {
  const [client, setClient] = useState<ClientInfo | null>(null);
  const [missing, setMissing] = useState(false);
  const [purpose, setPurpose] = useState<string>("");
  const [topic, setTopic] = useState("");
  const [lengthSecs, setLengthSecs] = useState(30);
  const [area, setArea] = useState("");
  const [busy, setBusy] = useState(false);
  const [plan, setPlan] = useState<Plan | null>(null);
  const [usedArea, setUsedArea] = useState("");
  const [note, setNote] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [prompter, setPrompter] = useState(false);
  const [camera, setCamera] = useState(false);
  const subRef = useRef<{ id: number; token: string } | null>(null);

  useEffect(() => {
    fetch(`${BASE}api/reel-planner/client/${clientSlug}`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(setClient)
      .catch(() => setMissing(true));
  }, [clientSlug]);

  const accent = useMemo(() => PINK, []);

  const generate = async () => {
    if (!purpose) { toast.error("Pick what the reel is for first."); return; }
    if (!topic.trim()) { toast.error("Tell me what the reel is about."); return; }
    if (client && !client.hasArea && !area.trim()) { toast.error("Add your town or area so the hashtags fit you."); return; }
    setBusy(true);
    setSent(false);
    try {
      const r = await fetch(`${BASE}api/reel-planner/client/${clientSlug}/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ purpose, topic, lengthSecs, area }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "Could not write the plan.");
      setPlan(d.plan);
      setUsedArea(d.area || "");
    } catch (e: any) {
      toast.error(e.message || "Could not write the plan.");
    } finally {
      setBusy(false);
    }
  };

  const swapHook = (h: string) => {
    if (!plan) return;
    const beats = plan.beats.map((b, i) => (i === 0 ? { ...b, say: h } : b));
    setPlan({ ...plan, hook: h, beats, hookAlternatives: [plan.hook, ...plan.hookAlternatives.filter((x) => x !== h)].slice(0, 2) });
  };

  // Sends the plan to Vanessa once; later calls reuse the same submission.
  const ensureSubmitted = async (): Promise<{ id: number; token: string }> => {
    if (subRef.current) return subRef.current;
    const r = await fetch(`${BASE}api/reel-planner/client/${clientSlug}/submit`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ purpose, topic, lengthSecs, area: usedArea, plan, note }),
    });
    const d = await r.json();
    if (!r.ok) throw new Error(d.error || "Could not send that.");
    subRef.current = { id: d.id, token: d.token };
    return subRef.current;
  };

  const submit = async () => {
    if (!plan) return;
    setSending(true);
    try {
      await ensureSubmitted();
      setSent(true);
    } catch (e: any) {
      toast.error(e.message || "Could not send that.");
    } finally {
      setSending(false);
    }
  };

  // Sends the filmed video to Vanessa in 6MB pieces so a patchy signal cannot lose it all.
  const sendVideo = async (file: File, progress: (pct: number) => void) => {
    const { id, token } = await ensureSubmitted();
    const SIZE = 6 * 1024 * 1024;
    const count = Math.ceil(file.size / SIZE);
    for (let i = 0; i < count; i++) {
      progress(Math.round((i / count) * 100));
      const r = await fetch(`${BASE}api/reel-planner/client/${clientSlug}/video/${id}/chunk/${i}?t=${token}`, {
        method: "POST",
        headers: { "Content-Type": "application/octet-stream" },
        body: file.slice(i * SIZE, (i + 1) * SIZE),
      });
      if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || "Could not send the video.");
    }
    const ext = file.type.includes("mp4") ? "mp4" : "webm";
    const fin = await fetch(`${BASE}api/reel-planner/client/${clientSlug}/video/${id}/finish?t=${token}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ count, ext }),
    });
    if (!fin.ok) throw new Error((await fin.json().catch(() => ({}))).error || "Could not store the video.");
    progress(100);
    setSent(true);
  };

  if (missing) {
    return <div className="min-h-screen bg-white text-black flex items-center justify-center p-8 text-center">This link has not been set up yet. Please message me and I will sort it.</div>;
  }
  if (!client) {
    return <div className="min-h-screen bg-white flex items-center justify-center"><Loader2 className="w-6 h-6 animate-spin text-black/50" /></div>;
  }

  return (
    <div className="min-h-screen bg-white text-black flex flex-col">
      <div className="h-3 w-full" style={{ background: accent }} />
      <main className="flex-1 w-full max-w-2xl mx-auto px-5 py-8">
        <div className="flex items-center gap-3 mb-6">
          {client.logoUrl && <img src={client.logoUrl} alt="" className="h-12 w-auto object-contain" />}
          <div>
            <div className="text-xs font-bold tracking-widest text-black/50">{client.clientName.toUpperCase()}</div>
            <h1 className="text-3xl font-black leading-tight">Plan your next reel</h1>
          </div>
        </div>

        {sent ? (
          <div className="rounded-2xl border-2 p-8 text-center" style={{ borderColor: accent }}>
            <CheckCircle2 className="w-10 h-10 mx-auto mb-3" style={{ color: accent }} />
            <h2 className="text-2xl font-black mb-2">Sent to Vanessa</h2>
            <p className="text-black/70 mb-5">I will give it a tweak and get it sorted for you. Film it now while it is fresh, the teleprompter is still here if you need it.</p>
            <div className="flex flex-wrap gap-3 justify-center">
              <button onClick={() => setCamera(true)} className="rounded-full px-5 py-2 font-bold text-white" style={{ background: accent }}>Film it now</button>
              <button onClick={() => setPrompter(true)} className="rounded-full px-5 py-2 font-bold border-2 border-black">Teleprompter only</button>
              <button onClick={() => { setPlan(null); setSent(false); setPurpose(""); setTopic(""); setNote(""); }} className="rounded-full px-5 py-2 font-bold border-2 border-black">Plan another</button>
            </div>
          </div>
        ) : (
          <>
            <section className="mb-8">
              <h2 className="font-black text-lg mb-3">1. What is this reel for?</h2>
              <div className="grid grid-cols-2 gap-3">
                {PURPOSES.map((p) => {
                  const Icon = p.icon;
                  const on = purpose === p.id;
                  return (
                    <button
                      key={p.id}
                      onClick={() => setPurpose(p.id)}
                      className="text-left rounded-2xl border-2 p-4 transition"
                      style={{ borderColor: on ? accent : "#e5e5e5", background: on ? "#fff0f7" : "#fff" }}
                    >
                      <Icon className="w-5 h-5 mb-2" style={{ color: on ? accent : "#111" }} />
                      <div className="font-black">{p.label}</div>
                      <div className="text-sm text-black/60">{p.sub}</div>
                    </button>
                  );
                })}
              </div>
            </section>

            <section className="mb-8">
              <h2 className="font-black text-lg mb-3">2. What is it about?</h2>
              <textarea
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                rows={3}
                maxLength={300}
                placeholder="For example: what to expect at your first facial, or why I love my job"
                className="w-full rounded-xl border-2 border-black/15 p-3 focus:outline-none focus:border-black"
              />
              {!client.hasArea && (
                <input
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  placeholder="Your town or area (for the hashtags)"
                  className="w-full rounded-xl border-2 border-black/15 p-3 mt-3 focus:outline-none focus:border-black"
                />
              )}
              <div className="flex items-center gap-2 mt-3">
                <span className="text-sm font-bold mr-1">Length</span>
                {LENGTHS.map((l) => (
                  <button
                    key={l}
                    onClick={() => setLengthSecs(l)}
                    className="rounded-full px-4 py-1.5 text-sm font-bold border-2"
                    style={{ borderColor: lengthSecs === l ? accent : "#e5e5e5", background: lengthSecs === l ? accent : "#fff", color: lengthSecs === l ? "#fff" : "#111" }}
                  >
                    {l}s
                  </button>
                ))}
              </div>
              <button
                onClick={generate}
                disabled={busy}
                className="mt-5 w-full rounded-full py-3 font-black text-white flex items-center justify-center gap-2 disabled:opacity-60"
                style={{ background: accent }}
              >
                {busy ? <><Loader2 className="w-5 h-5 animate-spin" /> Writing your reel</> : <><Sparkles className="w-5 h-5" /> Write my reel</>}
              </button>
            </section>
          </>
        )}

        {plan && !sent && (
          <section className="space-y-6">
            <div>
              <div className="text-xs font-bold tracking-widest text-black/50 mb-1">YOUR HOOK</div>
              <div className="rounded-2xl p-5 text-2xl font-black leading-snug" style={{ background: "#111", color: "#fff" }}>
                <span style={{ color: accent }}>{plan.hook}</span>
              </div>
              {plan.hookAlternatives.length > 0 && (
                <div className="mt-2 space-y-2">
                  <div className="text-xs font-bold text-black/50">OR TRY</div>
                  {plan.hookAlternatives.map((h, i) => (
                    <button key={i} onClick={() => swapHook(h)} className="block w-full text-left rounded-xl border-2 border-black/10 px-4 py-2 hover:border-black">
                      {h}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div>
              <div className="text-xs font-bold tracking-widest text-black/50 mb-2">YOUR SCRIPT AND TIMINGS</div>
              <div className="space-y-2">
                {plan.beats.map((b, i) => (
                  <div key={i} className="rounded-xl border-2 border-black/10 p-3">
                    <div className="flex items-center justify-between text-xs font-bold mb-1">
                      <span style={{ color: accent }}>{b.label.toUpperCase()}</span>
                      <span className="text-black/50">{b.start} to {b.end} sec</span>
                    </div>
                    <div className="font-semibold">{b.say}</div>
                    {b.onScreen && <div className="text-sm text-black/60 mt-1">On screen: {b.onScreen}</div>}
                  </div>
                ))}
              </div>
              <button onClick={() => setCamera(true)} className="mt-3 w-full rounded-full py-3 font-black text-white flex items-center justify-center gap-2" style={{ background: accent }}>
                <Video className="w-5 h-5" /> Film it now with the teleprompter
              </button>
              <button onClick={() => setPrompter(true)} className="mt-2 w-full rounded-full py-3 font-black border-2 border-black flex items-center justify-center gap-2">
                <Play className="w-4 h-4" /> Teleprompter only
              </button>
            </div>

            <div>
              <div className="text-xs font-bold tracking-widest text-black/50 mb-2">YOUR CAPTION</div>
              <textarea
                value={plan.caption}
                onChange={(e) => setPlan({ ...plan, caption: e.target.value })}
                rows={9}
                className="w-full rounded-xl border-2 border-black/15 p-3 focus:outline-none focus:border-black"
              />
              <div className="text-sm text-black/60 mt-2 break-words">{plan.hashtags.join(" ")}</div>
            </div>

            <div>
              <input
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Anything you want me to know? (optional)"
                className="w-full rounded-xl border-2 border-black/15 p-3 focus:outline-none focus:border-black"
              />
              <button
                onClick={submit}
                disabled={sending}
                className="mt-3 w-full rounded-full py-3 font-black text-white flex items-center justify-center gap-2 disabled:opacity-60"
                style={{ background: accent }}
              >
                {sending ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />} Submit to Vanessa
              </button>
            </div>
          </section>
        )}
      </main>
      <footer className="text-center text-xs text-black/50 py-6 border-t border-black/10">© 2026 Very Vanessa Media Group Ltd. All rights reserved.</footer>
      {camera && plan && <CameraStudio plan={plan} lengthSecs={lengthSecs} accent={accent} onClose={() => setCamera(false)} onSendVideo={sendVideo} />}
      {prompter && plan && <Teleprompter plan={plan} lengthSecs={lengthSecs} onClose={() => setPrompter(false)} />}
    </div>
  );
}
