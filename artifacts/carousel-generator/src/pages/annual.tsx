import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "wouter";
import { ArrowLeft, CalendarClock, CalendarDays, CalendarRange, Copy, Download, LayoutGrid, Loader2, Package } from "lucide-react";
import { toast } from "sonner";
import { usePresets, type ClientPreset } from "@/lib/use-presets";
import { annualSector } from "@/lib/annual-content/sector";
import { vvClientHooksFor, vvHookMatching } from "@/lib/vv-client-hooks";
import { markHooksUsed } from "@/lib/hook-used";
import { AnnualGate } from "@/components/annual-gate";
import { VvHooksBody } from "@/pages/vv-hooks";
import { ScheduleModal, type SchedulePostPayload } from "@/components/schedule-modal";
import { SUITE_FONTS, fontById, injectSuiteFontCss } from "@/lib/suite-fonts";
import { MONTHS, YEAR as DEFAULT_YEAR, buildCaption, ctaLine, monthPostsFor, monthSlots, QUOTA, hasPersonal, isMaryClient, maryPosts, isNewIdeasClient, newIdeasPosts, isOneelaClient, oneelaPosts, ONEELA_MONTHS, type DatedPost, type PersonalAnswers } from "@/lib/annual-content";
import { authHeaders, sameClientName } from "@/lib/use-approval";
import { NO_DECO, type AnnualLayout, type Deco } from "@/lib/annual-deco";
import { cutoutUrl, findFaceBox, type Box } from "@/lib/studio-depth";
import { useStore } from "./trp-kit";
import { useForcedClient } from "@/lib/forced-client";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");
const W = 1080;
const H = 1350;

type Layout = AnnualLayout | "mix";
type Brand = { head: string; body: string; page: string; text: string; accent: string; area: string; clinic: string; layout: Layout; photos: string[]; photoClient: string; own?: string[]; deco: Record<string, Deco>; dates?: Record<string, string>; sched?: Record<string, string>; logo?: "off" | "br" | "bl" | "tr" | "tl"; logoSize?: number; metal?: "" | "gold" | "rose" | "silver"; logoUrl?: string };
const FALLBACK: Brand = { head: "just-sans-semibold", body: "just-sans-regular", page: "#ffffff", text: "#1a1a1a", accent: "#e91e8c", area: "", clinic: "", layout: "gradient", photos: [], photoClient: "", deco: {}, dates: {}, sched: {} };
const LAYOUTS: { id: Layout; label: string }[] = [
  { id: "gradient", label: "Gradient" },
  { id: "box", label: "Floating box" },
  { id: "column", label: "Column" },
  { id: "overlap", label: "Overlap" },
  { id: "mono", label: "Mono giant" },
  { id: "split", label: "Split column" },
  { id: "recap", label: "Recap" },
  { id: "blocks", label: "Highlight blocks" },
  { id: "band", label: "Title band" },
  { id: "sparkle", label: "Sparkle title" },
  { id: "tight", label: "Tight title" },
  { id: "speech", label: "Speech box" },
  { id: "closed", label: "Closed" },
  { id: "linequote", label: "Line quote" },
  { id: "silhouette", label: "Silhouette" },
  { id: "frame", label: "Frame" },
  { id: "serif", label: "Serif title" },
  { id: "panel", label: "Colour panel" },
  { id: "twoblock", label: "Two blocks" },
  { id: "behind", label: "Sparkle behind" },
  { id: "bigword", label: "Big word" },
  { id: "collage", label: "Collage" },
  { id: "sidepanel", label: "Side panel" },
  { id: "boldcaps", label: "Pill caption" },
  { id: "mythfact", label: "Myth and Fact" },
  { id: "mythbubble", label: "Myth and Fact bubbles" },
  { id: "mix", label: "Mix of all" },
];
type Row = { id: number; imageUrl: string; status: string; clientName: string };
const norm = (x: string) => x.toLowerCase().replace(/[^a-z0-9]/g, "");

const hexOk = (s: string | null | undefined) => (s && /^#[0-9a-f]{6}$/i.test(s) ? s : null);
function lum(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4); });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
const onColour = (bg: string) => (lum(bg) > 0.45 ? "#1a1a1a" : "#ffffff");
// The colour a layout paints with: this post's own pick if she made one, otherwise the client's.
function panelColour(lay: AnnualLayout, b: { page: string; text: string; accent?: string }, deco?: Deco): string {
  if (deco?.bg) return deco.bg;
  if (lay === "mythbubble") return "#ffffff"; // the chalk bubbles
  if (lay === "split") return lum(b.text) < 0.25 ? b.text : "#2a1c26";
  if (lay === "overlap") return lum(b.text) < 0.2 ? b.text : "#12151c";
  if (lay === "mono") return "#0b0b0c";
  if (lay === "recap" || lay === "blocks" || lay === "band" || lay === "sparkle" || lay === "tight") return (b as { accent?: string }).accent ?? b.page;
  if (lay === "collage") return paleOf((b as { accent?: string }).accent ?? b.page);
  if ((["speech", "closed", "linequote", "silhouette", "frame", "serif", "panel", "twoblock", "behind", "bigword", "sidepanel", "boldcaps", "mythfact"] as string[]).includes(lay)) return (b as { accent?: string }).accent ?? b.page; // the title, highlight or sparkle colour
  return b.page;
}

function guessFont(raw: string | null | undefined, fallback: string): string {
  const r = (raw ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");
  if (!r) return fallback;
  const hit = SUITE_FONTS.find((f) => f.id.replace(/[^a-z0-9]/g, "") === r || f.name.toLowerCase().replace(/[^a-z0-9]/g, "") === r || f.family.toLowerCase().replace(/[^a-z0-9]/g, "") === r);
  return hit ? hit.id : fallback;
}

function startingBrand(p: ClientPreset): Brand {
  return {
    head: guessFont(p.fontFamily, FALLBACK.head),
    body: guessFont(p.subheadingFont, FALLBACK.body),
    page: hexOk(p.pageColor) ?? FALLBACK.page,
    text: hexOk(p.textColor) ?? FALLBACK.text,
    accent: hexOk(p.accentColor) ?? hexOk(p.overlayColor) ?? FALLBACK.accent,
    area: p.seoArea ?? "",
    clinic: p.name,
    ...(/oneela/i.test(p.name) ? { logo: "br" as const, metal: "gold" as const } : {}), // Oneela Protects: her logo always bottom right and the writing in metallic gold
    layout: "gradient",
    photos: [],
    photoClient: "",
    deco: {},
    dates: {},
    sched: {},
  };
}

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
  for (; size >= min; size -= 4) {
    ctx.font = `${size}px "${family}", sans-serif`;
    lines = wrapLines(ctx, text, w);
    if (lines.length * size * lh <= maxH) break;
  }
  return { size, lines, total: lines.length * size * lh, lh };
}

function drawLines(ctx: CanvasRenderingContext2D, m: ReturnType<typeof measure>, family: string, x: number, top: number, colour: string, align: CanvasTextAlign) {
  ctx.font = `${m.size}px "${family}", sans-serif`;
  ctx.fillStyle = colour;
  ctx.textAlign = align;
  ctx.textBaseline = "alphabetic";
  let y = top + m.size * 0.9;
  for (const l of m.lines) { ctx.fillText(l, x, y); y += m.size * m.lh; }
}

type Item = { text: string; family: string; colour: string; max: number; min: number; lh: number; maxH: number };
function stackMeasure(ctx: CanvasRenderingContext2D, items: Item[], w: number, gap: number) {
  const parts = items.map((it) => ({ it, m: measure(ctx, it.text, it.family, w, it.maxH, it.max, it.min, it.lh) }));
  return { parts, gap, total: parts.reduce((t, x) => t + x.m.total, 0) + gap * (parts.length - 1) };
}
function stackDraw(ctx: CanvasRenderingContext2D, st: ReturnType<typeof stackMeasure>, x: number, top: number) {
  let y = top;
  for (const x2 of st.parts) { drawLines(ctx, x2.m, x2.it.family, x, y, x2.it.colour, "left"); y += x2.m.total + st.gap; }
}

