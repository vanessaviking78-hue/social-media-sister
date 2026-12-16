import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";

const BASE = (import.meta.env.BASE_URL || "/").replace(/\/$/, "");
const API = `${BASE}/api/reels-on-wheels`;
const PW_KEY = "cybersuite-pw";

type Word = { word: string; start: number; end: number };
type Cut = { id: string; kind: string; start: number; end: number; label: string; keep: boolean };
type Analysis = { duration: number; words: Word[]; cuts: Cut[]; wallWords: string[]; hooks: string[]; smart?: { emphasis: number[]; cards: any[] } };
type Screen = "home" | "film" | "working" | "cut" | "look" | "words" | "caps" | "done";

const CAP_STYLES = ["Word pop", "Karaoke", "Boxed", "Outline", "Bold stack", "Typewriter", "Highlighter", "No captions"];
const POS = ["Top", "Middle", "Bottom"];
const SIZES = ["Medium", "Large", "Huge"];
const SPARKLES = [
  { id: "none", label: "None" },
  { id: "twinkle", label: "Twinkles" },
  { id: "glitter", label: "Glitter" },
];
const ACCENTS = [
  { label: "Hot pink", hex: "#FF2E93" },
  { label: "Gold", hex: "#FFC21A" },
  { label: "Teal", hex: "#1FB5A6" },
  { label: "Blue", hex: "#2B4FD8" },
  { label: "White", hex: "#FFFFFF" },
];

const LOOKS = [
  { name: "As filmed", bg: "#ffffff", ink: "#111", inset: false },
  { name: "Word wall", bg: "#111111", ink: "accent", inset: true, wall: true },
  { name: "Magazine cover", bg: "#F4EEE8", ink: "#111", inset: true, big: true },
  { name: "Reel wall", bg: "accent", ink: "#111", inset: true, wall: true },
  { name: "Neon", bg: "#0B0B12", ink: "accent", inset: true, big: true },
  { name: "Butter yellow", bg: "#FFE98A", ink: "#111", inset: true, big: true },
  { name: "Polaroid", bg: "#EDE6DC", ink: "#111", inset: true, frame: true },
  { name: "Colour block", bg: "accent", ink: "#111", inset: true },
  { name: "Spotlight", bg: "#050505", ink: "#111", inset: false, dark: true },
  { name: "Blur glow", bg: "#3b2a5e", ink: "#111", inset: true },
  { name: "Newsflash", bg: "#C4122F", ink: "#111", inset: true, band: true },
  { name: "Sticker pop", bg: "#FFD6EC", ink: "accent", inset: true, wall: true },
];
const FILTERS = ["None", "Soft skin", "Glow", "Smooth+", "Clean bright", "Warm"];
const EFFECTS: { id: string; label: string }[] = [
  { id: "confetti", label: "Confetti" },
  { id: "punch", label: "Punch-in zooms" },
  { id: "progress", label: "Progress bar" },
  { id: "endcard", label: "Comment end card" },
  { id: "hearts", label: "Floating hearts" },
  { id: "shimmer", label: "Gold shimmer on wall word" },
  { id: "grain", label: "Film grain" },
  { id: "leak", label: "Light leaks" },
  { id: "glitch", label: "Glitch on cuts" },
  { id: "snow", label: "Snow" },
];
const EMOJIS = [
  { code: "2728", label: "Sparkles" },
  { code: "2764", label: "Heart" },
  { code: "1f525", label: "Fire" },
  { code: "1f929", label: "Star eyes" },
  { code: "1f496", label: "Sparkle heart" },
  { code: "1f485", label: "Nails" },
  { code: "1f389", label: "Party" },
  { code: "1f4af", label: "100" },
];

// Reads a reply safely. Safari throws "the string did not match the expected pattern" when a
// reply that is not JSON (a timeout or size error page) is read as JSON, so say what happened instead.
async function readJson(r: Response): Promise<any> {
  const text = await r.text();
  try {
    return JSON.parse(text);
  } catch {
    if (r.status === 413) throw new Error("That video is too big to send. Try a shorter one or a smaller file.");
    if (r.status === 502 || r.status === 503 || r.status === 504) throw new Error("The server took too long or was restarting. Wait a minute and try again.");
    if (r.status === 404) throw new Error("The reel editor is not on the server yet. Give it a couple of minutes and refresh.");
    throw new Error(`The server sent back something unexpected (code ${r.status}): ${text.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim().slice(0, 140) || "empty reply"}`);
  }
}

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

function pw(): string {
  try {
    // Safari refuses any header value with odd characters, so keep it to plain visible characters.
    return (localStorage.getItem(PW_KEY) || "").replace(/[^\x21-\x7E]/g, "");
  } catch {
    return "";
  }
}
function authHeaders(json = false): Record<string, string> {
  const p = pw();
  return { ...(json ? { "Content-Type": "application/json" } : {}), "x-app-password": p, Authorization: `Bearer ${p}` };
}

