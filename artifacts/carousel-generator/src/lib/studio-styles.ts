import { FabricImage, StaticCanvas } from "fabric";
import { fontById } from "@/lib/suite-fonts";
import { flatHexOf, isHexColour, metalCss, metalOfValue } from "@/lib/metal-colours";
import { makeTreatment, type TreatmentId } from "@/lib/studio-treatments";
import { KEEP_PROPS, STUDIO_H, STUDIO_W, type StudioJson } from "@/lib/studio-render";

// The Studio style bank: 150 designs. Each one is a small template (public/studio-styles/styles.json) with slots for the client's photo, the cut-out of the person,
// the hook, the clinic name and area, the font and the colours. renderStyle() fills the slots and draws the result as a 1080 x 1350 picture.
// Three kinds of style:
//   hook     the hook is the big headline of the design
//   baked    the design keeps its own words and the hook sits on a plate at the bottom
//   fixed    ready made treatment cards with their own wording (HIFU, tear trough and so on)

const BASE = (import.meta.env.BASE_URL || "/").replace(/\/$/, "");

export type StyleDef = { id: string; set: string; name: string; mode: "hook" | "baked" | "fixed"; bg: string | null; html: string; boxMode?: "bottom" | "top" | "centre"; bow?: { ribbon: "horizontal" | "vertical" | "diagonal" | "corner"; size: number; dx: number; dy: number } };
export const STYLE_SETS = ["Editorial", "Print and film", "Art and editorial", "Effects", "Bold", "Treatment cards"];

let cache: Promise<StyleDef[]> | null = null;
export function loadStyles(): Promise<StyleDef[]> {
  if (!cache) {
    cache = fetch(`${BASE}/studio-styles/styles.json`).then((r) => { if (!r.ok) throw new Error("The style bank would not load"); return r.json() as Promise<StyleDef[]>; });
    cache.catch(() => { cache = null; });
  }
  return cache;
}
export const styleIcon = (id: string) => `${BASE}/studio-styles/icons/${id}.jpg`;

export type StyleInput = {
  photo: string | null;
  cut?: string | null;
  hook: string;
  name: string;
  area: string;
  fontId?: string;
  upper?: boolean;
  accent: string; // the client's main colour, a hex
  metal?: string; // "metal:gold", "metal:#d6006f" or empty for the client colour made shiny
  dark?: boolean; // black with the metal on top: dark washes, black and white words, the metal for frames and shine
  sub?: string; // the small line under the words
  subFontId?: string;
  look?: LookOpts;
  box?: BoxOpts; // how the floating box sits (the carousel's inner slides use a big, light, centred one)
};
export type LookOpts = { box?: string; title?: string; sub?: string; hi?: string };
// Black or white writing, whichever reads better on this colour (WCAG contrast), so mid tones never flip to the weaker one.
const readable = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  const lin = (v: number) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
  const L = 0.2126 * lin((n >> 16) & 255) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255);
  return (L + 0.05) / 0.05 >= 1.05 / (L + 0.05) ? "#0c0c0c" : "#ffffff";
};
const lumaOf = (hex: string) => { const n = parseInt(hex.replace("#", ""), 16); return 0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255); };
export type BoxOpts = { mode?: "centre" | "bottom" | "top"; size?: number; tone?: 0 | 1 | 2; maxH?: number; sub?: string; subFamily?: string; titleFamily?: string; colours?: LookOpts };

// ---------- colours ----------
const BASE_HUE = 340;
function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
  if (mx === mn) return [0, 0, l];
  const d = mx - mn, s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
  const h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}
function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  h = ((h % 360) + 360) % 360 / 360;
  if (s === 0) return [l * 255, l * 255, l * 255];
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
  const f = (t: number) => { t = (t + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < 1 / 2 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; };
  return [f(h + 1 / 3) * 255, f(h) * 255, f(h - 1 / 3) * 255];
}
const hex2 = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, "0");
const toHex = (c: [number, number, number]) => `#${hex2(c[0])}${hex2(c[1])}${hex2(c[2])}`;
function hueOf(hex: string): number { const n = parseInt(hex.replace("#", ""), 16); return rgbToHsl((n >> 16) & 255, (n >> 8) & 255, n & 255)[0]; }
function satOf(hex: string): number { const n = parseInt(hex.replace("#", ""), 16); return rgbToHsl((n >> 16) & 255, (n >> 8) & 255, n & 255)[1]; }