const rgba = (hex: string, a: number) => { const n = parseInt(hex.slice(1), 16); return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`; };

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

const photoCache = new Map<string, Promise<HTMLImageElement | null>>();
function loadPhoto(url: string): Promise<HTMLImageElement | null> {
  if (!url) return Promise.resolve(null);
  let p = photoCache.get(url);
  if (!p) {
    p = new Promise((res) => { const im = new Image(); im.crossOrigin = "anonymous"; im.onload = () => res(im); im.onerror = () => res(null); im.src = url.startsWith("/") ? `${BASE}${url}` : url; });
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


// ---- The three looks that lift her out of the photo: Overlap, Mono giant, Split column ----
type Subj = { cut: HTMLImageElement; face: Box | null; ow: number; oh: number };
const SUBJ_FADE = [1, 0.62, 0.46, 0.34, 0.24, 0.16, 0.09]; // the person fades step by step, slide 7 is nearly clear
const subjCache = new Map<string, Promise<Subj | null>>();
function subjectFor(url: string, orig: HTMLImageElement): Promise<Subj | null> {
  let p = subjCache.get(url);
  if (!p) {
    p = (async () => {
      const abs = url.startsWith("/") ? `${BASE}${url}` : url;
      const [cu, face] = await Promise.all([cutoutUrl(abs), findFaceBox(abs)]);
      if (!cu) return null;
      const cut = await loadPhoto(cu);
      return cut ? { cut, face, ow: orig.naturalWidth, oh: orig.naturalHeight } : null;
    })();
    subjCache.set(url, p);
  }
  return p;
}

// Where the person goes: the face sits at (tx, ty) and is faceW wide; she is never allowed to stop short of the bottom edge.
function placeSubject(s: Subj, faceW: number, tx: number, ty: number) {
  const iw = s.cut.naturalWidth, ih = s.cut.naturalHeight;
  const fx = s.face ? (s.face.x + s.face.w / 2) / s.ow : 0.5;
  const fy = s.face ? (s.face.y + s.face.h / 2) / s.oh : 0.2;
  const fw = s.face ? s.face.w / s.ow : 0.3;
  let sc = (faceW / fw) / iw;
  sc = Math.max(sc, (H - ty) / (ih * (1 - fy)));
  return { x: tx - fx * iw * sc, y: ty - fy * ih * sc, w: iw * sc, h: ih * sc };
}

// Tone a picture by hand (Safari ignores ctx.filter): gray 0 to 1, bright multiplies.
function toned(im: CanvasImageSource, w: number, h: number, gray: number, bright: number): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h));
  const x = c.getContext("2d")!;
  x.drawImage(im, 0, 0, c.width, c.height);
  try {
    const id = x.getImageData(0, 0, c.width, c.height), d = id.data;
    for (let i = 0; i < d.length; i += 4) {
      const g = d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114;
      d[i] = (d[i] + (g - d[i]) * gray) * bright; d[i + 1] = (d[i + 1] + (g - d[i + 1]) * gray) * bright; d[i + 2] = (d[i + 2] + (g - d[i + 2]) * gray) * bright;
    }
    x.putImageData(id, 0, 0);
  } catch { /* a photo the browser will not read stays as it is */ }
  return c;
}

let grainTile: HTMLCanvasElement | null = null;
function grain(ctx: CanvasRenderingContext2D, amount: number) {
  if (!grainTile) {
    grainTile = document.createElement("canvas"); grainTile.width = grainTile.height = 160;
    const g = grainTile.getContext("2d")!, id = g.createImageData(160, 160);
    for (let i = 0; i < id.data.length; i += 4) { const v = 90 + Math.random() * 90; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; }
    g.putImageData(id, 0, 0);
  }
  ctx.save();
  ctx.globalAlpha = amount; ctx.globalCompositeOperation = "overlay";
  ctx.fillStyle = ctx.createPattern(grainTile, "repeat")!;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
}

function drawLook(ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement, lay: "overlap" | "mono" | "split", kind: Kind, text: string, body: boolean, b: Brand, hf: string, bf: string, photo: HTMLImageElement | null, subj: Subj | null, deco?: Deco, mp: CanvasGradient | null = null) {
  const ink = panelColour(lay, b, deco);
  const cream = mp ? METAL_INK : deco?.tc ?? (deco?.bg ? onColour(deco.bg) : "#f5f0e8");
  const alpha = SUBJ_FADE[kind];
  const family = body ? bf : hf;
  const put = (img: CanvasImageSource, r: { x: number; y: number; w: number; h: number }, gray: number, bright: number) => {
    ctx.save(); ctx.globalAlpha = alpha; ctx.drawImage(toned(img, r.w, r.h, gray, bright), r.x, r.y, r.w, r.h); ctx.restore();
  };

  if (lay === "overlap") {
    ctx.fillStyle = mp ?? ink; ctx.fillRect(0, 0, W, H);
    const tx = W * 0.54, ty = 420, faceW = W * 0.3;
    const words = text.split(/\s+/);
    let behind: [string, string] | null = null, bsize = 0, front = text;
    if (kind === 0 && subj && !deco?.nc && words.length >= 4 && words[0].length <= 7 && words[1].length <= 7) {
      const half = faceW * 0.8;
      const lMax = tx - half - 30, rMax = W - (tx + half) - 20;
      for (bsize = 140; bsize >= 60; bsize -= 4) {
        ctx.font = `${bsize}px "${hf}", sans-serif`;
        if (ctx.measureText(words[0].toUpperCase()).width <= lMax && ctx.measureText(words[1].toUpperCase()).width <= rMax) break;
      }
      if (bsize >= 60) { behind = [words[0].toUpperCase(), words[1].toUpperCase()]; front = words.slice(2).join(" "); }
    }
    if (behind) {
      ctx.font = `${bsize}px "${hf}", sans-serif`; ctx.fillStyle = deco?.bg || deco?.tc || mp ? cream : "#f1ece4"; ctx.textBaseline = "alphabetic";
      ctx.textAlign = "left"; ctx.fillText(behind[0], 30, ty + bsize * 0.3);
      ctx.textAlign = "right"; ctx.fillText(behind[1], W - 20, ty + bsize * 0.3);
    }
    const og = deco?.mc ? 0 : 0.8, ob = deco?.mc ? 0.92 : 0.85;
    if (deco?.nc) { /* plain colour page, no photo */ }
    else if (subj) put(subj.cut, placeSubject(subj, faceW * (deco?.bd?.iz ?? 1), tx + (deco?.bd?.ix ?? 0), ty + (deco?.bd?.iy ?? 0)), og, ob);
    else if (photo) { const k = Math.max(W / photo.naturalWidth, H / photo.naturalHeight); put(photo, { x: (W - photo.naturalWidth * k) / 2, y: (H - photo.naturalHeight * k) / 2, w: photo.naturalWidth * k, h: photo.naturalHeight * k }, og, deco?.mc ? 0.9 : 0.7); }
    const m = kind === 0 ? measure(ctx, front, family, W - 140, 520, 152, 64, 0.95) : measure(ctx, front, family, 900, 560, 54, 32, 1.3);
    ctx.save(); ctx.shadowColor = "rgba(0,0,0,0.45)"; ctx.shadowBlur = 30;
    drawLines(ctx, m, family, 70, kind === 0 ? 740 : 700, cream, "left");
    ctx.restore();
    grain(ctx, 0.14);
  } else if (lay === "mono") {
    ctx.fillStyle = mp ?? ink; ctx.fillRect(0, 0, W, H);
    const gray = deco?.mc ? 0 : 1, bright = deco?.mc ? 0.85 : 0.78;
    if (deco?.nc) { /* plain colour page, no photo */ }
    else if (subj) put(subj.cut, placeSubject(subj, W * 0.38 * (deco?.bd?.iz ?? 1), W * 0.5 + (deco?.bd?.ix ?? 0), 410 + (deco?.bd?.iy ?? 0)), gray, bright);
    else if (photo) { const k = Math.max(W / photo.naturalWidth, H / photo.naturalHeight); put(photo, { x: (W - photo.naturalWidth * k) / 2, y: (H - photo.naturalHeight * k) / 2, w: photo.naturalWidth * k, h: photo.naturalHeight * k }, gray, bright); }
    const t = kind === 0 ? text.toUpperCase() : text;
    const m = kind === 0 ? measure(ctx, t, family, W - 120, 640, 178, 70, 1.02) : measure(ctx, t, family, 900, 560, 52, 32, 1.32);
    ctx.save(); ctx.shadowColor = "rgba(0,0,0,0.35)"; ctx.shadowBlur = 24;
    drawLines(ctx, m, family, W / 2, kind === 0 ? 600 : 640, deco?.bg || deco?.tc || mp ? cream : "#f4f2ee", "center");
    ctx.restore();
    grain(ctx, 0.12);
  } else {
    const pw = Math.min(W - 300, Math.max(340, deco?.col?.w ?? 470));
    const cx = Math.min(W - pw, Math.max(0, deco?.col?.dx ?? W - pw));
    const colF = ink;
    const pad = pw < 520 ? 40 : 46;
    ctx.fillStyle = b.page; ctx.fillRect(0, 0, W, H);
    const left = cx + pw / 2 > W / 2;
    const ax0 = left ? 0 : cx + pw, aw = left ? cx : W - cx - pw;
    ctx.save(); ctx.beginPath(); ctx.rect(ax0, 0, aw, H); ctx.clip();
    if (subj) put(subj.cut, placeSubject(subj, Math.min(300, aw * 0.5) * (deco?.bd?.iz ?? 1), ax0 + aw * 0.5 + (deco?.bd?.ix ?? 0), 400 + (deco?.bd?.iy ?? 0)), 0, 1);
    else if (photo) { const k = Math.max(aw / photo.naturalWidth, H / photo.naturalHeight); put(photo, { x: ax0 + (aw - photo.naturalWidth * k) / 2, y: (H - photo.naturalHeight * k) / 2, w: photo.naturalWidth * k, h: photo.naturalHeight * k }, 0, 1); }
    ctx.restore();
    ctx.fillStyle = mp ?? colF; ctx.fillRect(cx, 0, pw, H);
    const m = kind === 0 ? measure(ctx, text, family, pw - pad * 2, 760, 112, 46, 0.98) : measure(ctx, text, family, pw - pad * 2, 840, 44, 28, 1.34);
    drawLines(ctx, m, family, cx + pad, kind === 0 ? 300 : 260, mp ? METAL_INK : deco?.tc ?? onColour(colF), "left");
    canvas.dataset.box = JSON.stringify({ col: true, x: cx, y: 0, w: pw, h: H, x0: W - pw, minX: 0, maxX: W - pw, minW: 340, maxW: W - 300 });
  }
}

// ---- Five more looks: Recap, Highlight blocks, Title band, Sparkle title, Tight title. All use the client's own fonts. ----
type Tok = { t: string; it: boolean; hi?: boolean; b?: boolean };
function mixedLines(ctx: CanvasRenderingContext2D, toks: Tok[], size: number, family: string, maxW: number): Tok[][] {
  const f = (it: boolean) => `${it ? "italic " : ""}${size}px "${family}", sans-serif`;
  ctx.font = f(false);
  const sp = ctx.measureText(" ").width;
  const lines: Tok[][] = [];
  let cur: Tok[] = [], w = 0;
  for (const tk of toks) {
    ctx.font = f(tk.it);
    const tw = ctx.measureText(tk.t).width;
    if (cur.length && w + sp + tw > maxW) { lines.push(cur); cur = [tk]; w = tw; } else { w += (cur.length ? sp : 0) + tw; cur.push(tk); }
  }
  if (cur.length) lines.push(cur);
  return lines;
}
// Fits the words in the space, then draws them. Some words can be italic or a different colour. Returns the height used.
function mixedBlock(ctx: CanvasRenderingContext2D, toks: Tok[], family: string, o: { w: number; maxH: number; max: number; min: number; lh: number; x: number; top: number | "middle"; align: CanvasTextAlign; colour: (t: Tok) => string | CanvasGradient; anchorBottom?: number }) {
  let size = o.max, lines = mixedLines(ctx, toks, size, family, o.w);
  for (; size >= o.min; size -= 4) { lines = mixedLines(ctx, toks, size, family, o.w); if (lines.length * size * o.lh <= o.maxH) break; }
  const total = lines.length * size * o.lh;
  const top = o.anchorBottom !== undefined ? o.anchorBottom - total : o.top === "middle" ? (H - total) / 2 : o.top;
  let y = top + size * 0.9;
  for (const ln of lines) {
    const sp = (ctx.font = `${size}px "${family}", sans-serif`, ctx.measureText(" ").width);
    const widths = ln.map((tk) => { ctx.font = `${tk.it ? "italic " : ""}${size}px "${family}", sans-serif`; return ctx.measureText(tk.t).width; });
    const lw = widths.reduce((a, b2) => a + b2, 0) + sp * (ln.length - 1);
    let x = o.align === "right" ? o.x - lw : o.align === "center" ? o.x - lw / 2 : o.x;
    ln.forEach((tk, i) => { ctx.font = `${tk.it ? "italic " : ""}${size}px "${family}", sans-serif`; ctx.fillStyle = o.colour(tk); ctx.textAlign = "left"; ctx.textBaseline = "alphabetic"; ctx.fillText(tk.t, x, y); x += widths[i] + sp; });
    y += size * o.lh;
  }
  return { top, total, size, lines };
}
function sparkle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, colour: string | CanvasGradient) {
  ctx.save(); ctx.fillStyle = colour; ctx.beginPath();
  ctx.moveTo(x, y - r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.quadraticCurveTo(x, y, x, y + r); ctx.quadraticCurveTo(x, y, x - r, y); ctx.quadraticCurveTo(x, y, x, y - r);
  ctx.fill(); ctx.restore();
}
const scrimY = (ctx: CanvasRenderingContext2D, y0: number, y1: number, a0: number, a1: number) => {
  const g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, `rgba(0,0,0,${a0})`); g.addColorStop(1, `rgba(0,0,0,${a1})`);
  ctx.fillStyle = g; ctx.fillRect(0, Math.min(y0, y1), W, Math.abs(y1 - y0));
};

function drawStyled(ctx: CanvasRenderingContext2D, lay: "recap" | "blocks" | "band" | "sparkle" | "tight", kind: Kind, text: string, body: boolean, post: DatedPost, b: Brand, hf: string, bf: string, subj: Subj | null, deco: Deco | undefined, fadeTo: string, mp: CanvasGradient | null = null) {
  const family = body ? bf : hf;
  const tdx = deco?.tx?.dx ?? 0, tdy = deco?.tx?.dy ?? 0;
  const col = deco?.bg ?? b.accent; // the title, highlight or sparkle colour she picks for this post
  const white = deco?.tc ?? "#ffffff"; // the words, in her own title colour if she picked one
  const words = text.split(/\s+/).filter(Boolean);
  const plain: Tok[] = words.map((t) => ({ t, it: false }));
  const cover = kind === 0;

  if (lay === "recap") {
    ctx.fillStyle = "rgba(0,0,0,0.24)"; ctx.fillRect(0, 0, W, H);
    // The middle word of the title leans over, like a magazine contents line.
    const toks: Tok[] = cover && words.length >= 3 ? words.map((t, i) => ({ t, it: i === Math.floor(words.length / 2) })) : plain;
    mixedBlock(ctx, toks, family, { w: cover ? 600 : 700, maxH: cover ? 760 : 800, max: cover ? 150 : 60, min: cover ? 60 : 36, lh: cover ? 0.98 : 1.4, x: W - 80, top: cover ? 300 : "middle", align: "right", colour: () => (cover || kind === 6 ? col : white) });
  } else if (lay === "blocks") {
    const T = text.toUpperCase();
    const m = measure(ctx, T, family, 800, cover ? 760 : 820, cover ? 118 : 58, cover ? 60 : 36, cover ? 1.2 : 1.34);
    ctx.fillStyle = "rgba(0,0,0,0.18)"; ctx.fillRect(0, 0, W, H);
    const top = cover ? 190 : (H - m.total) / 2;
    ctx.font = `${m.size}px "${family}", sans-serif`; ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
    m.lines.forEach((ln, i) => {
      const tw = ctx.measureText(ln).width;
      const base = top + m.size * 0.9 + i * m.size * m.lh;
      const rx = 56 + tdx, ry = base - m.size * 0.88 + tdy, rw = tw + 44, rh = m.size * 1.08;
      const filled = i % 2 === 1 || m.lines.length === 1;
      if (filled) { ctx.fillStyle = mp ?? col; roundRect(ctx, rx, ry, rw, rh, 6); ctx.fill(); }
      else { ctx.strokeStyle = "rgba(255,255,255,0.9)"; ctx.lineWidth = 3; roundRect(ctx, rx, ry, rw, rh, 10); ctx.stroke(); }
      ctx.fillStyle = filled ? (mp ? METAL_INK : onColour(col)) : white; ctx.fillText(ln, rx - tdx + 22, base);
    });
  } else if (lay === "band") {
    const f = (size: number) => `${size}px "${family}", sans-serif`;
    // Last two words of the cover title lean over in the colour she picks, the rest stay white.
    const n = words.length;
    const toks: Tok[] = cover && n >= 3 ? words.map((t, i) => ({ t, it: i >= n - 2 })) : plain.map((x2) => ({ ...x2 }));
    // measure first so the band can be sized to the words
    let size = cover ? 130 : 56, lines = mixedLines(ctx, toks, size, family, W - 160);
    for (; size >= (cover ? 60 : 34); size -= 4) { ctx.font = f(size); lines = mixedLines(ctx, toks, size, family, W - 160); if (lines.length * size * 1.1 <= (cover ? 520 : 700)) break; }
    if (deco?.bd?.ts && deco.bd.ts !== 1) { size = Math.max(24, Math.round(size * Math.min(1.15, Math.max(0.4, deco.bd.ts)))); ctx.font = f(size); lines = mixedLines(ctx, toks, size, family, W - 160); }
    const total = lines.length * size * 1.1, bandH = total + 110;
    let headY = 420;
    if (subj?.face) { const cr = bandCover(subj.cut.naturalWidth, subj.cut.naturalHeight, deco); const sx = subj.cut.naturalWidth / subj.ow; headY = cr.y + (subj.face.y + subj.face.h * 0.3) * sx * (cr.h / subj.cut.naturalHeight); }
    const bandTop = Math.min(H - bandH - 30, Math.max(30, (cover ? Math.min(H - bandH - 60, Math.max(60, headY - bandH / 2)) : (H - bandH) / 2) + (deco?.bd?.by ?? 0)));
    ctx.fillStyle = mp ?? "rgba(14,14,16,0.94)"; ctx.fillRect(0, bandTop, W, bandH);
    mixedBlock(ctx, toks, family, { w: W - 160, maxH: cover ? 520 : 700, max: size, min: size, lh: 1.1, x: W / 2, top: bandTop + 55, align: "center", colour: (tk) => (mp ? (tk.it ? white : METAL_INK) : tk.it ? col : white) });
    // The person goes back on top so the words sit slightly behind her head.
    if (subj) {
      const tmp = document.createElement("canvas"); tmp.width = W; tmp.height = H;
      const t2 = tmp.getContext("2d")!;
      const cr = bandCover(subj.cut.naturalWidth, subj.cut.naturalHeight, deco);
      t2.drawImage(subj.cut, cr.x, cr.y, cr.w, cr.h);
      if (FADE[kind] > 0) { t2.globalCompositeOperation = "source-atop"; t2.fillStyle = rgba(fadeTo, FADE[kind]); t2.fillRect(0, 0, W, H); }
      ctx.drawImage(tmp, 0, 0);
    }
  } else if (lay === "sparkle") {
    ctx.fillStyle = "rgba(0,0,0,0.2)"; ctx.fillRect(0, 0, W, H);
    const r = mixedBlock(ctx, plain, family, { w: 880, maxH: cover ? 520 : 760, max: cover ? 150 : 60, min: cover ? 70 : 36, lh: cover ? 1.05 : 1.4, x: W / 2, top: cover ? 220 : "middle", align: "center", colour: () => (cover || kind === 6 ? col : white) });
    let seed = (post.month * 31 + post.idx * 17 + kind * 7) % 97 + 3;
    const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
    const count = cover ? 8 : 4;
    for (let i = 0; i < count; i++) sparkle(ctx, 60 + rnd() * (W - 120), Math.max(70, r.top - 110 + rnd() * (r.total + 220)), 16 + rnd() * 32, mp ?? col);
  } else {
    scrimY(ctx, H * 0.3, H, 0, 0.72);
    const r = mixedBlock(ctx, plain, family, { w: W - 170, maxH: cover ? 640 : 760, max: cover ? 150 : 62, min: cover ? 64 : 36, lh: cover ? 0.92 : 1.32, x: 80, top: 0, anchorBottom: H - 200, align: "left", colour: () => white });
    // A short double underline under the last line.
    const y = r.top + r.total + 14;
    ctx.strokeStyle = mp ?? col; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(80 + tdx, y + tdy); ctx.lineTo(80 + 380 + tdx, y + tdy); ctx.stroke();
    ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(110 + tdx, y + 14 + tdy); ctx.lineTo(110 + 290 + tdx, y + 14 + tdy); ctx.stroke();
  }
}

const METALS: Record<"gold" | "rose" | "silver", string[]> = {
  gold: ["#7a5a14", "#e8c872", "#b8892a", "#fff1b8", "#a87a1f", "#e3bd5c", "#6f5010"],
  rose: ["#8a5548", "#f0c4b4", "#c08672", "#ffe4d8", "#b27663", "#ecb9a6", "#7c4a3e"],
  silver: ["#6b6f76", "#e9ecef", "#a7adb5", "#ffffff", "#8c929a", "#d5d9de", "#5e6269"],
};
const METAL_INK = "#1b1408";
function metalGrad(ctx: CanvasRenderingContext2D, m: "gold" | "rose" | "silver"): CanvasGradient {
  const g = ctx.createLinearGradient(0, 0, W, H * 0.9);
  const st = METALS[m];
  st.forEach((c, i) => g.addColorStop(i / (st.length - 1), c));
  return g;
}

// Where the photo sits on the Title band look: the usual cover fit, plus her zoom and nudges, never leaving a gap at the edges.
function bandCover(iw: number, ih: number, deco?: Deco) {
  const ix0 = deco?.bd?.ix ?? 0, iy0 = deco?.bd?.iy ?? 0, base = Math.max(W / iw, H / ih);
  // Zoom in just enough that her up or down and left or right nudge always has photo to move over, so the sliders never stop short and never leave a gap.
  const need = Math.max((H + 2 * Math.abs(iy0)) / (ih * base), (W + 2 * Math.abs(ix0)) / (iw * base));
  const k = base * Math.min(3, Math.max(1, deco?.bd?.iz ?? 1, need));
  const w = iw * k, h = ih * k;
  const mx = Math.max(0, (w - W) / 2), my = Math.max(0, (h - H) / 2);
  const dx = Math.min(mx, Math.max(-mx, deco?.bd?.ix ?? 0)), dy = Math.min(my, Math.max(-my, deco?.bd?.iy ?? 0));
  return { x: (W - w) / 2 + dx, y: (H - h) / 2 + dy, w, h };
}

// ---- Thirteen more looks. All use the client's own font and colours. Some draw over her photo (drawMore), some paint their own page (drawCustom). ----
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const mixHex = (hex: string, withHex: string, t: number) => {
  const a = parseInt(hex.slice(1), 16), c = parseInt(withHex.slice(1), 16);
  const ch = (s: number) => Math.round(((a >> s) & 255) * (1 - t) + ((c >> s) & 255) * t);
  return `#${[16, 8, 0].map((s) => ch(s).toString(16).padStart(2, "0")).join("")}`;
};
const paleOf = (hex: string) => mixHex(hex, "#ffffff", 0.78); // a pale tint of a colour, for titles on a solid panel
const liftOf = (hex: string) => (lum(hex) < 0.2 ? mixHex(hex, "#ffffff", 0.4) : hex); // a colour that still shows on a dark photo

// The photo blurred right down, for the Closed sign look (Safari ignores ctx.filter, so this is done by shrinking and stretching).
function blurredCover(im: HTMLImageElement): HTMLCanvasElement {
  const step = (src: CanvasImageSource, sw: number, sh: number, w: number, h: number) => {
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    const x = c.getContext("2d")!; x.imageSmoothingEnabled = true; x.imageSmoothingQuality = "high";
    x.drawImage(src, 0, 0, sw, sh, 0, 0, w, h);
    return c;
  };
  const k = Math.max(W / im.naturalWidth, H / im.naturalHeight);
  const cw = im.naturalWidth * k, ch = im.naturalHeight * k;
  const base = document.createElement("canvas"); base.width = Math.round(W / 14); base.height = Math.round(H / 14);
  const bx = base.getContext("2d")!; bx.imageSmoothingQuality = "high";
  bx.drawImage(im, (W - cw) / 2 / 14, (H - ch) / 2 / 14, cw / 14, ch / 14);
  return step(step(base, base.width, base.height, Math.round(W / 4), Math.round(H / 4)), Math.round(W / 4), Math.round(H / 4), Math.round(W / 2), Math.round(H / 2));
}

type FitO = { w: number; maxH: number; max: number; min: number; lh: number };
function mixedFit(ctx: CanvasRenderingContext2D, toks: Tok[], family: string, o: FitO) {
  let size = o.max, lines = mixedLines(ctx, toks, size, family, o.w);
  for (; size >= o.min; size -= 4) { lines = mixedLines(ctx, toks, size, family, o.w); if (lines.length * size * o.lh <= o.maxH) break; }
  return { size, lines, total: lines.length * size * o.lh };
}
function mixedDraw(ctx: CanvasRenderingContext2D, fit: ReturnType<typeof mixedFit>, family: string, o: { lh: number; x: number; top: number; align: CanvasTextAlign; colour: (t: Tok) => string | CanvasGradient }) {
  const { size, lines } = fit;
  let y = o.top + size * 0.9;
  for (const ln of lines) {
    ctx.font = `${size}px "${family}", sans-serif`;
    const sp = ctx.measureText(" ").width;
    const widths = ln.map((tk) => { ctx.font = `${tk.it ? "italic " : ""}${size}px "${family}", sans-serif`; return ctx.measureText(tk.t).width; });
    const lw = widths.reduce((a, c) => a + c, 0) + sp * (ln.length - 1);
    let x = o.align === "right" ? o.x - lw : o.align === "center" ? o.x - lw / 2 : o.x;
    ln.forEach((tk, i) => { ctx.font = `${tk.it ? "italic " : ""}${size}px "${family}", sans-serif`; ctx.fillStyle = o.colour(tk); ctx.textAlign = "left"; ctx.textBaseline = "alphabetic"; ctx.fillText(tk.t, x, y); x += widths[i] + sp; });
    y += size * o.lh;
  }
}
// Fills a rectangle with the photo (cover fit), optionally black and white and with rounded corners.
function photoIn(ctx: CanvasRenderingContext2D, im: HTMLImageElement, x: number, y: number, w: number, h: number, bw?: boolean, r = 0) {
  const k = Math.max(w / im.naturalWidth, h / im.naturalHeight);
  const pw = im.naturalWidth * k, ph = im.naturalHeight * k;
  ctx.save();
  if (r) roundRect(ctx, x, y, w, h, r); else { ctx.beginPath(); ctx.rect(x, y, w, h); }
  ctx.clip();
  ctx.drawImage(bw ? toned(im, pw, ph, 1, 1) : im, x + (w - pw) / 2, y + (h - ph) / 2, pw, ph);
  ctx.restore();
}

// Puts the cut out person back on top, faded like the photo, so words can sit behind her.
function putSubject(ctx: CanvasRenderingContext2D, subj: Subj, kind: Kind, fadeTo: string, deco?: Deco) {
  const tmp = document.createElement("canvas"); tmp.width = W; tmp.height = H;
  const t2 = tmp.getContext("2d")!;
  const cr = bandCover(subj.cut.naturalWidth, subj.cut.naturalHeight, deco);
  t2.drawImage(subj.cut, cr.x, cr.y, cr.w, cr.h);
  if (FADE[kind] > 0) { t2.globalCompositeOperation = "source-atop"; t2.fillStyle = rgba(fadeTo, FADE[kind]); t2.fillRect(0, 0, W, H); }
  ctx.drawImage(tmp, 0, 0);
}

type MoreLay = "speech" | "closed" | "linequote" | "serif" | "twoblock" | "behind" | "bigword" | "boldcaps";
type CustomLay = "silhouette" | "frame" | "panel" | "sidepanel" | "collage" | "mythfact" | "mythbubble";

