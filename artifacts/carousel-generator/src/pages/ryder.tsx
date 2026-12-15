import { drawCoverBox, type CoverBox } from "@/lib/cover-box";
import { BowControls } from "@/components/bow-controls";
import { drawBow, loadBowChoice, prepareBow, type ReadyBow } from "@/lib/bows";
import { drawColumn } from "@/lib/column-block";
import { StylePicker, styleForNumber, BLOCK_PCT, BLOCK_TEXT_H, FLAT_ALPHA } from "@/lib/post-style";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { withAboutTab } from "@/lib/with-about-tab";
import { Link } from "wouter";
import { Archive, ArrowLeft, CalendarCheck, CalendarClock, Download, ImagePlus, Loader2, Plus, Sparkles, Trash2 } from "lucide-react";
import { toast } from "sonner";
import JSZip from "jszip";
import { saveAs } from "file-saver";
import { Button } from "@/components/ui/button";
import ApprovedImagesPicker from "@/components/approved-images-picker";
import { loadGoogleFonts } from "@/lib/slide-utils";
import { usePresets } from "@/lib/use-presets";
import ClinicHookPicker from "@/components/clinic-hook-picker";
import { uploadPngs } from "@/lib/month-engine";
import { SUITE_FONTS, clientSlug, fontById, injectSuiteFontCss, drawTitle, layoutTitle, loadSuiteFont, readTitleStyle, titleHeight, type LoadedFont, type TitleStyle } from "@/lib/suite-fonts";
import { authHeaders } from "@/lib/use-approval";
import { RYDER_CLINIC, RYDER_GROUPS, RYDER_POST_TYPES, type RyderPostType } from "@/lib/ryder-posts";

// THE RYDER CLINIC, her own page. Photo first, a soft white wash over the bottom third.
// Template 1 is built. The other five will be added here as she brings them.

const BASE = (import.meta.env.BASE_URL || "/").replace(/\/$/, "");
const W = 1080;
const H = 1350;
const INK = "#1b1b1b";
const GREY = "#6a6a6a";
const LOOK_KEY = "ryder-look-v1";

// How the wash and the writing look. Wash is white or black with an opacity slider; writing is auto, black or white.
type WashColour = "white" | "black" | "brown" | "beige" | "gold" | "silver";
const WASHES: Record<WashColour, { rgb: string; bg: string; light: boolean }> = {
  white: { rgb: "255,255,255", bg: "#ffffff", light: false },
  black: { rgb: "13,13,13", bg: "#0d0d0d", light: true },
  brown: { rgb: "74,52,38", bg: "#4a3426", light: true },
  beige: { rgb: "232,220,200", bg: "#e8dcc8", light: false },
  gold: { rgb: "201,162,74", bg: "#c9a24a", light: false },
  silver: { rgb: "201,204,209", bg: "#c9ccd1", light: false },
};
type Look = { wash: WashColour; opacity: number; text: "auto" | "black" | "white"; titleSize: number; bodySize: number; logoSize: number; logoWhite: boolean; headline: "auto" | "silver"; block?: boolean; flat?: boolean; col?: boolean; box?: CoverBox };
const DEFAULT_LOOK: Look = { wash: "white", opacity: 100, text: "auto", titleSize: 100, bodySize: 100, logoSize: 100, logoWhite: false, headline: "auto" };

// "Doctor" always has a capital D, wherever it appears in the writing.
const fixDoctor = (t: string) => (t || "").replace(/\bdoctors?\b/gi, (m) => "D" + m.slice(1).toLowerCase());

// The clinic logo, top right of every slide.
function drawLogo(ctx: CanvasRenderingContext2D, logo: HTMLImageElement | null, look: Look) {
  if (!logo || !logo.naturalWidth) return;
  const k = look.logoSize / 100;
  const maxW = 210 * k;
  const maxH = 100 * k;
  const sc = Math.min(maxW / logo.naturalWidth, maxH / logo.naturalHeight);
  const w = logo.naturalWidth * sc;
  const h = logo.naturalHeight * sc;
  const x = W - 60 - w;
  const y = 60;
  if (look.logoWhite) {
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(w));
    c.height = Math.max(1, Math.round(h));
    const g = c.getContext("2d")!;
    g.drawImage(logo, 0, 0, c.width, c.height);
    g.globalCompositeOperation = "source-in";
    g.fillStyle = "#ffffff";
    g.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(c, x, y);
  } else {
    ctx.drawImage(logo, x, y, w, h);
  }
}

function loadLogoImg(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("logo would not load"));
    img.src = src;
  });
}
function inks(look: Look) {
  const w = WASHES[look.wash] || WASHES.white;
  const light = look.text === "white" || (look.text === "auto" && w.light);
  return { ink: light ? "#ffffff" : INK, grey: light ? "#cfcfcf" : GREY, bg: w.bg };
}

// Metallic silver for the headline: a soft diagonal sheen from shadow grey to bright highlight.
function silver(ctx: CanvasRenderingContext2D, y0: number, y1: number): CanvasGradient {
  const g = ctx.createLinearGradient(100, y0, W - 100, y1);
  const stops = ["#7d838a", "#e9ecef", "#9ba1a8", "#ffffff", "#858b92", "#d5d9dd", "#8a9097"];
  stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c));
  return g;
}
const BLOG_SLUGS = new Set(["spf-anti-ageing", "hands-ageing", "busy-woman-skin", "medical-grade-vs-high-street", "lymphatic-system-skin", "exosomes-skin-regeneration", "polynucleotides", "leg-thread-veins", "doctor-led-aesthetics", "sun-damage-age-spots-melasma", "less-is-more-anti-ageing", "living-with-rosacea", "low-testosterone", "scalp-hair-growth", "iv-vitamin-therapy", "microneedling-dermapen-4", "laser-genesis"]);

// Files the blog images from /ryderimageswebsite into this clinic's Approved images, already approved. Skips any already there.
async function sendBlogImagesToApproved(clientName: string): Promise<{ added: number; skipped: number; missing: number }> {
  const lib = await fetch(`${BASE}/api/library?clientName=${encodeURIComponent("Ryder Website Images")}`).then((r) => r.json());
  const found = new Map<string, string>();
  for (const it of (lib.items ?? []) as { mediaUrl?: string; metadata?: { slug?: string } }[]) {
    const sl = it.metadata?.slug;
    if (sl && BLOG_SLUGS.has(sl) && it.mediaUrl) found.set(sl, it.mediaUrl);
  }
  const have = await fetch(`${BASE}/api/approval/approved-images?clientName=${encodeURIComponent(clientName)}`, { headers: authHeaders() }).then((r) => (r.ok ? r.json() : Promise.reject(new Error("Sign in again, then retry")))) as { imageUrl: string }[];
  const haveSet = new Set(have.map((h) => h.imageUrl.replace(/^https?:\/\/[^/]+/, "")));
  const urls = [...found.values()].filter((u) => !haveSet.has(u.replace(/^https?:\/\/[^/]+/, "")));
  const skipped = found.size - urls.length;
  if (urls.length) {
    const r = await fetch(`${BASE}/api/approval/batches`, { method: "POST", headers: authHeaders(), body: JSON.stringify({ name: "Ryder blog images", clientName, imageUrls: urls.map((u) => (u.startsWith("http") ? u : `${window.location.origin}${u}`)), alreadyApproved: true }) });
    if (!r.ok) throw new Error("Could not file the images");
  }
  return { added: urls.length, skipped, missing: BLOG_SLUGS.size - found.size };
}