const CSS = `
.row{font-family:'League Spartan',system-ui,-apple-system,sans-serif;background:#fff;color:#111;min-height:100vh;max-width:430px;margin:0 auto;padding:max(env(safe-area-inset-top),20px) 24px 28px;box-sizing:border-box;display:flex;flex-direction:column;gap:16px}
.row *{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
.row button{font-family:inherit;cursor:pointer}
.row h1{margin:0;font-size:28px;line-height:1.15;font-weight:700}
.row .step{font-size:14px;font-weight:600;letter-spacing:2px}
.row .mute{font-size:14px;line-height:1.5;color:#444}
.row .lbl{font-size:12px;font-weight:600;letter-spacing:1px}
.row .big{height:56px;border-radius:28px;border:0;font-size:17px;font-weight:700;width:100%}
.row .black{background:#111;color:#fff}
.row .pink{background:#FF2E93;color:#111}
.row .line{background:#fff;color:#111;border:2px solid #111}
.row .chips{display:flex;gap:8px;flex-wrap:wrap}
.row .chip{height:40px;padding:0 14px;border-radius:20px;font-size:14px;font-weight:600;border:2px solid #111;background:#fff;color:#111;white-space:nowrap}
.row .chip.on{background:#111;color:#fff}
.row .scroll{display:flex;gap:8px;overflow-x:auto;padding-bottom:2px}
.row .cutrow{display:flex;align-items:center;gap:12px;padding:12px 14px;border-radius:14px;background:#f6f6f6}
.row .cutrow .t{flex:1}
.row .cutrow .t b{display:block;font-size:15px}
.row .cutrow .t span{font-size:13px;color:#444}
.row .tog{min-width:76px;height:44px;border-radius:22px;border:2px solid #111;font-size:14px;font-weight:700}
.row input[type=text],.row textarea,.row input[type=password]{width:100%;border-radius:18px;border:2px solid #111;padding:12px 16px;font-family:inherit;font-size:16px;font-weight:600;color:#111;background:#fff}
.row textarea{min-height:200px;line-height:1.4;font-weight:500}
.row .err{background:#ffe3ef;border-radius:14px;padding:12px 14px;font-size:14px;color:#111}
.row .preview{height:150px;border-radius:18px;background:#111;display:flex;flex-direction:column;align-items:center;padding:14px}
.row video{width:100%;border-radius:18px;background:#000;max-height:60vh}
.row .foot{text-align:center;font-size:11px;color:#444;margin-top:auto}
.row .logo{width:180px;height:auto;align-self:center}
.row .cam{position:relative;border-radius:22px;background:#1b1b1b;overflow:hidden;aspect-ratio:9/16;max-height:62vh;width:100%}
.row .cam video{width:100%;height:100%;object-fit:cover;border-radius:0;max-height:none;transform:scaleX(-1)}
.row .prompt{position:absolute;left:8px;right:8px;top:8px;height:46%;overflow:hidden;padding:60px 14px 90px;border-radius:14px;background:rgba(0,0,0,.55);color:#fff;font-weight:700;line-height:1.35;text-align:center;-webkit-mask-image:linear-gradient(transparent,#000 22%,#000 78%,transparent);mask-image:linear-gradient(transparent,#000 22%,#000 78%,transparent)}
.row .pbar{display:flex;gap:8px;align-items:center;flex-wrap:wrap;font-size:13px}
.row .pbar input[type=range]{flex:1;min-width:90px;accent-color:#FF2E93}
.row .rec{width:84px;height:84px;border-radius:42px;border:4px solid #111;background:#fff;display:flex;align-items:center;justify-content:center;margin:0 auto}
.row .rec i{display:block;background:#FF2E93}
.row .look{flex:0 0 148px;scroll-snap-align:center;border-radius:18px;border:3px solid #ddd;padding:8px;background:#fff;text-align:center;font-size:13px;font-weight:700}
.row .look.on{border-color:#111}
.row .lookbox{height:210px;border-radius:12px;position:relative;overflow:hidden;margin-bottom:6px}
.row .snap{display:flex;gap:10px;overflow-x:auto;scroll-snap-type:x mandatory;padding:4px 2px 8px}
.row .spin{width:44px;height:44px;border-radius:22px;border:4px solid #eee;border-top-color:#FF2E93;animation:rowspin 1s linear infinite;margin:40px auto 12px}
@keyframes rowspin{to{transform:rotate(360deg)}}
`;

function capPreviewStyle(style: number, accent: string): React.CSSProperties {
  const base: React.CSSProperties = { fontWeight: 700, textAlign: "center", color: "#fff", lineHeight: 1.1 };
  switch (style) {
    case 0: return { ...base, textTransform: "uppercase", textShadow: "-2px 0 #000,2px 0 #000,0 -2px #000,0 2px #000" };
    case 1: return { ...base, textShadow: "-2px 0 #000,2px 0 #000,0 -2px #000,0 2px #000" };
    case 2: return { ...base, background: accent, padding: "4px 10px", borderRadius: 6, color: accent === "#FFFFFF" ? "#111" : "#fff" };
    case 3: return { ...base, textTransform: "uppercase", textShadow: "-3px 0 #111,3px 0 #111,0 -3px #111,0 3px #111" };
    case 4: return { ...base, textTransform: "uppercase", letterSpacing: -1, lineHeight: 0.95 };
    case 5: return { ...base, fontFamily: "monospace", textTransform: "lowercase", background: "rgba(0,0,0,.6)", padding: "4px 8px" };
    case 6: return { ...base, color: "#111", background: "#FFE98A", padding: "2px 8px" };
    default: return { ...base, opacity: 0.4 };
  }
}