// The looks that go on top of her photo, which is already drawn and faded.
function drawMore(ctx: CanvasRenderingContext2D, lay: MoreLay, kind: Kind, text: string, body: boolean, b: Brand, hf: string, bf: string, photo: HTMLImageElement | null, subj: Subj | null, deco: Deco | undefined, fadeTo: string, mp: CanvasGradient | null) {
  const family = body ? bf : hf;
  const cover = kind === 0;
  const col = deco?.bg ?? b.accent;
  const ts = clamp(deco?.bd?.ts ?? 1, 0.4, 1.15);
  const sz = (n: number) => Math.round(n * ts);
  const lo = (mx: number, mn: number) => Math.min(sz(mx), sz(mn));
  const words = text.split(/\s+/).filter(Boolean);
  const plain: Tok[] = words.map((t) => ({ t, it: false }));
  const boldAll: Tok[] = words.map((t) => ({ t, it: false, b: true }));
  const white = deco?.tc ?? "#ffffff";

  if (lay === "speech") {
    // An outlined speech box at the top with a little tail, filled from clear on the left to the colour on the right.
    const ink = mp ? METAL_INK : onColour(col);
    const fit = mixedFit(ctx, plain, family, { w: 560, maxH: cover ? 560 : 640, max: sz(cover ? 80 : 46), min: lo(cover ? 80 : 46, 30), lh: 1.16 });
    const bx0 = 70, by0 = 70, bw = W - 140, bh = Math.max(cover ? 340 : 300, fit.total + 150), x1 = bx0 + bw, y1 = by0 + bh;
    ctx.save(); ctx.lineJoin = "miter";
    ctx.beginPath(); ctx.moveTo(bx0, by0); ctx.lineTo(x1, by0); ctx.lineTo(x1, y1); ctx.lineTo(bx0 + 130, y1); ctx.lineTo(bx0, y1 + 100); ctx.closePath();
    if (mp) ctx.fillStyle = mp; else { const g = ctx.createLinearGradient(bx0, 0, x1, 0); g.addColorStop(0, rgba(col, 0.04)); g.addColorStop(1, rgba(col, 0.96)); ctx.fillStyle = g; }
    ctx.fill(); ctx.lineWidth = 14; ctx.strokeStyle = mp ?? col; ctx.stroke();
    ctx.restore();
    mixedDraw(ctx, fit, family, { lh: 1.16, x: x1 - 60, top: by0 + (bh - fit.total) / 2, align: "right", colour: () => ink });
  } else if (lay === "closed") {
    // The photo blurred and darkened, the last words of the hook huge, the rest small above them.
    if (photo) ctx.drawImage(blurredCover(photo), 0, 0, W, H); else { ctx.fillStyle = b.page; ctx.fillRect(0, 0, W, H); }
    ctx.fillStyle = `rgba(0,0,0,${0.45 + kind * 0.05})`; ctx.fillRect(0, 0, W, H);
    if (cover) {
      const n = words.length, k = n >= 4 ? 2 : n === 3 ? 1 : 0;
      const bigToks: Tok[] = (k ? words.slice(n - k) : words).map((t) => ({ t: t.toUpperCase(), it: false }));
      const smallToks: Tok[] = words.slice(0, n - k).map((t) => ({ t: t.toUpperCase(), it: false }));
      const big = mixedFit(ctx, bigToks, family, { w: 940, maxH: 640, max: sz(280), min: lo(280, 90), lh: 0.95 });
      const small = smallToks.length ? mixedFit(ctx, smallToks, family, { w: 880, maxH: 360, max: Math.min(sz(120), Math.round(big.size * 0.6)), min: lo(120, 44), lh: 1.0 }) : null;
      const total = big.total + (small ? small.total + 24 : 0), top = (H - total) / 2;
      if (small) mixedDraw(ctx, small, family, { lh: 1.0, x: W / 2, top, align: "center", colour: () => white });
      mixedDraw(ctx, big, family, { lh: 0.95, x: W / 2, top: top + (small ? small.total + 24 : 0), align: "center", colour: () => white });
    } else {
      mixedBlock(ctx, plain, family, { w: 860, maxH: 800, max: sz(56), min: lo(56, 32), lh: 1.4, x: W / 2, top: "middle", align: "center", colour: () => white });
    }
  } else if (lay === "linequote") {
    // Black and white photo, a dark fade on the left, a thin line beside bold words.
    const g = ctx.createLinearGradient(0, 0, W * 0.78, 0); g.addColorStop(0, "rgba(0,0,0,0.8)"); g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    const fit = mixedFit(ctx, boldAll, family, { w: 500, maxH: 820, max: sz(cover ? 84 : 50), min: lo(cover ? 84 : 50, 30), lh: 1.2 });
    const top = (H - fit.total) / 2;
    ctx.save(); ctx.strokeStyle = mp ?? col; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(84, top - 12); ctx.lineTo(84, top + fit.total + 6); ctx.stroke(); ctx.restore();
    mixedDraw(ctx, fit, family, { lh: 1.2, x: 128, top, align: "left", colour: () => white });
  } else if (lay === "serif") {
    // A big title at the top left, dark on a light photo and white on a dark one.
    let dark = false;
    try {
      const kk = ctx.canvas.width / W;
      const d = ctx.getImageData(0, Math.round(60 * kk), Math.round(W * 0.7 * kk), Math.round(420 * kk)).data;
      let s = 0, n = 0; for (let i = 0; i < d.length; i += 64) { s += (d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114) / 255; n++; }
      dark = n > 0 && s / n > 0.62;
    } catch { /* a photo the browser will not read gets white words */ }
    if (!dark) scrimY(ctx, 0, 560, 0.38, 0);
    const ink = deco?.tc ?? (dark ? "#1a1a1a" : "#ffffff");
    mixedBlock(ctx, plain, family, { w: cover ? 880 : 900, maxH: cover ? 560 : 820, max: sz(cover ? 150 : 56), min: lo(cover ? 150 : 56, 32), lh: cover ? 0.98 : 1.3, x: 70, top: 100, align: "left", colour: () => ink });
  } else if (lay === "twoblock") {
    // The first words big at the top left, the rest smaller and lower on the right with the last words bold in the accent colour.
    ctx.fillStyle = "rgba(0,0,0,0.2)"; ctx.fillRect(0, 0, W, H); scrimY(ctx, 0, 520, 0.3, 0);
    const n = words.length;
    if (!cover || n < 3) {
      mixedBlock(ctx, boldAll, family, { w: W - 160, maxH: cover ? 560 : 820, max: sz(cover ? 130 : 54), min: lo(cover ? 130 : 54, 32), lh: cover ? 1.0 : 1.3, x: 70, top: 110, align: "left", colour: () => white });
    } else {
      const cut = clamp(Math.ceil(n * 0.4), 1, n - 2);
      const bigToks: Tok[] = words.slice(0, cut).map((t) => ({ t, it: false, b: true }));
      const smallToks: Tok[] = words.slice(cut).map((t, i, a) => ({ t, it: false, b: i >= a.length - 2, hi: i >= a.length - 2 }));
      mixedBlock(ctx, bigToks, family, { w: W - 160, maxH: 520, max: sz(130), min: lo(130, 64), lh: 1.0, x: 70, top: 110, align: "left", colour: () => white });
      mixedBlock(ctx, smallToks, family, { w: 580, maxH: 520, max: sz(64), min: lo(64, 34), lh: 1.2, x: W - 70, top: 0, anchorBottom: H * 0.74, align: "right", colour: (tk) => (tk.hi ? (mp ?? (deco?.bg ? col : liftOf(col))) : white) });
    }
  } else if (lay === "behind") {
    // Huge pale words fill the photo and the person stands in front of them.
    ctx.fillStyle = "rgba(0,0,0,0.22)"; ctx.fillRect(0, 0, W, H);
    const wc: string | CanvasGradient = mp ?? deco?.bg ?? paleOf(b.accent);
    const fit = mixedFit(ctx, boldAll, family, { w: W - 100, maxH: cover ? H - 240 : H - 420, max: sz(cover ? 300 : 92), min: lo(cover ? 300 : 92, 40), lh: cover ? 0.98 : 1.22 });
    mixedDraw(ctx, fit, family, { lh: cover ? 0.98 : 1.22, x: 50, top: (H - fit.total) / 2, align: "left", colour: () => wc });
    if (subj && !deco?.nc) putSubject(ctx, subj, kind, fadeTo, deco);
  } else if (lay === "bigword") {
    // One huge word at the top, the rest small underneath, and the person in front of the big word.
    if (!cover) {
      scrimY(ctx, 0, 760, 0.5, 0);
      mixedBlock(ctx, plain, family, { w: W - 160, maxH: 800, max: sz(54), min: lo(54, 30), lh: 1.3, x: 70, top: 110, align: "left", colour: () => white });
    } else {
      scrimY(ctx, 0, H * 0.55, 0.45, 0);
      const bigW = words[0].toUpperCase();
      let s = sz(400);
      for (; s > sz(120); s -= 8) { ctx.font = `${s}px "${family}", serif`; if (ctx.measureText(bigW).width <= W - 120) break; }
      ctx.font = `${s}px "${family}", serif`; ctx.fillStyle = white; ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
      ctx.fillText(bigW, 60, 70 + s * 0.8);
      if (subj && !deco?.nc) putSubject(ctx, subj, kind, fadeTo, deco); // the person stands in front of the big word, the small words stay readable on top of her
      const rest: Tok[] = words.slice(1).map((t, i, a) => ({ t, it: false, b: i === a.length - 1 }));
      if (rest.length) mixedBlock(ctx, rest, family, { w: 560, maxH: 460, max: sz(60), min: lo(60, 30), lh: 1.2, x: 70, top: 70 + s * 0.95 + 20, align: "left", colour: () => white });
    }
    if (kind !== 0 && subj && !deco?.nc) putSubject(ctx, subj, kind, fadeTo, deco);
  } else {
    // Bold capitals at the bottom left of a black and white photo.
    scrimY(ctx, H * 0.35, H, 0, 0.78);
    const toks: Tok[] = cover ? words.map((t) => ({ t: t.toUpperCase(), it: false, b: true })) : boldAll;
    mixedBlock(ctx, toks, family, { w: W - 170, maxH: cover ? 640 : 780, max: sz(cover ? 130 : 54), min: lo(cover ? 130 : 54, 32), lh: cover ? 0.96 : 1.3, x: 80, top: 0, anchorBottom: H - 150, align: "left", colour: () => white });
  }
}