const FONT_KEY = "ryder-fonts-v2";
const AREA_KEY = "ryder-area-v1";
const SCHED_KEY = "ryder-scheduled-v1";

type Photo = { id: string; bmp: ImageBitmap; url: string };
type Fonts = { head: string; body: string };
type TitleFont = { lf: LoadedFont; style: TitleStyle } | null;

async function loadTitleFont(client?: string): Promise<TitleFont> {
  const style = readTitleStyle(client);
  try {
    return { lf: await loadSuiteFont(style.fontId), style };
  } catch {
    return null;
  }
}

type Post = {
  id: string;
  typeId: string;
  hook: string;
  slides: string[];
  cta: string;
  caption: string;
  hashtags: string[];
  photos: number[];
  note: string;
  when: string;
  busy: boolean;
  scheduling: boolean;
  rejected?: string;
  look?: Partial<Pick<Look, "wash" | "opacity" | "text" | "headline" | "block" | "flat" | "col" | "box">>; // this post only; empty means the page setting
};

const TEMPLATES = [{ id: "t1", name: "1. Photo with white wash" }];

const uid = () => Math.random().toString(36).slice(2, 10);
const TYPE_BY_ID = new Map(RYDER_POST_TYPES.map((t) => [t.id, t]));

async function ensureFonts(f: Fonts) {
  loadGoogleFonts();
  injectSuiteFontCss();
  try {
    await Promise.all([document.fonts.load(`400 60px "${f.head}"`), document.fonts.load(`600 60px "${f.head}"`), document.fonts.load(`400 30px "${f.body}"`), document.fonts.load(`600 30px "${f.body}"`)]);
  } catch {
    /* falls back to a serif */
  }
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const out: string[] = [];
  for (const para of text.split("\n")) {
    const words = para.split(/\s+/).filter(Boolean);
    let line = "";
    for (const w of words) {
      const test = line ? `${line} ${w}` : w;
      if (ctx.measureText(test).width > maxW && line) { out.push(line); line = w; } else line = test;
    }
    if (line) out.push(line);
  }
  return out;
}

function fitText(ctx: CanvasRenderingContext2D, text: string, font: (px: number) => string, maxW: number, maxH: number, start: number, min: number, lh: number) {
  for (let px = start; px >= min; px -= 2) {
    ctx.font = font(px);
    const lines = wrap(ctx, text, maxW);
    if (lines.length * px * lh <= maxH) return { px, lines };
  }
  ctx.font = font(min);
  return { px: min, lines: wrap(ctx, text, maxW) };
}

function coverFit(ctx: CanvasRenderingContext2D, bmp: ImageBitmap) {
  const s = Math.max(W / bmp.width, H / bmp.height);
  const w = bmp.width * s;
  const h = bmp.height * s;
  ctx.drawImage(bmp, (W - w) / 2, (H - h) * 0.2, w, h);
}

function spaced(ctx: CanvasRenderingContext2D, px: number) {
  (ctx as unknown as { letterSpacing: string }).letterSpacing = `${px}px`;
}

// Metallic sheens for the gradient and the block: a soft diagonal shine from shadow to highlight.
const SHEEN: Record<string, string[]> = {
  gold: ["#7a5a14", "#d4a93c", "#fff1a8", "#c9962b", "#7a5a14"],
  silver: ["#6d6f73", "#c9ccd1", "#ffffff", "#a9adb3", "#6d6f73"],
};
const isSheen = (v: string) => v === "gold" || v === "silver";
const sheenFill = (ctx: CanvasRenderingContext2D, v: string, y0: number, y1: number): CanvasGradient => {
  const g = ctx.createLinearGradient(0, y0, W, Math.max(y1, y0 + 80));
  const st = SHEEN[v] || SHEEN.gold;
  st.forEach((c, i) => g.addColorStop(i / (st.length - 1), c));
  return g;
};
// A solid block along the bottom of the page instead of the gradient. It takes the wash colour, so metallic gold and silver work too.
function blockAt(ctx: CanvasRenderingContext2D, top: number, look: Look) {
  const y = Math.max(0, Math.min(Math.round(H * 0.85), Math.round(top)));
  ctx.fillStyle = isSheen(look.wash) ? sheenFill(ctx, look.wash, y, H) : (WASHES[look.wash] || WASHES.white).bg;
  ctx.fillRect(0, y, W, H - y);
}

// The white wash: clear at the top, solid white by the bottom third.
function wash(ctx: CanvasRenderingContext2D, from: number, look: Look) {
  if (look.flat) { ctx.save(); ctx.globalAlpha = FLAT_ALPHA * Math.max(0, Math.min(100, look.opacity)) / 100; blockAt(ctx, 0, look); ctx.restore(); return; }
  const o = Math.max(0, Math.min(100, look.opacity)) / 100;
  const c = (WASHES[look.wash] || WASHES.white).rgb;
  const g = ctx.createLinearGradient(0, H * from, 0, H);
  g.addColorStop(0, `rgba(${c},0)`);
  g.addColorStop(0.45, `rgba(${c},${0.88 * o})`);
  g.addColorStop(0.7, `rgba(${c},${0.98 * o})`);
  g.addColorStop(1, `rgba(${c},${o})`);
  if (isSheen(look.wash)) {
    // metallic: paint the shine on a spare canvas, fade it in with the same ramp, then lay it over the photo
    const tmp = document.createElement("canvas");
    tmp.width = W; tmp.height = H;
    const t = tmp.getContext("2d")!;
    t.fillStyle = sheenFill(t, look.wash, 0, H);
    t.fillRect(0, 0, W, H);
    t.globalCompositeOperation = "destination-in";
    const m = t.createLinearGradient(0, H * from, 0, H);
    m.addColorStop(0, "rgba(0,0,0,0)");
    m.addColorStop(0.45, `rgba(0,0,0,${0.88 * o})`);
    m.addColorStop(0.7, `rgba(0,0,0,${0.98 * o})`);
    m.addColorStop(1, `rgba(0,0,0,${o})`);
    t.fillStyle = m;
    t.fillRect(0, 0, W, H);
    ctx.drawImage(tmp, 0, 0);
    return;
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
}

function clinicName(ctx: CanvasRenderingContext2D, f: Fonts, y: number, align: "left" | "center" = "center", color = GREY) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.font = `600 22px "${f.body}", sans-serif`;
  spaced(ctx, 6);
  ctx.textAlign = align;
  ctx.fillText(RYDER_CLINIC.toUpperCase(), align === "left" ? 100 : W / 2, y);
  ctx.restore();
}

// BOWS: the bow that is switched on is loaded and recoloured once, then laid over each slide as it is drawn.
let CURRENT_BOW: ReadyBow | null = null;
let BOW_VERSION = 0;

