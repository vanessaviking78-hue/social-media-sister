// Picture treatments some Studio styles use (halftone dots, riso print, engraving, pencil, gradient map, pixels and the four colour pop versions).
// Each takes the client's own photo and returns a 1080 x 1350 picture drawn from it, in the client's colours.

const W = 1080, H = 1350;

export type Palette = { ink: string; accent: string; light: string };

const hexToRgb = (h: string): [number, number, number] => {
  const n = parseInt(h.replace("#", ""), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const mix = (a: [number, number, number], b: [number, number, number], t: number): [number, number, number] => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((res, rej) => { const im = new Image(); im.crossOrigin = "anonymous"; im.onload = () => res(im); im.onerror = () => rej(new Error("A photo would not load")); im.src = url; });
}

function coverCanvas(im: HTMLImageElement): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const g = c.getContext("2d")!;
  const s = Math.max(W / im.naturalWidth, H / im.naturalHeight);
  const dw = im.naturalWidth * s, dh = im.naturalHeight * s;
  g.drawImage(im, (W - dw) / 2, (H - dh) * 0.12, dw, dh);
  return c;
}

function lumOf(c: HTMLCanvasElement): Float32Array {
  const d = c.getContext("2d")!.getImageData(0, 0, W, H).data;
  const out = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) out[i] = (0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2]) / 255;
  return out;
}

function paint(fn: (x: number, y: number, i: number) => [number, number, number]): string {
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const g = c.getContext("2d")!;
  const img = g.createImageData(W, H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x;
    const [r, gg, b] = fn(x, y, i);
    img.data[i * 4] = r; img.data[i * 4 + 1] = gg; img.data[i * 4 + 2] = b; img.data[i * 4 + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return c.toDataURL("image/jpeg", 0.9);
}

export type TreatmentId = "halftone" | "riso" | "engrave" | "sketch" | "gradmap" | "pixel" | "pop1" | "pop2" | "pop3" | "pop4";

export async function makeTreatment(id: TreatmentId, photoUrl: string, p: Palette): Promise<string> {
  const base = coverCanvas(await loadImage(photoUrl));
  const lum = lumOf(base);
  const ink = hexToRgb(p.ink), acc = hexToRgb(p.accent), light = hexToRgb(p.light);

  if (id === "halftone") {
    const c = document.createElement("canvas");
    c.width = W; c.height = H;
    const g = c.getContext("2d")!;
    g.fillStyle = p.light; g.fillRect(0, 0, W, H);
    g.fillStyle = p.accent;
    const step = 11;
    for (let y = step / 2; y < H; y += step) for (let x = step / 2; x < W; x += step) {
      const l = lum[Math.floor(y) * W + Math.floor(x)];
      const r = (1 - l) * step * 0.62;
      if (r > 0.6) { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); }
    }
    return c.toDataURL("image/jpeg", 0.9);
  }
  if (id === "riso") return paint((_x, _y, i) => { const l = lum[i]; return l < 0.3 ? ink : l < 0.62 ? acc : light; });
  if (id === "engrave") return paint((_x, y, i) => { const t = (y % 5) / 5; const dark = 1 - lum[i]; return t < dark * 0.95 + 0.05 ? ink : light; });
  if (id === "gradmap") return paint((_x, _y, i) => { const l = lum[i]; return l < 0.5 ? mix(ink, acc, l * 2) : mix(acc, light, (l - 0.5) * 2); });
  if (id === "pixel") {
    const blk = 30;
    return paint((x, y) => { const cx = Math.min(W - 1, Math.floor(x / blk) * blk + blk / 2), cy = Math.min(H - 1, Math.floor(y / blk) * blk + blk / 2); const l = lum[Math.floor(cy) * W + Math.floor(cx)]; const v = l * 255; return [v, v, v]; });
  }
  if (id === "sketch") {
    const inv = document.createElement("canvas");
    inv.width = W; inv.height = H;
    const g = inv.getContext("2d")!;
    g.filter = "blur(7px)";
    g.drawImage(base, 0, 0);
    const blur = lumOf(inv);
    return paint((_x, _y, i) => { const b = 1 - blur[i]; const v = Math.min(1, lum[i] / Math.max(0.02, 1 - b)); const o = Math.pow(v, 1.4); return mix(ink, light, o); });
  }
  // The four colour pops: the photo tinted with one colour each.
  const tints: Record<string, [number, number, number]> = { pop1: acc, pop2: [246, 213, 138], pop3: mix(acc, [255, 255, 255], 0.45), pop4: [201, 163, 106] };
  const t = tints[id];
  return paint((_x, _y, i) => { const l = lum[i]; return l < 0.5 ? mix([20, 8, 14], t, l * 1.8) : mix(t, light, (l - 0.5) * 1.6); });
}