// The looks that paint their own page: they place the photo themselves.
function drawCustom(ctx: CanvasRenderingContext2D, lay: CustomLay, kind: Kind, text: string, body: boolean, post: DatedPost, b: Brand, hf: string, bf: string, photo: HTMLImageElement | null, subj: Subj | null, deco: Deco | undefined, mp: CanvasGradient | null) {
  const family = body ? bf : hf;
  const cover = kind === 0;
  const col = deco?.bg ?? b.accent;
  const fadeTo = b.page;
  const ts = clamp(deco?.bd?.ts ?? 1, 0.4, 1.15);
  const sz = (n: number) => Math.round(n * ts);
  const lo = (mx: number, mn: number) => Math.min(sz(mx), sz(mn));
  const words = text.split(/\s+/).filter(Boolean);
  const plain: Tok[] = words.map((t) => ({ t, it: false }));
  const white = deco?.tc ?? "#ffffff";
  const fade = (x: number, y: number, w: number, h: number) => { if (FADE[kind] > 0) { ctx.fillStyle = rgba(fadeTo, FADE[kind]); ctx.fillRect(x, y, w, h); } };
  const panelInk = mp ? METAL_INK : deco?.tc ?? (lum(col) > 0.6 ? "#1a1a1a" : paleOf(col));

  if (lay === "mythbubble") {
    // The photo as it is, a Myth bubble and a Fact bubble drawn in chalk above the person.
    if (photo) { const r0 = bandCover(photo.naturalWidth, photo.naturalHeight, deco); ctx.drawImage(photo, r0.x, r0.y, r0.w, r0.h); } else { ctx.fillStyle = b.page; ctx.fillRect(0, 0, W, H); }
    let bright = false;
    try {
      const kk = ctx.canvas.width / W, d = ctx.getImageData(0, 0, Math.round(W * kk), Math.round(620 * kk)).data;
      let sum = 0, n = 0; for (let i = 0; i < d.length; i += 64) { sum += (d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114) / 255; n++; }
      bright = n > 0 && sum / n > 0.5;
    } catch { /* a photo the browser will not read gets pale words */ }
    const ink = mp ? METAL_INK : deco?.tc ?? (bright ? "#1a1a1a" : "#ffffff");
    const chalk = mp ?? (deco?.bg ?? "#ffffff");
    const loop = (cx: number, cy: number, rx: number, ry: number, seed: number, wob: number) => {
      // A rough hand drawn ring that overshoots where it closes, drawn twice so it looks scribbled in chalk.
      for (let pass = 0; pass < 3; pass++) {
        ctx.save(); ctx.strokeStyle = chalk; ctx.lineCap = "round"; ctx.lineJoin = "round";
        ctx.globalAlpha = pass === 2 ? 0.55 : 0.9; ctx.lineWidth = pass === 2 ? 3 : 7; if (pass === 1) ctx.setLineDash([2, 5]);
        ctx.beginPath();
        const steps = 90, turn = Math.PI * 2.16, off = pass * 0.18 + seed;
        for (let i = 0; i <= steps; i++) {
          const t = (i / steps) * turn + off, k = 1 + 0.045 * pass + (i / steps) * 0.05;
          const w = 1 + wob * Math.sin(t * 3 + seed * 5) + wob * 0.6 * Math.sin(t * 5 + pass);
          const px = cx + Math.cos(t) * rx * k * w, py = cy + Math.sin(t) * ry * k * w;
          if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.stroke(); ctx.restore();
      }
    };
    loop(325, 400, 305, 175, 0.4, 0.05);
    loop(800, 300, 255, 190, 1.7, 0.025);
    const mythText = text.replace(/^\s*myth\s*[:\-]\s*/i, "").trim();
    const fs = sentences(post.sl?.[0] ?? post.c);
    const factText = (fs[0] && fs[0].length > 150 ? fs[0] : fs.slice(0, 2).join(" ").length > 150 ? fs[0] : fs.slice(0, 2).join(" ")) || post.q;
    const put = (cx: number, top: number, w: number, maxH: number, head: string, body: string) => {
      const hfit = mixedFit(ctx, [{ t: head, it: false, b: true }], hf, { w, maxH: 120, max: sz(92), min: sz(92), lh: 1 });
      mixedDraw(ctx, hfit, hf, { lh: 1, x: cx, top, align: "center", colour: () => ink });
      const tk: Tok[] = body.split(/\s+/).filter(Boolean).map((t) => ({ t, it: false }));
      mixedBlock(ctx, tk, bf, { w, maxH, max: sz(44), min: lo(44, 22), lh: 1.2, x: cx, top: top + hfit.total + 18, align: "center", colour: () => ink });
    };
    put(320, 255, 430, 170, "MYTH", mythText);
    put(805, 150, 400, 190, "FACT", factText);
  } else if (lay === "mythfact") {
    // Her Myth and Fact template: the photo under a tint of the clinic's page colour, a Myth box and a Fact box, each with a hand drawn mark.
    const tint = deco?.bg ?? b.page;
    if (photo) { const r0 = bandCover(photo.naturalWidth, photo.naturalHeight, deco); ctx.drawImage(photo, r0.x, r0.y, r0.w, r0.h); } else { ctx.fillStyle = tint; ctx.fillRect(0, 0, W, H); }
    ctx.fillStyle = rgba(tint, photo ? 0.74 : 1); ctx.fillRect(0, 0, W, H);
    const ink = mp ? METAL_INK : deco?.tc ?? onColour(tint);
    const mythText = text.replace(/^\s*myth\s*[:\-]\s*/i, "").trim();
    const fs = sentences(post.sl?.[0] ?? post.c);
    const factText = (fs[0] && fs[0].length > 190 ? fs[0] : fs.slice(0, 2).join(" ").length > 190 ? fs[0] : fs.slice(0, 2).join(" ")) || post.q;
    const box = (y: number, h: number, head: string, body: string, mark: "x" | "tick") => {
      ctx.save(); ctx.strokeStyle = rgba(ink, 0.75); ctx.lineWidth = 3; roundRect(ctx, 170, y, 740, h, 40); ctx.stroke(); ctx.restore();
      const hf2 = mixedFit(ctx, [{ t: head, it: false }], hf, { w: 640, maxH: 130, max: sz(112), min: sz(112), lh: 1 });
      mixedDraw(ctx, hf2, hf, { lh: 1, x: W / 2, top: y + 62, align: "center", colour: () => ink });
      const tk: Tok[] = body.split(/\s+/).filter(Boolean).map((t) => ({ t, it: false }));
      mixedBlock(ctx, tk, bf, { w: 650, maxH: h - 270, max: sz(46), min: lo(46, 24), lh: 1.25, x: W / 2, top: y + 215, align: "center", colour: () => ink });
      // The hand drawn mark on the corner: two rough brush strokes for the cross, a tick for the fact.
      ctx.save(); ctx.strokeStyle = mp ?? ink; ctx.lineCap = "round"; ctx.lineJoin = "round";
      const mx = 262, my = y - 8;
      if (mark === "x") {
        ctx.lineWidth = 16; ctx.beginPath(); ctx.moveTo(mx - 36, my - 40); ctx.quadraticCurveTo(mx, my, mx + 40, my + 42); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(mx + 38, my - 42); ctx.quadraticCurveTo(mx + 4, my + 2, mx - 40, my + 40); ctx.stroke();
        ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(mx - 30, my - 34); ctx.lineTo(mx + 34, my + 36); ctx.stroke();
      } else {
        ctx.lineWidth = 18; ctx.beginPath(); ctx.moveTo(mx - 44, my + 4); ctx.lineTo(mx - 8, my + 44); ctx.lineTo(mx + 56, my - 44); ctx.stroke();
        ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(mx - 36, my - 4); ctx.lineTo(mx - 6, my + 30); ctx.lineTo(mx + 50, my - 36); ctx.stroke();
      }
      ctx.restore();
    };
    box(200, 435, "Myth", mythText, "x");
    box(712, 436, "Fact", factText, "tick");
  } else if (lay === "silhouette") {
    // A soft glow behind a dark silhouette, small words at the top.
    const base = ctx.createLinearGradient(0, 0, 0, H); base.addColorStop(0, "#b4b4b4"); base.addColorStop(1, "#141414");
    ctx.fillStyle = base; ctx.fillRect(0, 0, W, H);
    const glow = deco?.mc ? (deco?.bg ? col : liftOf(col)) : "#ffffff";
    const rg = ctx.createRadialGradient(W / 2, 640, 20, W / 2, 640, 900);
    rg.addColorStop(0, rgba(glow, 0.97)); rg.addColorStop(0.45, rgba(glow, 0.55)); rg.addColorStop(1, rgba(glow, 0));
    ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
    if (subj) {
      const r = placeSubject(subj, W * 0.4 * (deco?.bd?.iz ?? 1), W * 0.5 + (deco?.bd?.ix ?? 0), 740 + (deco?.bd?.iy ?? 0));
      const tmp = document.createElement("canvas"); tmp.width = W; tmp.height = H;
      const t2 = tmp.getContext("2d")!;
      t2.drawImage(subj.cut, r.x, r.y, r.w, r.h);
      t2.globalCompositeOperation = "source-atop"; t2.fillStyle = "rgba(10,10,10,0.95)"; t2.fillRect(0, 0, W, H);
      ctx.drawImage(tmp, 0, 0);
    } else if (photo) {
      const k = Math.max(W / photo.naturalWidth, H / photo.naturalHeight);
      ctx.drawImage(photo, (W - photo.naturalWidth * k) / 2, (H - photo.naturalHeight * k) / 2, photo.naturalWidth * k, photo.naturalHeight * k);
      ctx.fillStyle = "rgba(0,0,0,0.72)"; ctx.fillRect(0, 0, W, H);
    }
    fade(0, 0, W, H);
    const ink = deco?.tc ?? (kind >= 5 && lum(b.page) < 0.3 ? "#ffffff" : "#111111");
    mixedBlock(ctx, plain, family, { w: 700, maxH: cover ? 420 : 640, max: sz(cover ? 58 : 40), min: lo(cover ? 58 : 40, 28), lh: 1.4, x: W / 2, top: 150, align: "center", colour: () => ink });
  } else if (lay === "frame") {
    // A thick frame in the colour round the photo, tall capitals at the bottom with the last words in the accent colour.
    ctx.fillStyle = mp ?? col; ctx.fillRect(0, 0, W, H);
    const m = 46, rw = W - m * 2, rh = H - m * 2;
    ctx.save(); roundRect(ctx, m, m, rw, rh, 28); ctx.clip();
    if (photo) photoIn(ctx, photo, m, m, rw, rh, deco?.bw); else { ctx.fillStyle = b.page; ctx.fillRect(m, m, rw, rh); }
    fade(m, m, rw, rh);
    scrimY(ctx, H * 0.42, H - m, 0, 0.74);
    ctx.restore();
    const toks: Tok[] = words.map((t, i) => ({ t: cover ? t.toUpperCase() : t, it: false, hi: cover && i >= words.length - 2 }));
    mixedBlock(ctx, toks, family, { w: W - 210, maxH: cover ? 640 : 780, max: sz(cover ? 150 : 54), min: lo(cover ? 150 : 54, 32), lh: cover ? 0.95 : 1.3, x: 100, top: 0, anchorBottom: H - 110, align: "left", colour: (tk) => (tk.hi ? (mp ?? (deco?.bg ? col : liftOf(col))) : white) });
  } else if (lay === "panel") {
    // The photo on top, a solid colour panel along the bottom with the words in a pale tint of the colour.
    const ph = Math.round(H * clamp(deco?.ph ?? 0.34, 0.2, 0.6)), py = H - ph;
    if (photo) photoIn(ctx, photo, 0, 0, W, py, deco?.bw); else { ctx.fillStyle = b.page; ctx.fillRect(0, 0, W, py); }
    fade(0, 0, W, py);
    ctx.fillStyle = mp ?? col; ctx.fillRect(0, py, W, ph);
    const fit = mixedFit(ctx, plain, family, { w: W - 140, maxH: ph - 90, max: sz(cover ? 112 : 48), min: lo(cover ? 112 : 48, 30), lh: cover ? 1.06 : 1.3 });
    mixedDraw(ctx, fit, family, { lh: cover ? 1.06 : 1.3, x: 70, top: py + (ph - fit.total) / 2, align: "left", colour: () => panelInk });
  } else if (lay === "sidepanel") {
    // The same with the panel down the left or right side.
    const pw = Math.round(W * clamp(deco?.ph ?? 0.4, 0.25, 0.6)), right = (deco?.sd ?? "r") === "r";
    const px = right ? W - pw : 0, ax = right ? 0 : pw, aw = W - pw;
    if (photo) photoIn(ctx, photo, ax, 0, aw, H, deco?.bw); else { ctx.fillStyle = b.page; ctx.fillRect(ax, 0, aw, H); }
    fade(ax, 0, aw, H);
    ctx.fillStyle = mp ?? col; ctx.fillRect(px, 0, pw, H);
    const fit = mixedFit(ctx, plain, family, { w: pw - 100, maxH: H - 200, max: sz(cover ? 96 : 44), min: lo(cover ? 96 : 44, 28), lh: cover ? 1.06 : 1.32 });
    mixedDraw(ctx, fit, family, { lh: cover ? 1.06 : 1.32, x: px + 50, top: (H - fit.total) / 2, align: "left", colour: () => panelInk });
  } else {
    // A tilted print in a white frame on a soft coloured page, the words running up the left side.
    const bg = deco?.bg ?? paleOf(b.accent);
    ctx.fillStyle = mp ?? bg; ctx.fillRect(0, 0, W, H);
    grain(ctx, 0.2);
    const cx = W * 0.6, cy = H * 0.47, fw = 640, fh = 880;
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(0.044);
    ctx.shadowColor = "rgba(0,0,0,0.3)"; ctx.shadowBlur = 40; ctx.shadowOffsetY = 14;
    ctx.fillStyle = "#ffffff"; ctx.fillRect(-fw / 2 - 28, -fh / 2 - 28, fw + 56, fh + 56 + 60);
    ctx.shadowColor = "transparent"; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
    if (photo) photoIn(ctx, photo, -fw / 2, -fh / 2, fw, fh, deco?.bw); else { ctx.fillStyle = b.page; ctx.fillRect(-fw / 2, -fh / 2, fw, fh); }
    fade(-fw / 2, -fh / 2, fw, fh);
    ctx.restore();
    const ink = mp ? METAL_INK : deco?.tc ?? onColour(bg);
    const toks: Tok[] = words.map((t, i) => ({ t: cover ? t.toUpperCase() : t, it: cover && i >= words.length - 2, b: !(cover && i >= words.length - 2), hi: cover && i >= words.length - 2 }));
    // The words are drawn turned, so her "move the words" slider is turned with them to keep left meaning left.
    ctx.save(); ctx.translate(60, 1200); ctx.rotate(-Math.PI / 2);
    const fit = mixedFit(ctx, toks, family, { w: 940, maxH: 200, max: sz(cover ? 118 : 40), min: lo(cover ? 118 : 40, 26), lh: 1.0 });
    mixedDraw(ctx, fit, family, { lh: 1.0, x: 0, top: 0, align: "left", colour: (tk) => (tk.hi ? b.accent : ink) });
    ctx.restore();
  }
  void post;
}

type Kind = 0 | 1 | 2 | 3 | 4 | 5 | 6;
const KINDS: Kind[] = [0, 1, 2, 3, 4, 5, 6];
// Same photo on every slide, a little more faded each time, and the last slide is the call to action.
const FADE = [0, 0.1, 0.2, 0.3, 0.42, 0.55, 0.85];
const sentences = (c: string) => c.split(/(?<=[.!?])\s+/).filter(Boolean);
function slideTextFor(post: DatedPost, kind: Kind, deco?: Deco) { const s = slideText(post, kind); return kind === 0 && deco?.tt?.trim() ? { ...s, text: deco.tt.trim() } : s; } // a title she typed in replaces the hook on the cover
function slideText(post: DatedPost, kind: Kind): { text: string; body: boolean } {
  if (kind === 0) return { text: post.h, body: false };
  if (kind <= 3) return { text: post.sl?.[kind - 1] ?? sentences(post.c)[kind - 1] ?? post.q, body: true };
  if (kind === 4) return { text: post.q, body: false };
  if (kind === 5) return { text: "Save this one for later", body: false };
  return { text: ctaLine(post), body: false };
}
type Lay = AnnualLayout;
const ALL_LAYS: Lay[] = ["gradient", "box", "column", "overlap", "mono", "split", "recap", "blocks", "band", "sparkle", "tight", "speech", "closed", "linequote", "silhouette", "frame", "serif", "panel", "twoblock", "behind", "bigword", "collage", "sidepanel", "boldcaps"];
const needsCut = (l: Lay) => l === "overlap" || l === "mono" || l === "split" || l === "band" || l === "silhouette" || l === "behind" || l === "bigword";
const MORE: Lay[] = ["speech", "closed", "linequote", "serif", "twoblock", "behind", "bigword", "boldcaps"];
const CUSTOM: Lay[] = ["silhouette", "frame", "panel", "sidepanel", "collage", "mythfact", "mythbubble"];
const STYLED: Lay[] = ["recap", "blocks", "band", "sparkle", "tight"];

function layoutFor(b: Brand, post: DatedPost, deco?: Deco): Lay {
  if (deco?.lay) return deco.lay; // a layout picked on the post itself beats the client's style
  if (post.myth || post.mf) return "mythfact"; // every Myths post opens on the Myth and Fact template unless she picks another
  if (b.layout !== "mix") return b.layout;
  return ALL_LAYS[(post.month + post.idx) % ALL_LAYS.length];
}


// The client's logo from their preset, kept in the same corner on every slide. Off unless the client has chosen a corner.
const logoCache = new Map<string, Promise<HTMLImageElement | null>>();
function loadLogo(url: string): Promise<HTMLImageElement | null> {
  let hit = logoCache.get(url);
  if (!hit) {
    hit = new Promise((resolve) => { const img = new Image(); img.crossOrigin = "anonymous"; img.onload = () => resolve(img); img.onerror = () => resolve(null); img.src = url; });
    logoCache.set(url, hit);
  }
  return hit;
}
async function drawClientLogo(canvas: HTMLCanvasElement, b: Brand): Promise<void> {
  if (!b.logo || b.logo === "off" || !b.logoUrl) return;
  const img = await loadLogo(b.logoUrl);
  if (!img) return;
  const ctx = canvas.getContext("2d")!;
  ctx.setTransform(canvas.width / W, 0, 0, canvas.width / W, 0, 0);
  const box = b.logoSize ?? 200, m = 48; // longest side in pixels on the 1080 wide slide, and the margin from the edge
  const sc = Math.min(box / img.naturalWidth, box / img.naturalHeight);
  const w = img.naturalWidth * sc, h = img.naturalHeight * sc;
  const x = b.logo === "br" || b.logo === "tr" ? W - m - w : m;
  const y = b.logo === "br" || b.logo === "bl" ? H - m - h : m;
  ctx.save();
  ctx.drawImage(img, x, y, w, h);
  ctx.restore();
}

// One slide: a full bleed photo with the words in a gradient, a floating box or a column.
// Draws the slide, then her subtitle line on top if she wrote one.
async function drawSlide(canvas: HTMLCanvasElement, kind: Kind, post: DatedPost, b: Brand, width: number, photo: HTMLImageElement | null, deco?: Deco, subj: Subj | null = null): Promise<void> {
  await drawSlideBase(canvas, kind, post, b, width, photo, deco, subj);
  await drawClientLogo(canvas, b);
  const sub = deco?.st?.trim();
  if (!sub || kind !== 0) return;
  const ctx = canvas.getContext("2d")!;
  delete (ctx as unknown as { fillText?: unknown }).fillText; // the subtitle has its own up or down, so it does not follow the title nudge
  const family = fontById(b.body).family;
  try { await document.fonts.load(`40px "${family}"`); } catch { /* falls back */ }
  ctx.setTransform(canvas.width / W, 0, 0, canvas.width / W, 0, 0);
  const size = Math.round(deco?.ss ?? 48), al = deco?.sa ?? "c", x = al === "l" ? 80 : al === "r" ? W - 80 : W / 2;
  const toks: Tok[] = sub.split(/\s+/).map((t) => ({ t, it: false }));
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.35)"; ctx.shadowBlur = 14;
  mixedBlock(ctx, toks, family, { w: W - 200, maxH: 300, max: size, min: Math.min(size, 28), lh: 1.25, x, top: H - 400 + (deco?.sy ?? 0), align: al === "l" ? "left" : al === "r" ? "right" : "center", colour: () => ((deco?.mt && deco?.mtx ? metalGrad(ctx, deco.mt) : deco?.sc ?? "#ffffff") as unknown as string) });
  ctx.restore();
}

async function drawSlideBase(canvas: HTMLCanvasElement, kind: Kind, post: DatedPost, b: Brand, width: number, photo: HTMLImageElement | null, deco?: Deco, subj: Subj | null = null): Promise<void> {
  const hf = fontById(b.head).family;
  const bf = fontById(b.body).family;
  try { await Promise.all([document.fonts.load(`60px "${hf}"`), document.fonts.load(`40px "${bf}"`)]); } catch { /* fonts fall back */ }
  const k = width / W;
  canvas.width = Math.round(W * k);
  canvas.height = Math.round(H * k);
  const ctx = canvas.getContext("2d")!;
  ctx.setTransform(k, 0, 0, k, 0, 0);
  delete canvas.dataset.box;
  const mtKind = deco?.mt ?? (b.metal || undefined); // a post's own finish wins, otherwise the client's writing finish
  const metal = mtKind ? metalGrad(ctx, mtKind) : null;
  const mPanel = metal && deco?.mpn ? metal : null; // metallic bands, panels and backgrounds
  const mText = metal && (deco?.mt ? deco?.mtx : true) ? metal : null; // metallic text
  const tdx = deco?.tx?.dx ?? 0, tdy = deco?.tx?.dy ?? 0; // the words can be moved on every look
  if (mText || tdx || tdy) {
    const ft = ctx.fillText.bind(ctx);
    ctx.fillText = ((t: string, x: number, y: number, mw?: number) => { if (mText) ctx.fillStyle = mText; ft(t, x + tdx, y + tdy, mw); }) as typeof ctx.fillText;
  }
  let lay0 = layoutFor(b, post, deco);
  if ((lay0 === "mythfact" || lay0 === "mythbubble") && kind !== 0) lay0 = b.layout === "mix" || b.layout === "mythfact" || b.layout === "mythbubble" ? "gradient" : (b.layout as Lay); // only the cover is Myth and Fact, the other slides use the client's own look
  if ((lay0 === "overlap" || lay0 === "mono" || lay0 === "split")) {
    const st = slideTextFor(post, kind, deco);
    drawLook(ctx, canvas, lay0 as "overlap" | "mono" | "split", kind, st.text, st.body, b, hf, bf, photo, subj, deco, mPanel);
    return;
  }
  if (CUSTOM.includes(lay0)) {
    const stc = slideTextFor(post, kind, deco);
    drawCustom(ctx, lay0 as CustomLay, kind, stc.text, stc.body, post, b, hf, bf, photo, subj, deco, mPanel);
    return;
  }
  const panel = panelColour(lay0, b, deco); // this post's own colour for the gradient, box or column
  const ink = mPanel ? METAL_INK : deco?.tc ?? (deco?.bg ? onColour(deco.bg) : b.text);
  const fadeTo = lay0 === "gradient" ? panel : b.page;
  ctx.fillStyle = b.page;
  ctx.fillRect(0, 0, W, H);
  if (photo) {
    { const r0 = bandCover(photo.naturalWidth, photo.naturalHeight, deco); ctx.drawImage(photo, r0.x, r0.y, r0.w, r0.h); } // her photo zoom and nudges work on every look
    if (deco?.bw || lay0 === "linequote" || lay0 === "boldcaps") { // black and white, done by hand because Safari ignores ctx.filter
      try {
        const id = ctx.getImageData(0, 0, canvas.width, canvas.height), d = id.data;
        for (let i = 0; i < d.length; i += 4) { const g = d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114; d[i] = d[i + 1] = d[i + 2] = g; }
        ctx.putImageData(id, 0, 0);
      } catch { /* a photo the browser will not read stays in colour */ }
    }
    if (FADE[kind] > 0 && lay0 !== "serif") { ctx.fillStyle = rgba(fadeTo, FADE[kind]); ctx.fillRect(0, 0, W, H); }
  }

  if (MORE.includes(lay0)) {
    const stm = slideTextFor(post, kind, deco);
    drawMore(ctx, lay0 as MoreLay, kind, stm.text, stm.body, b, hf, bf, photo, subj, deco, fadeTo, mPanel);
    return;
  }

  if (STYLED.includes(lay0)) {
    const st0 = slideTextFor(post, kind, deco);
    drawStyled(ctx, lay0 as "recap" | "blocks" | "band" | "sparkle" | "tight", kind, st0.text, st0.body, post, b, hf, bf, subj, deco, fadeTo, mPanel);
    return;
  }
  const lay = lay0;
  const { text, body } = slideTextFor(post, kind, deco);
  const family = body ? bf : hf;
  const nov = !!post.nov && kind === 0;
  const [max, min, lh] = nov ? [128, 64, 1.1] : kind === 0 ? [104, 56, 1.18] : body ? [68, 40, 1.45] : [92, 52, 1.2];
  // A novelty post has a big line and a smaller line under it. Everything else is one block of words.
  const items = (cap: number, maxH: number): Item[] => {
    const main: Item = { text, family, colour: ink, max: Math.min(max, cap), min, lh, maxH: nov && post.s ? maxH * 0.7 : maxH };
    return nov && post.s ? [main, { text: post.s, family: bf, colour: ink, max: 56, min: 34, lh: 1.3, maxH: maxH * 0.3 }] : [main];
  };
  const gap = 30;
  const name = (x: number, y: number) => {
    if (!b.clinic) return;
    ctx.font = `30px "${bf}", sans-serif`; ctx.textAlign = "left"; ctx.fillStyle = b.accent; ctx.fillText(b.clinic.toUpperCase(), x, y);
  };

  if (lay === "gradient") {
    const st = stackMeasure(ctx, items(999, 640), W - 180, gap);
    const grad = ctx.createLinearGradient(0, H * 0.3, 0, H * 0.78);
    grad.addColorStop(0, rgba(panel, 0));
    grad.addColorStop(1, rgba(panel, 0.97));
    ctx.fillStyle = grad;
    ctx.fillRect(0, H * 0.3, W, H * 0.7);
    const bottom = H - 150;
    const top = bottom - st.total;
    stackDraw(ctx, st, 90, top);
    name(90, H - 90);
  } else if (lay === "box") {
    let bw = Math.min(W - 40, Math.max(360, deco?.box?.w ?? W - 180));
    if (deco?.box?.w === undefined) { // until she drags the edges, the box wraps snugly round the words and their font
      const st0 = stackMeasure(ctx, items(999, 600), W - 180 - 88, gap);
      let mw = 0;
      for (const p of st0.parts) { ctx.font = `${p.m.size}px "${p.it.family}", sans-serif`; for (const ln of p.m.lines) mw = Math.max(mw, ctx.measureText(ln).width); }
      bw = Math.min(W - 180, Math.max(360, Math.ceil(mw) + (mw + 88 < 600 ? 88 : 120) + 8));
    }
    const pad = bw < 600 ? 44 : 60;
    const st = stackMeasure(ctx, items(999, 600), bw - pad * 2, gap);
    const auto = st.total + 220; // as tall as its words need, or taller if she has stretched it
    const bh = Math.min(H - 80, Math.max(auto, deco?.box?.h ?? 0));
    const by = Math.min(H - bh - 40, Math.max(40, (H - bh) / 2 + (deco?.box?.dy ?? 0))); // the box can be dragged, never off the slide
    const bx = Math.min(W - bw - 20, Math.max(20, (W - bw) / 2 + (deco?.box?.dx ?? 0)));
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.25)"; ctx.shadowBlur = 40; ctx.shadowOffsetY = 12;
    ctx.fillStyle = mPanel ?? rgba(panel, 0.95);
    roundRect(ctx, bx, by, bw, bh, 28);
    ctx.fill();
    ctx.restore();
    stackDraw(ctx, st, bx + pad, by + 110 + (bh - auto) / 2);
    name(bx + pad, by + bh - 50);
    canvas.dataset.box = JSON.stringify({ x: bx, y: by, w: bw, h: bh, x0: (W - bw) / 2, minX: 20, maxX: W - bw - 20, y0: (H - bh) / 2, minY: 40, maxY: H - bh - 40, minW: 360, maxW: W - 40, minH: auto, maxH: H - 80 });
  } else {
    const pw = Math.min(W, Math.max(340, deco?.col?.w ?? Math.round(W * 0.58)));
    const pad = pw < 520 ? 44 : 80;
    const cx = Math.min(W - pw, Math.max(0, deco?.col?.dx ?? 0)); // the column slides left and right
    ctx.fillStyle = mPanel ?? rgba(panel, 0.96);
    ctx.fillRect(cx, 0, pw, H);
    const st = stackMeasure(ctx, items(92, 800), pw - pad * 2, gap);
    const top = (H - st.total) / 2;
    stackDraw(ctx, st, cx + pad, top);
    name(cx + pad, H - 90);
    canvas.dataset.box = JSON.stringify({ col: true, x: cx, y: 0, w: pw, h: H, x0: 0, minX: 0, maxX: W - pw, minW: 340, maxW: W });
  }
}