function drawSlide(ctx: CanvasRenderingContext2D, post: Post, n: number, photo: Photo | null, f: Fonts, tf: TitleFont = null, look: Look = DEFAULT_LOOK, logo: HTMLImageElement | null = null) {
  const fixed: Post = { ...post, hook: fixDoctor(post.hook), cta: fixDoctor(post.cta), slides: post.slides.map(fixDoctor) };
  drawSlideBody(ctx, fixed, n, photo, f, tf, look);
  drawLogo(ctx, logo, look);
  drawBow(ctx, CURRENT_BOW, n);
}

function drawSlideBody(ctx: CanvasRenderingContext2D, post: Post, n: number, photo: Photo | null, f: Fonts, tf: TitleFont = null, look: Look = DEFAULT_LOOK) {
  const ts = (look.titleSize || 100) / 100;
  const bs = (look.bodySize || 100) / 100;
  const { ink: INKC, grey: GREYC, bg: BGC } = inks(look);
  ctx.clearRect(0, 0, W, H);
  ctx.textBaseline = "top";
  const head = (px: number, w = 400) => `${w} ${px}px "${f.head}", serif`;
  const body = (px: number, w = 400) => `${w} ${px}px "${f.body}", sans-serif`;

  const LEFT = 100;
  if (n === 4) {
    // The last slide is the clinic's photo with a soft dark wash and the words over the top, in white. With no photo it keeps the plain colour.
    const endPic = !!photo;
    if (photo) {
      coverFit(ctx, photo.bmp);
      const sg = ctx.createLinearGradient(0, 0, 0, H);
      sg.addColorStop(0, "rgba(0,0,0,0.38)"); sg.addColorStop(0.5, "rgba(0,0,0,0.58)"); sg.addColorStop(1, "rgba(0,0,0,0.68)");
      ctx.fillStyle = sg; ctx.fillRect(0, 0, W, H);
      ctx.shadowColor = "rgba(0,0,0,0.45)"; ctx.shadowBlur = 18;
    } else {
      ctx.fillStyle = isSheen(look.wash) ? sheenFill(ctx, look.wash, 0, H) : BGC;
      ctx.fillRect(0, 0, W, H);
    }
    ctx.fillStyle = endPic ? "#ffffff" : INKC;
    ctx.textAlign = "left";
    const fit = fitText(ctx, post.cta || "", (px) => head(px), W - LEFT * 2, 520 * Math.max(1, ts), Math.round(84 * ts), Math.round(44 * ts), 1.2);
    const total = fit.lines.length * fit.px * 1.2;
    let y = (H - total) / 2 - 30;
    if (!endPic && (look.headline === "silver")) ctx.fillStyle = silver(ctx, y, y + total);
    ctx.font = head(fit.px);
    for (const l of fit.lines) { ctx.fillText(l, LEFT, y); y += fit.px * 1.2; }
    ctx.fillStyle = endPic ? "#ffffff" : INKC;
    ctx.strokeStyle = endPic ? "#ffffff" : INKC; ctx.globalAlpha = 0.35; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(LEFT, y + 40); ctx.lineTo(LEFT + 120, y + 40); ctx.stroke(); ctx.globalAlpha = 1;
    ctx.shadowColor = "transparent"; ctx.shadowBlur = 0;
    return;
  }

  if (photo) coverFit(ctx, photo.bmp);
  else { ctx.fillStyle = "#e9e6e1"; ctx.fillRect(0, 0, W, H); }

  if (n === 0) {
    if (look.col) { drawColumn(ctx, { text: post.hook || "", paint: () => blockAt(ctx, 0, look), ink: INKC, tf: tf as any, font: (px) => head(px), maxPx: Math.round(96 * ts), minPx: 28, lead: 1.12 }); return; }
    if (look.box) { drawCoverBox(ctx, { headline: post.hook || "", box: look.box, tf: tf as any, headFont: f.head, ts }); return; }
    if (!look.block) wash(ctx, 0.52, look);
    if (tf) {
      // the title font: drawn glyph by glyph so wide spacing and curly letters work
      let size = Math.round(120 * ts);
      let layout = layoutTitle(tf.lf, post.hook || "", tf.style, size, W - 200, 1.12);
      while (size > (look.block ? 24 : Math.round(50 * ts)) && titleHeight(layout) > (look.block ? BLOCK_TEXT_H : 330 * Math.max(1, ts))) {
        size -= 4;
        layout = layoutTitle(tf.lf, post.hook || "", tf.style, size, W - 200, 1.12);
      }
      const ty = (look.block ? H - 65 : H - 175) - titleHeight(layout);
      if (look.block) blockAt(ctx, H * (1 - BLOCK_PCT), look);
      drawTitle(ctx, tf.lf, layout, tf.style, 100, ty, "center", W - 200, look.headline === "silver" ? silver(ctx, ty, ty + titleHeight(layout)) : INKC);
    } else {
      ctx.fillStyle = INKC;
      ctx.textAlign = "center";
      const fit = fitText(ctx, post.hook || "", (px) => head(px), W - 200, (look.block ? BLOCK_TEXT_H : 330 * Math.max(1, ts)), Math.round(92 * ts), (look.block ? 24 : Math.round(46 * ts)), 1.1);
      const total = fit.lines.length * fit.px * 1.1;
      let y = (look.block ? H - 65 : H - 175) - total;
      if (look.block) { blockAt(ctx, H * (1 - BLOCK_PCT), look); ctx.fillStyle = INKC; }
      if (look.headline === "silver") ctx.fillStyle = silver(ctx, y, y + total);
      ctx.font = head(fit.px);
      for (const l of fit.lines) { ctx.fillText(l, W / 2, y); y += fit.px * 1.1; }
    }
    return;
  }

  if (look.col) { drawColumn(ctx, { text: post.slides[n - 1] || "", paint: () => blockAt(ctx, 0, look), ink: INKC, tf: null, font: (px) => body(px), maxPx: Math.round(38 * bs), minPx: 18, lead: 1.5 }); return; }
  if (!look.block) wash(ctx, 0.3, look);
  const text = post.slides[n - 1] || "";
  ctx.fillStyle = INKC;
  ctx.textAlign = "left";
  const fit = fitText(ctx, text, (px) => body(px), W - LEFT * 2, 520 * Math.max(1, bs), Math.round(40 * bs), Math.round(26 * bs), 1.55);
  const total = fit.lines.length * fit.px * 1.55;
  let y = H - 170 - total;
  if (look.block) { blockAt(ctx, y - 90, look); ctx.fillStyle = INKC; ctx.textAlign = "left"; }
  ctx.font = body(fit.px);
  for (const l of fit.lines) { ctx.fillText(l, LEFT, y); y += fit.px * 1.55; }
}

function SlideCanvas({ post, n, photo, fonts, tf, look, logo, onClick }: { post: Post; n: number; photo: Photo | null; fonts: Fonts; tf: TitleFont; look: Look; logo: HTMLImageElement | null; onClick?: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let live = true;
    (async () => {
      await ensureFonts(fonts);
      const c = ref.current;
      if (!c || !live) return;
      const ctx = c.getContext("2d");
      if (ctx) drawSlide(ctx, post, n, photo, fonts, tf, look, logo);
    })();
    return () => { live = false; };
  }, [post, n, photo, fonts, tf, look, logo, BOW_VERSION]);
  return <canvas ref={ref} width={W} height={H} onClick={onClick} className="w-[260px] max-w-[46vw] h-auto rounded-md border border-white/10 cursor-pointer" title={n < 4 && onClick ? "Click to swap the photo" : undefined} />;
}

