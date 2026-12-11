import { DEFAULT_BOW, drawBow, prepareBow, type RibbonId } from "./bows";

// Scrapbook stickers for the Annual tool. Every one is a real 3D render with the background cut out, drawn in grey light and shade
// the same way as the satin bows, so the client's accent colour takes over and keeps every highlight and shadow.
// Chrome and paper pieces (clips, pins, pearls, torn paper) keep their own colours.

const BASE = (import.meta.env.BASE_URL || "/").replace(/\/$/, "");

export type StickerId =
  | "bow" | "star" | "arrow" | "heart" | "sparkle" | "tick" | "bubble" | "kiss" | "butterfly" | "flower"
  | "washi" | "paperclip" | "bulldog" | "safetypin" | "pin" | "corners" | "torn" | "sticky" | "pearls";

type Def = { id: StickerId; label: string; tint: boolean; size: number; ar: number };
export const STICKERS: Def[] = [
  { id: "bow", label: "Bow", tint: true, size: 0, ar: 1 },
  { id: "star", label: "Star", tint: true, size: 0.27, ar: 1 },
  { id: "arrow", label: "Chunky arrow", tint: true, size: 0.32, ar: 1 },
  { id: "heart", label: "Heart", tint: true, size: 0.25, ar: 1 },
  { id: "sparkle", label: "Sparkles", tint: true, size: 0.3, ar: 1 },
  { id: "tick", label: "Tick", tint: true, size: 0.24, ar: 1 },
  { id: "bubble", label: "Speech bubble", tint: true, size: 0.3, ar: 1 },
  { id: "kiss", label: "Kiss", tint: true, size: 0.28, ar: 1 },
  { id: "butterfly", label: "Butterfly", tint: true, size: 0.3, ar: 1 },
  { id: "flower", label: "Flower", tint: true, size: 0.28, ar: 1 },
  { id: "washi", label: "Washi tape", tint: true, size: 0.56, ar: 1 },
  { id: "paperclip", label: "Paper clip", tint: false, size: 0.3, ar: 1 },
  { id: "bulldog", label: "Bulldog clip", tint: false, size: 0.3, ar: 1 },
  { id: "safetypin", label: "Safety pin", tint: false, size: 0.32, ar: 1 },
  { id: "pin", label: "Drawing pin", tint: true, size: 0.2, ar: 1 },
  { id: "corners", label: "Photo corners", tint: true, size: 0.26, ar: 1 },
  { id: "torn", label: "Torn paper", tint: false, size: 1.02, ar: 2000 / 650 },
  { id: "sticky", label: "Sticky note", tint: true, size: 0.3, ar: 1 },
  { id: "pearls", label: "Pearls", tint: false, size: 0.84, ar: 2000 / 950 },
];
const DEF = Object.fromEntries(STICKERS.map((d) => [d.id, d])) as Record<StickerId, Def>;
export const stickerUrl = (id: StickerId) => `${BASE}/stickers/${id}.png`;
export const MAX_DECO = 2;

/** pos is where the person dragged a sticker to, as a share of the slide width and height (its centre). */
export type Deco = { ids: StickerId[]; shuffle: number; all?: boolean; pos?: Partial<Record<StickerId, { x: number; y: number }>>; box?: { dx: number; dy: number; w?: number }; col?: { dx: number; w?: number }; lay?: "gradient" | "box" | "column"; bw?: boolean };
/** A sticker's place on the slide, in 1080 x 1350 space, so the page can pick it up with the pointer. */
export type Hit = { id: StickerId; x: number; y: number; r: number };
/** Torn paper, pearls and photo corners are edge pieces and stay put. */
export const MOVABLE = (id: StickerId) => id !== "torn" && id !== "pearls" && id !== "corners";
export const NO_DECO: Deco = { ids: [], shuffle: 0 };

/** Ticks or unticks one sticker. Two at most, so the post never gets crowded: a third pushes the oldest out. */
export function toggleSticker(d: Deco | undefined, id: StickerId): Deco {
  const cur = d ?? NO_DECO;
  if (cur.ids.includes(id)) return { ...cur, ids: cur.ids.filter((x) => x !== id), pos: dropPos(cur.pos, id) };
  const ids = [...cur.ids, id].slice(-MAX_DECO);
  let pos = cur.pos;
  for (const gone of cur.ids) if (!ids.includes(gone)) pos = dropPos(pos, gone);
  return { ...cur, ids, pos };
}