type BoxRect = { col?: boolean; x: number; y: number; w: number; h: number; x0: number; minX: number; maxX: number; y0?: number; minY?: number; maxY?: number; minW?: number; maxW?: number; minH?: number; maxH?: number };
const EDGE = 44; // how close to an edge a press counts as grabbing that edge to resize

// Which edges of the box or column a press is on. A press in the middle picks the whole thing up to move it.
function edgesAt(p: { x: number; y: number }, bx: BoxRect) {
  if (bx.col) {
    const l = bx.x > 0 && Math.abs(p.x - bx.x) < EDGE, r = bx.x + bx.w < W && Math.abs(p.x - (bx.x + bx.w)) < EDGE;
    return { l, r, t: false, b: false };
  }
  return { l: p.x - bx.x < EDGE, r: bx.x + bx.w - p.x < EDGE, t: p.y - bx.y < EDGE, b: bx.y + bx.h - p.y < EDGE };
}
function Thumb({ post, brand, photoUrl, kind = 0, width = 360, onDeco }: { post: DatedPost; brand: Brand; photoUrl: string; kind?: Kind; width?: number; onDeco?: (d: Deco) => void }) {
  const base = brand.deco[post.id];
  const ref = useRef<HTMLCanvasElement>(null);
  type Grab = { dx: number; dy: number; moved: boolean; size?: { l: boolean; r: boolean; t: boolean; b: boolean; start: BoxRect } };
  const grab = useRef<Grab | null>(null);
  const [live, setLive] = useState<Deco | null>(null); // the layout while the box or column is being dragged
  const deco = live ?? base;
  const run = useRef(0);
  useEffect(() => {
    if (!ref.current) return;
    const mine = ++run.current;
    const t = window.setTimeout(async () => {
      const im = await loadPhoto(photoUrl);
      if (ref.current && mine === run.current) {
        await drawSlide(ref.current, kind, post, brand, width, im, deco);
        // The three cut-out looks draw first with the whole photo, then again once she has been lifted out of it.
        if (im && needsCut(layoutFor(brand, post, deco)) && !deco?.nc) {
          const sj = await subjectFor(photoUrl, im);
          if (sj && ref.current && mine === run.current) await drawSlide(ref.current, kind, post, brand, width, im, deco, sj);
        }
      }
    }, live ? 0 : 120);
    return () => window.clearTimeout(t);
  }, [post, brand, kind, photoUrl, width, deco, live]);

  const at = (e: React.PointerEvent) => {
    const r = ref.current!.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H };
  };
  const boxRect = () => {
    try { return ref.current?.dataset.box ? (JSON.parse(ref.current.dataset.box) as BoxRect) : null; } catch { return null; }
  };
  const down = (e: React.PointerEvent) => {
    if (!onDeco) return;
    const p = at(e);
    const bx = boxRect(); // a press on the floating box or the column picks it up
    if (!bx || p.x < bx.x || p.x > bx.x + bx.w || p.y < bx.y || p.y > bx.y + bx.h) return;
    const ed = edgesAt(p, bx);
    grab.current = { dx: bx.x - p.x, dy: bx.y - p.y, moved: false, size: ed.l || ed.r || ed.t || ed.b ? { ...ed, start: bx } : undefined };
    ref.current!.setPointerCapture(e.pointerId);
    e.preventDefault();
  };
  const move = (e: React.PointerEvent) => {
    const g = grab.current;
    if (!g) return;
    const p = at(e);
    g.moved = true;
    const bx = boxRect();
    if (!bx) return;
    if (g.size) { // dragging an edge: the opposite edge stays where it was
      const { l, r, t, b, start: s0 } = g.size;
      let x1 = s0.x, x2 = s0.x + s0.w, y1 = s0.y, y2 = s0.y + s0.h;
      const minW = s0.minW ?? 340, maxW = s0.maxW ?? W;
      if (r) x2 = Math.min(s0.col ? W : W - 20, Math.max(x1 + minW, Math.min(p.x, x1 + maxW)));
      if (l) x1 = Math.max(s0.col ? 0 : 20, Math.min(x2 - minW, Math.max(p.x, x2 - maxW)));
      if (s0.col) { setLive({ ...(base ?? NO_DECO), col: { dx: x1, w: x2 - x1 } }); return; }
      const minH = s0.minH ?? 300;
      if (b) y2 = Math.min(H - 40, Math.max(y1 + minH, p.y));
      if (t) y1 = Math.max(40, Math.min(y2 - minH, p.y));
      const nw = x2 - x1, nh = y2 - y1;
      setLive({ ...(base ?? NO_DECO), box: { dx: x1 - (W - nw) / 2, dy: y1 - (H - nh) / 2, w: nw, h: nh } });
      return;
    }
    const nx = Math.min(bx.maxX, Math.max(bx.minX, p.x + g.dx));
    if (bx.col) { setLive({ ...(base ?? NO_DECO), col: { ...(base?.col ?? {}), w: base?.col?.w ?? bx.w, dx: nx } }); return; }
    const ny = Math.min(bx.maxY!, Math.max(bx.minY!, p.y + g.dy));
    setLive({ ...(base ?? NO_DECO), box: { ...(base?.box ?? { dx: 0, dy: 0 }), dx: nx - bx.x0, dy: ny - bx.y0! } });
  };
  const up = () => {
    const g = grab.current;
    if (!g) return;
    if (g.moved && live && onDeco) onDeco(live);
    setLive(null);
    window.setTimeout(() => { grab.current = null; }, 0); // lets the click that follows a drag be ignored
  };
  const hover = (e: React.PointerEvent) => {
    if (!onDeco || grab.current || !ref.current) return;
    const p = at(e);
    const bx = boxRect();
    const onBox = !!bx && p.x >= bx.x && p.x <= bx.x + bx.w && p.y >= bx.y && p.y <= bx.y + bx.h;
    let cur = "";
    if (onBox && bx) {
      const { l, r, t, b } = edgesAt(p, bx);
      cur = (l || r) && (t || b) ? ((l && t) || (r && b) ? "nwse-resize" : "nesw-resize") : l || r ? "ew-resize" : t || b ? "ns-resize" : "grab";
    }
    ref.current.style.cursor = cur;
  };
  return (
    <canvas
      ref={ref}
      className="w-full h-auto rounded-md border border-border/40"
      style={{ aspectRatio: `${W} / ${H}`, touchAction: onDeco && (["box", "column", "split"] as Lay[]).includes(layoutFor(brand, post, base)) ? "none" : undefined }}
      onPointerDown={down}
      onPointerMove={(e) => { move(e); hover(e); }}
      onPointerUp={up}
      onPointerCancel={up}
      onClickCapture={(e) => { if (grab.current) { e.preventDefault(); e.stopPropagation(); } }}
    />
  );
}

async function uploadPngs(dataUrls: string[], names: string[]): Promise<string[]> {
  const urls: string[] = [];
  for (let i = 0; i < dataUrls.length; i += 3) {
    const images = dataUrls.slice(i, i + 3).map((base64, j) => ({ name: names[i + j], base64 }));
    const res = await fetch(`${BASE}/api/content/upload-image`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ images }) });
    if (!res.ok) { const d = await res.json().catch(() => ({ error: `Upload failed (${res.status})` })); throw new Error(d.error || "Upload failed"); }
    const d = await res.json();
    urls.push(...(d.results ?? []).map((r: { url: string }) => r.url));
  }
  return urls;
}

async function renderAndUpload(post: DatedPost, brand: Brand, slug: string, photoUrl: string): Promise<string[]> {
  const im = await loadPhoto(photoUrl);
  const sj = im && needsCut(layoutFor(brand, post, brand.deco[post.id])) && !brand.deco[post.id]?.nc ? await subjectFor(photoUrl, im) : null;
  const shots: string[] = [];
  for (const kind of post.nov ? [0 as Kind] : KINDS) {
    const c = document.createElement("canvas");
    await drawSlide(c, kind, post, brand, W, im, brand.deco[post.id], sj);
    try { shots.push(c.toDataURL("image/png")); } catch { throw new Error("A photo would not export. Pick a different approved photo."); }
  }
  return uploadPngs(shots, shots.map((_, n) => `annual-${slug}-${post.id}-${n + 1}-${Date.now()}.png`));
}

// Downloads one post's slides as PNG files, exactly as they are drawn on screen.
async function downloadPost(post: DatedPost, brand: Brand, photoUrl: string) {
  const id = toast.loading("Getting your download ready");
  try {
    const im = await loadPhoto(photoUrl);
    const sj = im && needsCut(layoutFor(brand, post, brand.deco[post.id])) && !brand.deco[post.id]?.nc ? await subjectFor(photoUrl, im) : null;
    const kinds = post.nov ? [0 as Kind] : KINDS;
    for (const [n, kind] of kinds.entries()) {
      const c = document.createElement("canvas");
      await drawSlide(c, kind, post, brand, W, im, brand.deco[post.id], sj);
      const blob: Blob | null = await new Promise((res) => { try { c.toBlob(res, "image/png"); } catch { res(null); } });
      if (!blob) throw new Error("A photo would not export. Pick a different approved photo.");
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `${post.id}-${n + 1}.png`;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      await new Promise((r) => setTimeout(r, 350)); // browsers drop downloads fired too close together
    }
    toast.success(kinds.length === 1 ? "Downloaded" : `Downloaded ${kinds.length} slides`, { id });
  } catch (e) {
    toast.error(e instanceof Error ? e.message : "Could not download", { id });
  }
}

const pretty = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
const inputCls = "rounded-md border border-border/50 bg-background px-3 py-2 text-sm w-full";