/** Every pink in a template is turned to the client's hue. Greys, whites and blacks stay as they are. */
export function recolour(html: string, accent: string): string {
  const delta = hueOf(accent) - BASE_HUE;
  const sat = Math.min(1, Math.max(0.55, satOf(accent) / 0.5));
  const turn = (r: number, g: number, b: number): [number, number, number] => {
    const [h, s, l] = rgbToHsl(r, g, b);
    if (s < 0.1) return [r, g, b];
    return hslToRgb(h + delta, Math.min(1, s * sat), l);
  };
  return html
    .replace(/#([0-9a-fA-F]{6})\b/g, (_m, h: string) => { const n = parseInt(h, 16); return toHex(turn((n >> 16) & 255, (n >> 8) & 255, n & 255)); })
    .replace(/#([0-9a-fA-F])([0-9a-fA-F])([0-9a-fA-F])\b(?![0-9a-fA-F])/g, (_m, a: string, b: string, c: string) => toHex(turn(parseInt(a + a, 16), parseInt(b + b, 16), parseInt(c + c, 16))))
    .replace(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(,\s*[\d.]+\s*)?\)/g, (_m, r: string, g: string, b: string, a?: string) => { const [rr, gg, bb] = turn(+r, +g, +b); return a ? `rgba(${Math.round(rr)},${Math.round(gg)},${Math.round(bb)}${a})` : `rgb(${Math.round(rr)},${Math.round(gg)},${Math.round(bb)})`; });
}

const ROSEGOLD = ["#a8586a", "#f4d3c6", "#b9707d", "#fbe4d8", "#a35468", "#e9b9a9"];
function metalSix(metal: string | undefined, accent: string): string[] | null {
  const m = metalOfValue(metal && metal.startsWith("metal:") ? metal : `metal:${accent}`);
  if (!m) return null;
  const s = m.stops;
  return Array.from({ length: 6 }, (_, i) => s[Math.round((i / 5) * (s.length - 1))]);
}

// ---------- names ----------
export function nameParts(name: string) {
  const full = name.trim() || "Your Clinic";
  const short = full.replace(/\s+(clinic|clinics)$/i, "").trim() || full;
  const words = short.split(/\s+/);
  let n1 = short, n2 = "";
  if (words.length > 1) {
    let best = 1, diff = Infinity;
    for (let k = 1; k < words.length; k++) { const d = Math.abs(words.slice(0, k).join(" ").length - words.slice(k).join(" ").length); if (d < diff) { diff = d; best = k; } }
    n1 = words.slice(0, best).join(" "); n2 = words.slice(best).join(" ");
  }
  const init = (words[0] || "V").charAt(0).toUpperCase();
  const inits = words.map((w) => w.charAt(0).toUpperCase()).join("").slice(0, 3);
  return { full, short, n1, n2, init, inits };
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const gradOf = (v: string) => { const m = metalOfValue(v); return m ? metalCss(m) : ""; };
const CLIP = "-webkit-background-clip:text;background-clip:text;color:transparent;-webkit-text-fill-color:transparent;display:inline-block;padding-right:.14em;margin-right:-.14em;";
function accentLast(t: string, hi?: string) {
  const m = t.trim().match(/^(.*\s)?(\S+)$/);
  const open = hi ? (hi.startsWith("metal:") ? `<i class="m" style="background:${gradOf(hi)};${CLIP}">` : `<i class="m" style="background:none;color:${hi};-webkit-text-fill-color:${hi}">`) : `<i class="m">`;
  if (!m || !m[1]) return `${open}${esc(t.trim())}</i>`;
  return `${esc(m[1])}${open}${esc(m[2])}</i>`;
}

// ---------- pictures and fonts ----------
const dataCache = new Map<string, Promise<string>>();
function blobToDataUrl(b: Blob): Promise<string> {
  return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result)); r.onerror = () => rej(new Error("A picture would not load")); r.readAsDataURL(b); });
}
function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((res, rej) => { const im = new Image(); im.crossOrigin = "anonymous"; im.onload = () => res(im); im.onerror = () => rej(new Error("A photo would not load")); im.src = url; });
}
/** A photo as a data address, shrunk so a template with it in several places stays light. */
function photoData(url: string, maxSide = 1500): Promise<string> {
  let p = dataCache.get(`p:${url}`);
  if (!p) {
    p = (async () => {
      const im = await loadImage(url);
      const k = Math.min(1, maxSide / Math.max(im.naturalWidth, im.naturalHeight));
      const c = document.createElement("canvas");
      c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k);
      c.getContext("2d")!.drawImage(im, 0, 0, c.width, c.height);
      let out = c.toDataURL("image/jpeg", 0.88);
      for (let q = 0.8; out.length > 1_700_000 && q > 0.3; q -= 0.1) out = c.toDataURL("image/jpeg", q);
      return out;
    })();
    p.catch(() => dataCache.delete(`p:${url}`));
    dataCache.set(`p:${url}`, p);
  }
  return p;
}
/** The cut-out trimmed to the person, so each design can size her to its frame. Browsers refuse a picture address over 2 MB inside a style, so it is shrunk until it fits. */
function cutData(url: string): Promise<string> {
  let p = dataCache.get(`c:${url}`);
  if (!p) {
    p = (async () => {
      const im = await loadImage(url);
      const k = Math.min(1, 1400 / Math.max(im.naturalWidth, im.naturalHeight));
      const w = Math.round(im.naturalWidth * k), h = Math.round(im.naturalHeight * k);
      const c = document.createElement("canvas");
      c.width = w; c.height = h;
      const g = c.getContext("2d")!;
      g.drawImage(im, 0, 0, w, h);
      const d = g.getImageData(0, 0, w, h).data;
      let x0 = w, y0 = h, x1 = 0, y1 = 0;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 24) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      const box = x1 > x0 && y1 > y0 ? { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 } : { x: 0, y: 0, w, h };
      let scale = 1;
      for (let tries = 0; tries < 8; tries++) {
        const o = document.createElement("canvas");
        o.width = Math.max(1, Math.round(box.w * scale)); o.height = Math.max(1, Math.round(box.h * scale));
        o.getContext("2d")!.drawImage(c, box.x, box.y, box.w, box.h, 0, 0, o.width, o.height);
        const web = o.toDataURL("image/webp", 0.92);
        const out = web.startsWith("data:image/webp") ? web : o.toDataURL("image/png");
        if (out.length < 1_700_000 || tries === 7) return out;
        scale *= 0.8;
      }
      return "";
    })();
    p.catch(() => dataCache.delete(`c:${url}`));
    dataCache.set(`c:${url}`, p);
  }
  return p;
}
const fontCache = new Map<string, Promise<{ family: string; css: string }>>();
function fontCss(fontId: string): Promise<{ family: string; css: string }> {
  let p = fontCache.get(fontId);
  if (!p) {
    p = (async () => {
      const f = fontById(fontId);
      const family = `Sty-${f.id}`;
      const r = await fetch(`${BASE}/fonts/suite/${f.id}.woff2`);
      if (!r.ok) throw new Error("The font would not load");
      const data = await blobToDataUrl(await r.blob());
      try { const ff = new FontFace(family, `url(${data})`); await ff.load(); document.fonts.add(ff); } catch { /* the drawing below still carries the font */ }
      return { family, css: `@font-face{font-family:'${family}';src:url(${data}) format('woff2');}` };
    })();
    p.catch(() => fontCache.delete(fontId));
    fontCache.set(fontId, p);
  }
  return p;
}