function dropPos(pos: Deco["pos"], id: StickerId): Deco["pos"] {
  if (!pos || !pos[id]) return pos;
  const { [id]: _gone, ...rest } = pos;
  return rest;
}

const imgs = new Map<StickerId, Promise<HTMLImageElement | null>>();
function load(id: StickerId): Promise<HTMLImageElement | null> {
  let p = imgs.get(id);
  if (!p) {
    p = new Promise((res) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => { imgs.delete(id); res(null); }; im.src = stickerUrl(id); });
    imgs.set(id, p);
  }
  return p;
}

// Same satin recolour as the bows: mid grey becomes the pure colour, shadows go deeper, highlights lift towards white.
const tints = new Map<string, HTMLCanvasElement>();
function tinted(id: StickerId, im: HTMLImageElement, hex: string): HTMLCanvasElement {
  const key = `${id}|${hex}`;
  const hit = tints.get(key);
  if (hit) return hit;
  const c = document.createElement("canvas");
  c.width = im.naturalWidth; c.height = im.naturalHeight;
  const x = c.getContext("2d")!;
  x.drawImage(im, 0, 0);
  const d = x.getImageData(0, 0, c.width, c.height);
  const v = parseInt(hex.slice(1), 16);
  const R = (v >> 16) & 255, G = (v >> 8) & 255, B = v & 255;
  const PIVOT = 0.56;
  const px = d.data;
  for (let i = 0; i < px.length; i += 4) {
    if (px[i + 3] === 0) continue;
    const l = (0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2]) / 255;
    if (l < PIVOT) { const k = l / PIVOT; px[i] = R * k; px[i + 1] = G * k; px[i + 2] = B * k; }
    else { const k = Math.min(1, (l - PIVOT) / (1 - PIVOT)) * 0.92; px[i] = R + (255 - R) * k; px[i + 1] = G + (255 - G) * k; px[i + 2] = B + (255 - B) * k; }
  }
  x.putImageData(d, 0, 0);
  if (tints.size > 40) tints.clear();
  tints.set(key, c);
  return c;
}

type Lay = "gradient" | "box" | "column";
// Where a sticker can sit without covering the words: the top for a bottom gradient, the corners for a floating box, the right for a column.
const SLOTS: Record<Lay, { x: number; y: number }[]> = {
  gradient: [{ x: 0.17, y: 0.13 }, { x: 0.83, y: 0.13 }, { x: 0.86, y: 0.35 }, { x: 0.14, y: 0.35 }],
  box: [{ x: 0.14, y: 0.1 }, { x: 0.86, y: 0.1 }, { x: 0.14, y: 0.9 }, { x: 0.86, y: 0.9 }],
  column: [{ x: 0.8, y: 0.12 }, { x: 0.8, y: 0.38 }, { x: 0.82, y: 0.64 }, { x: 0.8, y: 0.88 }],
};
const BOW: Record<Lay, { ribbon: RibbonId; dx: number; dy: number }> = {
  gradient: { ribbon: "vertical", dx: 0.41, dy: -0.1 },
  box: { ribbon: "corner", dx: 0, dy: 0 },
  column: { ribbon: "vertical", dx: 0.3, dy: -0.1 },
};
const hash = (s: string) => { let h = 7; for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; };

/**
 * Lays the ticked stickers over a finished slide. The cover only, unless "all slides" is ticked.
 * Everything is drawn in the 1080 x 1350 slide space. Shuffle moves each sticker to a different spot and tilt.
 */
