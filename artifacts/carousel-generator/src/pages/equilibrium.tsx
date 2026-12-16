import { withAboutTab } from "@/lib/with-about-tab";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "wouter";
import { ArrowLeft, Copy, Download, ImagePlus, Loader2, Flower2 } from "lucide-react";
import { toast } from "sonner";
import JSZip from "jszip";
import { saveAs } from "file-saver";
import { SUITE_FONTS, fontById, injectSuiteFontCss } from "@/lib/suite-fonts";
import { EQ_POSTS, type EqPost } from "@/lib/equilibrium-content";
import { useStore } from "./trp-kit";

// Equilibrium Aesthetics, Worcester. 21 posts from 14 Dec to 14 Feb in the clinic's purple and metallic gold.
// Every carousel is 7 slides on one full bleed photo, with the words in a gradient, a floating box or a column.
const W = 1080;
const H = 1350;
const CLINIC = "Equilibrium Aesthetics";

type Layout = "gradient" | "box" | "column" | "mix";
type Brand = { head: string; body: string; page: string; text: string; layout: Layout };
const DEFAULT_BRAND: Brand = { head: "just-sans-light", body: "just-sans-regular", page: "#6d4772", text: "#ffffff", layout: "mix" };
const LAYOUTS: { id: Layout; label: string }[] = [
  { id: "gradient", label: "Gradient" },
  { id: "box", label: "Floating box" },
  { id: "column", label: "Column" },
  { id: "mix", label: "Mix of all three" },
];
type Lay = "gradient" | "box" | "column";
const GOLD_STOPS: [number, string][] = [[0, "#8f7632"], [0.35, "#e8d28a"], [0.6, "#b39a45"], [1, "#d9c274"]];
const FADE = [0, 0.1, 0.2, 0.3, 0.42, 0.55, 0.85]; // the same photo, a little more faded on each slide, the call to action last