const BASE_CSS = `
*{box-sizing:border-box;margin:0;padding:0}
.t{position:relative;width:1080px;height:1350px;overflow:hidden;font-family:'%FAMILY%',Georgia,serif;color:var(--ink);background:var(--cream)}
.abs{position:absolute}
.m{display:inline-block;padding-right:.14em;margin-right:-.14em;background:var(--m);-webkit-background-clip:text;background-clip:text;color:transparent}
.mb{background:var(--m)}
.ph{background-image:var(--ph);background-size:cover;background-position:50% 18%}
.cap{font-size:22px;letter-spacing:.34em;text-transform:uppercase}
i{font-style:italic}
.grain{position:absolute;inset:0;pointer-events:none;opacity:.14;mix-blend-mode:multiply;background-image:url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='300' height='300'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .9 0'/></filter><rect width='300' height='300' filter='url(%23n)'/></svg>")}
`;

/** The floating box the hook sits in. Where it floats and whether it is light, dark or the client's colour depends on the style, so a run of posts does not all look the same. */
function floatingBox(id: string, hook: string, accent: string, ink: string, cream: string, opts: BoxOpts = {}): HTMLElement {
  let h = 0;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const where = opts.mode === "centre" ? "top:50%;transform:translateY(-50%)" : opts.mode === "bottom" ? "bottom:70px" : opts.mode === "top" ? "top:70px" : ["bottom:70px", "top:50%;transform:translateY(-50%)", "top:70px"][h % 3];
  const tone = opts.tone ?? (h >> 3) % 3;
  const co = opts.colours ?? {};
  const bg = co.box ? (co.box.startsWith("metal:") ? gradOf(co.box) : co.box) : (tone === 0 ? "rgba(255,255,255,.9)" : tone === 1 ? "rgba(24,10,16,.84)" : accent);
  const darkMetal = (v: string) => ["blue", "gunmetal"].includes(v.slice(6));
  const metalTitle = !!co.title && co.title.startsWith("metal:");
  const fg = co.title && !metalTitle ? co.title : co.box && co.box.startsWith("metal:") ? (darkMetal(co.box) ? "#ffffff" : "#1a1206") : co.box && /^#[0-9a-f]{6}$/i.test(co.box) ? readable(co.box) : tone === 0 ? ink : cream;
  const box = document.createElement("div");
  box.setAttribute("data-slot", "plate");
  if (opts.maxH) box.dataset.maxh = String(opts.maxH);
  box.setAttribute("style", `position:absolute;left:70px;right:70px;${where};z-index:80;padding:38px 46px;border-radius:30px;background:${bg};color:${fg};text-align:center;font-size:${opts.size ?? 58}px;line-height:1.14;${opts.titleFamily ? `font-family:'${opts.titleFamily}',Georgia,serif;` : ""}box-shadow:0 26px 60px rgba(0,0,0,.38),0 4px 14px rgba(0,0,0,.2);${tone === 0 ? "border:2px solid rgba(255,255,255,.9);" : ""}`);
  const subHtml = opts.sub ? `<div style="margin-top:.55em;font-family:'${opts.subFamily ?? opts.titleFamily ?? ""}',Georgia,serif;font-size:.46em;letter-spacing:.16em;text-transform:uppercase;line-height:1.35;${co.sub?.startsWith("metal:") ? `background:${gradOf(co.sub)};${CLIP}` : `color:${co.sub ?? fg};`}opacity:.95">${esc(opts.sub)}</div>` : "";
  const body = tone === 2 && !co.hi ? esc(hook) : accentLast(hook, co.hi);
  box.innerHTML = (metalTitle ? `<span style="background:${gradOf(co.title!)};${CLIP}">${body}</span>` : body) + subHtml;
  return box;
}

