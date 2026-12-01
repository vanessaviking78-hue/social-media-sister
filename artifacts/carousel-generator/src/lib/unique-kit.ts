// Small drawing helpers shared by the Unique layouts: stamps, pins, redaction bars, backgrounds.
import { decor } from "./empower-kit";
import { HU, XH, XW, rand, rgba, shade, textBox, type G } from "./xmas-designs";
export { bg, paper, paperclip, polaroid, tape, pin, speckle, sheet, framedPhoto, stampBox, roundStamp, finishLook, lift, grain, gloss, surface } from "./unique-depth";

export const tx = (g: G, k: string) => g.t[k] ?? "";
export const up = (g: G, k: string) => HU(g, g.t[k] ?? "");



export function redact(g: G, x: number, y: number, widths: number[], h = 26, gap = 14, colour = "#121212") {
  g.ctx.save();
  g.ctx.fillStyle = colour;
  widths.forEach((w, i) => g.ctx.fillRect(x, y + i * (h + gap), w, h));
  g.ctx.restore();
}





export function barcode(g: G, x: number, y: number, w: number, h: number, colour: string, seed = 4) {
  if (decor.off) return;
  const r = rand(seed);
  g.ctx.save(); g.ctx.fillStyle = colour;
  for (let xx = x; xx < x + w;) { const bw = 2 + Math.floor(r() * 5); g.ctx.fillRect(xx, y, Math.min(bw, x + w - xx), h); xx += bw + 2 + Math.floor(r() * 4); }
  g.ctx.restore();
}

export function stars(g: G, x: number, y: number, n: number, filled: number, size: number, colour: string) {
  const { ctx } = g;
  ctx.save();
  ctx.strokeStyle = colour; ctx.fillStyle = colour; ctx.lineWidth = 3; ctx.lineJoin = "round";
  for (let k = 0; k < n; k++) {
    const cx = x + k * (size + 12) + size / 2, cy = y + size / 2;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? size * 0.2 : size * 0.5; ctx.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); }
    ctx.closePath();
    if (k < filled) ctx.fill(); else ctx.stroke();
  }
  ctx.restore();
}

export const faint = (g: G, a = 0.7) => rgba(g.c.ink, a);
export { shade, rgba };

// Tall condensed headline that wraps by itself. Each item can be a different colour; \n forces a break.
// The biggest size that fits the height wins, and each line is squeezed sideways (never past minSx) to fit the width.
export function tallWrap(g: G, items: { text: string; colour: string }[], x: number, y: number, w: number, hMax: number, max: number, o?: { lh?: number; minSx?: number; min?: number; align?: CanvasTextAlign }): number {
  const { ctx } = g;
  const lh = o?.lh ?? 1.0, minSx = o?.minSx ?? 0.78, min = o?.min ?? 24;
  let s = max;
  let rows: { t: string; colour: string }[] = [];
  const build = (size: number) => {
    ctx.font = `${g.headW} ${size}px ${g.head}`;
    const out: { t: string; colour: string }[] = [];
    items.forEach((it) => {
      const words = HU(g, it.text ?? "").split(/\n/);
      words.forEach((para) => {
        if (!para.trim()) return;
        let line = "";
        for (const wd of para.split(/\s+/).filter(Boolean)) {
          const t = line ? `${line} ${wd}` : wd;
          if (line && ctx.measureText(t).width * minSx > w) { out.push({ t: line, colour: it.colour }); line = wd; } else line = t;
        }
        if (line) out.push({ t: line, colour: it.colour });
      });
    });
    return out;
  };
  for (; s >= min; s -= 2) {
    rows = build(s);
    if (rows.length * s * lh <= hMax) break;
  }
  s = Math.max(s, min);
  rows = build(s);
  ctx.font = `${g.headW} ${s}px ${g.head}`;
  ctx.textBaseline = "top"; ctx.textAlign = o?.align ?? "left";
  let yy = y;
  rows.forEach((r) => {
    const wd = ctx.measureText(r.t).width;
    const sx = Math.min(1, w / (wd || 1));
    const ax = o?.align === "center" ? x + w / 2 : o?.align === "right" ? x + w : x;
    ctx.save(); ctx.translate(ax, yy); ctx.scale(sx, 1);
    ctx.fillStyle = r.colour; ctx.fillText(r.t, 0, 0);
    ctx.restore();
    yy += Math.round(s * lh);
  });
  return yy;
}