const rgba = (hex: string, a: number) => { const n = parseInt(hex.slice(1), 16); return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`; };
const layoutFor = (b: Brand, i: number): Lay => (b.layout !== "mix" ? b.layout : (["gradient", "box", "column"] as Lay[])[i % 3]);

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const t = line ? `${line} ${w}` : w;
    if (ctx.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t;
  }
  if (line) lines.push(line);
  return lines;
}
function measure(ctx: CanvasRenderingContext2D, text: string, family: string, w: number, maxH: number, max: number, min: number, lh: number) {
  let size = max;
  let lines: string[] = [];
  for (; size >= min; size -= 2) {
    ctx.font = `${size}px "${family}", sans-serif`;
    lines = wrapLines(ctx, text, w);
    if (lines.length * size * lh <= maxH) break;
  }
  return { size, lines, total: lines.length * size * lh };
}
function drawLines(ctx: CanvasRenderingContext2D, m: ReturnType<typeof measure>, family: string, x: number, top: number, colour: string, lh: number) {
  ctx.font = `${m.size}px "${family}", sans-serif`;
  ctx.fillStyle = colour;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  let y = top + m.size * 0.9;
  for (const l of m.lines) { ctx.fillText(l, x, y); y += m.size * lh; }
}
function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function goldGradient(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [o, c] of GOLD_STOPS) g.addColorStop(o, c);
  return g;
}

const photoCache = new Map<string, Promise<HTMLImageElement | null>>();
function loadPhoto(url: string): Promise<HTMLImageElement | null> {
  if (!url) return Promise.resolve(null);
  let p = photoCache.get(url);
  if (!p) {
    p = new Promise((res) => { const im = new Image(); im.crossOrigin = "anonymous"; im.onload = () => res(im); im.onerror = () => res(null); im.src = url; });
    photoCache.set(url, p);
  }
  return p;
}
function drawCover(ctx: CanvasRenderingContext2D, im: HTMLImageElement) {
  const k = Math.max(W / im.naturalWidth, H / im.naturalHeight);
  const w = im.naturalWidth * k;
  const h = im.naturalHeight * k;
  ctx.drawImage(im, (W - w) / 2, (H - h) / 2, w, h);
}

async function drawSlide(canvas: HTMLCanvasElement, post: EqPost, index: number, kind: number, b: Brand, width: number, photo: HTMLImageElement | null) {
  const hf = fontById(b.head).family;
  const bf = fontById(b.body).family;
  try { await Promise.all([document.fonts.load(`60px "${hf}"`), document.fonts.load(`40px "${bf}"`)]); } catch { /* fonts fall back */ }
  const k = width / W;
  canvas.width = Math.round(W * k);
  canvas.height = Math.round(H * k);
  const ctx = canvas.getContext("2d")!;
  ctx.setTransform(k, 0, 0, k, 0, 0);
  ctx.fillStyle = b.page;
  ctx.fillRect(0, 0, W, H);
  if (photo) {
    drawCover(ctx, photo);
    if (FADE[kind] > 0) { ctx.fillStyle = rgba(b.page, FADE[kind]); ctx.fillRect(0, 0, W, H); }
  }
  const lay = layoutFor(b, index);
  const hook = kind === 0 || post.kind === "single";
  const cta = post.kind === "carousel" && kind === 6;
  const text = post.slides[kind] ?? post.slides[0];
  const family = hook || cta ? hf : bf;
  const [max, min, lh] = hook ? [100, 54, 1.15] : cta ? [84, 50, 1.2] : [52, 30, 1.42];
  const name = (x: number, y: number) => { ctx.font = `28px "${bf}", sans-serif`; ctx.textAlign = "left"; ctx.fillStyle = goldGradient(ctx, x, y, x + 520, y); ctx.fillText(CLINIC.toUpperCase().split("").join(" "), x, y); };

  if (lay === "gradient") {
    const m = measure(ctx, text, family, W - 180, 700, max, min, lh);
    const grad = ctx.createLinearGradient(0, H * 0.28, 0, H * 0.8);
    grad.addColorStop(0, rgba(b.page, 0));
    grad.addColorStop(1, rgba(b.page, 0.97));
    ctx.fillStyle = grad;
    ctx.fillRect(0, H * 0.28, W, H * 0.72);
    ctx.fillStyle = goldGradient(ctx, 90, 0, 330, 0);
    ctx.fillRect(90, H - 150 - m.total - 36, 240, 4); // metallic gold line above the words
    drawLines(ctx, m, family, 90, H - 150 - m.total, b.text, lh);
    name(90, H - 90);
  } else if (lay === "box") {
    const m = measure(ctx, text, family, W - 300, 640, max, min, lh);
    const bh = m.total + 220;
    const by = (H - bh) / 2;
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.3)"; ctx.shadowBlur = 40; ctx.shadowOffsetY = 12;
    ctx.fillStyle = rgba(b.page, 0.94);
    roundRect(ctx, 90, by, W - 180, bh, 28);
    ctx.fill();
    ctx.restore();
    ctx.lineWidth = 5; ctx.strokeStyle = goldGradient(ctx, 90, by, W - 90, by + bh);
    roundRect(ctx, 90, by, W - 180, bh, 28);
    ctx.stroke();
    drawLines(ctx, m, family, 150, by + 100, b.text, lh);
    name(150, by + bh - 48);
  } else {
    const pw = Math.round(W * 0.6);
    ctx.fillStyle = rgba(b.page, 0.96);
    ctx.fillRect(0, 0, pw, H);
    ctx.fillStyle = goldGradient(ctx, pw, 0, pw, H);
    ctx.fillRect(pw - 6, 0, 6, H); // metallic gold edge on the column
    const m = measure(ctx, text, family, pw - 150, 860, Math.min(max, 92), min, lh);
    drawLines(ctx, m, family, 80, (H - m.total) / 2, b.text, lh);
    name(80, H - 90);
  }
}

function Thumb({ post, index, brand, photoUrl, kind = 0, width = 360 }: { post: EqPost; index: number; brand: Brand; photoUrl: string; kind?: number; width?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const run = useRef(0);
  useEffect(() => {
    if (!ref.current) return;
    const mine = ++run.current;
    const t = window.setTimeout(async () => {
      const im = await loadPhoto(photoUrl);
      if (ref.current && mine === run.current) await drawSlide(ref.current, post, index, kind, brand, width, im);
    }, 120);
    return () => window.clearTimeout(t);
  }, [post, index, brand, kind, photoUrl, width]);
  return <canvas ref={ref} className="w-full h-auto rounded-md border border-border/40" style={{ aspectRatio: `${W} / ${H}` }} />;
}

const pretty = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
const inputCls = "rounded-md border border-border/50 bg-background px-3 py-2 text-sm w-full";
const THEMES = ["All", "Christmas", "New Year", "Treatment", "Valentine's"];

function Equilibrium() {
  const store = useStore<Partial<Brand>>("equilibrium-brand", {});
  const brand: Brand = useMemo(() => ({ ...DEFAULT_BRAND, ...store.value }), [store.value]);
  const setBrand = (patch: Partial<Brand>) => store.set({ ...store.value, ...patch });
  const [theme, setTheme] = useState("All");
  const [ticked, setTicked] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [photos, setPhotos] = useState<string[]>([]); // kept for this visit only
  const [shift, setShift] = useState<Record<string, number>>({});

  useEffect(() => { injectSuiteFontCss(); }, []);

  const posts = useMemo(() => EQ_POSTS.map((p, i) => ({ p, i })).filter(({ p }) => theme === "All" || p.theme === theme), [theme]);
  const photoFor = (i: number, id: string) => (photos.length === 0 ? "" : photos[(((i + (shift[id] ?? 0)) % photos.length) + photos.length) % photos.length]);
  const toggle = (id: string) => setTicked((t) => (t.includes(id) ? t.filter((x) => x !== id) : [...t, id]));
  const addPhotos = (files: FileList | null) => {
    if (!files) return;
    setPhotos((cur) => [...cur, ...Array.from(files).map((f) => URL.createObjectURL(f))]);
  };

  async function download() {
    const chosen = EQ_POSTS.map((p, i) => ({ p, i })).filter(({ p }) => ticked.includes(p.id));
    if (chosen.length === 0) { toast.error("Tick the posts you want first"); return; }
    setBusy(true);
    const id = toast.loading("Making your carousels");
    try {
      const zip = new JSZip();
      for (const [n, { p, i }] of chosen.entries()) {
        toast.loading(`Post ${n + 1} of ${chosen.length}`, { id });
        const im = await loadPhoto(photoFor(i, p.id));
        const d = new Date(`${p.date}T12:00:00`);
        const folder = zip.folder(`${p.date} ${p.treatment.replace(/[^A-Za-z0-9 ]+/g, "")}`)!;
        const count = p.kind === "single" ? 1 : 7;
        for (let k = 0; k < count; k++) {
          const c = document.createElement("canvas");
          await drawSlide(c, p, i, k, brand, W, im);
          const blob: Blob | null = await new Promise((res) => { try { c.toBlob(res, "image/png"); } catch { res(null); } });
          if (!blob) throw new Error("A photo would not export. Try a different photo.");
          folder.file(`slide-${k + 1}.png`, blob);
        }
        folder.file("caption.txt", `Post on ${d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}\n\n${p.caption}\n`);
      }
      saveAs(await zip.generateAsync({ type: "blob" }), "equilibrium-bundle.zip");
      toast.success(`${chosen.length} post${chosen.length === 1 ? "" : "s"} downloaded`, { id });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not make the download", { id });
    } finally { setBusy(false); }
  }

  const shown = posts.map((x) => x.p);
  const allShown = shown.length > 0 && shown.every((p) => ticked.includes(p.id));

  return (
    <div className="min-h-[100dvh] w-full bg-background text-foreground">
      <header className="border-b border-border/30 py-4 px-6 flex items-center gap-3">
        <Link href="/hub" className="text-muted-foreground hover:text-foreground"><ArrowLeft className="w-5 h-5" /></Link>
        <Flower2 className="w-5 h-5" style={{ color: "#b39a45" }} />
        <h1 className="text-lg font-semibold">Equilibrium</h1>
        <span className="text-sm text-muted-foreground hidden sm:inline">Equilibrium Aesthetics, Worcester. 14 Dec to 14 Feb: Christmas, New Year, treatments and Valentine's</span>
      </header>

      <main className="max-w-7xl mx-auto p-6 space-y-6">
        <section className="rounded-xl border border-border/40 p-4 space-y-4">
          <div className="grid gap-4 md:grid-cols-4">
            <label className="text-xs uppercase tracking-widest space-y-1 block">Headline font
              <select className={inputCls} value={brand.head} onChange={(e) => setBrand({ head: e.target.value })}>
                {SUITE_FONTS.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
              </select>
            </label>
            <label className="text-xs uppercase tracking-widest space-y-1 block">Body font
              <select className={inputCls} value={brand.body} onChange={(e) => setBrand({ body: e.target.value })}>
                {SUITE_FONTS.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
              </select>
            </label>
            {([["page", "Purple"], ["text", "Writing colour"]] as const).map(([key, label]) => (
              <label key={key} className="text-xs uppercase tracking-widest space-y-1 block">{label}
                <div className="flex gap-2 items-center">
                  <input type="color" className="h-10 w-12 rounded border border-border/50 bg-background" value={brand[key]} onChange={(e) => setBrand({ [key]: e.target.value } as Partial<Brand>)} />
                  <input className={inputCls} value={brand[key]} onChange={(e) => { if (/^#[0-9a-f]{6}$/i.test(e.target.value)) setBrand({ [key]: e.target.value } as Partial<Brand>); }} />
                </div>
              </label>
            ))}
          </div>
          <div className="space-y-2">
            <div className="text-xs uppercase tracking-widest">Where the words go</div>
            <div className="flex flex-wrap gap-2">
              {LAYOUTS.map((l) => (
                <button key={l.id} onClick={() => setBrand({ layout: l.id })} className={`rounded-full px-4 py-1.5 text-sm border ${brand.layout === l.id ? "text-white border-transparent" : "border-border/50"}`} style={brand.layout === l.id ? { background: brand.page } : undefined}>{l.label}</button>
              ))}
            </div>
          </div>
          <div className="space-y-2">
            <label className="inline-flex items-center gap-2 rounded-full border border-border/60 px-4 py-2 text-sm cursor-pointer hover:border-foreground">
              <ImagePlus className="w-4 h-4" /> Add photos
              <input type="file" accept="image/*" multiple className="hidden" onChange={(e) => { addPhotos(e.target.files); e.target.value = ""; }} />
            </label>
            <p className="text-xs text-muted-foreground">{photos.length === 0 ? "No photos yet, so the posts show solid purple. Add Sharron's photos and they run across the posts in turn. Photos stay for this visit only, so add them again if you come back." : `${photos.length} photo${photos.length === 1 ? "" : "s"} added. Use Swap photo on any post to change it.`} Colours, fonts and layout are saved. {store.note}</p>
            {photos.length > 0 && (
              <div className="flex gap-2 overflow-x-auto pb-1">
                {photos.map((u) => (
                  <button key={u} title="Remove" onClick={() => setPhotos((cur) => cur.filter((y) => y !== u))} className="shrink-0 rounded-md overflow-hidden border border-border/50" style={{ width: 72, height: 90 }}>
                    <img src={u} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>
        </section>

        <section className="flex flex-wrap gap-2 items-center">
          {THEMES.map((t) => (
            <button key={t} onClick={() => setTheme(t)} className={`rounded-full px-4 py-1.5 text-sm border ${theme === t ? "text-white border-transparent" : "border-border/50"}`} style={theme === t ? { background: brand.page } : undefined}>{t}</button>
          ))}
          <span className="ml-auto" />
          <button className="text-sm underline" onClick={() => setTicked((t) => (allShown ? t.filter((id) => !shown.some((p) => p.id === id)) : Array.from(new Set([...t, ...shown.map((p) => p.id)]))))}>{allShown ? "Untick these" : `Tick all ${shown.length}`}</button>
          <button disabled={busy} onClick={download} className="inline-flex items-center gap-2 rounded-full text-white px-5 py-2 text-sm font-medium disabled:opacity-50" style={{ background: brand.page }}>
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />} Download ticked ({ticked.length})
          </button>
        </section>

        <section className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {posts.map(({ p, i }) => (
            <div key={p.id} className={`rounded-xl p-3 space-y-2 border ${ticked.includes(p.id) ? "border-2" : "border-border/40"}`} style={ticked.includes(p.id) ? { borderColor: "#b39a45" } : undefined}>
              <label className="block relative cursor-pointer">
                <Thumb post={p} index={i} brand={brand} photoUrl={photoFor(i, p.id)} />
                <input type="checkbox" className="absolute top-2 left-2 w-5 h-5" checked={ticked.includes(p.id)} onChange={() => toggle(p.id)} />
                <span className="absolute top-2 right-2 rounded-full bg-background/90 px-2.5 py-0.5 text-xs border border-border/50">{pretty(p.date)}</span>
              </label>
              <div className="text-xs font-medium">{p.treatment} <span className="text-muted-foreground font-normal">· {p.theme}</span></div>
              {p.kind === "single" ? (
                <div className="text-xs rounded-full bg-muted px-3 py-1 w-fit">Single image post</div>
              ) : (
                <div className="grid grid-cols-6 gap-1">
                  {[1, 2, 3, 4, 5, 6].map((kd) => <Thumb key={kd} post={p} index={i} brand={brand} photoUrl={photoFor(i, p.id)} kind={kd} width={160} />)}
                </div>
              )}
              <p className="text-xs text-muted-foreground line-clamp-3">{p.caption}</p>
              <div className="flex flex-wrap gap-3">
                <button className="inline-flex items-center gap-1 text-sm underline" onClick={() => { void navigator.clipboard.writeText(p.caption); toast.success("Caption copied"); }}><Copy className="w-3.5 h-3.5" /> Copy caption</button>
                {photos.length > 1 && <button className="text-sm underline text-muted-foreground" onClick={() => setShift({ ...shift, [p.id]: (shift[p.id] ?? 0) + 1 })}>Swap photo</button>}
              </div>
            </div>
          ))}
        </section>
      </main>

      <footer className="text-center text-xs text-muted-foreground py-8">© 2026 Very Vanessa Media Group Ltd. All rights reserved.</footer>
    </div>
  );
}

export default withAboutTab(Equilibrium, /equilibrium/i, "Equilibrium", { annual: true, start: "own" });