const TREATS: TreatmentId[] = ["halftone", "riso", "engrave", "sketch", "gradmap", "pixel", "pop1", "pop2", "pop3", "pop4"];

function fit(root: HTMLElement) {
  // Every headline slot shrinks until it fits the room the design gave it.
  for (const el of Array.from(root.querySelectorAll<HTMLElement>('[data-slot="hook"],[data-slot="plate"]'))) {
    const plate = el.dataset.slot === "plate";
    let fs = parseFloat(getComputedStyle(el).fontSize) || 60;
    const maxH = plate ? Number(el.dataset.maxh) || 330 : Math.min(640, Math.max(300, fs * 3.8));
    if (!plate && !el.style.width && !/right\s*:/.test(el.getAttribute("style") || "")) {
      const left = parseFloat(el.style.left || "60") || 60;
      el.style.maxWidth = `${Math.max(480, STUDIO_W - left - 60)}px`;
    }
    let guard = 0;
    while ((el.scrollHeight > maxH || el.scrollWidth > el.clientWidth + 2) && fs > 24 && guard++ < 80) { fs *= 0.95; el.style.fontSize = `${fs}px`; }
  }
  // One line names and captions never run off the edge.
  const tr = root.getBoundingClientRect();
  for (const el of Array.from(root.querySelectorAll<HTMLElement>("div"))) {
    if (el.dataset.slot) continue;
    const st = el.getAttribute("style") || "";
    if (!/white-space:\s*nowrap/.test(st) || !el.textContent?.trim() || /rotate\(|writing-mode/.test(st)) continue;
    let fs = parseFloat(getComputedStyle(el).fontSize) || 40;
    let guard = 0;
    const over = () => { const r = el.getBoundingClientRect(); return el.scrollWidth > el.clientWidth + 2 || r.left - tr.left < -4 || r.right - tr.left > STUDIO_W + 4; };
    while (over() && fs > 20 && guard++ < 60) { fs *= 0.95; el.style.fontSize = `${fs}px`; }
  }
}

/** Which part of a style to draw: the whole picture, the design without its words box, or just the words box on a clear background. */
export type StylePart = "all" | "base" | "box";
const BOX_MARGIN = 130; // room round the words box for its soft shadow

export async function renderStyle(def: StyleDef, inp: StyleInput): Promise<HTMLCanvasElement> {
  return (await renderStyleCore(def, inp, "all")).canvas;
}

async function renderStyleCore(def: StyleDef, inp: StyleInput, part: StylePart): Promise<{ canvas: HTMLCanvasElement; at: { left: number; top: number } | null }> {
  const font = await fontCss(inp.fontId || "hatcher");
  const subFont = inp.subFontId && inp.subFontId !== inp.fontId ? await fontCss(inp.subFontId) : font;
  const names = nameParts(inp.name);
  const six = metalSix(inp.dark && !(inp.metal || "").startsWith("metal:") ? "metal:gold" : inp.metal, inp.accent);
  const explicitMetal = !!inp.dark || !!(inp.metal && inp.metal.startsWith("metal:") && !inp.metal.startsWith("metal:#"));
  let html = def.html;

  // Colours first. The rose gold stops are either turned to the client's colour with everything else, or swapped for the metal that was picked.
  const mstops = explicitMetal && six ? six : ROSEGOLD;
  html = html.replace(/\{\{M(\d)\}\}/g, (_m, i: string) => mstops[+i]);
  const fixedStops = explicitMetal;
  const rec = (s: string) => recolour(s, inp.accent);
  html = fixedStops ? html : rec(html);
  const metalGrad = `linear-gradient(120deg,${(fixedStops ? mstops : mstops.map((c) => rec(c))).map((c, i, a) => `${c} ${Math.round((i / (a.length - 1)) * 100)}%`).join(",")})`;
  let ink = rec("#2b0f1f"), cream = rec("#f5ede6"), blush = rec("#ecd6cf"), rose = rec("#8c2f55");
  if (inp.dark) {
    ink = "#0c0c0c"; cream = "#f7f1e3"; blush = "#151413"; rose = mstops[1];
    // The pinks the 3D looks are drawn in turn into the metal: light, mid light, mid, dark.
    const swap: Record<string, string> = { "#fde3ec": mstops[2], "#f4a9c2": mstops[1], "#d6577f": mstops[3], "#8c2f55": mstops[0], "#4a1a33": "#2b2415", "#1d0812": "#0a0a0a", "#241017": "#0f0f0f" };
    html = html.replace(/#(fde3ec|f4a9c2|d6577f|8c2f55|4a1a33|1d0812|241017)\b/gi, (m) => swap[m.toLowerCase()] ?? m);
  }

  // Pictures
  const needs = (t: string) => def.html.includes(t);
  let phData = "", cutDataUrl = "";
  if (inp.photo) phData = await photoData(inp.photo);
  if (needs("{{CUT}}")) cutDataUrl = inp.cut ? await cutData(inp.cut) : phData;
  const treat: Record<string, string> = {};
  if (inp.photo) {
    const pal = { ink: rec("#2b0f1f"), accent: rec("#d6577f"), light: rec("#f5ede6") };
    for (const t of TREATS) if (needs(`{{T:${t}}}`)) treat[t] = await makeTreatment(t, phData, pal);
  }
  const vars: [string, string][] = [["--ink", ink], ["--cream", cream], ["--blush", blush], ["--rose", rose], ["--m", metalGrad], ["--ph", phData ? `url("${phData}")` : "none"], ["--cut", cutDataUrl ? `url("${cutDataUrl}")` : "none"], ...Object.entries(treat).map(([k, v]) => [`--t-${k}`, `url("${v}")`] as [string, string])];
  html = html.replace(/url\(\{\{PH\}\}\)/g, "var(--ph)").replace(/url\(\{\{CUT\}\}\)/g, "var(--cut)").replace(/url\(\{\{T:(\w+)\}\}\)/g, (_m, k: string) => `var(--t-${k})`)
    .replace(/\{\{PH\}\}/g, phData).replace(/\{\{CUT\}\}/g, cutDataUrl);
  html = html.replace(/\{\{T:(\w+)\}\}/g, (_m, k: string) => treat[k] || "");

  // Words
  const hookText = inp.upper ? inp.hook.toUpperCase() : inp.hook;
  html = html.replace(/\{\{HOOKA\}\}/g, accentLast(hookText)).replace(/\{\{HOOK\}\}/g, esc(hookText))
    .replace(/\{\{NAME\}\}/g, esc(names.full)).replace(/\{\{SHORT\}\}/g, esc(names.short)).replace(/\{\{AREA\}\}/g, esc(inp.area || ""))
    .replace(/\{\{N1\}\}/g, esc(names.n1)).replace(/\{\{N2\}\}/g, esc(names.n2)).replace(/\{\{INITS\}\}/g, esc(names.inits)).replace(/\{\{INIT\}\}/g, esc(names.init));
  const bg = def.bg ? (fixedStops ? def.bg : rec(def.bg)) : "";

  const css = font.css + (subFont !== font ? subFont.css : "") + BASE_CSS.replace("%FAMILY%", font.family);
  const holder = document.createElement("div");
  holder.style.cssText = "position:fixed;left:-20000px;top:0;pointer-events:none";
  holder.innerHTML = `<style>${css}</style><div class="t">${html}<div class="grain"></div></div>`;
  const tile = holder.querySelector<HTMLElement>(".t")!;
  for (const [k, v] of vars) tile.style.setProperty(k, v);
  if (bg) tile.style.background = bg;
  document.body.appendChild(holder);
  try {
    await document.fonts.ready;
    const root = holder.querySelector<HTMLElement>(".t")!;
    // No wording comes with a style. Every word the design carried is cleared and the only text is the chosen hook, in a floating box.
    root.querySelectorAll('[data-slot="plate"]').forEach((n) => n.remove());
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const texts: Node[] = [];
    for (let n = walker.nextNode(); n; n = walker.nextNode()) texts.push(n);
    texts.forEach((n) => { n.textContent = ""; });
    const boxEl = floatingBox(def.id, hookText, inp.dark ? "#0c0c0c" : inp.accent, ink, cream, { ...(def.boxMode ? { mode: def.boxMode } : {}), ...inp.box, sub: inp.sub, subFamily: subFont.family, titleFamily: font.family, colours: inp.look });
    root.appendChild(boxEl);
    fit(root);
    // The words box can be drawn on its own so it can be dragged about as its own layer. Measure it while it is still laid out.
    let crop: { x0: number; y0: number; x1: number; y1: number } | null = null;
    if (part === "base") boxEl.remove();
    else if (part === "box") {
      const rr = root.getBoundingClientRect(), br = boxEl.getBoundingClientRect();
      crop = {
        x0: Math.max(0, Math.floor(br.left - rr.left - BOX_MARGIN)), y0: Math.max(0, Math.floor(br.top - rr.top - BOX_MARGIN)),
        x1: Math.min(STUDIO_W, Math.ceil(br.right - rr.left + BOX_MARGIN)), y1: Math.min(STUDIO_H, Math.ceil(br.bottom - rr.top + BOX_MARGIN)),
      };
      root.style.background = "transparent";
      for (const ch of Array.from(root.children)) if (ch !== boxEl) (ch as HTMLElement).style.visibility = "hidden";
    }
    holder.style.cssText = "";
    const xml = new XMLSerializer().serializeToString(holder);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${STUDIO_W}" height="${STUDIO_H}"><foreignObject width="100%" height="100%">${xml}</foreignObject></svg>`;
    const url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
    const out = document.createElement("canvas");
    out.width = STUDIO_W; out.height = STUDIO_H;
    const g = out.getContext("2d")!;
    // The first draw warms the embedded font up, the second is the real one.
    for (let pass = 0; pass < 2; pass++) {
      const im = await loadImage(url);
      await new Promise((r) => setTimeout(r, pass ? 0 : 120));
      g.clearRect(0, 0, STUDIO_W, STUDIO_H);
      g.drawImage(im, 0, 0, STUDIO_W, STUDIO_H);
    }
    if (crop && crop.x1 > crop.x0 && crop.y1 > crop.y0) {
      const piece = document.createElement("canvas");
      piece.width = crop.x1 - crop.x0; piece.height = crop.y1 - crop.y0;
      piece.getContext("2d")!.drawImage(out, crop.x0, crop.y0, piece.width, piece.height, 0, 0, piece.width, piece.height);
      return { canvas: piece, at: { left: crop.x0, top: crop.y0 } };
    }
    return { canvas: out, at: null };
  } finally {
    holder.remove();
  }
}

/** A style drawn in two pieces: the design on its own, and the words box on its own (so the box can be dragged). `flat` is the two put back together. */
export type StyleDrawn = { base: HTMLCanvasElement; box: { canvas: HTMLCanvasElement; left: number; top: number } | null; flat: HTMLCanvasElement };
export async function renderStyleLayers(def: StyleDef, inp: StyleInput): Promise<StyleDrawn> {
  const base = (await renderStyleCore(def, inp, "base")).canvas;
  const part = await renderStyleCore(def, inp, "box");
  const box = part.at ? { canvas: part.canvas, left: part.at.left, top: part.at.top } : null;
  const flat = document.createElement("canvas");
  flat.width = STUDIO_W; flat.height = STUDIO_H;
  const g = flat.getContext("2d")!;
  g.drawImage(base, 0, 0);
  if (box) g.drawImage(box.canvas, box.left, box.top);
  return { base, box, flat };
}

/** Whether a style needs the person cut out of the photo (so the cut-out is made before drawing it). */
export const styleNeedsCut = (def: StyleDef) => def.html.includes("{{CUT}}");

/** The client's colour for a style: their main colour, plus the metal if they picked one (a metal value stored as the colour counts). */
export function clientPalette(accentColor: string | null | undefined): { accent: string; metal: string } {
  const v = (accentColor || "").trim();
  if (v.startsWith("metal:")) return { accent: flatHexOf(v, "#8c2f55"), metal: v };
  return { accent: isHexColour(v) ? v : "#8c2f55", metal: "" };
}

/** The drawn style as the background layer of a Studio post. With a words box it is two layers, the design and the box, so each can be dragged, resized and turned in the layer editor. */
export async function buildStyleJson(canvas: HTMLCanvasElement, label: string, box?: { canvas: HTMLCanvasElement; left: number; top: number } | null): Promise<StudioJson> {
  const sc = new StaticCanvas(undefined, { width: STUDIO_W, height: STUDIO_H });
  try {
    const img = await FabricImage.fromURL(canvas.toDataURL("image/jpeg", 0.95));
    img.set({ left: 0, top: 0, scaleX: STUDIO_W / (img.width || STUDIO_W), scaleY: STUDIO_H / (img.height || STUDIO_H) });
    (img as unknown as { layerName: string }).layerName = `Style (${label})`;
    sc.add(img);
    if (box) {
      const b = await FabricImage.fromURL(box.canvas.toDataURL("image/png"));
      b.set({ left: box.left, top: box.top });
      (b as unknown as { layerName: string }).layerName = "Text (box)"; // starts with Text, so the rising text reel lifts it like any other words
      sc.add(b);
    }
    sc.renderAll();
    return sc.toObject(KEEP_PROPS) as StudioJson;
  } finally {
    void sc.dispose();
  }
}

/** Swaps a freshly drawn style into a post that has been tarted up, keeping every layer she added on top. The words box lands where she had dragged the old one. */
export function swapStyleLayer(json: StudioJson, fresh: StudioJson): StudioJson {
  const copy = JSON.parse(JSON.stringify(json)) as { objects?: Record<string, unknown>[] };
  const made = (fresh as { objects?: Record<string, unknown>[] }).objects ?? [];
  const newLayer = made.find((o) => String(o.layerName || "").startsWith("Style ("));
  const newBox = made.find((o) => String(o.layerName || "") === "Text (box)");
  if (!newLayer) return json;
  const list = (copy.objects ??= []);
  const at = list.findIndex((o) => String(o.layerName || "").startsWith("Style ("));
  if (at >= 0) list[at] = newLayer;
  else list.unshift(newLayer);
  if (newBox) {
    const bi = list.findIndex((o) => String(o.layerName || "") === "Text (box)");
    if (bi >= 0) {
      const old = list[bi];
      const ow = (Number(old.width) || 0) * (Number(old.scaleX) || 1), oh = (Number(old.height) || 0) * (Number(old.scaleY) || 1);
      const nw = (Number(newBox.width) || 0) * (Number(newBox.scaleX) || 1), nh = (Number(newBox.height) || 0) * (Number(newBox.scaleY) || 1);
      newBox.left = (Number(old.left) || 0) + ow / 2 - nw / 2;
      newBox.top = (Number(old.top) || 0) + oh / 2 - nh / 2;
      if (old.selectable === false) { newBox.selectable = false; newBox.evented = false; }
      list[bi] = newBox;
    } else list.splice(Math.max(0, list.findIndex((o) => String(o.layerName || "").startsWith("Style (")) + 1), 0, newBox);
  }
  return copy as StudioJson;
}


// ---------- carousel slides 2 to 7 ----------
// Slides 2 to 6: a full bleed photo, faded under a wash of the client's colour, with a big floating box of text over the top.
// Slide 7: a framed photo of the clinician (a gilded frame with depth) over a soft wash, with the call to action in the floating box.
export type SlideKind = "text" | "frame";
export type SlideLook = { zoom: number; px: number; py: number; wash?: number };

/** A different crop and zoom for each slide, so one photo can still feel like six. */
export const SLIDE_LOOKS: SlideLook[] = [
  { zoom: 1.0, px: 50, py: 20 }, { zoom: 1.35, px: 30, py: 25 }, { zoom: 1.2, px: 70, py: 30 },
  { zoom: 1.6, px: 50, py: 15 }, { zoom: 1.1, px: 20, py: 40 }, { zoom: 1.45, px: 80, py: 25 },
];

export function slideDef(kind: SlideKind, look: SlideLook = SLIDE_LOOKS[0]): StyleDef {
  const html = kind === "text"
    ? `<div class="abs" style="inset:0;overflow:hidden"><div class="abs" style="inset:0;background-image:var(--ph);background-size:cover;background-position:${look.px}% ${look.py}%;transform:scale(${look.zoom})"></div></div>
<div class="abs" style="inset:0;background:var(--blush);opacity:${((look.wash ?? 62) / 100).toFixed(2)}"></div>
<div class="abs" style="inset:0;background:radial-gradient(ellipse at 50% 40%,rgba(255,255,255,.0),var(--rose) 160%);opacity:${(0.35 * (look.wash ?? 62) / 62).toFixed(2)}"></div>`
    : `<div class="abs" style="inset:0;background:linear-gradient(160deg,var(--cream),var(--blush))"></div>
<div class="abs" style="inset:0;background:radial-gradient(ellipse at 50% 30%,rgba(255,255,255,.65),rgba(255,255,255,0) 70%)"></div>
<div class="abs" style="left:190px;top:110px;width:700px;height:860px;transform:rotate(-2.2deg);padding:30px;border-radius:10px;background:var(--m);box-shadow:0 40px 70px rgba(30,10,20,.42),0 10px 20px rgba(30,10,20,.3),inset 0 0 0 3px rgba(255,255,255,.55),inset 0 0 24px rgba(0,0,0,.28)">
  <div class="abs" style="left:30px;top:30px;right:30px;bottom:30px;padding:26px;background:#fbf7f2;box-shadow:inset 0 0 22px rgba(0,0,0,.35)">
    <div class="abs" style="left:26px;top:26px;right:26px;bottom:26px;background-image:var(--ph);background-size:cover;background-position:50% 18%;box-shadow:inset 0 0 18px rgba(0,0,0,.25)"></div>
  </div>
</div>`;
  return { id: kind === "text" ? "SL-text" : "SL-frame", set: "Carousel", name: kind, mode: "hook", bg: "", html, shot: "" } as StyleDef;
}

/** One inner slide of a carousel: the text goes in the floating box. */
export function renderCarouselSlide(kind: SlideKind, inp: Omit<StyleInput, "box">, look: SlideLook = SLIDE_LOOKS[0]): Promise<HTMLCanvasElement> {
  const box: BoxOpts = kind === "text" ? { mode: "centre", size: 46, tone: 0, maxH: 980 } : { mode: "bottom", size: 52, tone: 1, maxH: 300 };
  return renderStyle(slideDef(kind, look), { ...inp, box });
}