export async function drawDeco(ctx: CanvasRenderingContext2D, W: number, H: number, lay: Lay, accent: string, d: Deco | undefined, n: number): Promise<Hit[]> {
  const hits: Hit[] = [];
  if (!d || d.ids.length === 0 || (n > 0 && !d.all)) return hits;
  const used = new Set<number>();
  const slots = SLOTS[lay];
  for (const [i, id] of d.ids.entries()) {
    if (id === "bow") {
      const b = BOW[lay];
      const p = d.pos?.bow; // a dragged bow is a vertical ribbon whose knot sits at the pointer
      const ribbon = p ? "vertical" : b.ribbon;
      const dx = p ? p.x - 0.5 : b.dx, dy = p ? p.y - 0.35 : b.dy;
      const rb = await prepareBow({ ...DEFAULT_BOW, on: true, ribbon, color: accent, size: 0.9, dx, dy, all: true });
      if (rb) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); drawBow(ctx, rb, 0); ctx.restore(); } // the bow works in real pixels
      hits.push(ribbon === "vertical" ? { id, x: W * (0.5 + dx), y: H * (0.35 + dy), r: W * 0.13 } : { id, x: W * 0.8, y: H * 0.86, r: W * 0.16 });
      continue;
    }
    const def = DEF[id];
    const im = await load(id);
    if (!im) continue;
    const src: CanvasImageSource = def.tint ? tinted(id, im, accent) : im;
    const w = def.size * W;
    const h = w / def.ar;
    const seed = hash(`${id}:${d.shuffle}`);
    const draw = (cx: number, cy: number, rot: number, flip = false) => {
      if (MOVABLE(id)) hits.push({ id, x: cx, y: cy, r: Math.max(w, h) * 0.42 });
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rot);
      if (flip) ctx.scale(1, -1);
      ctx.shadowColor = "rgba(0,0,0,0.38)";
      ctx.shadowBlur = w * 0.05;
      ctx.shadowOffsetY = w * 0.025;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(src, -w / 2, -h / 2, w, h);
      ctx.restore();
    };
    if (id === "torn") { // a torn strip along the top edge for the gradient (the words sit at the bottom), along the bottom for the others
      if (lay === "gradient") draw(W / 2, h * 0.34, 0, true); else draw(W / 2, H - h * 0.34, 0);
      continue;
    }
    if (id === "pearls") { draw(W / 2, h * 0.5 + 6, 0); continue; }
    if (id === "corners") { // two photo corners holding the picture, on opposite corners
      const s = w;
      const tl = { x: s / 2, y: s / 2 };
      const other = lay === "gradient" ? { x: W - s / 2, y: s / 2, r: Math.PI } : { x: W - s / 2, y: H - s / 2, r: -Math.PI / 2 };
      ctx.save(); ctx.translate(tl.x, tl.y); ctx.rotate(Math.PI / 2);
      ctx.shadowColor = "rgba(0,0,0,0.38)"; ctx.shadowBlur = s * 0.05; ctx.shadowOffsetY = s * 0.02; ctx.drawImage(src, -s / 2, -s / 2, s, s); ctx.restore();
      ctx.save(); ctx.translate(other.x, other.y); ctx.rotate(other.r);
      ctx.shadowColor = "rgba(0,0,0,0.38)"; ctx.shadowBlur = s * 0.05; ctx.shadowOffsetY = s * 0.02; ctx.drawImage(src, -s / 2, -s / 2, s, s); ctx.restore();
      continue;
    }
    const dragged = d.pos?.[id];
    if (dragged) {
      let rot = ((((seed >> 5) % 37) - 18) * Math.PI) / 180;
      if (id === "washi") rot = (dragged.x < 0.5 ? -1 : 1) * (Math.PI / 5.2);
      draw(W * dragged.x, H * dragged.y, rot);
      continue;
    }
    let k = (seed + d.shuffle + i) % slots.length;
    for (let t = 0; t < slots.length && used.has(k); t++) k = (k + 1) % slots.length;
    used.add(k);
    const s = slots[k];
    const jx = (((seed >> 3) % 21) - 10) / 500, jy = (((seed >> 7) % 21) - 10) / 500;
    let rot = ((((seed >> 5) % 37) - 18) * Math.PI) / 180;
    if (id === "washi") rot = (s.x < 0.5 ? -1 : 1) * (Math.PI / 5.2);
    if (id === "arrow") rot = (-12 + ((seed >> 5) % 25)) * (Math.PI / 180) + (s.x > 0.5 ? Math.PI * 0.1 : 0);
    draw(W * (s.x + jx), H * (s.y + jy), rot);
  }
  return hits;
}