const nextDay = (hhmm: string) => {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  const p = (x: number) => String(x).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${hhmm || "09:00"}`;
};

function RyderPage() {
  const { presets } = usePresets();
  const preset = useMemo(() => presets.find((p) => /ryder/i.test(p.name)) ?? null, [presets]);

  const [pool, setPool] = useState<Photo[]>([]);
  const [posts, setPosts] = useState<Post[]>([]);
  const [group, setGroup] = useState(RYDER_GROUPS[0].id);
  const [typeId, setTypeId] = useState(RYDER_POST_TYPES[0].id);
  const [scheduled, setScheduled] = useState<Record<string, string>>({}); // post type id -> date it goes out
  const [fonts, setFonts] = useState<Fonts>({ head: "SuiteMofllig", body: "Montserrat" });
  const [tf, setTf] = useState<TitleFont>(null);
  const [look, setLook] = useState<Look>(() => { try { const r = localStorage.getItem(LOOK_KEY); if (r) return { ...DEFAULT_LOOK, ...JSON.parse(r) }; } catch { /* ignore */ } return DEFAULT_LOOK; });
  useEffect(() => { try { localStorage.setItem(LOOK_KEY, JSON.stringify(look)); } catch { /* ignore */ } }, [look]);
  const [logo, setLogo] = useState<HTMLImageElement | null>(null);
  const logoFileRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    let live = true;
    if (preset?.logoUrl) loadLogoImg(preset.logoUrl).then((i) => { if (live) setLogo(i); }).catch(() => undefined);
    return () => { live = false; };
  }, [preset?.id, preset?.logoUrl]);
  const uploadLogo = (f: File | undefined) => {
    if (!f) return;
    const url = URL.createObjectURL(f);
    loadLogoImg(url).then(setLogo).catch(() => toast.error("That logo could not be read. Try a PNG."));
  };
  // the title look is saved in Font Lab; pick it up now and whenever she comes back to this tab
  useEffect(() => {
    let live = true;
    const load = () => { loadTitleFont(preset ? clientSlug(preset.name) : undefined).then((t) => live && setTf(t)); };
    load();
    window.addEventListener("focus", load);
    return () => { live = false; window.removeEventListener("focus", load); };
  }, [preset]);
  const [area, setArea] = useState("Bedford");
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      const f = localStorage.getItem(FONT_KEY);
      if (f) setFonts(JSON.parse(f));
      const a = localStorage.getItem(AREA_KEY);
      if (a) setArea(a);
      const s = localStorage.getItem(SCHED_KEY);
      if (s) setScheduled(JSON.parse(s));
    } catch { /* ignore */ }
  }, []);
  useEffect(() => { try { localStorage.setItem(FONT_KEY, JSON.stringify(fonts)); } catch { /* ignore */ } }, [fonts]);
  useEffect(() => { try { localStorage.setItem(AREA_KEY, area); } catch { /* ignore */ } }, [area]);

  // Anything already in the scheduler for this clinic is crossed out too, on any device.
  const loadScheduled = useCallback(async () => {
    if (!preset) return;
    try {
      const r = await fetch(`${BASE}/api/scheduler/posts?presetId=${preset.id}`);
      if (!r.ok) return;
      const data = await r.json();
      const found: Record<string, string> = {};
      for (const sp of (data.posts ?? []) as { content?: { title?: string }; scheduledAt?: string; status?: string }[]) {
        const title = sp.content?.title ?? "";
        const t = RYDER_POST_TYPES.find((x) => title.startsWith(`${x.label} · `));
        if (t && sp.status !== "failed") found[t.id] = sp.scheduledAt ?? "";
      }
      setScheduled((cur) => ({ ...cur, ...found }));
    } catch { /* ignore */ }
  }, [preset]);
  useEffect(() => { loadScheduled(); }, [loadScheduled]);
  useEffect(() => { try { localStorage.setItem(SCHED_KEY, JSON.stringify(scheduled)); } catch { /* ignore */ } }, [scheduled]);

  const typesInGroup = useMemo(() => RYDER_POST_TYPES.filter((t) => t.group === group), [group]);

  const addPhotos = async (files: FileList | File[] | null) => {
    if (!files?.length) return;
    const added: Photo[] = [];
    for (const f of Array.from(files)) {
      try {
        const raw = await createImageBitmap(f);
        const max = 2400;
        let bmp = raw;
        if (Math.max(raw.width, raw.height) > max) {
          const s = max / Math.max(raw.width, raw.height);
          const c = document.createElement("canvas");
          c.width = Math.round(raw.width * s);
          c.height = Math.round(raw.height * s);
          c.getContext("2d")!.drawImage(raw, 0, 0, c.width, c.height);
          bmp = await createImageBitmap(c);
        }
        added.push({ id: uid(), bmp, url: URL.createObjectURL(f) });
      } catch {
        toast.error(`${f.name} could not be read. Try a JPG or PNG.`);
      }
    }
    if (added.length) setPool((p) => [...p, ...added]);
  };

  const photoFor = (post: Post, n: number): Photo | null => (pool.length ? pool[(post.photos[n] ?? post.photos[0] ?? 0) % pool.length] ?? null : null);

  const addPost = (t: RyderPostType) => {
    const start = posts.length * 5;
    setPosts((l) => [{ id: uid(), typeId: t.id, hook: t.label, slides: ["", "", ""], cta: "", caption: "", hashtags: [], photos: [0, 1, 2, 3, 4].map((i) => start + i), note: "", when: nextDay(preset?.defaultPostTime ?? "09:00"), busy: false, scheduling: false }, ...l]);
    setTypeId(t.id);
    setTimeout(() => window.scrollTo({ top: 0, behavior: "smooth" }), 50);
  };

  // Makes 40 posts across the sections, cycling the four styles in turn, then writes the words for each one.
  const [making, setMaking] = useState("");
  const make40 = async () => {
    if (!area.trim()) { toast.error("Type her area first, so the hashtags are local"); return; }
    const allTypes = [...TYPE_BY_ID.values()];
    const byGroup = new Map<string, typeof allTypes>();
    for (const t of allTypes) byGroup.set(t.group, [...(byGroup.get(t.group) ?? []), t]);
    const order: typeof allTypes = [];
    for (let r = 0; order.length < 40 && r < 40; r++) for (const g of byGroup.values()) { if (order.length >= 40) break; order.push(g[r % g.length]); }
    const base = posts.length * 5;
    const made: Post[] = order.map((t, i) => ({ id: uid(), typeId: t.id, hook: t.label, slides: ["", "", ""], cta: "", caption: "", hashtags: [], photos: [0, 1, 2, 3, 4].map((k) => base + i * 5 + k), note: "", when: nextDay(preset?.defaultPostTime ?? "09:00"), busy: false, scheduling: false, look: styleForNumber(i) }));
    setPosts((l) => [...made, ...l]);
    for (let i = 0; i < made.length; i++) {
      setMaking(`Writing post ${i + 1} of ${made.length}`);
      await write(made[i]);
    }
    setMaking("");
    toast.success("40 posts made, cycling faded page, gradient, block strip, text box");
  };

  const patch = (id: string, change: Partial<Post>) => setPosts((l) => l.map((p) => (p.id === id ? { ...p, ...change } : p)));

  // Her preset's caption footnote goes at the very end of every post, under the hashtags.
  const foot = (preset?.captionFootnote || "").trim();
  const noFoot = (c: string) => (foot ? c.split(foot).join("").trim() : c.trim());
  const fullCaption = (post: Post) => [noFoot(post.caption), post.hashtags.join(" "), foot].filter(Boolean).join("\n\n");

  const write = async (post: Post, fix?: string) => {
    if (!area.trim()) { toast.error("Type her area first, so the hashtags are local"); return; }
    const t = TYPE_BY_ID.get(post.typeId)!;
    patch(post.id, { busy: true });
    try {
      const r = await fetch(`${BASE}/api/ryder/copy`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ label: t.label, brief: t.brief, kind: t.kind, avoid: posts.filter((x) => x.id !== post.id).map((x) => x.cta).filter(Boolean), note: [post.note, fix ? `The last version was rejected, so put this right: ${fix.slice(0, 200)}` : ""].filter(Boolean).join(" "), area }) });
      const data = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(data?.error || "The words would not write, try again");
      patch(post.id, { busy: false, hook: data.hook, slides: data.slides, cta: data.cta, caption: fixDoctor(data.caption), hashtags: data.hashtags, rejected: undefined });
    } catch (e) {
      patch(post.id, { busy: false });
      toast.error(e instanceof Error ? e.message : "The words would not write, try again");
    }
  };

  // BOWS: a ribbon and bow over the post, switched on or off here and used by every download and schedule on this page.
  const [bow, setBow] = useState(loadBowChoice);
  const [, setBowTick] = useState(0);
  useEffect(() => {
    let live = true;
    prepareBow(bow).then((r) => { if (!live) return; CURRENT_BOW = r; BOW_VERSION++; setBowTick(BOW_VERSION); }).catch(() => { /* the bow image did not load, posts carry on without it */ });
    return () => { live = false; };
  }, [bow]);
  const render = async (post: Post): Promise<HTMLCanvasElement[]> => {
    await ensureFonts(fonts);
    CURRENT_BOW = await prepareBow(bow);
    const tfNow = await loadTitleFont(preset ? clientSlug(preset.name) : undefined);
    const out: HTMLCanvasElement[] = [];
    for (let n = 0; n < 5; n++) {
      const c = document.createElement("canvas");
      c.width = W; c.height = H;
      drawSlide(c.getContext("2d")!, post, n, photoFor(post, n), fonts, tfNow, lookFor(post), logo);
      out.push(c);
    }
    return out;
  };

  const download = async (post: Post) => {
    const t = TYPE_BY_ID.get(post.typeId)!;
    const zip = new JSZip();
    const cs = await render(post);
    for (let i = 0; i < cs.length; i++) {
      const blob: Blob | null = await new Promise((res) => cs[i].toBlob(res, "image/png"));
      if (blob) zip.file(`slide-${i + 1}.png`, blob);
    }
    zip.file("caption.txt", `${fullCaption(post)}\n`);
    saveAs(await zip.generateAsync({ type: "blob" }), `ryder-${t.id}.zip`);
  };

  const lookFor = (post: Post): Look => ({ ...look, ...(post.look || {}) });

  // Pressing Schedule first asks: schedule it, or reject it with a reason.
  const [review, setReview] = useState<{ id: string; reason: string; rejecting: boolean } | null>(null);
  const REASONS = ["Wording is too long", "Tone is not right", "Not clinical enough", "Wrong photo", "Not suitable for her page", "Compliance concern"];
  const reject = (post: Post, rewrite: boolean) => {
    const reason = (review?.reason || "").trim();
    if (!reason) { toast.error("Add a reason first"); return; }
    patch(post.id, { rejected: reason });
    try {
      const log = JSON.parse(localStorage.getItem("ryder-rejected-v1") || "[]");
      log.push({ typeId: post.typeId, hook: post.hook, reason, at: new Date().toISOString() });
      localStorage.setItem("ryder-rejected-v1", JSON.stringify(log.slice(-200)));
    } catch { /* ignore */ }
    setReview(null);
    if (rewrite) write(post, reason);
    else toast.success("Rejected, with your reason saved on the post");
  };

  const [banked, setBanked] = useState<Record<string, boolean>>({});
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const togglePick = (id: string) => setPicked((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const ready = posts.filter((p) => p.caption && !scheduled[p.typeId]);
  const schedule = async (post: Post, whenOverride?: string, toBank = false): Promise<boolean> => {
    if (!preset) { toast.error("I cannot find her client preset. It needs a name with Ryder in it"); return false; }
    const t = TYPE_BY_ID.get(post.typeId)!;
    if (!pool.length) { toast.error("Add her photo first"); return false; }
    patch(post.id, { scheduling: true });
    try {
      const cs = await render(post);
      const urls = await uploadPngs(cs.map((c) => c.toDataURL("image/png")), cs.map((_, i) => `ryder-${t.id}-${i + 1}-${Date.now()}.png`));
      const content = { caption: fullCaption(post), title: `${t.label} · ${RYDER_CLINIC}`, platforms: ["instagram"], imageUrls: urls, sourceTool: "ryder" };
      // The Client Bank parks the post with no date, as a draft, until she schedules it from the Bank.
      const body = toBank
        ? { postType: "carousel", content, status: "draft", presetId: preset.id }
        : {
          postType: "carousel",
          content,
          scheduledAt: new Date(whenOverride ?? post.when).toISOString(),
          isTrial: false,
          notes: "",
          presetId: preset.id,
        };
      const r = await fetch(`${BASE}/api/scheduler/posts`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      if (!r.ok) { const err = await r.json().catch(() => ({ error: "Failed" })); throw new Error(err.error || "Failed to schedule"); }
      if (toBank) {
        patch(post.id, { scheduling: false });
        setBanked((b) => ({ ...b, [post.id]: true }));
        toast.success("Saved to the Client Bank");
        return true;
      }
      setScheduled((s) => ({ ...s, [t.id]: new Date(whenOverride ?? post.when).toISOString() }));
      patch(post.id, { scheduling: false });
      if (!whenOverride) toast.success("Scheduled, and crossed off her list");
      return true;
    } catch (e) {
      patch(post.id, { scheduling: false });
      toast.error(e instanceof Error ? e.message : "Could not schedule");
      return false;
    }
  };

    // Every written post that is not scheduled yet, one every 2 days from the earliest date.
  const [bulkBusy, setBulkBusy] = useState("");
  const scheduleAll = async () => {
    const list = posts.filter((p) => p.caption && !scheduled[p.typeId] && (!picked.size || picked.has(p.id)));
    if (!list.length) { toast.error("Nothing written and waiting. Press Write it on the posts first"); return; }
    const first = new Date([...list].sort((a, b) => a.when.localeCompare(b.when))[0].when);
    let done = 0;
    for (const [i, post] of list.entries()) {
      setBulkBusy(`${done + 1} of ${list.length}`);
      const d = new Date(first);
      d.setDate(d.getDate() + i * 2);
      if (!(await schedule(post, d.toISOString()))) break;
      done++;
    }
    setBulkBusy("");
    if (done) toast.success(`${done} scheduled, one every 2 days from ${first.toLocaleDateString("en-GB", { day: "numeric", month: "short" })}`);
  };

// Every written post that is not scheduled yet goes into the Client Bank with no date.
  const bankAll = async () => {
    const list = posts.filter((p) => p.caption && !scheduled[p.typeId] && !banked[p.id] && (!picked.size || picked.has(p.id)));
    if (!list.length) { toast.error("Nothing written and waiting. Press Write it on the posts first"); return; }
    let done = 0;
    for (const post of list) {
      setBulkBusy(`${done + 1} of ${list.length}`);
      if (!(await schedule(post, undefined, true))) break;
      done++;
    }
    setBulkBusy("");
    if (done) toast.success(`${done} saved to the Client Bank`);
  };

const doneIn = (g: string) => RYDER_POST_TYPES.filter((t) => t.group === g && scheduled[t.id]).length;
  const totalIn = (g: string) => RYDER_POST_TYPES.filter((t) => t.group === g).length;
  const dateLabel = (iso: string) => { try { return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" }); } catch { return ""; } };

  return (
    <div className="min-h-screen bg-[#161616] text-white">
      <div className="max-w-6xl mx-auto px-4 py-8 space-y-8">
        <div className="flex items-center gap-3">
          <Link href="/hub" className="text-white/70 hover:text-white"><ArrowLeft className="w-5 h-5" /></Link>
          <div>
            <h1 className="text-3xl" style={{ fontFamily: `"${fonts.head}", serif` }}>{RYDER_CLINIC}</h1>
            <p className="text-white/60 text-sm">Her own page. Photo first with a soft white wash. Names cross out once scheduled.{!preset && " (I cannot see her client preset yet, so scheduling is off.)"}</p>
          </div>
        </div>

        <section className="rounded-xl border border-white/10 p-4 space-y-4">
          <h2 className="font-semibold">1. Set up</h2>
          <p className="text-white/60 text-sm">Cover title: {tf ? fontById(tf.style.fontId).name : "loading"}, spacing {tf ? tf.style.tracking : ""}, set in <Link href="/font-lab" className="underline">Font Lab</Link>. Subtitle and body fonts are still to be confirmed.</p>
          <div className="grid md:grid-cols-3 gap-3 text-sm">
            <label className="space-y-1 block"><span className="text-white/60">Heading font (last slide and page heading)</span>
              <select className="w-full bg-white/5 rounded p-2" value={fonts.head} onChange={(e) => setFonts((f) => ({ ...f, head: e.target.value }))}>
                {SUITE_FONTS.map((f) => <option key={f.id} value={f.family} className="text-black">{f.name}</option>)}
              </select>
            </label>
            <label className="space-y-1 block"><span className="text-white/60">Body font</span><input className="w-full bg-white/5 rounded p-2" value={fonts.body} onChange={(e) => setFonts((f) => ({ ...f, body: e.target.value }))} /></label>
            <label className="space-y-1 block"><span className="text-white/60">Her area (for the hashtags)</span><input className="w-full bg-white/5 rounded p-2" value={area} onChange={(e) => setArea(e.target.value)} placeholder="Bedford" /></label>
          </div>
          <div className="rounded-lg border border-pink-400/40 px-3 py-2">
            <BowControls value={bow} onChange={setBow} brand={[look.headline, look.wash]} />
          </div>
          <p className="text-white/40 text-xs">Body font is a plain name for now, until you confirm it. Caption footnote from her preset: {foot ? `"${foot}"` : "none saved yet"}. It goes at the very end of every post, under the 5 hashtags.</p>
          <div className="grid md:grid-cols-3 gap-4 text-sm">
            <div className="space-y-1">
              <span className="text-white/60">Bottom of the page (the default for every post)</span>
              <StylePicker look={look} onPick={(p) => setLook((l) => ({ ...l, ...p }))} />
            </div>
            <div className="space-y-1">
              <span className="text-white/60">Gradient colour (the default for every post)</span>
              <div className="flex gap-2">
                {(["white", "black", "brown", "beige", "gold", "silver"] as const).map((c) => (
                  <button key={c} onClick={() => setLook((l) => ({ ...l, wash: c }))} className={`flex-1 rounded-md border px-2 py-2 capitalize ${look.wash === c ? "border-emerald-400 bg-emerald-400/15" : "border-white/20 hover:border-white/50"}`}>{c === "gold" || c === "silver" ? `Metallic ${c}` : c}</button>
                ))}
              </div>
            </div>
            <label className="space-y-1 block">
              <span className="text-white/60">Wash strength: {look.opacity}%</span>
              <input type="range" min={0} max={100} step={5} value={look.opacity} onChange={(e) => setLook((l) => ({ ...l, opacity: Number(e.target.value) }))} className="w-full" />
            </label>
            <div className="space-y-1">
              <span className="text-white/60">Writing colour</span>
              <div className="flex gap-2">
                {([["auto", "Match gradient"], ["black", "Black"], ["white", "White"]] as const).map(([v, label]) => (
                  <button key={v} onClick={() => setLook((l) => ({ ...l, text: v }))} className={`flex-1 rounded-md border px-2 py-2 ${look.text === v ? "border-emerald-400 bg-emerald-400/15" : "border-white/20 hover:border-white/50"}`}>{label}</button>
                ))}
              </div>
            </div>
          </div>
          <div className="space-y-1 text-sm">
            <span className="text-white/60">Headline colour</span>
            <div className="flex gap-2 max-w-sm">
              {([["auto", "Same as writing"], ["silver", "Metallic silver"]] as const).map(([v, label]) => (
                <button key={v} onClick={() => setLook((l) => ({ ...l, headline: v }))} className={`flex-1 rounded-md border px-2 py-2 ${look.headline === v ? "border-emerald-400 bg-emerald-400/15" : "border-white/20 hover:border-white/50"}`}>{label}</button>
              ))}
            </div>
          </div>
          <div className="grid md:grid-cols-3 gap-4 text-sm">
            <label className="space-y-1 block">
              <span className="text-white/60">Title size: {look.titleSize}%</span>
              <input type="range" min={60} max={160} step={5} value={look.titleSize} onChange={(e) => setLook((l) => ({ ...l, titleSize: Number(e.target.value) }))} className="w-full" />
            </label>
            <label className="space-y-1 block">
              <span className="text-white/60">Writing size (slides 2 to 5): {look.bodySize}%</span>
              <input type="range" min={60} max={160} step={5} value={look.bodySize} onChange={(e) => setLook((l) => ({ ...l, bodySize: Number(e.target.value) }))} className="w-full" />
            </label>
            <label className="space-y-1 block">
              <span className="text-white/60">Logo size: {look.logoSize}%</span>
              <input type="range" min={40} max={200} step={5} value={look.logoSize} onChange={(e) => setLook((l) => ({ ...l, logoSize: Number(e.target.value) }))} className="w-full" />
            </label>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <span className="text-white/60">Logo (top right): {logo ? "loaded" : "none found on her client preset"}</span>
            <input ref={logoFileRef} type="file" accept="image/*" className="hidden" onChange={(e) => { uploadLogo(e.target.files?.[0]); e.currentTarget.value = ""; }} />
            <Button size="sm" variant="secondary" onClick={() => logoFileRef.current?.click()}>{logo ? "Change logo" : "Upload logo"}</Button>
            {logo && <Button size="sm" variant="outline" onClick={() => setLogo(null)}>Hide logo</Button>}
            <label className="flex items-center gap-2"><input type="checkbox" checked={look.logoWhite} onChange={(e) => setLook((l) => ({ ...l, logoWhite: e.target.checked }))} /> Make the logo white</label>
          </div>
          <div className="flex items-center justify-between gap-3 flex-wrap pt-2">
            <h3 className="font-medium">Her photos</h3>
            <input ref={fileRef} type="file" accept="image/*" multiple className="hidden" onChange={(e) => { addPhotos(e.target.files); e.currentTarget.value = ""; }} />
            <div className="flex items-center gap-2 flex-wrap">
              <Button onClick={() => fileRef.current?.click()} variant="secondary"><ImagePlus className="w-4 h-4 mr-2" />Upload photos</Button>
              <Button variant="outline" onClick={async () => { try { const r = await sendBlogImagesToApproved(preset?.name || RYDER_CLINIC); toast.success(`${r.added} blog images added to Approved images${r.skipped ? `, ${r.skipped} already there` : ""}${r.missing ? `, ${r.missing} not uploaded yet` : ""}`); } catch (e) { toast.error(e instanceof Error ? e.message : "Could not add them"); } }}>Add blog images to Approved</Button>
              <ApprovedImagesPicker
                clientName={preset?.name || RYDER_CLINIC}
                mode="multi"
                skipBackgroundRemoval
                large
                label="Use approved photos"
                onAddImages={(files) => { if (files.length) addPhotos(files); }}
              />
            </div>
          </div>
          <div className="flex gap-2 flex-wrap">
            {pool.length === 0 && <p className="text-white/50 text-sm">Add the doctor's photos once. They go on every carousel exactly as they are, with the white wash over the bottom third.</p>}
            {pool.map((p, i) => (
              <div key={p.id} className="relative">
                <img src={p.url} alt="" className="w-16 h-20 object-cover rounded" />
                <button className="absolute -top-1 -right-1 bg-black/70 rounded-full p-0.5" onClick={() => setPool((l) => l.filter((x) => x.id !== p.id))} aria-label={`Remove photo ${i + 1}`}><Trash2 className="w-3 h-3" /></button>
              </div>
            ))}
          </div>
          <div className="text-sm text-white/60">Template: {TEMPLATES.map((t) => t.name).join(", ")}. Five more to come.</div>
        </section>

        <section className="rounded-xl border border-white/10 p-4 space-y-4">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <h2 className="font-semibold">2. Pick a post</h2>
            <Button size="sm" variant="secondary" disabled={!!making} onClick={() => void make40()}>{making ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />{making}</> : <><Sparkles className="w-4 h-4 mr-2" />Make 40 posts (4 styles in turn)</>}</Button>
            <Button size="sm" variant="ghost" onClick={() => setPicked(new Set(ready.map((p) => p.id)))} disabled={!ready.length}>Tick all written</Button>
            <Button size="sm" variant="ghost" onClick={() => setPicked(new Set())} disabled={!picked.size}>Clear ticks</Button>
            <Button size="sm" disabled={!!bulkBusy || !!making} onClick={() => void scheduleAll()}>{bulkBusy ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />{bulkBusy}</> : <><CalendarClock className="w-4 h-4 mr-2" />{picked.size ? "Schedule ticked, one every 2 days" : "Schedule all, one every 2 days"}</>}</Button>
            <Button size="sm" variant="secondary" disabled={!!bulkBusy || !!making} onClick={() => void bankAll()}><Archive className="w-4 h-4 mr-2" />{picked.size ? "Add ticked to Client Bank" : "Add all to Client Bank"}</Button>
          </div>
          <div className="flex gap-2 flex-wrap">
            {RYDER_GROUPS.map((g) => (
              <button key={g.id} onClick={() => setGroup(g.id)} className={`px-3 py-1.5 rounded-full text-sm border ${group === g.id ? "bg-white text-black border-white" : "border-white/20 text-white/80"}`}>
                {g.label} <span className="opacity-60">{doneIn(g.id)}/{totalIn(g.id)}</span>
              </button>
            ))}
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {typesInGroup.map((t) => {
              const when = scheduled[t.id];
              return (
                <button key={t.id} onClick={() => addPost(t)} className={`text-left px-3 py-2 rounded-lg border text-sm flex items-center gap-2 ${typeId === t.id ? "border-white bg-white/10" : "border-white/15"}`}>
                  {when ? <CalendarCheck className="w-4 h-4 text-green-400 shrink-0" /> : <Plus className="w-4 h-4 text-white/40 shrink-0" />}
                  <span className={when ? "line-through decoration-2 opacity-50" : ""}>{t.label}</span>
                  {when && <span className="ml-auto text-xs text-green-300/80 whitespace-nowrap">{dateLabel(when)}</span>}
                </button>
              );
            })}
          </div>
        </section>

        <section className="space-y-6">
          {posts.length === 0 && <p className="text-white/50 text-sm">Press a post name above and it opens here.</p>}
          {posts.map((post) => {
            const t = TYPE_BY_ID.get(post.typeId)!;
            return (
              <div key={post.id} className="rounded-xl border border-white/10 p-4 space-y-4">
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={picked.has(post.id)} onChange={() => togglePick(post.id)} className="w-4 h-4 accent-pink-500" aria-label="Tick this post" /><h3 className="font-semibold">{t.label}</h3></label>
                  <div className="flex gap-2 items-center flex-wrap">
                    <Button size="sm" onClick={() => write(post)} disabled={post.busy}>
                      {post.busy ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Sparkles className="w-4 h-4 mr-2" />}Write it
                    </Button>
                    <input type="datetime-local" className="bg-white/5 rounded p-1.5 text-sm" value={post.when} onChange={(e) => patch(post.id, { when: e.target.value })} />
                    <Button size="sm" onClick={() => setReview({ id: post.id, reason: "", rejecting: false })} disabled={!post.caption || post.scheduling}>
                      {post.scheduling ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <CalendarCheck className="w-4 h-4 mr-2" />}Schedule
                    </Button>
                    <Button size="sm" variant="secondary" onClick={() => void schedule(post, undefined, true)} disabled={!post.caption || post.scheduling || !!banked[post.id]}><Archive className="w-4 h-4 mr-2" />{banked[post.id] ? "In the Client Bank" : "Add to Client Bank"}</Button>
                    <Button size="sm" variant="secondary" onClick={() => download(post)} disabled={!post.caption}><Download className="w-4 h-4 mr-2" />Download</Button>
                    <Button size="sm" variant="ghost" onClick={() => setPosts((l) => l.filter((p) => p.id !== post.id))} aria-label="Remove post"><Trash2 className="w-4 h-4" /></Button>
                  </div>
                </div>
                {post.rejected && (
                  <div className="rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-sm flex items-start justify-between gap-3">
                    <div><span className="font-semibold text-red-300">Rejected.</span> {post.rejected}</div>
                    <button className="underline text-white/70 shrink-0" onClick={() => patch(post.id, { rejected: undefined })}>Clear</button>
                  </div>
                )}
                {review && review.id === post.id && (
                  <div className="rounded-lg border border-white/20 bg-white/5 p-4 space-y-3 text-sm">
                    {!review.rejecting ? (
                      <>
                        <p className="font-medium">Happy with this post?</p>
                        <div className="flex gap-2 flex-wrap">
                          <Button size="sm" onClick={() => { setReview(null); schedule(post); }}><CalendarCheck className="w-4 h-4 mr-2" />Yes, schedule it</Button>
                          <Button size="sm" variant="secondary" onClick={() => { setReview(null); void schedule(post, undefined, true); }}><Archive className="w-4 h-4 mr-2" />Add to Client Bank instead</Button>
                          <Button size="sm" variant="outline" className="border-red-400/50 text-red-300" onClick={() => setReview({ ...review, rejecting: true })}>Reject it with a reason</Button>
                          <Button size="sm" variant="ghost" onClick={() => setReview(null)}>Cancel</Button>
                        </div>
                      </>
                    ) : (
                      <>
                        <p className="font-medium">Why are you rejecting it?</p>
                        <div className="flex gap-2 flex-wrap">
                          {REASONS.map((r) => (
                            <button key={r} onClick={() => setReview({ ...review, reason: r })} className={`rounded-full border px-3 py-1 ${review.reason === r ? "border-red-400 bg-red-400/15" : "border-white/20 hover:border-white/50"}`}>{r}</button>
                          ))}
                        </div>
                        <textarea rows={2} className="w-full bg-white/5 border border-white/15 rounded-md p-2" placeholder="Or type your own reason" value={review.reason} onChange={(e) => setReview({ ...review, reason: e.target.value })} />
                        <div className="flex gap-2 flex-wrap">
                          <Button size="sm" onClick={() => reject(post, true)} disabled={post.busy}><Sparkles className="w-4 h-4 mr-2" />Reject and rewrite it</Button>
                          <Button size="sm" variant="secondary" onClick={() => reject(post, false)}>Reject only</Button>
                          <Button size="sm" variant="ghost" onClick={() => setReview(null)}>Cancel</Button>
                        </div>
                      </>
                    )}
                  </div>
                )}
                <div className="rounded-lg border border-white/10 p-3 grid md:grid-cols-4 gap-3 text-xs items-end">
                  <div className="space-y-1">
                    <span className="text-white/60">This post: bottom of the page</span>
                    <StylePicker look={lookFor(post)} onPick={(p) => patch(post.id, { look: { ...post.look, ...p } })} />
                  </div>
                  <div className="space-y-1">
                    <span className="text-white/60">This post: gradient</span>
                    <div className="flex gap-1">
                      {(["white", "black", "brown", "beige", "gold", "silver"] as const).map((c) => (
                        <button key={c} onClick={() => patch(post.id, { look: { ...post.look, wash: c } })} className={`flex-1 rounded border px-1 py-1 capitalize ${lookFor(post).wash === c ? "border-emerald-400 bg-emerald-400/15" : "border-white/20 hover:border-white/50"}`}>{c === "gold" || c === "silver" ? `Metallic ${c}` : c}</button>
                      ))}
                    </div>
                  </div>
                  <label className="space-y-1 block">
                    <span className="text-white/60">Strength: {lookFor(post).opacity}%</span>
                    <input type="range" min={0} max={100} step={5} value={lookFor(post).opacity} onChange={(e) => patch(post.id, { look: { ...post.look, opacity: Number(e.target.value) } })} className="w-full" />
                  </label>
                  <div className="space-y-1">
                    <span className="text-white/60">Writing</span>
                    <div className="flex gap-1">
                      {([["auto", "Match"], ["black", "Black"], ["white", "White"]] as const).map(([v, label]) => (
                        <button key={v} onClick={() => patch(post.id, { look: { ...post.look, text: v } })} className={`flex-1 rounded border px-1 py-1 ${lookFor(post).text === v ? "border-emerald-400 bg-emerald-400/15" : "border-white/20 hover:border-white/50"}`}>{label}</button>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-1">
                    <span className="text-white/60">Headline</span>
                    <div className="flex gap-1">
                      {([["auto", "Writing colour"], ["silver", "Silver"]] as const).map(([v, label]) => (
                        <button key={v} onClick={() => patch(post.id, { look: { ...post.look, headline: v } })} className={`flex-1 rounded border px-1 py-1 ${lookFor(post).headline === v ? "border-emerald-400 bg-emerald-400/15" : "border-white/20 hover:border-white/50"}`}>{label}</button>
                      ))}
                    </div>
                    {post.look && Object.keys(post.look).length > 0 && <button className="underline text-white/50" onClick={() => patch(post.id, { look: undefined })}>Back to the page setting</button>}
                  </div>
                </div>
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {[0, 1, 2, 3, 4].map((n) => (
                    <SlideCanvas key={n} post={post} n={n} photo={photoFor(post, n)} fonts={fonts} tf={tf} look={lookFor(post)} logo={logo} onClick={n < 4 && pool.length > 1 ? () => patch(post.id, { photos: post.photos.map((v, i) => (i === n ? v + 1 : v)) }) : undefined} />
                  ))}
                </div>
                <div className="grid md:grid-cols-2 gap-3 text-sm">
                  <label className="space-y-1 block">
                    <span className="text-white/60 flex items-center justify-between gap-2">Front slide <ClinicHookPicker client={preset?.name ?? "The Ryder Clinic"} treatment={t.label} area={area} onPick={(h) => patch(post.id, { hook: h })} /></span>
                    <textarea className="w-full bg-white/5 rounded p-2" rows={2} value={post.hook} onChange={(e) => patch(post.id, { hook: e.target.value })} />
                  </label>
                  {[0, 1, 2].map((i) => (
                    <label key={i} className="space-y-1 block">
                      <span className="text-white/60">Slide {i + 2}</span>
                      <textarea className="w-full bg-white/5 rounded p-2" rows={3} value={post.slides[i]} onChange={(e) => patch(post.id, { slides: post.slides.map((s, k) => (k === i ? e.target.value : s)) })} />
                    </label>
                  ))}
                  <label className="space-y-1 block md:col-span-2">
                    <span className="text-white/60">Caption</span>
                    <textarea className="w-full bg-white/5 rounded p-2" rows={6} value={post.caption} onChange={(e) => patch(post.id, { caption: e.target.value })} />
                  </label>
                  <p className="md:col-span-2 text-white/50">{post.hashtags.join(" ")}</p>
                  <label className="space-y-1 block md:col-span-2">
                    <span className="text-white/60">Anything extra for this one (optional)</span>
                    <input className="w-full bg-white/5 rounded p-2" value={post.note} onChange={(e) => patch(post.id, { note: e.target.value })} placeholder="A detail to include" />
                  </label>
                </div>
              </div>
            );
          })}
        </section>
      </div>
    </div>
  );
}

export default withAboutTab(RyderPage, /ryder/i, "The Ryder Clinic", { annual: true });
