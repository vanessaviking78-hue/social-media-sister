import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { recordReelVideoMp4 } from "@/lib/slide-utils";
import { loadFonts, loadImage } from "@/lib/trp-render";
import { getLogo, downloadBlob, type BankItem } from "@/lib/trp-hub";
import { BankPicker } from "./trp-month";

const BRAND = "#59c3bd";
const ACCENT = "#1e6f69";
const line = { border: "1.5px solid #bfe6e3" } as const;
const W = 1080;
const H = 1920;
const SECONDS = 8;
const HEAD = '"Italiana", "Marcellus", Georgia, serif';
const BODY = '"Poppins", sans-serif';

type Scene = { photo: HTMLImageElement | null; logo: HTMLImageElement | null; head: string; sub: string; box: "white" | "teal" | "dark" };

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxW: number) {
  const out: string[] = []; let cur = "";
  for (const w of text.split(/\s+/).filter(Boolean)) { const t = cur ? `${cur} ${w}` : w; if (ctx.measureText(t).width > maxW && cur) { out.push(cur); cur = w; } else cur = t; }
  if (cur) out.push(cur); return out;
}

// Draws one frame. Only the text box moves: it starts below the picture and rises slowly to the top.
function drawFrame(cv: HTMLCanvasElement, sc: Scene, progress: number) {
  const ctx = cv.getContext("2d")!;
  ctx.clearRect(0, 0, W, H);
  if (sc.photo) {
    const s = Math.max(W / sc.photo.width, H / sc.photo.height);
    const sw = W / s, sh = H / s;
    ctx.drawImage(sc.photo, (sc.photo.width - sw) / 2, (sc.photo.height - sh) / 2, sw, sh, 0, 0, W, H);
  } else { ctx.fillStyle = "#1e5f5b"; ctx.fillRect(0, 0, W, H); }
  if (sc.logo) { ctx.save(); ctx.beginPath(); ctx.arc(140, 1800, 46, 0, Math.PI * 2); ctx.clip(); ctx.drawImage(sc.logo, 94, 1754, 92, 92); ctx.restore(); }

  const bw = 880, pad = 56;
  let size = 120; let hl: string[] = [];
  for (; size >= 48; size -= 4) { ctx.font = `400 ${size}px ${HEAD}`; hl = wrapLines(ctx, sc.head, bw - pad * 2); if (hl.length * size * 1.06 <= 520) break; }
  ctx.font = `400 34px ${BODY}`;
  const sl = sc.sub ? wrapLines(ctx, sc.sub, bw - pad * 2) : [];
  const bh = pad + 30 + hl.length * size * 1.06 + (sl.length ? 30 + sl.length * 34 * 1.5 : 0) + pad;
  const startY = H + 30, endY = 170;
  const t = Math.min(1, progress / 0.85);
  const e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  const y = startY + (endY - startY) * (0.55 * t + 0.45 * e);
  const bx = (W - bw) / 2;

  const fill = sc.box === "white" ? "rgba(255,255,255,0.95)" : sc.box === "teal" ? "rgba(89,195,189,0.96)" : "rgba(11,31,32,0.9)";
  const ink = sc.box === "dark" ? "#ffffff" : "#0b1f20";
  ctx.save(); ctx.shadowColor = "rgba(0,0,0,0.3)"; ctx.shadowBlur = 40; ctx.shadowOffsetY = 14;
  ctx.fillStyle = fill; ctx.beginPath();
  const r = 28; ctx.moveTo(bx + r, y); ctx.arcTo(bx + bw, y, bx + bw, y + bh, r); ctx.arcTo(bx + bw, y + bh, bx, y + bh, r); ctx.arcTo(bx, y + bh, bx, y, r); ctx.arcTo(bx, y, bx + bw, y, r); ctx.closePath(); ctx.fill(); ctx.restore();
  ctx.fillStyle = sc.box === "teal" ? "#0b1f20" : BRAND; ctx.fillRect(bx + pad, y + pad - 6, 80, 4);
  ctx.fillStyle = ink; ctx.textAlign = "left"; ctx.textBaseline = "top"; ctx.font = `400 ${size}px ${HEAD}`;
  hl.forEach((ln, k) => ctx.fillText(ln, bx + pad, y + pad + 24 + k * size * 1.06));
  if (sl.length) { ctx.font = `400 34px ${BODY}`; sl.forEach((ln, k) => ctx.fillText(ln, bx + pad, y + pad + 24 + hl.length * size * 1.06 + 30 + k * 34 * 1.5)); }
}