// A font list where every name is written in its own font, so she can see what she is choosing.
// Works without a mouse: arrows, Page Up/Down, Home/End, typing a letter, Enter to pick, Escape to close.
function FontPick({ value, onChange, disabled }: { value: string; onChange: (id: string) => void; disabled?: boolean }) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const typed = useRef({ text: "", at: 0 });
  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", away);
    return () => document.removeEventListener("mousedown", away);
  }, [open]);
  // Start on the current font and put the keyboard focus in the list.
  useEffect(() => {
    if (!open) return;
    setActive(Math.max(0, SUITE_FONTS.findIndex((f) => f.id === value)));
    list.current?.focus();
  }, [open]);
  // Keep the highlighted font in view as she moves through the list.
  useEffect(() => {
    if (!open) return;
    list.current?.querySelector<HTMLElement>(`[data-i="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [open, active]);
  const close = () => { setOpen(false); btn.current?.focus(); };
  const pick = (i: number) => { onChange(SUITE_FONTS[i].id); close(); };
  const last = SUITE_FONTS.length - 1;
  const onListKey = (e: React.KeyboardEvent) => {
    const k = e.key;
    if (k === "ArrowDown") setActive((a) => Math.min(last, a + 1));
    else if (k === "ArrowUp") setActive((a) => Math.max(0, a - 1));
    else if (k === "PageDown") setActive((a) => Math.min(last, a + 8));
    else if (k === "PageUp") setActive((a) => Math.max(0, a - 8));
    else if (k === "Home") setActive(0);
    else if (k === "End") setActive(last);
    else if (k === "Enter" || (k === " " && Date.now() - typed.current.at > 700)) pick(active);
    else if (k === "Escape") close();
    else if (k === "Tab") { setOpen(false); return; }
    else if (k.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const now = Date.now();
      typed.current.text = now - typed.current.at > 700 ? k.toLowerCase() : typed.current.text + k.toLowerCase();
      typed.current.at = now;
      const t = typed.current.text;
      const from = t.length === 1 ? active + 1 : active;
      const order = [...SUITE_FONTS.keys()].map((n) => (n + from) % SUITE_FONTS.length);
      const hit = order.find((n) => SUITE_FONTS[n].name.toLowerCase().startsWith(t));
      if (hit !== undefined) setActive(hit);
    } else return;
    e.preventDefault();
  };
  const cur = fontById(value);
  return (
    <div ref={box} className="relative normal-case tracking-normal">
      <button ref={btn} type="button" disabled={disabled} aria-haspopup="listbox" aria-expanded={open}
        onClick={() => setOpen(!open)}
        onKeyDown={(e) => { if (!open && (e.key === "ArrowDown" || e.key === "ArrowUp")) { e.preventDefault(); setOpen(true); } }}
        className={`${inputCls} text-left flex items-center justify-between`} style={{ fontFamily: `"${cur.family}", sans-serif`, fontSize: 18 }}>
        <span className="truncate">{cur.name}</span><span className="text-xs text-muted-foreground ml-2">&#9662;</span>
      </button>
      {open && (
        <ul ref={list} role="listbox" tabIndex={0} aria-activedescendant={`fp-${active}`} onKeyDown={onListKey}
          className="absolute z-50 mt-1 w-full max-h-80 overflow-y-auto rounded-md border border-border/60 bg-background shadow-lg outline-none focus:ring-2 focus:ring-pink-500/40">
          {SUITE_FONTS.map((f, i) => (
            <li key={f.id} id={`fp-${i}`} data-i={i} role="option" aria-selected={f.id === value}>
              <button type="button" tabIndex={-1} onMouseEnter={() => setActive(i)} onClick={() => pick(i)}
                className={`w-full text-left px-3 py-1.5 hover:bg-pink-500/10 ${f.id === value ? "bg-pink-500/15" : ""} ${i === active ? "bg-pink-500/25 ring-1 ring-inset ring-pink-500/50" : ""}`}
                style={{ fontFamily: `"${f.family}", sans-serif`, fontSize: 20 }}>{f.name}</button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function Annual({ mode }: { mode?: "national"; params?: unknown } = {}) {
  const { presets, loading } = usePresets();
  const [clientId, setClientId] = useState<number | null>(null);
  const [month, setMonth] = useState(1);
  const [YEAR, setYear] = useState(DEFAULT_YEAR);
  const [ticked, setTicked] = useState<string[]>([]);
  const [busy, setBusy] = useState<"" | "bank" | "schedule">("");
  const [scheduleItems, setScheduleItems] = useState<SchedulePostPayload[] | null>(null);
  const [scheduleIds, setScheduleIds] = useState<string[]>([]);
  const [scheduleStart, setScheduleStart] = useState("");
  const store = useStore<Record<string, Brand>>("annual-brand", {});
  const [rows, setRows] = useState<Row[]>([]);
  const [shift, setShift] = useState<Record<string, number>>({});
  const [view, setView] = useState<"posts" | "calendar" | "mary">("posts");
  const [dragId, setDragId] = useState("");
  const [overDate, setOverDate] = useState("");

  useEffect(() => { injectSuiteFontCss(); }, []);
  useEffect(() => { if (view === "mary" && !(preset && isMaryClient(preset.name))) setView("posts"); }, [view, clientId]); // eslint-disable-line react-hooks/exhaustive-deps

  const preset = presets.find((p) => p.id === clientId) ?? null;
  // Shown as a tab inside one client's own page (The Ryder Clinic): open on that client and keep it there.
  const forced = useForcedClient();
  useEffect(() => {
    if (!forced || clientId || !presets.length) return;
    const hit = presets.find((x) => forced.pattern.test(x.name) && (!/academy/i.test(x.name) || /academy/i.test(forced.pattern.source)));
    if (hit) setClientId(hit.id);
  }, [forced, presets, clientId]);
  // What every clinician has told us on their Getting to know you form, for the Personal posts. Null until it has loaded.
  const [profiles, setProfiles] = useState<{ clientName: string; answers: PersonalAnswers }[] | null>(null);
  useEffect(() => {
    let live = true;
    fetch(`${BASE}/api/client-profiles`, { headers: authHeaders() })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { profiles?: { clientName: string; answers: PersonalAnswers }[] } | null) => { if (live) setProfiles(Array.isArray(d?.profiles) ? d!.profiles! : null); })
      .catch(() => { if (live) setProfiles(null); });
    return () => { live = false; };
  }, []);
  // Matched by client name, the same way the rest of the tools match a client to their form.
  const profileOf = (name: string) => profiles?.find((x) => sameClientName(x.clientName, name)) ?? null;
  const formState = (name: string): "loading" | "none" | "partial" | "ok" => {
    if (!profiles) return "loading";
    const f = profileOf(name);
    if (!f) return "none";
    return hasPersonal(f.answers) ? "ok" : "partial";
  };
  const personalAns: PersonalAnswers | null = useMemo(() => (preset && profiles ? (profileOf(preset.name)?.answers ?? {}) : null), [preset?.name, profiles]); // eslint-disable-line react-hooks/exhaustive-deps
  const brand: Brand = useMemo(() => (preset ? { ...startingBrand(preset), ...(store.value[String(preset.id)] ?? {}), logoUrl: preset.logoUrl || undefined } : FALLBACK), [preset, store.value]);
  const setBrand = (patch: Partial<Brand>) => { if (preset) store.set({ ...store.value, [String(preset.id)]: { ...brand, ...patch } }); };

  useEffect(() => {
    let live = true;
    fetch(`${import.meta.env.BASE_URL}api/approval/review-images?status=approved`, { headers: authHeaders() })
      .then((r) => (r.ok ? r.json() : []))
      .then((d: Row[]) => { if (live && Array.isArray(d)) setRows(d); })
      .catch(() => { if (live) toast.error("Could not load the approved photos"); });
    return () => { live = false; };
  }, []);

  const photoNames = useMemo(() => Array.from(new Set(rows.map((r) => r.clientName || "No client"))).sort((a, b) => a.localeCompare(b)), [rows]);
  const photoOwner = brand.photoClient || (preset ? photoNames.find((n) => norm(n) === norm(preset.name)) ?? (rows.length ? "*" : "") : "");
  const bank = useMemo(() => [...(brand.own ?? []), ...rows.filter((r) => photoOwner === "*" || (r.clientName || "No client") === photoOwner).map((r) => r.imageUrl)], [rows, photoOwner, brand.own]);
  const pool = brand.photos.filter((u) => bank.includes(u)).length > 0 ? brand.photos.filter((u) => bank.includes(u)) : bank;
  const photoFor = (x: DatedPost) => (pool.length === 0 ? "" : pool[(((x.month - 1) * 16 + x.idx + (shift[x.id] ?? 0)) % pool.length + pool.length) % pool.length]);
  const [uploading, setUploading] = useState(false);
  // Her own photos: shrunk to 1600 wide, uploaded, and kept with the client's style.
  const addPhotos = async (files: FileList | null) => {
    if (!files || !files.length || !preset) return;
    setUploading(true);
    try {
      const shots: string[] = [];
      for (const f of Array.from(files)) {
        const url = URL.createObjectURL(f);
        const im = await new Promise<HTMLImageElement>((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error(`${f.name} could not be read. Use a JPG or PNG.`)); i.src = url; });
        const k = Math.min(1, 1600 / Math.max(im.naturalWidth, im.naturalHeight));
        const c = document.createElement("canvas");
        c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k);
        c.getContext("2d")!.drawImage(im, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        shots.push(c.toDataURL("image/jpeg", 0.92));
      }
      const urls = await uploadPngs(shots, shots.map((_, n) => `annual-own-${preset.id}-${Date.now()}-${n}.jpg`));
      setBrand({ own: [...urls, ...(brand.own ?? [])], photos: [...brand.photos, ...urls] });
      toast.success(`${urls.length} photo${urls.length === 1 ? "" : "s"} added`);
    } catch (e) { toast.error(e instanceof Error ? e.message : "Upload failed"); }
    setUploading(false);
  };
  const togglePhoto = (u: string) => setBrand({ photos: brand.photos.includes(u) ? brand.photos.filter((y) => y !== u) : [...brand.photos, u] });

  const m = MONTHS[month - 1];
  // Moved days are remembered per client. A post that has been dragged to another month follows its date there on the calendar.
  const moved = brand.dates ?? {};
  const sched = brand.sched ?? {};
  const withDate = (x: DatedPost): DatedPost => ({ ...x, date: moved[x.id] ?? x.date });
  const posts = useMemo(() => monthPostsFor(m, YEAR, preset?.name, personalAns, mode).map(withDate), [m, YEAR, brand.dates, preset?.name, personalAns]); // eslint-disable-line react-hooks/exhaustive-deps
  const yearPosts = useMemo(() => MONTHS.flatMap((mm) => monthPostsFor(mm, YEAR, preset?.name, personalAns, mode)).map(withDate), [YEAR, brand.dates, preset?.name, personalAns]); // eslint-disable-line react-hooks/exhaustive-deps
  const showMary = !!preset && isMaryClient(preset.name);
  const inMary = view === "mary" && showMary;
  const maryList = useMemo(() => (showMary ? maryPosts(YEAR).map(withDate) : []), [showMary, YEAR, brand.dates]); // eslint-disable-line react-hooks/exhaustive-deps
  const showNew = !!preset && isNewIdeasClient(preset.name); // Social Media Sister and VVMG: the NEWIDEAS section
  const newList = useMemo(() => (showNew ? newIdeasPosts(YEAR).map(withDate) : []), [showNew, YEAR, brand.dates]); // eslint-disable-line react-hooks/exhaustive-deps
  const showOne = !!preset && isOneelaClient(preset.name); // Oneela Protects: the ONEELA section
  const oneList = useMemo(() => (showOne ? oneelaPosts(YEAR).map(withDate) : []), [showOne, YEAR, brand.dates]); // eslint-disable-line react-hooks/exhaustive-deps
  const showList = showNew || showOne;
  const listName = showOne ? "ONEELA" : "NEWIDEAS";
  const inList = inMary || showList;
  const [oneMonth, setOneMonth] = useState(0); // 0 = the whole Oneela year
  const listPosts = showOne ? (oneMonth ? oneList.filter((x) => x.date.slice(5, 7) === String(oneMonth).padStart(2, "0")) : oneList) : showNew ? newList : maryList;
  const monthKey = `${YEAR}-${String(month).padStart(2, "0")}`;
  // The month's bundle can be bigger than 16 (the standard 16 plus extras). Myths always count towards the 16 a client sends.
  const std = m.posts.length;
  const bundle = posts;
  const picks = useMemo(() => bundle.filter((x) => x.myth || ticked.includes(x.id)), [bundle, ticked]);
  const customised = bundle.some((x) => !x.myth && ticked.includes(x.id));
  const stdYear = useMemo(() => yearPosts.filter((x) => x.idx < MONTHS[x.month - 1].posts.length), [yearPosts]);
  // Once she starts choosing, the month's picks are laid onto the Monday, Wednesday, Friday and Sunday slots in order.
  const pickedDates = useMemo(() => { const slots = monthSlots(m, YEAR); let f = 0; const o: Record<string, string> = {}; for (const x of picks) o[x.id] = x.pin ? x.date : (moved[x.id] ?? slots[f++ % Math.max(1, slots.length)] ?? x.date); return o; }, [picks, m, YEAR, brand.dates]); // eslint-disable-line react-hooks/exhaustive-deps
  const calPosts = useMemo(() => customised ? picks.map((x) => ({ ...x, date: pickedDates[x.id] ?? x.date })) : stdYear.filter((x) => x.date.slice(0, 7) === monthKey), [customised, picks, pickedDates, stdYear, monthKey]);
  const scheduledYear = stdYear.filter((x) => sched[x.id]).length;
  const scheduledMonth = calPosts.filter((x) => sched[x.id]).length;
  const chosen = inList ? listPosts.filter((x) => ticked.includes(x.id)) : picks.map((x) => ({ ...x, date: customised ? (pickedDates[x.id] ?? x.date) : x.date }));
  const toggle = (id: string) => {
    if (!inList && !ticked.includes(id) && picks.length >= QUOTA) { toast.error(`That is your ${QUOTA} for ${m.name}. Untick one to swap it.`); return; }
    setTicked((t) => (t.includes(id) ? t.filter((x) => x !== id) : [...t, id]));
  };
  const slug = (preset?.name ?? "client").toLowerCase().replace(/[^a-z0-9]+/g, "-");
  const captionOf = (x: DatedPost) => buildCaption(x, brand.area);

  const decoOf = (id: string): Deco => brand.deco[id] ?? NO_DECO;
  const setDeco = (id: string, d: Deco) => setBrand({ deco: { ...brand.deco, [id]: d } });

  const needsClient = () => { if (!preset) { toast.error("Choose a client first"); return true; } return false; };
  const needsTicks = () => { if (chosen.length === 0) { toast.error("Tick the posts you want first"); return true; } return false; };

  // Once a post is booked or banked, its hook is crossed out in the client's Hooks bank so it cannot be used twice.
  const markPosted = (x: DatedPost) => {
    if (!preset || !x.oneela) return;
    const set = vvClientHooksFor(preset.name), h = vvHookMatching(preset.name, x.src ?? x.h);
    if (set && h) markHooksUsed(set.label, [h]);
  };

  async function toBank() {
    if (needsClient() || needsTicks() || !preset) return;
    setBusy("bank");
    const id = toast.loading("Making your carousels");
    try {
      for (const [k, x] of chosen.entries()) {
        toast.loading(`Post ${k + 1} of ${chosen.length}`, { id });
        const imageUrls = await renderAndUpload(x, brand, slug, photoFor(x));
        const content = { imageUrls, caption: captionOf(x), title: x.h, platforms: ["instagram", "facebook"], sourceTool: "annual" };
        const r = await fetch(`${BASE}/api/scheduler/posts`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ postType: x.nov ? "single-image" : "carousel", content, status: "draft", presetId: preset.id }) });
        if (!r.ok) { const d = await r.json().catch(() => ({ error: "Failed" })); throw new Error(d.error || "Could not save to the Client Bank"); }
        markPosted(x);
      }
      toast.success(`${chosen.length} post${chosen.length === 1 ? "" : "s"} added to the Client Bank`, { id });
      setTicked([]);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not add to the Client Bank", { id });
    } finally { setBusy(""); }
  }

  async function toSchedule() {
    if (needsClient() || needsTicks() || !preset) return;
    setBusy("schedule");
    const id = toast.loading("Making your carousels");
    try {
      const items: SchedulePostPayload[] = [];
      for (const [k, x] of chosen.entries()) {
        toast.loading(`Post ${k + 1} of ${chosen.length}`, { id });
        const imageUrls = await renderAndUpload(x, brand, slug, photoFor(x));
        items.push({ title: x.h, caption: captionOf(x), imageUrls, platforms: ["instagram", "facebook"], sourceTool: "annual", postType: x.nov ? "single-image" : "carousel" });
      }
      toast.dismiss(id);
      const first = [...chosen].sort((a, b) => a.date.localeCompare(b.date))[0].date;
      setScheduleItems(items);
      setScheduleIds(chosen.map((x) => x.id));
      setScheduleStart(`${first}T${preset.defaultPostTime || "18:00"}`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not get the posts ready", { id });
    } finally { setBusy(""); }
  }


  function moveTo(id: string, date: string) {
    const x = yearPosts.find((y) => y.id === id) ?? listPosts.find((y) => y.id === id);
    if (!x || x.date === date) return;
    if (sched[id]) { toast.error("That one is already scheduled. Change it in the Scheduler."); return; }
    const master = (id.startsWith("oneela-") ? oneelaPosts(YEAR) : id.startsWith("newideas-") ? newIdeasPosts(YEAR) : id.startsWith("mary-") ? maryPosts(YEAR) : MONTHS.flatMap((mm) => monthPostsFor(mm, YEAR, preset?.name, personalAns, mode))).find((y) => y.id === id)?.date;
    const next = { ...moved };
    if (date === master) delete next[id]; else next[id] = date;
    setBrand({ dates: next });
    toast.success(`Moved to ${pretty(date)}`);
  }

  function resetMonthDates() {
    const next = { ...moved };
    for (const x of calPosts) if (!sched[x.id]) delete next[x.id];
    for (const x of monthPostsFor(m, YEAR, preset?.name, personalAns, mode)) if (!sched[x.id]) delete next[x.id];
    setBrand({ dates: next });
    toast.success("Back to Monday, Wednesday, Friday and Sunday");
  }

  // Makes each post's slides, uploads them and books it in the Scheduler on its calendar day at the client's usual time.
  // Posts already booked are skipped, so pressing it again carries on where it stopped.
  async function scheduleMany(list: DatedPost[], label: string) {
    if (needsClient() || !preset) return;
    const time = preset.defaultPostTime || "18:00";
    const todo = list.filter((x) => !sched[x.id]);
    const future = todo.filter((x) => new Date(`${x.date}T${time}`).getTime() > Date.now());
    const past = todo.length - future.length;
    if (todo.length === 0) { toast.message("Everything there is already scheduled"); return; }
    if (future.length === 0) { toast.error("Those days have all gone by. Drag the posts to days that are still to come."); return; }
    const sure = `Schedule ${future.length} post${future.length === 1 ? "" : "s"} for ${preset.name} at ${time} on their calendar days${past ? ` (${past} on days that have passed will be left out)` : ""}? This takes a few minutes. Keep this page open.`;
    if (!window.confirm(sure)) return;
    setBusy("schedule");
    const id = toast.loading(`${label}: starting`);
    let live = { ...sched };
    let done = 0;
    try {
      for (const x of future) {
        toast.loading(`${label}: ${done + 1} of ${future.length}`, { id });
        const imageUrls = await renderAndUpload(x, brand, slug, photoFor(x));
        const at = new Date(`${x.date}T${time}`).toISOString();
        const content = { imageUrls, caption: captionOf(x), title: x.h, platforms: ["instagram", "facebook"], sourceTool: "annual" };
        const r = await fetch(`${BASE}/api/scheduler/posts`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ postType: x.nov ? "single-image" : "carousel", content, scheduledAt: at, isTrial: false, notes: "", presetId: preset.id }) });
        if (!r.ok) { const d = await r.json().catch(() => ({ error: "Failed" })); throw new Error(d.error || "Could not schedule that post"); }
        markPosted(x);
        live = { ...live, [x.id]: at };
        done++;
        setBrand({ sched: live });
      }
      toast.success(`${done} post${done === 1 ? "" : "s"} scheduled for ${preset.name}`, { id });
    } catch (e) {
      toast.error(`${e instanceof Error ? e.message : "Something stopped the scheduling"}. ${done} saved so far, press the button again to carry on.`, { id });
    } finally { setBusy(""); }
  }

  // A dentist, an academy, a recruitment agency or a social media business never gets the aesthetics year.
  const sector = preset ? annualSector(preset.name) : "aesthetics";
  if (sector !== "aesthetics") {
    return (
      <div className="min-h-[100dvh] w-full bg-background text-foreground">
        {!forced && (
          <div className="max-w-xl mx-auto px-6 pt-8">
            <select className={inputCls} value={clientId ?? ""} onChange={(e) => { setClientId(e.target.value ? Number(e.target.value) : null); setTicked([]); }}>
              <option value="">Choose a client</option>
              {presets.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>
        )}
        <AnnualGate sector={sector} />
      </div>
    );
  }

  return (
    <div className="min-h-[100dvh] w-full bg-background text-foreground">
      {!forced && <header className="border-b border-border/30 py-4 px-6 flex items-center gap-3">
        <Link href="/hub" className="text-muted-foreground hover:text-foreground"><ArrowLeft className="w-5 h-5" /></Link>
        <CalendarRange className="w-5 h-5 text-pink-400" />
        <h1 className="text-lg font-semibold">Annual</h1>
        <span className="text-sm text-muted-foreground hidden sm:inline">A full year of aesthetics posts, 4 a week, in your client's font and colours</span>
      </header>}

      <main className="max-w-7xl mx-auto p-6 space-y-6">
        <section className="rounded-xl border border-border/40 p-4 space-y-4">
          <div className="grid gap-4 md:grid-cols-3">
            <label className="text-xs uppercase tracking-widest space-y-1 block">Client
              <select className={inputCls} value={clientId ?? ""} disabled={!!forced} onChange={(e) => { setClientId(e.target.value ? Number(e.target.value) : null); setTicked([]); }}>
                <option value="">{loading ? "Loading clients" : "Choose a client"}</option>
                {(forced ? presets.filter((p) => forced.pattern.test(p.name) && (!/academy/i.test(p.name) || /academy/i.test(forced.pattern.source))) : presets).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </label>
            <label className="text-xs uppercase tracking-widest space-y-1 block">Name on the posts
              <input className={inputCls} value={brand.clinic} disabled={!preset} onChange={(e) => setBrand({ clinic: e.target.value })} />
            </label>
            <label className="text-xs uppercase tracking-widest space-y-1 block">Calendar year
              <select className={inputCls} value={YEAR} onChange={(e) => setYear(Number(e.target.value))}>
                {[DEFAULT_YEAR, DEFAULT_YEAR + 1].map((y) => <option key={y} value={y}>{y}</option>)}
              </select>
            </label>
            <label className="text-xs uppercase tracking-widest space-y-1 block">Area for the 5 hashtags
              <input className={inputCls} value={brand.area} disabled={!preset} placeholder="Leeds" onChange={(e) => setBrand({ area: e.target.value })} />
            </label>
          </div>
          <div className="grid gap-4 md:grid-cols-5">
            <div className="text-xs uppercase tracking-widest space-y-1 block">Headline font<FontPick value={brand.head} disabled={!preset} onChange={(v) => setBrand({ head: v })} /></div>
            <div className="text-xs uppercase tracking-widest space-y-1 block">Subtitle font<FontPick value={brand.body} disabled={!preset} onChange={(v) => setBrand({ body: v })} /></div>
            <div className="text-xs uppercase tracking-widest space-y-1 block">Metallic on every post
              <select className={inputCls} disabled={!preset} value="" onChange={(e) => {
                const m = e.target.value as "" | "gold" | "rose" | "silver" | "off"; if (!m) return;
                const ids = Array.from(new Set([...yearPosts, ...listPosts].map((p) => p.id)));
                const next = { ...brand.deco };
                for (const id of ids) { const d = next[id] ?? NO_DECO; next[id] = m === "off" ? { ...d, mt: undefined, mtx: undefined, mpn: undefined } : { ...d, mt: m, mtx: true, mpn: true }; }
                setBrand({ deco: next }); toast.success(m === "off" ? "Metallic switched off everywhere" : `Metallic ${m === "rose" ? "rose gold" : m} on every post`);
              }}>
                <option value="">Choose a finish</option><option value="gold">Metallic gold throughout</option><option value="rose">Rose gold throughout</option><option value="silver">Silver throughout</option><option value="off">Metallic off everywhere</option>
              </select>
            </div>
            {([["page", "Page colour"], ["text", "Writing colour"], ["accent", "Accent colour"]] as const).map(([key, label]) => (
              <label key={key} className="text-xs uppercase tracking-widest space-y-1 block">{label}
                <div className="flex gap-2 items-center">
                  <input type="color" className="h-10 w-12 rounded border border-border/50 bg-background" value={brand[key]} disabled={!preset} onChange={(e) => setBrand({ [key]: e.target.value } as Partial<Brand>)} />
                  <input className={inputCls} value={brand[key]} disabled={!preset} onChange={(e) => { if (/^#[0-9a-f]{6}$/i.test(e.target.value)) setBrand({ [key]: e.target.value } as Partial<Brand>); }} />
                </div>
              </label>
            ))}
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            <label className="text-xs uppercase tracking-widest space-y-1 block">Logo on every post
              <select className={inputCls} value={brand.logo ?? "off"} disabled={!preset} onChange={(e) => setBrand({ logo: e.target.value as Brand["logo"] })}>
                <option value="off">Off</option>
                <option value="br">Bottom right</option>
                <option value="bl">Bottom left</option>
                <option value="tr">Top right</option>
                <option value="tl">Top left</option>
              </select>
              <span className="block normal-case tracking-normal text-[11px] text-muted-foreground">{preset?.logoUrl ? "Uses the logo saved on this client's preset." : "This client has no logo saved on their preset yet."}</span>
            </label>
            <label className="text-xs uppercase tracking-widest space-y-1 block">Logo size
              <input type="range" min={100} max={360} step={10} className="w-full" value={brand.logoSize ?? 200} disabled={!preset || !brand.logo || brand.logo === "off"} onChange={(e) => setBrand({ logoSize: Number(e.target.value) })} />
            </label>
            <label className="text-xs uppercase tracking-widest space-y-1 block">Writing finish
              <select className={inputCls} value={brand.metal ?? ""} disabled={!preset} onChange={(e) => setBrand({ metal: e.target.value as Brand["metal"] })}>
                <option value="">Plain colour</option>
                <option value="gold">Metallic gold</option>
                <option value="rose">Metallic rose gold</option>
                <option value="silver">Metallic silver</option>
              </select>
              <span className="block normal-case tracking-normal text-[11px] text-muted-foreground">Applies to every post's words. A post's own Metallic choice still wins.</span>
            </label>
          </div>
          <div className="space-y-2">
            <div className="text-xs uppercase tracking-widest">Where the words go</div>
            <div className="flex flex-wrap gap-2">
              {LAYOUTS.map((l) => (
                <button key={l.id} disabled={!preset} onClick={() => setBrand({ layout: l.id })} className={`rounded-full px-4 py-1.5 text-sm border ${brand.layout === l.id ? "bg-pink-500 text-white border-pink-500" : "border-border/50 hover:border-pink-400"}`}>{l.label}</button>
              ))}
            </div>
          </div>
          <div className="space-y-2">
            <div className="grid gap-4 md:grid-cols-3 items-end">
              <label className="text-xs uppercase tracking-widest space-y-1 block">Approved photos from
                <select className={inputCls} value={photoOwner} disabled={!preset} onChange={(e) => setBrand({ photoClient: e.target.value, photos: [] })}>
                  <option value="">{photoNames.length ? "Choose whose photos" : "No approved photos yet"}</option>
                  {photoNames.length > 0 && <option value="*">All approved photos</option>}
                  {photoNames.map((n) => <option key={n} value={n}>{n}</option>)}
                </select>
              </label>
              <p className="text-xs text-muted-foreground md:col-span-2">{bank.length === 0 ? "Upload your own photos below, or approve photos in Photo Review and they appear here." : `${bank.length} approved. Tick the ones you want used, or tick none to use them all. Most posts are 7 slides on the same full bleed photo, a little more faded each time. Three a month are single image novelty posts.`}</p>
            </div>
            <label className={`inline-flex items-center gap-2 text-sm underline text-pink-400 ${!preset || uploading ? "opacity-50 pointer-events-none" : "cursor-pointer"}`}>
              {uploading ? "Uploading..." : "Upload your own photos"}
              <input type="file" accept="image/*" multiple className="hidden" onChange={(e) => { void addPhotos(e.target.files); e.target.value = ""; }} />
            </label>
            {bank.length > 0 && (
              <div className="flex gap-2 overflow-x-auto pb-1">
                {bank.map((u) => (
                  <button key={u} onClick={() => togglePhoto(u)} className={`shrink-0 rounded-md overflow-hidden border-2 ${brand.photos.includes(u) ? "border-pink-500" : "border-transparent"}`} style={{ width: 72, height: 90 }}>
                    <img src={u.startsWith("/") ? `${BASE}${u}` : u} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>
          <p className="text-xs text-muted-foreground">Fonts, colours, layout and photos start from the client's saved style, change any of them here and it is remembered for that client. {store.note}</p>
        </section>

        {!showList && <section className="flex flex-wrap gap-2">
          {MONTHS.map((mm) => (
            <button key={mm.n} onClick={() => setMonth(mm.n)} onDragOver={(e) => { if (dragId) { e.preventDefault(); setMonth(mm.n); } }} className={`rounded-full px-4 py-1.5 text-sm border ${month === mm.n ? "bg-pink-500 text-white border-pink-500" : "border-border/50 hover:border-pink-400"}`}>{mm.name.slice(0, 3)}</button>
          ))}
        </section>}

        <section className="rounded-xl border border-border/40 p-4 flex flex-wrap items-center gap-3">
          <div className="mr-auto">
            <div className="font-semibold">{showList ? listName : `${m.name} ${YEAR}`}</div>
            <div className="text-sm text-muted-foreground">{showOne ? (oneMonth ? `${ONEELA_MONTHS[oneMonth - 1].name}: ${ONEELA_MONTHS[oneMonth - 1].theme}` : "A year of posts for Oneela Protects, month by month, in four pillars: relatability, enquiries, education and myths. Every hook from her Hooks bank is in here too.") : showNew ? "Hooks for Social Media Sister and VVMG. New ones are added here as they come." : m.theme}</div>
          </div>
          {showOne && <select value={oneMonth} onChange={(e) => setOneMonth(Number(e.target.value))} className="rounded-full border border-pink-500 bg-background px-3 py-1 text-sm">
            <option value={0}>Whole year ({oneList.length})</option>
            {ONEELA_MONTHS.map((mo) => <option key={mo.n} value={mo.n}>{mo.name} ({oneList.filter((x) => x.date.slice(5, 7) === String(mo.n).padStart(2, "0")).length})</option>)}
          </select>}
          {!showList && <div className="inline-flex rounded-full border border-border/50 p-0.5">
            <button onClick={() => setView("posts")} className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm ${view === "posts" ? "bg-pink-500 text-white" : ""}`}><LayoutGrid className="w-4 h-4" /> Posts</button>
            <button onClick={() => setView("calendar")} className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm ${view === "calendar" ? "bg-pink-500 text-white" : ""}`}><CalendarDays className="w-4 h-4" /> Calendar</button>
            {showMary && <button onClick={() => setView("mary")} className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm ${view === "mary" ? "bg-pink-500 text-white" : ""}`}><Package className="w-4 h-4" /> MARY 12 days</button>}
          </div>}
          {!showList && <span className="text-xs text-muted-foreground">{scheduledMonth} scheduled this month, {scheduledYear} of {stdYear.length} across the year</span>}
          {inList ? <span className="text-sm font-semibold rounded-full px-3 py-1 bg-pink-500/15 text-pink-300">{chosen.length} of {listPosts.length} ticked, {showList ? listName : "12 Days of Christmas for Taunton"}</span> : <span className={`text-sm font-semibold rounded-full px-3 py-1 ${picks.length >= QUOTA ? "bg-pink-500 text-white" : "bg-pink-500/15 text-pink-300"}`}>{mode === "national" ? `${picks.length} of ${bundle.length} ticked` : `${picks.length} of ${QUOTA} picked from ${bundle.length}, Myths count as ${bundle.filter((x) => x.myth).length}`}</span>}
          {inList && <button className="text-sm underline" onClick={() => setTicked(chosen.length === listPosts.length ? [] : listPosts.map((x) => x.id))}>{chosen.length === listPosts.length ? "Untick all" : `Tick all ${listPosts.length}`}</button>}
          {inList && <button disabled={!!busy || !preset} onClick={() => void scheduleMany(listPosts, showList ? listName : "MARY 12 days")} className="inline-flex items-center gap-2 rounded-full bg-pink-500 text-white px-5 py-2 text-sm font-medium disabled:opacity-50"><CalendarClock className="w-4 h-4" /> Schedule all {listPosts.length}</button>}
          {!inList && <button className="text-sm underline" onClick={() => setTicked(customised ? [] : bundle.filter((x) => !x.myth && x.idx < std).slice(0, QUOTA - bundle.filter((x) => x.myth).length).map((x) => x.id))}>{customised ? "Clear my picks" : mode === "national" ? "Tick both for me" : "Fill to 16 for me"}</button>}
          {!inList && <button disabled={!!busy || !preset} onClick={() => void scheduleMany(calPosts, m.name)} className="inline-flex items-center gap-2 rounded-full bg-pink-500 text-white px-5 py-2 text-sm font-medium disabled:opacity-50">
            {busy === "schedule" ? <Loader2 className="w-4 h-4 animate-spin" /> : <CalendarClock className="w-4 h-4" />} Schedule {m.name}
          </button>}
          {!inList && <button disabled={!!busy || !preset} onClick={() => void scheduleMany(stdYear, "the year")} className="inline-flex items-center gap-2 rounded-full border border-pink-500 text-pink-400 px-5 py-2 text-sm font-medium disabled:opacity-50">Schedule the year</button>}
          <button disabled={!!busy} onClick={toSchedule} className="inline-flex items-center gap-2 rounded-full bg-pink-500 text-white px-5 py-2 text-sm font-medium disabled:opacity-50">
            {busy === "schedule" ? <Loader2 className="w-4 h-4 animate-spin" /> : <CalendarClock className="w-4 h-4" />} Schedule ticked
          </button>
          <button disabled={!!busy} onClick={toBank} className="inline-flex items-center gap-2 rounded-full border border-pink-500 text-pink-400 px-5 py-2 text-sm font-medium disabled:opacity-50">
            {busy === "bank" ? <Loader2 className="w-4 h-4 animate-spin" /> : <Package className="w-4 h-4" />} Add ticked to Client Bank
          </button>
        </section>

        {!preset && <p className="text-muted-foreground">Choose a client and the whole year restyles to their font and colours.</p>}

        {view === "calendar" && (() => {
          const first = (new Date(YEAR, month - 1, 1).getDay() + 6) % 7;
          const days = new Date(YEAR, month, 0).getDate();
          const cells: (string | null)[] = [];
          for (let k = 0; k < first; k++) cells.push(null);
          for (let d = 1; d <= days; d++) cells.push(`${YEAR}-${String(month).padStart(2, "0")}-${String(d).padStart(2, "0")}`);
          while (cells.length % 7 !== 0) cells.push(null);
          const byDate = new Map<string, DatedPost[]>();
          for (const x of calPosts) byDate.set(x.date, [...(byDate.get(x.date) ?? []), x]);
          const card = (x: DatedPost) => (
            <div
              key={x.id}
              draggable={!sched[x.id] && !busy}
              onDragStart={(e) => { e.dataTransfer.setData("text/plain", x.id); e.dataTransfer.effectAllowed = "move"; setDragId(x.id); }}
              onDragEnd={() => { setDragId(""); setOverDate(""); }}
              className={`rounded-lg p-1.5 mb-1.5 text-[11px] leading-tight select-none ${sched[x.id] ? "border-2 border-pink-500 bg-pink-500/10" : "border-2 border-dashed border-border cursor-grab active:cursor-grabbing"}`}
            >
              <Thumb post={x} brand={brand} photoUrl={photoFor(x)} width={220} />
              <div className="mt-1 uppercase tracking-wider text-[9px] text-muted-foreground">{sched[x.id] ? "Scheduled" : x.nov ? "Novelty" : x.myth ? "Myth" : x.nat ? "National day" : x.problem ? "Problem" : x.personal ? "Personal" : "Carousel"}</div>
              <div className="font-medium">{x.h.slice(0, 56)}{x.h.length > 56 ? "..." : ""}</div>
              <div className="flex items-center gap-2 mt-1">
                <button className="underline text-pink-400" onClick={() => { void navigator.clipboard.writeText(captionOf(x)); toast.success("Caption copied"); }}>Copy caption</button>
                <button className="inline-flex items-center gap-1 underline text-pink-400" onClick={() => void downloadPost(x, brand, photoFor(x))}><Download className="w-3 h-3" /> Download</button>
                {!sched[x.id] && <input type="date" aria-label="Change day" className="ml-auto w-[104px] rounded border border-border/50 bg-background px-1 text-[10px]" value={x.date} min={`${YEAR - 1}-12-01`} max={`${YEAR + 1}-01-31`} onChange={(e) => { if (e.target.value) moveTo(x.id, e.target.value); }} />}
              </div>
            </div>
          );
          return (
            <section className="space-y-3">
              <p className="text-sm text-muted-foreground">Drag a post to another day, or onto a month at the top to carry it there. The Monday, Wednesday, Friday and Sunday spread is the starting point. Scheduled posts are locked, change those in the Scheduler. <button className="underline text-pink-400" onClick={resetMonthDates}>Put {m.name} back as it was</button></p>
              <div className="hidden md:grid grid-cols-7 gap-1.5">
                {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((w) => <div key={w} className="text-center text-xs uppercase tracking-widest py-1 text-muted-foreground">{w}</div>)}
                {cells.map((date, k) => (
                  <div
                    key={k}
                    onDragOver={(e) => { if (date) { e.preventDefault(); e.dataTransfer.dropEffect = "move"; if (overDate !== date) setOverDate(date); } }}
                    onDragLeave={() => setOverDate((o) => (o === date ? "" : o))}
                    onDrop={(e) => { e.preventDefault(); const id = dragId || e.dataTransfer.getData("text/plain"); if (date && id) moveTo(id, date); setDragId(""); setOverDate(""); }}
                    className={`min-h-[110px] rounded-lg p-1.5 border ${date ? (overDate === date ? "border-pink-500 bg-pink-500/10" : "border-border/50") : "border-transparent"}`}
                  >
                    {date && <div className="text-xs mb-1 text-muted-foreground">{Number(date.slice(8))}</div>}
                    {date && (byDate.get(date) ?? []).map(card)}
                  </div>
                ))}
              </div>
              <div className="md:hidden space-y-2">
                {[...calPosts].sort((a, b) => a.date.localeCompare(b.date)).map((x) => (
                  <div key={x.id} className="flex gap-3 items-start">
                    <div className="w-20 shrink-0 text-xs pt-2 text-muted-foreground">{pretty(x.date)}</div>
                    <div className="flex-1">{card(x)}</div>
                  </div>
                ))}
              </div>
            </section>
          );
        })()}

        {mode !== "national" && preset && formState(preset.name) === "none" && (
          <div className="rounded-lg border border-pink-500/60 bg-pink-500/10 px-4 py-3 text-sm">
            <span className="font-semibold">No Personal posts for {preset.name}.</span> I cannot find a Getting to know you form saved under this name. Leave them out and remind them to fill it in. If they have filled it in, the name on the form may be spelt differently to the client name.
          </div>
        )}
        {mode !== "national" && preset && formState(preset.name) === "partial" && (
          <div className="rounded-lg border border-pink-500/60 bg-pink-500/10 px-4 py-3 text-sm">
            <span className="font-semibold">No Personal posts for {preset.name}.</span> Their form is in, but the personal questions are empty (5 facts about you, how they got into aesthetics, favourite treatments, what patients adore, their ideal patient, their worries). Leave them out and ask them to finish the form.
          </div>
        )}
        {mode !== "national" && <details className="rounded-lg border border-border/50 px-4 py-2 text-sm">
          <summary className="cursor-pointer text-muted-foreground">Who has filled in their Getting to know you form</summary>
          <div className="mt-2 grid sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-1">
            {presets.map((c) => { const st = formState(c.name); return (
              <div key={c.id} className="flex items-center justify-between gap-3">
                <span>{c.name}</span>
                <span className={st === "ok" ? "text-green-500" : st === "partial" ? "text-amber-500" : "text-pink-400"}>{st === "ok" ? "Filled in" : st === "partial" ? "Personal questions empty" : st === "none" ? "No form found" : "Loading"}</span>
              </div>
            ); })}
          </div>
        </details>}
        {(view === "posts" || inList) && <section className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {(inList ? listPosts : posts).map((x) => (
            <div key={x.id} className={`rounded-xl p-3 space-y-2 border ${ticked.includes(x.id) || x.myth ? "border-pink-500" : "border-border/40"}`}>
              <label className="block relative cursor-pointer">
                <Thumb post={x} brand={brand} photoUrl={photoFor(x)} onDeco={(d) => setDeco(x.id, d)} />
                <input type="checkbox" className="absolute top-2 left-2 w-5 h-5" checked={ticked.includes(x.id) || !!x.myth} disabled={!!x.myth} onChange={() => toggle(x.id)} />
                <span className="absolute top-2 right-2 rounded-full bg-background/90 px-2.5 py-0.5 text-xs border border-border/50">{sched[x.id] ? "Scheduled " : ""}{pretty(x.date)}</span>
              </label>
              {x.mary && <div className="text-xs rounded-full bg-pink-500 text-white px-3 py-1 w-fit font-semibold tracking-widest">MARY 12 DAYS</div>}
              {x.newideas && <div className="text-xs rounded-full bg-pink-500 text-white px-3 py-1 w-fit font-semibold tracking-widest">NEWIDEAS</div>}
              {x.oneela && <div className="text-xs rounded-full bg-pink-500 text-white px-3 py-1 w-fit font-semibold tracking-widest">ONEELA</div>}
              {x.myth && <div className="text-xs rounded-full bg-pink-500 text-white px-3 py-1 w-fit font-semibold tracking-widest">MYTH</div>}
              {x.personal && <div className="text-xs rounded-full border border-pink-500 text-pink-300 px-3 py-1 w-fit font-semibold tracking-widest">PERSONAL</div>}
              {x.problem && <div className="text-xs rounded-full border border-pink-500 text-pink-300 px-3 py-1 w-fit font-semibold tracking-widest">PROBLEM</div>}
              {x.nov ? (
                <div className="text-xs rounded-full bg-pink-500/15 text-pink-300 px-3 py-1 w-fit">Novelty post, one image</div>
              ) : (
                <div className="grid grid-cols-6 gap-1">
                  {KINDS.slice(1).map((kd) => <Thumb key={kd} post={x} brand={brand} photoUrl={photoFor(x)} kind={kd} width={160} />)}
                </div>
              )}
              <p className="text-xs text-muted-foreground line-clamp-3">{x.c}</p>
              <div className="flex flex-wrap gap-3">
                <button className="inline-flex items-center gap-1 text-sm underline text-pink-400" onClick={() => { void navigator.clipboard.writeText(captionOf(x)); toast.success("Caption copied"); }}><Copy className="w-3.5 h-3.5" /> Copy caption</button>
                <button className="inline-flex items-center gap-1 text-sm rounded-full border border-pink-500 text-pink-400 px-3 py-0.5 ml-2" onClick={() => void downloadPost(x, brand, photoFor(x))}><Download className="w-4 h-4" /> Download</button>
                {(x.mary || x.newideas || x.oneela) && !sched[x.id] && <input type="date" aria-label="Change day" className="rounded border border-border/50 bg-background px-1 text-xs" value={x.date} min={`${YEAR - 1}-12-01`} max={`${YEAR + 1}-01-31`} onChange={(e) => { if (e.target.value) moveTo(x.id, e.target.value); }} />}
                {pool.length > 1 && <button className="text-sm underline text-muted-foreground" onClick={() => setShift({ ...shift, [x.id]: (shift[x.id] ?? 0) + 1 })}>Swap photo</button>}
              </div>
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                  <span className="uppercase tracking-widest text-muted-foreground">This post</span>
                  {((x.mf ? [["mythfact", "Myth and Fact boxes"], ["mythbubble", "Myth and Fact bubbles"]] : [["gradient", "Gradient"], ["box", "Floating box"], ["column", "Column"], ["overlap", "Overlap"], ["mono", "Mono giant"], ["split", "Split column"], ["recap", "Recap"], ["blocks", "Highlight blocks"], ["band", "Title band"], ["sparkle", "Sparkle title"], ["tight", "Tight title"], ["speech", "Speech box"], ["closed", "Closed"], ["linequote", "Line quote"], ["silhouette", "Silhouette"], ["frame", "Frame"], ["serif", "Serif title"], ["panel", "Colour panel"], ["twoblock", "Two blocks"], ["behind", "Sparkle behind"], ["bigword", "Big word"], ["collage", "Collage"], ["sidepanel", "Side panel"], ["boldcaps", "Pill caption"]]) as [AnnualLayout, string][]).map(([id, label]) => {
                    const cur = layoutFor(brand, x, decoOf(x.id));
                    return <button key={id} disabled={!preset} onClick={() => setDeco(x.id, { ...decoOf(x.id), lay: id })} className={`rounded-full border px-2 py-0.5 ${cur === id ? "bg-pink-500 text-white border-pink-500" : "border-border/50 hover:border-pink-400"}`}>{label}</button>;
                  })}
                  {decoOf(x.id).lay && <button className="underline text-muted-foreground" onClick={() => setDeco(x.id, { ...decoOf(x.id), lay: undefined })}>Use client style</button>}
                  {(layoutFor(brand, x, decoOf(x.id)) === "mono" || layoutFor(brand, x, decoOf(x.id)) === "overlap")
                    ? <><label className="inline-flex items-center gap-1 ml-2"><input type="checkbox" checked={!!decoOf(x.id).nc} onChange={(e) => setDeco(x.id, { ...decoOf(x.id), nc: e.target.checked })} /> Plain colour page, no cut out</label>
                      {!decoOf(x.id).nc && <label className="inline-flex items-center gap-1 ml-2"><input type="checkbox" checked={!!decoOf(x.id).mc} onChange={(e) => setDeco(x.id, { ...decoOf(x.id), mc: e.target.checked })} /> Keep the photo in colour</label>}</>
                    : !needsCut(layoutFor(brand, x, decoOf(x.id))) && <label className="inline-flex items-center gap-1 ml-2"><input type="checkbox" checked={!!decoOf(x.id).bw} onChange={(e) => setDeco(x.id, { ...decoOf(x.id), bw: e.target.checked })} /> Black and white photo</label>}
                </div>
                {(() => {
                  const d = decoOf(x.id);
                  const tx = d.tx ?? { dx: 0, dy: 0 };
                  return (
                    <div className="text-[11px] text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span className="inline-flex items-center gap-1">Metallic
                        <select value={d.mt ?? ""} onChange={(e) => setDeco(x.id, { ...d, mt: (e.target.value || undefined) as Deco["mt"], mtx: e.target.value ? (d.mtx ?? true) : undefined, mpn: e.target.value ? d.mpn : undefined })} className="rounded border border-border/50 bg-transparent px-1 py-0.5">
                          <option value="">Off</option><option value="gold">Gold</option><option value="rose">Rose gold</option><option value="silver">Silver</option>
                        </select>
                      </span>
                      {d.mt && <label className="inline-flex items-center gap-1"><input type="checkbox" checked={!!d.mtx} onChange={(e) => setDeco(x.id, { ...d, mtx: e.target.checked })} /> on the text</label>}
                      {d.mt && <label className="inline-flex items-center gap-1"><input type="checkbox" checked={!!d.mpn} onChange={(e) => setDeco(x.id, { ...d, mpn: e.target.checked })} /> on bands, boxes and backgrounds</label>}
                      <span className="inline-flex items-center gap-1">Words left or right <input type="range" min={-500} max={500} step={10} value={tx.dx} onChange={(e) => setDeco(x.id, { ...d, tx: { ...tx, dx: Number(e.target.value) } })} /></span>
                      <span className="inline-flex items-center gap-1">Words up or down <input type="range" min={-600} max={600} step={10} value={tx.dy} onChange={(e) => setDeco(x.id, { ...d, tx: { ...tx, dy: Number(e.target.value) } })} /></span>
                      {d.tx && <button className="underline text-pink-400" onClick={() => setDeco(x.id, { ...d, tx: undefined })}>Words back</button>}
                    </div>
                  );
                })()}
                {(() => {
                  const lay = layoutFor(brand, x, decoOf(x.id));
                  const d = decoOf(x.id);
                  if (["closed", "serif", "bigword", "boldcaps"].includes(lay)) return null; // these four have no panel, so the Title colour below is the only colour that counts
                  const cur = lay === "behind" && !d.bg ? paleOf(brand.accent) : panelColour(lay, brand, d); // the colour the look really paints with, so the picker starts on what she sees
                  const what = lay === "gradient" ? "Gradient colour" : lay === "box" ? "Box colour" : lay === "overlap" || lay === "mono" ? "Background colour" : lay === "blocks" ? "Highlight colour" : lay === "sparkle" ? "Title and sparkle colour" : lay === "recap" || lay === "band" || lay === "tight" ? "Title colour" : lay === "speech" ? "Speech box colour" : lay === "linequote" ? "Line colour" : lay === "silhouette" ? "Glow colour (tick Keep the photo in colour)" : lay === "frame" ? "Frame colour" : lay === "panel" || lay === "sidepanel" ? "Panel colour" : lay === "collage" ? "Page colour" : lay === "mythfact" ? "Page colour (tints the photo)" : lay === "mythbubble" ? "Bubble colour" : lay === "twoblock" ? "Highlight colour" : lay === "behind" ? "Words colour" : "Colour";
                  const swatches = Array.from(new Set([brand.page, brand.text, brand.accent, "#ffffff", "#111111"].filter((c) => /^#[0-9a-f]{6}$/i.test(c))));
                  return (
                    <div className="text-[11px] text-muted-foreground flex flex-wrap items-center gap-2">
                      {what}
                      <input type="color" value={/^#[0-9a-f]{6}$/i.test(cur) ? cur : "#ffffff"} onChange={(e) => setDeco(x.id, { ...d, bg: e.target.value })} className="h-6 w-8 cursor-pointer rounded border border-border/50 bg-transparent p-0" />
                      {swatches.map((c) => <button key={c} title={c} onClick={() => setDeco(x.id, { ...d, bg: c })} className={`h-5 w-5 rounded-full border ${d.bg === c ? "ring-2 ring-pink-500" : "border-border/60"}`} style={{ background: c }} />)}
                      {d.bg && <button className="underline text-pink-400" onClick={() => setDeco(x.id, { ...d, bg: undefined })}>Back to the client colour</button>}
                    </div>
                  );
                })()}
                {(() => {
                  const lay = layoutFor(brand, x, decoOf(x.id));
                  if (!(["speech", "closed", "linequote", "silhouette", "frame", "serif", "panel", "twoblock", "behind", "bigword", "collage", "sidepanel", "boldcaps"] as Lay[]).includes(lay)) return null;
                  const d = decoOf(x.id), bd = d.bd ?? {};
                  return (
                    <div className="text-[11px] text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-1">
                      {(lay === "panel" || lay === "sidepanel") && <span className="inline-flex items-center gap-1">{lay === "panel" ? "Panel height" : "Panel width"} <input type="range" min={0.2} max={0.6} step={0.02} value={d.ph ?? (lay === "panel" ? 0.34 : 0.4)} onChange={(e) => setDeco(x.id, { ...d, ph: Number(e.target.value) })} /></span>}
                      {lay === "sidepanel" && <span className="inline-flex items-center gap-1">Panel side <button className={`rounded-full border px-2 py-0.5 ${(d.sd ?? "r") === "l" ? "bg-pink-500 text-white border-pink-500" : "border-border/50"}`} onClick={() => setDeco(x.id, { ...d, sd: "l" })}>Left</button><button className={`rounded-full border px-2 py-0.5 ${(d.sd ?? "r") === "r" ? "bg-pink-500 text-white border-pink-500" : "border-border/50"}`} onClick={() => setDeco(x.id, { ...d, sd: "r" })}>Right</button></span>}
                      {(lay === "behind" || lay === "bigword" || lay === "silhouette") && <label className="inline-flex items-center gap-1"><input type="checkbox" checked={!!d.nc} onChange={(e) => setDeco(x.id, { ...d, nc: e.target.checked })} /> {lay === "silhouette" ? "No cut out" : "Person in front: off"}</label>}
                      {lay === "silhouette" && <label className="inline-flex items-center gap-1"><input type="checkbox" checked={!!d.mc} onChange={(e) => setDeco(x.id, { ...d, mc: e.target.checked })} /> Keep the photo in colour</label>}
                    </div>
                  );
                })()}
                {(() => {
                  const lay = layoutFor(brand, x, decoOf(x.id));
                  const d = decoOf(x.id);
                  const set = (patch: Partial<Deco>) => setDeco(x.id, { ...d, ...patch });
                  const onPanel = (["overlap", "mono", "split", "speech", "panel", "sidepanel", "collage"] as string[]).includes(lay);
                  const dflt = d.tc ?? (onPanel ? onColour(panelColour(lay, brand, d)) : "#ffffff"); // the colour the words really are before she picks
                  const sw = Array.from(new Set(["#ffffff", "#111111", brand.page, brand.text, brand.accent].filter((c) => /^#[0-9a-f]{6}$/i.test(c))));
                  const bd = d.bd ?? {};
                  const setBd = (patch: Partial<NonNullable<Deco["bd"]>>) => setDeco(x.id, { ...d, bd: { ...bd, ...patch } });
                  const photoLook = !d.nc || !(["overlap", "mono", "behind", "bigword", "silhouette"] as string[]).includes(lay);
                  const swatchRow = (cur: string, on: (c: string) => void) => sw.map((c) => <button key={c} title={c} onClick={() => on(c)} className={`h-5 w-5 rounded-full border ${cur.toLowerCase() === c.toLowerCase() ? "ring-2 ring-pink-500" : "border-border/60"}`} style={{ background: c }} />);
                  return (
                    <div className="space-y-1">
                      <div className="text-[11px] text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-1">
                        <span className="font-semibold text-foreground">Title</span>
                        <input type="text" placeholder="Type your own title (blank keeps the hook)" value={d.tt ?? ""} onChange={(e) => set({ tt: e.target.value || undefined })} className="w-64 rounded border border-border/50 bg-transparent px-2 py-0.5" />
                        Colour <input type="color" value={d.tc ?? dflt} onChange={(e) => set({ tc: e.target.value })} className="h-6 w-8 cursor-pointer rounded border border-border/50 bg-transparent p-0" />
                        {swatchRow(d.tc ?? "", (c) => set({ tc: c }))}
                        <span className="inline-flex items-center gap-1">Size <input type="range" min={0.4} max={1.15} step={0.05} value={bd.ts ?? 1} onChange={(e) => setBd({ ts: Number(e.target.value) })} /></span>
                        {(d.tc || d.tt || bd.ts) && <button className="underline text-pink-400" onClick={() => set({ tc: undefined, tt: undefined, bd: { ...bd, ts: undefined } })}>Title back</button>}
                      </div>
                      <div className="text-[11px] text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-1">
                        <span className="font-semibold text-foreground">Subtitle</span>
                        <input type="text" placeholder="Add a subtitle under the title" value={d.st ?? ""} onChange={(e) => set({ st: e.target.value || undefined })} className="w-64 rounded border border-border/50 bg-transparent px-2 py-0.5" />
                        <span className="inline-flex items-center gap-1 font-semibold text-foreground">Subtitle colour <input type="color" value={d.sc ?? "#ffffff"} onChange={(e) => set({ sc: e.target.value })} className="h-9 w-12 cursor-pointer rounded border border-border/50 bg-transparent p-0" /></span>
                        {Array.from(new Set([...sw, "#4b2e83", "#1b2a4a", "#c9a24b", "#f4c6d7"])).map((c) => <button key={c} title={c} onClick={() => set({ sc: c })} className={`h-6 w-6 rounded-full border ${(d.sc ?? "#ffffff").toLowerCase() === c.toLowerCase() ? "ring-2 ring-pink-500" : "border-border/50"}`} style={{ background: c }} />)}
                        {d.st && <>
                          <span className="inline-flex items-center gap-1">Size <input type="range" min={28} max={90} step={2} value={d.ss ?? 48} onChange={(e) => set({ ss: Number(e.target.value) })} /></span>
                          <span className="inline-flex items-center gap-1">Up or down <input type="range" min={-900} max={300} step={10} value={d.sy ?? 0} onChange={(e) => set({ sy: Number(e.target.value) })} /></span>
                          {(["l", "c", "r"] as const).map((a) => <button key={a} className={`rounded-full border px-2 py-0.5 ${(d.sa ?? "c") === a ? "bg-pink-500 text-white border-pink-500" : "border-border/50"}`} onClick={() => set({ sa: a })}>{a === "l" ? "Left" : a === "c" ? "Middle" : "Right"}</button>)}
                          <button className="underline text-pink-400" onClick={() => set({ st: undefined, sc: undefined, ss: undefined, sy: undefined, sa: undefined })}>Remove</button>
                        </>}
                      </div>
                      {photoLook && (
                        <div className="text-[11px] text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-1">
                          <span className="font-semibold text-foreground">Photo</span>
                          <span className="inline-flex items-center gap-1">Zoom <input type="range" min={100} max={220} step={5} value={Math.round((bd.iz ?? 1) * 100)} onChange={(e) => setBd({ iz: Number(e.target.value) / 100 })} /></span>
                          <span className="inline-flex items-center gap-1">Left or right <input type="range" min={-400} max={400} step={10} value={bd.ix ?? 0} onChange={(e) => setBd({ ix: Number(e.target.value) })} /></span>
                          <span className="inline-flex items-center gap-1">Up or down <input type="range" min={-500} max={500} step={10} value={bd.iy ?? 0} onChange={(e) => setBd({ iy: Number(e.target.value) })} /></span>
                          {(bd.iz || bd.ix || bd.iy) && <button className="underline text-pink-400" onClick={() => setBd({ iz: undefined, ix: undefined, iy: undefined })}>Photo back</button>}
                        </div>
                      )}
                    </div>
                  );
                })()}
                {layoutFor(brand, x, decoOf(x.id)) === "band" && (() => {
                  const d = decoOf(x.id);
                  const bd = d.bd ?? {};
                  const set = (patch: Partial<NonNullable<Deco["bd"]>>) => setDeco(x.id, { ...d, bd: { ...bd, ...patch } });
                  const row = (label: string, min: number, max: number, step: number, v: number, key: keyof NonNullable<Deco["bd"]>, div = 1) => (
                    <span className="inline-flex items-center gap-1">{label} <input type="range" min={min} max={max} step={step} value={v} onChange={(e) => set({ [key]: Number(e.target.value) / div })} /></span>
                  );
                  return (
                    <div className="text-[11px] text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-1">
                      {row("Text size", 40, 115, 5, Math.round((bd.ts ?? 1) * 100), "ts", 100)}
                      {row("Band up or down", -500, 500, 10, bd.by ?? 0, "by")}
                      {d.bd && <button className="underline text-pink-400" onClick={() => setDeco(x.id, { ...d, bd: undefined })}>Put it back</button>}
                    </div>
                  );
                })()}
                {(["box", "column", "split"] as Lay[]).includes(layoutFor(brand, x, decoOf(x.id))) && (() => {
                  const lay = layoutFor(brand, x, decoOf(x.id));
                  const isBox = lay === "box";
                  const d = decoOf(x.id);
                  const wMin = isBox ? 360 : 340, wMax = isBox ? 1040 : lay === "split" ? 780 : 1080;
                  const w = isBox ? d.box?.w ?? 900 : d.col?.w ?? (lay === "split" ? 470 : Math.round(1080 * 0.58));
                  const setW = (v: number) => setDeco(x.id, isBox ? { ...d, box: { dx: d.box?.dx ?? 0, dy: d.box?.dy ?? 0, h: d.box?.h, w: v } } : { ...d, col: { ...d.col, w: v } });
                  const setH = (v: number) => setDeco(x.id, { ...d, box: { dx: d.box?.dx ?? 0, dy: d.box?.dy ?? 0, w: d.box?.w, h: v } });
                  return (
                    <div className="text-[11px] text-muted-foreground flex flex-wrap items-center gap-2">
                      Drag the {isBox ? "box" : "column"} to move it, or pull its {isBox ? "edges and corners" : "edge"} to resize.
                      <span className="inline-flex items-center gap-1">Width <input type="range" min={wMin} max={wMax} step={10} value={Math.min(wMax, Math.max(wMin, w))} onChange={(e) => setW(Number(e.target.value))} /></span>
                      {isBox && <span className="inline-flex items-center gap-1">Height <input type="range" min={300} max={1250} step={10} value={Math.min(1250, Math.max(300, d.box?.h ?? 600))} onChange={(e) => setH(Number(e.target.value))} /></span>}
                      {(isBox ? d.box : d.col) && <button className="underline text-pink-400" onClick={() => setDeco(x.id, isBox ? { ...d, box: undefined } : { ...d, col: undefined })}>Put it back</button>}
                    </div>
                  );
                })()}
              </div>
            </div>
          ))}
        </section>}
        {showNew && <details className="rounded-xl border border-border/40 p-4"><summary className="cursor-pointer font-semibold">My VVMG voice hooks</summary><div className="mt-4"><VvHooksBody /></div></details>}
      </main>

      <footer className="text-center text-xs text-muted-foreground py-8">© 2026 Very Vanessa Media Group Ltd. All rights reserved.</footer>

      {scheduleItems && preset && (
        <ScheduleModal
          presetId={preset.id}
          presetName={preset.name}
          postType="carousel"
          posts={scheduleItems}
          perPostCaptions
          postingDays
          initialScheduledAt={scheduleStart}
          sourceTool="annual"
          presets={presets.map((p) => ({ id: p.id, name: p.name }))}
          onClose={() => setScheduleItems(null)}
          onSaved={() => { setTicked((t) => t.filter((id) => !scheduleIds.includes(id))); setScheduleItems(null); toast.success("Scheduled on Monday, Wednesday, Friday and Sunday"); }}
        />
      )}
    </div>
  );
}