export default function ReelsOnWheels() {
  const [screen, setScreen] = useState<Screen>("home");
  const [file, setFile] = useState<File | null>(null);
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [dropped, setDropped] = useState<Record<string, boolean>>({});
  const [error, setError] = useState("");
  const [needCode, setNeedCode] = useState(false);
  const [code, setCode] = useState("");
  const [working, setWorking] = useState("");
  const [uploadId, setUploadId] = useState("");

  const [capStyle, setCapStyle] = useState(0);
  const [capPos, setCapPos] = useState(2);
  const [capSize, setCapSize] = useState(1);
  const [sparkle, setSparkle] = useState("none");
  const [accent, setAccent] = useState("#FF2E93");
  const [look, setLook] = useState(1);
  const [filter, setFilter] = useState(0);
  const [wallWord, setWallWord] = useState("");
  const [hook, setHook] = useState("");
  const [effects, setEffects] = useState<Record<string, boolean>>({ progress: true, endcard: true });
  const [emoji, setEmoji] = useState<string[]>([]);

  const [resultUrl, setResultUrl] = useState("");
  const [lastJob, setLastJob] = useState("");

  // Opened from Reel Review: the client's filmed video and plan come across with it.
  type PlanLink = { id: number; clientName: string; hook: string; caption: string; hashtags: string[]; commentWord: string; area: string; rawVideoUrl?: string; beats: { say: string }[] };
  const [planLink, setPlanLink] = useState<PlanLink | null>(null);
  const planRef = useRef<PlanLink | null>(null);
  const [planSaved, setPlanSaved] = useState(false);
  const [planSaving, setPlanSaving] = useState(false);

  const [brand, setBrand] = useState<"clinic" | "sms">("sms");
  const [area, setArea] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [replyWord, setReplyWord] = useState("");
  const [caption, setCaption] = useState("");
  const [capBusy, setCapBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  // camera
  const camRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const [recording, setRecording] = useState(false);
  const [secs, setSecs] = useState(0);
  const [script, setScript] = useState("");
  const [showScript, setShowScript] = useState(false);
  const [cutout, setCutout] = useState(true);
  const [cardKinds, setCardKinds] = useState<Record<string, boolean>>({ headline: true, checklist: true, question: true });
  const [pSpeed, setPSpeed] = useState(40); // pixels per second
  const [pSize, setPSize] = useState(26);
  const [pMirror, setPMirror] = useState(false);
  const [pPaused, setPPaused] = useState(false);
  const promptRef = useRef<HTMLDivElement>(null);
  const promptPos = useRef(0);
  const [take, setTake] = useState<File | null>(null);
  const [camError, setCamError] = useState("");
  // Teleprompter: scrolls while you are recording, tap the words to pause or carry on
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const tick = (t: number) => {
      const el = promptRef.current;
      const dt = (t - last) / 1000;
      last = t;
      if (el && recording && !pPaused) {
        promptPos.current += pSpeed * dt;
        el.scrollTop = promptPos.current;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [recording, pPaused, pSpeed]);
  useEffect(() => {
    if (!recording) { promptPos.current = 0; setPPaused(false); if (promptRef.current) promptRef.current.scrollTop = 0; }
  }, [recording, script, showScript]);

  useEffect(() => {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = "https://fonts.googleapis.com/css2?family=League+Spartan:wght@400;600;700&display=swap";
    document.head.appendChild(link);
    document.title = "Reels on Wheels";
    return () => {
      link.remove();
    };
  }, []);

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }, []);
  useEffect(() => stopCamera, [stopCamera]);

  async function openCamera() {
    setCamError("");
    setTake(null);
    setScreen("film");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 1080 }, height: { ideal: 1920 }, aspectRatio: { ideal: 9 / 16 } },
        audio: true,
      });
      streamRef.current = stream;
      if (camRef.current) {
        camRef.current.srcObject = stream;
        await camRef.current.play().catch(() => {});
      }
    } catch {
      setCamError("I could not open the camera. Allow camera and microphone for this page, or use Upload instead.");
    }
  }

  function startRec() {
    if (!streamRef.current) return;
    chunksRef.current = [];
    const types = ["video/mp4", "video/webm;codecs=vp9,opus", "video/webm"];
    const mimeType = types.find((t) => typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(t));
    const rec = new MediaRecorder(streamRef.current, mimeType ? { mimeType } : undefined);
    rec.ondataavailable = (e) => e.data.size && chunksRef.current.push(e.data);
    rec.onstop = () => {
      const type = rec.mimeType || "video/mp4";
      const ext = type.includes("mp4") ? "mp4" : "webm";
      setTake(new File([new Blob(chunksRef.current, { type })], `take.${ext}`, { type }));
    };
    rec.start(500);
    recRef.current = rec;
    setSecs(0);
    setRecording(true);
  }
  function stopRec() {
    recRef.current?.stop();
    setRecording(false);
  }
  useEffect(() => {
    if (!recording) return;
    const t = setInterval(() => setSecs((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [recording]);

  // Sends the video in 6MB pieces so a patchy phone signal or a size limit can never drop the whole thing.
  async function sendInPieces(f: File): Promise<string> {
    const start = await fetch(`${API}/upload/start`, { method: "POST", headers: authHeaders(true), body: "{}" });
    if (start.status === 401) throw new Error("__401__");
    const sj = await readJson(start);
    if (!start.ok) throw new Error(sj.error || "Could not start the upload");
    const id = sj.id as string;
    const SIZE = 6 * 1024 * 1024;
    const count = Math.ceil(f.size / SIZE);
    for (let i = 0; i < count; i++) {
      setWorking(`Sending your video ${Math.round((i / count) * 100)}%`);
      const piece = f.slice(i * SIZE, (i + 1) * SIZE);
      let ok = false;
      let lastErr = "";
      for (let attempt = 0; attempt < 4 && !ok; attempt++) {
        try {
          const r = await fetch(`${API}/upload/${id}/chunk/${i}`, {
            method: "POST",
            headers: { ...authHeaders(), "Content-Type": "application/octet-stream" },
            body: piece,
          });
          if (r.ok) ok = true;
          else lastErr = (await readJson(r).catch((e) => ({ error: e.message }))).error || `code ${r.status}`;
        } catch (e: any) {
          lastErr = e.message || "connection dropped";
        }
        if (!ok) await new Promise((res) => setTimeout(res, 1200 * (attempt + 1)));
      }
      if (!ok) throw new Error(`Your signal dropped while sending the video (${lastErr}). Move somewhere with better signal and try again.`);
    }
    setWorking("Putting your video together");
    const fin = await fetch(`${API}/upload/${id}/finish`, { method: "POST", headers: authHeaders(true), body: JSON.stringify({ count }) });
    const fj = await readJson(fin);
    if (!fin.ok) throw new Error(fj.error || "Could not finish the upload");
    return id;
  }

  async function analyse(f: File) {
    setFile(f);
    setError("");
    setNeedCode(false);
    setWorking("Sending your video 0%");
    setScreen("working");
    try {
      const id = await sendInPieces(f);
      setUploadId(id);
      setWorking("Listening to your video");
      const r = await fetch(`${API}/analyse`, { method: "POST", headers: authHeaders(true), body: JSON.stringify({ uploadId: id }) });
      if (r.status === 401) {
        setNeedCode(true);
        setScreen("home");
        return;
      }
      const j = await readJson(r);
      if (!r.ok) throw new Error(j.error || "Something went wrong");
      const a = j as Analysis;
      setAnalysis(a);
      setDropped(Object.fromEntries(a.cuts.map((c) => [c.id, true])));
      setWallWord(a.wallWords[0] || "");
      setHook(planRef.current?.hook || a.hooks[0] || "");
      setScreen("cut");
    } catch (e: any) {
      if (e.message === "__401__") {
        setNeedCode(true);
        setScreen("home");
        return;
      }
      setError(/pattern|Load failed|network/i.test(e.message || "") ? "I could not reach the server. Check your signal and try again." : e.message || "Something went wrong");
      setScreen("home");
    }
  }

  const keptSeconds = useMemo(() => {
    if (!analysis) return 0;
    const removed = analysis.cuts.filter((c) => dropped[c.id]).reduce((n, c) => n + (c.end - c.start), 0);
    return Math.max(0, analysis.duration - removed);
  }, [analysis, dropped]);

  async function makeIt(smartMode = false) {
    if (!uploadId || !analysis) return;
    setError("");
    setWorking("Making your reel. This can take a minute or two");
    setScreen("working");
    try {
      const fd = new FormData();
      fd.append("uploadId", uploadId);
      fd.append("cuts", JSON.stringify(analysis.cuts.filter((c) => dropped[c.id]).map((c) => ({ start: c.start, end: c.end }))));
      fd.append("words", JSON.stringify(analysis.words));
      fd.append("capStyle", String(capStyle));
      fd.append("capPos", String(capPos));
      fd.append("capSize", String(capSize));
      fd.append("sparkle", sparkle);
      fd.append("accent", accent);
      fd.append("look", String(look === 0 ? -1 : look - 1));
      fd.append("filter", String(filter));
      fd.append("wallWord", wallWord);
      fd.append("hook", hook);
      fd.append("replyWord", replyWord);
      fd.append("effects", JSON.stringify({ ...effects, emoji }));
      if (cutout) fd.append("cutout", "1");
      if (smartMode) {
        fd.append("smart", "1");
        const sp = analysis.smart || { emphasis: [], cards: [] };
        fd.append("smartPlan", JSON.stringify({ ...sp, cards: sp.cards.filter((c: any) => cardKinds[c.type]) }));
      }
      const r = await fetch(`${API}/render`, { method: "POST", headers: authHeaders(), body: fd });
      const first = await readJson(r);
      if (!r.ok) throw new Error(first.error || "Could not make the reel");
      const jobId = first.jobId as string;
      let waited = 0;
      for (;;) {
        await new Promise((res) => setTimeout(res, 2500));
        waited += 2.5;
        const st = await fetch(`${API}/render/${jobId}/status`, { headers: authHeaders() }).catch(() => null);
        if (!st) {
          if (waited > 900) throw new Error("I lost the connection while making your reel. Try again.");
          continue; // a blip in signal: keep checking
        }
        const sj = await readJson(st);
        if (!st.ok) throw new Error(sj.error || "Could not make the reel");
        if (sj.status === "error") throw new Error(sj.error || "Could not make the reel");
        if (sj.status === "done") break;
        setWorking(`Making your reel. ${Math.round(waited)} seconds so far`);
        if (waited > 1200) throw new Error("That is taking too long. Try a shorter video.");
      }
      const fr = await fetch(`${API}/render/${jobId}/file`, { headers: authHeaders() });
      if (!fr.ok) {
        const fj = await readJson(fr).catch((e) => ({ error: e.message }));
        throw new Error(fj.error || "Could not get the reel");
      }
      const blob = await fr.blob();
      if (resultUrl) URL.revokeObjectURL(resultUrl);
      setResultUrl(URL.createObjectURL(blob));
      setLastJob(jobId);
      setPlanSaved(false);
      setScreen("done");
    } catch (e: any) {
      setError(e.message || "Could not make the reel");
      setScreen("caps");
    }
  }

  useEffect(() => {
    const planId = Number(new URLSearchParams(window.location.search).get("plan"));
    if (!Number.isInteger(planId) || planId < 1) return;
    (async () => {
      setWorking("Opening your client's video");
      setScreen("working");
      try {
        const pr = await fetch(`${BASE}/api/reel-plans/${planId}`, { headers: authHeaders() });
        if (pr.status === 401) { setNeedCode(true); setScreen("home"); return; }
        const p = (await readJson(pr)) as PlanLink;
        if (!pr.ok) throw new Error((p as any).error || "Could not open that plan");
        planRef.current = p;
        setPlanLink(p);
        const isSms = /social media sister/i.test(p.clientName);
        setBrand(isSms ? "sms" : "clinic");
        setArea(p.area || "");
        setBusinessName(isSms ? "" : p.clientName);
        setReplyWord((p.commentWord || "").toUpperCase());
        setCaption([p.caption, (p.hashtags || []).join(" ")].filter(Boolean).join("\n\n"));
        setScript((p.beats || []).map((b) => b.say).join("\n"));
        if (!p.rawVideoUrl) {
          setError("That client has not uploaded a video yet.");
          setScreen("home");
          return;
        }
        const vr = await fetch(p.rawVideoUrl);
        if (!vr.ok) throw new Error("Could not load their video");
        const blob = await vr.blob();
        const ext = p.rawVideoUrl.split(".").pop() || "mp4";
        await analyse(new File([blob], `client-reel.${ext}`, { type: blob.type || "video/mp4" }));
      } catch (e: any) {
        setError(e.message || "Could not open that plan");
        setScreen("home");
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function saveToPlan() {
    if (!planLink || !lastJob) return;
    setPlanSaving(true);
    setError("");
    try {
      const r = await fetch(`${API}/render/${lastJob}/save-to-plan`, { method: "POST", headers: authHeaders(true), body: JSON.stringify({ planId: planLink.id }) });
      const j = await readJson(r);
      if (!r.ok) throw new Error(j.error || "Could not save that to the plan");
      setPlanSaved(true);
    } catch (e: any) {
      setError(e.message || "Could not save that to the plan");
    } finally {
      setPlanSaving(false);
    }
  }

  async function writeCaption() {
    if (!analysis) return;
    setError("");
    setCapBusy(true);
    try {
      const transcript = analysis.words.map((w) => w.word.trim()).join(" ");
      const r = await fetch(`${API}/caption`, {
        method: "POST",
        headers: authHeaders(true),
        body: JSON.stringify({ transcript, brand, area, replyWord, businessName }),
      });
      const j = await readJson(r);
      if (!r.ok) throw new Error(j.error || "Could not write the caption");
      setCaption(j.full);
    } catch (e: any) {
      setError(e.message || "Could not write the caption");
    } finally {
      setCapBusy(false);
    }
  }

  async function share() {
    try {
      const blob = await (await fetch(resultUrl)).blob();
      const f = new File([blob], "reel.mp4", { type: "video/mp4" });
      const nav = navigator as any;
      if (nav.canShare?.({ files: [f] })) await nav.share({ files: [f], text: caption || undefined });
    } catch {
      /* cancelled */
    }
  }

  function reset() {
    stopCamera();
    setScreen("home");
    setFile(null);
    setAnalysis(null);
    setCaption("");
    setError("");
    if (resultUrl) URL.revokeObjectURL(resultUrl);
    setResultUrl("");
  }

  const footer = (
    <>
      <img className="logo" src={`${BASE}/row-vv-logo.png`} alt="Very Vanessa Media Group Ltd" />
      <div className="foot">© 2026 Very Vanessa Media Group Ltd. All rights reserved.</div>
    </>
  );
  const errBox = error ? <div className="err" role="alert">{error}</div> : null;
  const chip = (label: string, on: boolean, onClick: () => void) => (
    <button key={label} className={`chip${on ? " on" : ""}`} onClick={onClick}>{label}</button>
  );

  return (
    <div className="row">
      <style>{CSS}</style>

      {screen === "home" && (
        <>
          <div>
            <div style={{ fontSize: 26, fontWeight: 700, letterSpacing: 3 }}>REELS ON WHEELS</div>
            <h1>The take-with-you reel editor</h1>
          </div>
          {errBox}
          {needCode && (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <div className="mute">Type your access code once and it stays on this phone.</div>
              <input type="password" placeholder="Access code" value={code} onChange={(e) => setCode(e.target.value)} />
              <button
                className="big black"
                onClick={() => {
                  try { localStorage.setItem(PW_KEY, code.trim()); } catch { /* private mode */ }
                  setNeedCode(false);
                  if (file) analyse(file);
                }}
              >
                Save code
              </button>
            </div>
          )}
          <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", minHeight: 240 }}>
            <label
              style={{ width: 210, height: 210, borderRadius: 105, background: "#FF2E93", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 10, fontSize: 20, fontWeight: 700, cursor: "pointer" }}
            >
              <svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="#111" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
              Upload a video
              <input type="file" accept="video/*" style={{ display: "none" }} onChange={(e) => e.target.files?.[0] && analyse(e.target.files[0])} />
            </label>
          </div>
          <button className="big line" onClick={openCamera}>Or film it here</button>
          {footer}
        </>
      )}

      {screen === "film" && (
        <>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <button className="chip" onClick={() => { stopCamera(); setScreen("home"); }}>Back</button>
            <div style={{ fontSize: 18, fontWeight: 700 }}>{fmt(secs)}</div>
            <button className={`chip${showScript ? " on" : ""}`} onClick={() => setShowScript(!showScript)}>Teleprompter</button>
          </div>
          {camError && <div className="err">{camError}</div>}
          {showScript && !recording && !take && (
            <textarea style={{ minHeight: 90 }} placeholder="Paste or type your script here" value={script} onChange={(e) => setScript(e.target.value)} />
          )}
          {showScript && !take && (
            <div className="pbar">
              <span>Speed</span>
              <input type="range" min={10} max={120} value={pSpeed} onChange={(e) => setPSpeed(Number(e.target.value))} />
              <span>Size</span>
              <input type="range" min={18} max={44} value={pSize} onChange={(e) => setPSize(Number(e.target.value))} />
              <button className={`chip${pMirror ? " on" : ""}`} onClick={() => setPMirror(!pMirror)}>Mirror</button>
            </div>
          )}
          {showScript && script && recording && <div className="mute" style={{ fontSize: 12 }}>{pPaused ? "Paused. Tap the words to carry on." : "Tap the words to pause."}</div>}
          {!take ? (
            <div className="cam">
              <video ref={camRef} muted playsInline />
              {showScript && script && (
                <div
                  ref={promptRef}
                  className="prompt"
                  onClick={() => recording && setPPaused(!pPaused)}
                  style={{ fontSize: pSize, transform: pMirror ? "scaleX(-1)" : undefined }}
                >
                  {script}
                </div>
              )}
            </div>
          ) : (
            <video src={URL.createObjectURL(take)} controls playsInline />
          )}
          {!take ? (
            <button className="rec" aria-label={recording ? "Stop" : "Record"} onClick={recording ? stopRec : startRec}>
              <i style={{ width: recording ? 30 : 60, height: recording ? 30 : 60, borderRadius: recording ? 6 : 30 }} />
            </button>
          ) : (
            <>
              <button className="big black" onClick={() => { stopCamera(); analyse(take); }}>Use this take</button>
              <button className="big line" onClick={() => { setTake(null); openCamera(); }}>Film it again</button>
            </>
          )}
          {footer}
        </>
      )}

      {screen === "working" && (
        <div style={{ margin: "auto", textAlign: "center" }}>
          <div className="spin" />
          <h1 style={{ fontSize: 22 }}>{working}</h1>
          <div className="mute">Keep this page open.</div>
        </div>
      )}

      {screen === "cut" && analysis && (
        <>
          <div>
            <div className="step">STEP 1 OF 5</div>
            <h1>Here is what I'd cut</h1>
            <div className="mute">Tap Drop or Keep on anything you want different. The reel will be about {fmt(keptSeconds)}.</div>
          </div>
          {errBox}
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {analysis.cuts.length === 0 && <div className="mute">Nothing to cut. Clean talking, well done.</div>}
            {analysis.cuts.map((c) => (
              <div className="cutrow" key={c.id}>
                <div className="t"><b>{c.label}</b><span>{(c.end - c.start).toFixed(1)}s</span></div>
                <button
                  className="tog"
                  style={{ background: dropped[c.id] ? "#111" : "#fff", color: dropped[c.id] ? "#fff" : "#111" }}
                  onClick={() => setDropped({ ...dropped, [c.id]: !dropped[c.id] })}
                >
                  {dropped[c.id] ? "Drop" : "Keep"}
                </button>
              </div>
            ))}
          </div>
          <div className="lbl">ON SCREEN GRAPHICS</div>
          <div className="chips">
            {chip("Headline", !!cardKinds.headline, () => setCardKinds({ ...cardKinds, headline: !cardKinds.headline }))}
            {chip("Tick list", !!cardKinds.checklist, () => setCardKinds({ ...cardKinds, checklist: !cardKinds.checklist }))}
            {chip("Question box", !!cardKinds.question, () => setCardKinds({ ...cardKinds, question: !cardKinds.question }))}
          </div>
          <button className="big pink" onClick={() => makeIt(true)}>Smart edit it for me</button>
          <div className="mute" style={{ fontSize: 12, textAlign: "center" }}>
            Key words in colour, headline cards and tick lists when you say them, zoom ins and sound effects.
            {analysis.smart ? ` Found ${analysis.smart.cards.length} cards and ${analysis.smart.emphasis.length} key words.` : ""}
          </div>
          <button className="big line" onClick={() => setScreen("look")}>Or pick the looks myself</button>
          {footer}
        </>
      )}

      {screen === "look" && analysis && (
        <>
          <div>
            <div className="step">STEP 2 OF 5</div>
            <h1>Pick your look</h1>
            <div className="mute">Swipe sideways and tap one. Your word and colour show on the card.</div>
          </div>
          <div className="snap">
            {LOOKS.map((l, i) => {
              const bg = l.bg === "accent" ? accent : l.bg;
              const ink = l.ink === "accent" ? accent : l.ink;
              return (
                <button key={l.name} className={`look${look === i ? " on" : ""}`} onClick={() => setLook(i)}>
                  <div className="lookbox" style={{ background: bg }}>
                    {l.wall && <div style={{ position: "absolute", inset: 0, color: ink, opacity: 0.55, fontSize: 22, fontWeight: 700, lineHeight: 1.05, overflow: "hidden", wordBreak: "break-all" }}>{Array(40).fill(wallWord || "HELLO").join(" ").toUpperCase()}</div>}
                    {l.big && <div style={{ position: "absolute", top: 6, left: 8, color: ink, fontSize: 30, fontWeight: 700 }}>{(wallWord || "HELLO").toUpperCase()}</div>}
                    {l.dark && <div style={{ position: "absolute", inset: 0, background: "radial-gradient(circle, #6b4aa5 0%, #050505 75%)" }} />}
                    <div style={{ position: "absolute", left: l.inset ? 22 : 0, right: l.inset ? 22 : 0, top: l.inset ? 22 : 0, bottom: l.inset ? (l.band ? 62 : 22) : 0, background: l.dark ? "transparent" : "#5b3d8c", borderRadius: 6, border: l.frame ? "8px solid #fff" : undefined }} />
                    {l.band && <div style={{ position: "absolute", left: 0, right: 0, bottom: 14, height: 34, background: "#fff", color: "#C4122F", fontSize: 14, fontWeight: 700, textAlign: "left", padding: "7px 8px" }}>BREAKING</div>}
                  </div>
                  {l.name}
                </button>
              );
            })}
          </div>
          <div className="lbl">BACKGROUND</div>
          <div className="chips">{chip("Cut me out of the background", cutout, () => setCutout(!cutout))}</div>
          <div className="mute">Puts you in front of the word wall. It works on the wall, colour and magazine looks, and leaves framed looks as they are.</div>
          <div className="lbl">COLOUR</div>
          <div className="chips">{ACCENTS.map((a) => chip(a.label, a.hex === accent, () => setAccent(a.hex)))}</div>
          <div className="lbl">FILTER</div>
          <div className="scroll">{FILTERS.map((n, i) => chip(n, i === filter, () => setFilter(i)))}</div>
          {filter === 1 || filter === 3 ? (
            <div className="mute">Smoothing is fine for talking and tips. On treatment result videos it can break advertising rules, so leave it off there.</div>
          ) : null}
          <div style={{ display: "flex", gap: 10 }}>
            <button className="big line" onClick={() => setScreen("cut")}>Back</button>
            <button className="big black" onClick={() => setScreen("words")}>Next</button>
          </div>
          {footer}
        </>
      )}

      {screen === "words" && analysis && (
        <>
          <div>
            <div className="step">STEP 3 OF 5</div>
            <h1>Your words</h1>
            <div className="mute">I pulled these from what you said. Tap one, or type your own.</div>
          </div>
          <div className="lbl">WORD ON THE WALL</div>
          <div className="chips">{analysis.wallWords.map((w) => chip(w, w === wallWord, () => setWallWord(w)))}</div>
          <input type="text" placeholder="Or type your own word" value={wallWord} maxLength={14} onChange={(e) => setWallWord(e.target.value.toUpperCase())} />
          <div className="lbl">HOOK AT THE START</div>
          <div className="chips">{analysis.hooks.map((h) => chip(h.length > 28 ? h.slice(0, 28) + "..." : h, h === hook, () => setHook(h)))}</div>
          <input type="text" placeholder="Or type your own hook (leave empty for none)" value={hook} maxLength={60} onChange={(e) => setHook(e.target.value.toUpperCase())} />
          <div className="lbl">REPLY WORD FOR THE END CARD</div>
          <input type="text" placeholder="For example GLOW" value={replyWord} maxLength={20} onChange={(e) => setReplyWord(e.target.value.toUpperCase())} />
          <div style={{ display: "flex", gap: 10 }}>
            <button className="big line" onClick={() => setScreen("look")}>Back</button>
            <button className="big black" onClick={() => setScreen("caps")}>Next</button>
          </div>
          {footer}
        </>
      )}

      {screen === "caps" && analysis && (
        <>
          <div>
            <div className="step">STEP 4 OF 5</div>
            <h1>Captions and extras</h1>
          </div>
          {errBox}
          <div className="preview" style={{ justifyContent: ["flex-start", "center", "flex-end"][capPos] }}>
            <div style={{ ...capPreviewStyle(capStyle, accent), fontSize: [18, 24, 30][capSize] }}>
              ask a <span style={{ color: [0, 3, 4].includes(capStyle) ? accent : undefined }}>skin</span> specialist
            </div>
          </div>
          <div className="lbl">CAPTION STYLE</div>
          <div className="scroll">{CAP_STYLES.map((n, i) => chip(n, i === capStyle, () => setCapStyle(i)))}</div>
          <div className="lbl">POSITION</div>
          <div className="chips">{POS.map((n, i) => chip(n, i === capPos, () => setCapPos(i)))}</div>
          <div className="lbl">SIZE</div>
          <div className="chips">{SIZES.map((n, i) => chip(n, i === capSize, () => setCapSize(i)))}</div>
          <div className="lbl">HIGHLIGHT COLOUR</div>
          <div className="chips">{ACCENTS.map((a) => chip(a.label, a.hex === accent, () => setAccent(a.hex)))}</div>
          <div className="lbl">SPARKLE OVER THE VIDEO</div>
          <div className="chips">{SPARKLES.map((s) => chip(s.label, s.id === sparkle, () => setSparkle(s.id)))}</div>
          <div className="lbl">EXTRAS</div>
          <div className="chips">{EFFECTS.map((e) => chip(e.label, !!effects[e.id], () => setEffects({ ...effects, [e.id]: !effects[e.id] })))}</div>
          <div className="lbl">BOUNCING STICKERS (PICK UP TO 4)</div>
          <div className="chips">{EMOJIS.map((e) => chip(e.label, emoji.includes(e.code), () => setEmoji(emoji.includes(e.code) ? emoji.filter((c) => c !== e.code) : emoji.length < 4 ? [...emoji, e.code] : emoji)))}</div>
          <div style={{ display: "flex", gap: 10 }}>
            <button className="big line" onClick={() => setScreen("words")}>Back</button>
            <button className="big pink" onClick={() => makeIt()}>Make it</button>
          </div>
          {footer}
        </>
      )}

      {screen === "done" && (
        <>
          <div>
            <div className="step">STEP 5 OF 5</div>
            <h1>Your reel is ready</h1>
          </div>
          <video src={resultUrl} controls playsInline />
          <a className="big pink" style={{ display: "flex", alignItems: "center", justifyContent: "center", textDecoration: "none" }} href={resultUrl} download="reel.mp4">Save to your phone</a>
          <button className="big line" onClick={share}>Share</button>
          {planLink && (
            <div style={{ borderTop: "2px solid #111", paddingTop: 16, display: "flex", flexDirection: "column", gap: 10 }}>
              <div className="lbl">FOR {planLink.clientName.toUpperCase()}</div>
              {planSaved ? (
                <a className="big black" style={{ display: "flex", alignItems: "center", justifyContent: "center", textDecoration: "none" }} href={`${BASE}/reel-review`}>Saved. Back to Reel Review</a>
              ) : (
                <button className="big black" onClick={saveToPlan} disabled={planSaving}>{planSaving ? "Saving" : "Save to their reel plan"}</button>
              )}
              {errBox}
            </div>
          )}

          <div style={{ borderTop: "2px solid #111", paddingTop: 16, display: "flex", flexDirection: "column", gap: 10 }}>
            <h1 style={{ fontSize: 24 }}>Caption writer</h1>
            <div className="chips">
              {chip("Social Media Sister", brand === "sms", () => setBrand("sms"))}
              {chip("A clinic", brand === "clinic", () => setBrand("clinic"))}
            </div>
            {brand === "clinic" && (
              <>
                <div className="lbl">YOUR AREA (FOR THE HASHTAGS)</div>
                <input type="text" placeholder="For example Leeds" value={area} onChange={(e) => setArea(e.target.value)} />
                <div className="lbl">CLINIC NAME (OPTIONAL)</div>
                <input type="text" placeholder="Clinic name" value={businessName} onChange={(e) => setBusinessName(e.target.value)} />
              </>
            )}
            <div className="lbl">REPLY WORD</div>
            <input type="text" placeholder="For example GLOW" value={replyWord} onChange={(e) => setReplyWord(e.target.value.toUpperCase())} />
            {errBox}
            <button className="big black" onClick={writeCaption} disabled={capBusy}>{capBusy ? "Writing" : caption ? "Write it again" : "Write my caption"}</button>
            {caption && (
              <>
                <textarea value={caption} onChange={(e) => setCaption(e.target.value)} />
                <button
                  className="big line"
                  onClick={async () => {
                    try { await navigator.clipboard.writeText(caption); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { /* blocked */ }
                  }}
                >
                  {copied ? "Copied" : "Copy caption"}
                </button>
              </>
            )}
          </div>
          <button className="chip" style={{ alignSelf: "center", border: 0, textDecoration: "underline" }} onClick={reset}>Edit another video</button>
          {footer}
        </>
      )}
    </div>
  );
}