export default function ReelMaker({ bank }: { bank: BankItem[] }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [head, setHead] = useState("Hiring in Leeds? Start with a conversation.");
  const [sub, setSub] = useState("Tailored Recruitment Partners, Morley");
  const [box, setBox] = useState<"white" | "teal" | "dark">("white");
  const [photoUrl, setPhotoUrl] = useState("");
  const [pick, setPick] = useState(false);
  const [busy, setBusy] = useState("");
  const scene = useRef<Scene>({ photo: null, logo: null, head, sub, box });
  const raf = useRef(0);

  const redraw = (p: number) => { if (ref.current) drawFrame(ref.current, scene.current, p); };

  useEffect(() => {
    let on = true;
    (async () => {
      await loadFonts();
      const [photo, logo] = await Promise.all([loadImage(photoUrl), getLogo()]);
      if (!on) return;
      scene.current = { photo, logo, head, sub, box };
      redraw(1);
    })();
    return () => { on = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [head, sub, box, photoUrl]);

  const play = () => {
    cancelAnimationFrame(raf.current);
    const t0 = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - t0) / (SECONDS * 1000));
      redraw(p);
      if (p < 1) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
  };

  const exportMp4 = async () => {
    if (!ref.current) return;
    try {
      setBusy("Making the reel");
      cancelAnimationFrame(raf.current);
      const blob = await recordReelVideoMp4(ref.current, SECONDS * 1000, 0, 1, (_i, p) => redraw(p), 30, (pct) => setBusy(`Making the reel ${Math.round(pct * 100)}%`));
      downloadBlob(blob, "tailored-reel.mp4");
      redraw(1);
      toast.success("Reel downloaded");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not make the reel. Use Chrome or Edge.");
    } finally { setBusy(""); }
  };

  const inp = "w-full rounded-lg px-3 py-2 bg-white text-sm";
  return (
    <div className="grid lg:grid-cols-[1fr_340px] gap-8">
      <div className="space-y-4">
        <div className="rounded-xl p-4 space-y-3 bg-white" style={line}>
          <label className="block text-xs uppercase tracking-widest">Headline (Italiana)
            <textarea className={`${inp} mt-1`} style={line} rows={2} value={head} onChange={(e) => setHead(e.target.value)} />
          </label>
          <label className="block text-xs uppercase tracking-widest">Subtitle (Poppins)
            <textarea className={`${inp} mt-1`} style={line} rows={2} value={sub} onChange={(e) => setSub(e.target.value)} />
          </label>
          <div className="flex flex-wrap items-center gap-2">
            {(["white", "teal", "dark"] as const).map((b) => (
              <button key={b} onClick={() => setBox(b)} className="rounded-full px-4 py-1.5 text-sm font-medium capitalize" style={box === b ? { background: BRAND, border: `1.5px solid ${BRAND}` } : { background: "#fff", ...line }}>{b} box</button>
            ))}
          </div>
          <div className="flex items-center gap-3">
            {photoUrl ? <img src={photoUrl} alt="" className="w-14 h-14 object-cover rounded-lg" style={line} /> : <div className="w-14 h-14 rounded-lg" style={{ ...line, background: "#f3fbfa" }} />}
            <button className="text-sm underline" style={{ color: ACCENT }} onClick={() => setPick(true)}>{photoUrl ? "Change photo" : "Choose photo from the bank"}</button>
            {photoUrl && <button className="text-sm underline text-black/60" onClick={() => setPhotoUrl("")}>Remove</button>}
          </div>
        </div>
        <p className="text-sm text-black/60">A silent 8 second reel at 1080 x 1920. Only the text box moves: it starts below the picture and rises slowly to the top, then rests. Preview it, then download the MP4. Chrome or Edge makes the MP4.</p>
      </div>
      <div className="space-y-3 lg:sticky lg:top-4 self-start">
        <canvas ref={ref} width={W} height={H} className="w-full h-auto rounded-xl" style={line} />
        <div className="flex gap-2">
          <button className="rounded-full px-6 py-2 text-sm font-medium bg-white" style={line} onClick={play}>Play preview</button>
          <button disabled={!!busy} className="rounded-full px-6 py-2 text-sm font-medium disabled:opacity-40" style={{ background: BRAND }} onClick={() => void exportMp4()}>{busy || "Download MP4"}</button>
        </div>
      </div>
      {pick && <BankPicker bank={bank} current={photoUrl} onClose={() => setPick(false)} onPick={setPhotoUrl} />}
    </div>
  );
}
