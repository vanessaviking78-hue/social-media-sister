import type { PostType } from "./trp-content";

// Tailored Recruitment Partners post artwork. Every design is drawn on a 1080 x 1350 canvas in the browser,
// so a post can be previewed, downloaded as a PNG or uploaded when it is scheduled.
export const W = 1080;
export const H = 1350;
export const COL = { teal: "#59c3bd", deep: "#1e5f5b", yellow: "#f5c746", ink: "#0b1f20", cream: "#faf6ef", white: "#ffffff" };

// The wordmark font. Swap this one line to change every place the business name is shown in her logo style.
export const WORDMARK = '"Italiana", "Marcellus", Georgia, serif';
const HEAD = '"Italiana", "Marcellus", Georgia, serif';
const BODY = '"Poppins", sans-serif';
const HAND = '"Caveat", "Comic Sans MS", cursive';
const MONO = '"Courier Prime", "Courier New", monospace';

type Theme = { bg: string; fg: string; accent: string; soft: string };
const THEMES: Theme[] = [
  { bg: COL.teal, fg: COL.ink, accent: COL.yellow, soft: "#8fd8d3" },
  { bg: "#d9f3f1", fg: COL.ink, accent: COL.teal, soft: "#d4efec" },
  { bg: COL.cream, fg: COL.ink, accent: COL.teal, soft: "#efe8da" },
  { bg: COL.deep, fg: COL.white, accent: COL.yellow, soft: "#2c7771" },
];
export const THEME_NAMES = ["Teal", "Pale teal", "Cream", "Deep teal"];

let fontsAsked = false;
export function loadFonts(): Promise<void> {
  if (typeof document === "undefined") return Promise.resolve();
  if (!fontsAsked) {
    fontsAsked = true;
    const l = document.createElement("link");
    l.rel = "stylesheet";
    l.href = "https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;500;600&family=Italiana&family=Caveat:wght@600&family=Courier+Prime:wght@400;700&display=swap";
    document.head.appendChild(l);
  }
  const wants = ['600 30px "Poppins"', '500 30px "Poppins"', '400 60px "Italiana"', '600 40px "Caveat"', '700 30px "Courier Prime"', '400 30px "Courier Prime"'];
  const all = Promise.all(wants.map((f) => document.fonts.load(f).catch(() => null))).then(() => undefined);
  const assets = Promise.all([loadImage(`${import.meta.env.BASE_URL}trp-text-bg.png`), loadImage(`${import.meta.env.BASE_URL}trp-logo-rect.png`)]).then(([b, r]) => { textBg = b; logoRect = r; });
  return Promise.race([Promise.all([all, assets]).then(() => undefined), new Promise<void>((r) => setTimeout(r, 6000))]);
}

// Background and teal name rectangle used by every text only (bold type) post.
let textBg: HTMLImageElement | null = null;
let logoRect: HTMLImageElement | null = null;
export function getTextAssets() { return { bg: textBg, rect: logoRect }; }

export function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((res) => {
    if (!src) { res(null); return; }
    const im = new Image();
    im.crossOrigin = "anonymous";
    im.onload = () => res(im);
    im.onerror = () => res(null);
    im.src = src;
  });
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const test = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(test).width > maxW && cur) { lines.push(cur); cur = w; } else cur = test;
  }
  if (cur) lines.push(cur);
  return lines;
}

function fit(ctx: CanvasRenderingContext2D, text: string, family: string, weight: number | string, maxW: number, maxH: number, max: number, min: number, lh = 1.1) {
  let size = max;
  for (; size >= min; size -= 2) {
    ctx.font = `${weight} ${size}px ${family}`;
    const lines = wrap(ctx, text, maxW);
    if (lines.length * size * lh <= maxH) return { size, lines, lh };
  }
  ctx.font = `${weight} ${min}px ${family}`;
  return { size: min, lines: wrap(ctx, text, maxW), lh };
}

function drawBlock(ctx: CanvasRenderingContext2D, f: { size: number; lines: string[]; lh: number }, x: number, y: number, boxH: number, align: CanvasTextAlign, valign: "top" | "middle" = "top") {
  const total = f.lines.length * f.size * f.lh;
  let yy = valign === "middle" ? y + (boxH - total) / 2 : y;
  ctx.textAlign = align;
  ctx.textBaseline = "top";
  for (const ln of f.lines) { ctx.fillText(ln, x, yy + (f.size * f.lh - f.size) / 2); yy += f.size * f.lh; }
}

function rr(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function cover(ctx: CanvasRenderingContext2D, im: HTMLImageElement, x: number, y: number, w: number, h: number) {
  const s = Math.max(w / im.width, h / im.height);
  const sw = w / s, sh = h / s;
  ctx.drawImage(im, (im.width - sw) / 2, (im.height - sh) / 2, sw, sh, x, y, w, h);
}

function rand(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) { h ^= seed.charCodeAt(i); h = Math.imul(h, 16777619); }
  return () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return ((h >>> 0) % 10000) / 10000; };
}

function barcode(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, seed: string, color: string) {
  const r = rand(seed);
  let xx = x;
  ctx.fillStyle = color;
  while (xx < x + w) {
    const bw = 2 + Math.floor(r() * 7);
    if (r() > 0.35) ctx.fillRect(xx, y, Math.min(bw, x + w - xx), h);
    xx += bw + 2 + Math.floor(r() * 4);
  }
}

function brand(ctx: CanvasRenderingContext2D, th: Theme, logo: HTMLImageElement | null) {
  const s = 92, x = 64, y = H - 64 - s;
  if (logo) {
    ctx.save();
    ctx.beginPath(); ctx.arc(x + s / 2, y + s / 2, s / 2, 0, Math.PI * 2); ctx.clip();
    ctx.drawImage(logo, x, y, s, s);
    ctx.restore();
  }
  ctx.fillStyle = th.fg;
  ctx.font = `600 26px ${BODY}`;
  ctx.textAlign = "right";
  ctx.textBaseline = "middle";
  ctx.fillText("Morley, Leeds", W - 64, y + s / 2);
}

export type RenderInput = {
  t: PostType;
  h: string;
  i?: string[];
  s?: string;
  who?: string;
  date?: string;
  idx: number;
  month: number;
  theme?: number;
};

export function themeFor(p: { idx: number; month: number; theme?: number }): number {
  if (typeof p.theme === "number" && p.theme >= 0 && p.theme < THEMES.length) return p.theme;
  return (p.idx * 3 + p.month) % THEMES.length;
}

const WHO_LABEL: Record<string, string> = { jill: "Jill", jane: "Jane", both: "Jill and Jane" };
const WHO_INITIAL: Record<string, string> = { jill: "J", jane: "J", both: "J & J" };

export function postHasPhoto(t: PostType): boolean { return t === "face" || t === "photo"; }

export function renderPost(p: RenderInput, photo: HTMLImageElement | null, logo: HTMLImageElement | null): HTMLCanvasElement {
  const cv = document.createElement("canvas");
  cv.width = W; cv.height = H;
  const ctx = cv.getContext("2d")!;
  const th = THEMES[themeFor(p)];
  ctx.fillStyle = th.bg;
  ctx.fillRect(0, 0, W, H);
  const PAD = 72;

  const headline = (x: number, y: number, w: number, h: number, max: number, min: number, color = th.fg, align: CanvasTextAlign = "left", valign: "top" | "middle" = "top") => {
    const f = fit(ctx, p.h, HEAD, 400, w, h, max, min, 1.08);
    ctx.fillStyle = color;
    drawBlock(ctx, f, align === "center" ? x + w / 2 : x, y, h, align, valign);
    return f;
  };

  switch (p.t) {
    case "face": {
      if (photo) {
        cover(ctx, photo, 0, 0, W, 880);
        ctx.fillStyle = th.bg;
        rr(ctx, 0, 800, W, H - 800, 56); ctx.fill();
        ctx.fillStyle = th.accent;
        const label = WHO_LABEL[p.who ?? "jill"] ?? "Jill";
        ctx.font = `400 38px ${HEAD}`;
        const tw = ctx.measureText(label).width + 64;
        rr(ctx, PAD, 748, tw, 72, 36); ctx.fill();
        ctx.fillStyle = COL.ink; ctx.textAlign = "left"; ctx.textBaseline = "middle";
        ctx.fillText(label, PAD + 32, 785);
        headline(PAD, 860, W - PAD * 2, 330, 68, 36);
      } else {
        ctx.fillStyle = th.accent;
        ctx.beginPath(); ctx.arc(W / 2, 400, 240, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = COL.ink; ctx.font = `400 ${(p.who === "both") ? 150 : 260}px ${WORDMARK}`;
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText(WHO_INITIAL[p.who ?? "jill"] ?? "J", W / 2, 410);
        const label = WHO_LABEL[p.who ?? "jill"] ?? "Jill";
        ctx.font = `400 38px ${HEAD}`;
        const tw = ctx.measureText(label).width + 64;
        ctx.fillStyle = COL.ink; rr(ctx, (W - tw) / 2, 612, tw, 72, 36); ctx.fill();
        ctx.fillStyle = COL.white; ctx.textAlign = "center"; ctx.fillText(label, W / 2, 649);
        headline(PAD, 730, W - PAD * 2, 450, 78, 38, th.fg, "center", "middle");
      }
      brand(ctx, th, logo);
      break;
    }
    case "photo": {
      if (photo) {
        cover(ctx, photo, 0, 0, W, H);
        const g = ctx.createLinearGradient(0, 560, 0, H);
        g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0,0.78)");
        ctx.fillStyle = g; ctx.fillRect(0, 560, W, H - 560);
        ctx.fillStyle = th.accent === COL.cream ? COL.yellow : th.accent;
        ctx.fillRect(PAD, 780, 140, 14);
        headline(PAD, 830, W - PAD * 2, 360, 90, 44, COL.white);
        ctx.fillStyle = COL.white;
        ctx.font = `600 26px ${BODY}`; ctx.textAlign = "right"; ctx.textBaseline = "middle";
        ctx.fillText("Morley, Leeds", W - 64, H - 110);
        if (logo) { ctx.save(); ctx.beginPath(); ctx.arc(110, H - 110, 46, 0, Math.PI * 2); ctx.clip(); ctx.drawImage(logo, 64, H - 156, 92, 92); ctx.restore(); }
      } else {
        ctx.fillStyle = th.accent; ctx.fillRect(PAD, 170, 140, 14);
        headline(PAD, 230, W - PAD * 2, 880, 150, 56, th.fg, "left", "middle");
        brand(ctx, th, logo);
      }
      break;
    }
    case "type": {
      // Text only post: soft circles background, the hook in capitals centred, the name rectangle small at the bottom centre.
      ctx.fillStyle = "#0f3d39"; ctx.fillRect(0, 0, W, H);
      if (textBg) { ctx.save(); ctx.globalAlpha = 0.18; cover(ctx, textBg, 0, 0, W, H); ctx.restore(); }
      const f = fit(ctx, p.h.toUpperCase(), HEAD, 400, W - 200, 760, 130, 48, 1.12);
      ctx.fillStyle = "#ffffff";
      drawBlock(ctx, f, W / 2, 190, 760, "center", "middle");
      if (logoRect) { const lw = 300, lh = Math.round(lw * logoRect.height / logoRect.width); ctx.drawImage(logoRect, (W - lw) / 2, H - 70 - lh, lw, lh); }
      break;
    }
    case "receipt": {
      const px = 170, pw = 740, py = 90, ph = 1170;
      ctx.fillStyle = "rgba(0,0,0,0.12)"; ctx.fillRect(px + 10, py + 12, pw, ph);
      ctx.fillStyle = COL.white;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px + pw, py);
      const zig = 22;
      for (let x = px + pw; x > px; x -= zig * 2) { ctx.lineTo(x - zig, py + ph + 18); ctx.lineTo(x - zig * 2, py + ph); }
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#222"; ctx.textAlign = "center"; ctx.textBaseline = "top";
      ctx.font = `700 28px ${MONO}`; ctx.fillText("TAILORED RECRUITMENT PARTNERS", W / 2, py + 50);
      ctx.font = `400 24px ${MONO}`; ctx.fillText("MORLEY, LEEDS", W / 2, py + 90);
      const dash = (y: number) => { ctx.font = `400 26px ${MONO}`; ctx.fillStyle = "#555"; ctx.fillText("- - - - - - - - - - - - - - - - - - - - -", W / 2, y); };
      dash(py + 130);
      ctx.fillStyle = "#111";
      const f = fit(ctx, p.h.toUpperCase(), MONO, 700, pw - 100, 150, 46, 28, 1.15);
      drawBlock(ctx, f, W / 2, py + 180, 150, "center", "middle");
      dash(py + 340);
      let y = py + 400;
      ctx.font = `400 30px ${MONO}`;
      for (const raw of (p.i ?? []).slice(0, 6)) {
        const [l, r = ""] = raw.split("|");
        const usable = pw - 110;
        const left = l.toUpperCase(), right = r.toUpperCase();
        ctx.font = `400 30px ${MONO}`;
        const lw = ctx.measureText(left).width, rw = ctx.measureText(right).width;
        ctx.fillStyle = "#222";
        if (lw + rw + 30 <= usable) {
          ctx.textAlign = "left"; ctx.fillText(left, px + 55, y);
          ctx.textAlign = "right"; ctx.fillText(right, px + pw - 55, y);
          y += 62;
        } else {
          const lines = wrap(ctx, left, usable);
          ctx.textAlign = "left";
          for (const ln of lines) { ctx.fillText(ln, px + 55, y); y += 40; }
          ctx.textAlign = "right"; ctx.fillStyle = "#555"; ctx.fillText(right, px + pw - 55, y);
          y += 56;
        }
      }
      dash(y + 4);
      ctx.fillStyle = "#111";
      const tf = fit(ctx, (p.s ?? "TOTAL").toUpperCase(), MONO, 700, pw - 110, 150, 38, 24, 1.2);
      drawBlock(ctx, tf, W / 2, y + 56, 150, "center", "top");
      barcode(ctx, px + 150, py + ph - 150, pw - 300, 90, p.h, "#111");
      ctx.fillStyle = "#555"; ctx.font = `400 22px ${MONO}`; ctx.textAlign = "center";
      ctx.fillText("THANK YOU FOR READING", W / 2, py + ph - 42);
      break;
    }
    case "boarding": {
      headline(PAD, 110, W - PAD * 2, 340, 118, 52, th.fg, "left", "middle");
      const x = 60, y = 520, w = 960, h = 580, split = 650;
      ctx.fillStyle = "rgba(0,0,0,0.14)"; rr(ctx, x + 8, y + 12, w, h, 40); ctx.fill();
      ctx.fillStyle = COL.white; rr(ctx, x, y, w, h, 40); ctx.fill();
      ctx.fillStyle = th.bg;
      ctx.beginPath(); ctx.arc(x + split, y, 30, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(x + split, y + h, 30, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#bbb"; ctx.lineWidth = 3; ctx.setLineDash([12, 12]);
      ctx.beginPath(); ctx.moveTo(x + split, y + 40); ctx.lineTo(x + split, y + h - 40); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = COL.deep; ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
      ctx.font = `400 46px ${WORDMARK}`; ctx.fillText("Tailored Airways", x + 48, y + 86);
      ctx.fillStyle = "#777"; ctx.font = `600 22px ${BODY}`;
      ctx.fillText("FROM", x + 48, y + 180); ctx.fillText("TO", x + 48, y + 340);
      const it = p.i ?? [];
      ctx.fillStyle = COL.ink; ctx.font = `400 54px ${HEAD}`;
      const ft = fit(ctx, it[0] ?? "", HEAD, 400, split - 96, 70, 54, 30, 1.1); ctx.fillStyle = COL.ink; drawBlock(ctx, ft, x + 48, y + 196, 70, "left", "top");
      const tt = fit(ctx, it[1] ?? "", HEAD, 400, split - 96, 70, 54, 30, 1.1); ctx.fillStyle = COL.ink; drawBlock(ctx, tt, x + 48, y + 356, 70, "left", "top");
      ctx.fillStyle = COL.teal; ctx.font = `400 44px ${HEAD}`; ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
      ctx.fillText("↓", x + 48, y + 300);
      ctx.fillStyle = COL.ink; ctx.font = `500 30px ${BODY}`; ctx.fillText(it[2] ?? "", x + 48, y + 500);
      ctx.fillStyle = "#777"; ctx.font = `600 22px ${BODY}`; ctx.textAlign = "center";
      ctx.fillText("BOARDING PASS", x + split + (w - split) / 2, y + 90);
      ctx.fillStyle = COL.ink; ctx.font = `400 40px ${HEAD}`;
      const gf = fit(ctx, it[3] ?? "", HEAD, 400, w - split - 50, 120, 40, 24, 1.1); drawBlock(ctx, gf, x + split + (w - split) / 2, y + 150, 120, "center", "top");
      barcode(ctx, x + split + 40, y + 330, w - split - 80, 150, p.h, COL.ink);
      brand(ctx, th, logo);
      break;
    }
    case "sticky": {
      headline(PAD, 100, W - PAD * 2, 250, 96, 48, th.fg, "left", "middle");
      const notes = (p.i ?? []).slice(0, 4);
      const noteCol = th.bg === COL.yellow ? COL.white : "#d9f3f1";
      const n = notes.length;
      const cw = 440, chh = 380;
      const cells = n <= 2
        ? notes.map((_, k) => ({ x: (W - cw) / 2, y: 400 + k * 420 }))
        : notes.map((_, k) => ({ x: n === 3 && k === 2 ? (W - cw) / 2 : 90 + (k % 2) * 460, y: 390 + Math.floor(k / 2) * 420 }));
      const rot = [-0.04, 0.035, -0.025, 0.04];
      notes.forEach((txt, k) => {
        const c = cells[k];
        ctx.save();
        ctx.translate(c.x + cw / 2, c.y + chh / 2);
        ctx.rotate(rot[k % 4]);
        ctx.fillStyle = "rgba(0,0,0,0.18)"; ctx.fillRect(-cw / 2 + 8, -chh / 2 + 12, cw, chh);
        ctx.fillStyle = noteCol; ctx.fillRect(-cw / 2, -chh / 2, cw, chh);
        ctx.fillStyle = "rgba(0,0,0,0.06)"; ctx.fillRect(-cw / 2, -chh / 2, cw, 38);
        const f = fit(ctx, txt, HAND, 600, cw - 70, chh - 110, 58, 30, 1.05);
        ctx.fillStyle = "#16302f";
        drawBlock(ctx, f, 0, -chh / 2 + 60, chh - 100, "center", "middle");
        ctx.restore();
      });
      brand(ctx, th, logo);
      break;
    }
    case "text": {
      headline(PAD, 90, W - PAD * 2, 210, 80, 42, th.fg, "left", "middle");
      const px = 110, py = 340, pw = 860, ph = 830;
      ctx.fillStyle = "rgba(0,0,0,0.14)"; rr(ctx, px + 8, py + 12, pw, ph, 56); ctx.fill();
      ctx.fillStyle = COL.white; rr(ctx, px, py, pw, ph, 56); ctx.fill();
      ctx.fillStyle = "#f2f4f4"; rr(ctx, px, py, pw, 90, 56); ctx.fill(); ctx.fillRect(px, py + 50, pw, 40);
      ctx.fillStyle = "#333"; ctx.font = `600 28px ${BODY}`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText("Messages", px + pw / 2, py + 46);
      let y = py + 130;
      for (const raw of (p.i ?? []).slice(0, 6)) {
        const idx = raw.indexOf(":");
        const who = raw.slice(0, idx).trim().toLowerCase();
        const msg = raw.slice(idx + 1).trim();
        if (who === "status") {
          ctx.fillStyle = "#777"; ctx.font = `500 28px ${BODY}`; ctx.textAlign = "center"; ctx.textBaseline = "top";
          ctx.fillText(msg, px + pw / 2, y + 8); y += 70; continue;
        }
        const mine = who === "me";
        ctx.font = `500 34px ${BODY}`;
        const lines = wrap(ctx, msg, 500);
        const bw = Math.min(560, Math.max(...lines.map((l) => ctx.measureText(l).width)) + 60);
        const bh = lines.length * 48 + 40;
        const bx = mine ? px + pw - 50 - bw : px + 50;
        if (!mine) { ctx.fillStyle = "#888"; ctx.font = `600 20px ${BODY}`; ctx.textAlign = "left"; ctx.textBaseline = "top"; ctx.fillText(who.toUpperCase(), bx + 6, y); y += 26; }
        ctx.fillStyle = mine ? COL.teal : "#e8ecec"; rr(ctx, bx, y, bw, bh, 34); ctx.fill();
        ctx.fillStyle = COL.ink; ctx.font = `500 34px ${BODY}`; ctx.textAlign = "left"; ctx.textBaseline = "top";
        lines.forEach((ln, k) => ctx.fillText(ln, bx + 30, y + 20 + k * 48));
        y += bh + 26;
      }
      brand(ctx, th, logo);
      break;
    }
    case "split": {
      headline(PAD, 90, W - PAD * 2, 230, 88, 44, th.fg, "left", "middle");
      const rows = (p.i ?? []).slice(0, 4);
      const top = 400, bottom = 1210;
      const gap = 24;
      const rh = (bottom - top - gap * (rows.length - 1)) / Math.max(1, rows.length);
      const cw = 440;
      ctx.fillStyle = th.fg; ctx.font = `400 24px ${HEAD}`; ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
      ctx.fillText("THE ADVERT SAYS", PAD, top - 22); ctx.fillText("WHAT IT MEANS", W - PAD - cw, top - 22);
      rows.forEach((raw, k) => {
        const [a, b = ""] = raw.split("|");
        const y = top + k * (rh + gap);
        ctx.fillStyle = COL.white; rr(ctx, PAD, y, cw, rh, 26); ctx.fill();
        ctx.fillStyle = th.accent === COL.cream ? COL.yellow : th.accent; rr(ctx, W - PAD - cw, y, cw, rh, 26); ctx.fill();
        ctx.fillStyle = COL.ink;
        const fa = fit(ctx, a, HEAD, 400, cw - 56, rh - 40, 40, 22, 1.1); drawBlock(ctx, fa, PAD + cw / 2, y + 20, rh - 40, "center", "middle");
        const fb = fit(ctx, b, HEAD, 400, cw - 56, rh - 40, 40, 22, 1.1); drawBlock(ctx, fb, W - PAD - cw / 2, y + 20, rh - 40, "center", "middle");
        ctx.fillStyle = th.fg; ctx.font = `400 44px ${HEAD}`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText("→", W / 2, y + rh / 2);
      });
      brand(ctx, th, logo);
      break;
    }
    case "list": {
      const hf = headline(PAD, 110, W - PAD * 2, 330, 100, 48);
      const items = (p.i ?? []).slice(0, 6);
      const top = 140 + Math.max(260, hf.lines.length * hf.size * hf.lh) + 40;
      const rh = Math.min(150, (1200 - top) / Math.max(1, items.length));
      items.forEach((txt, k) => {
        const y = top + k * rh;
        ctx.fillStyle = th.accent === COL.cream ? COL.yellow : th.accent;
        ctx.beginPath(); ctx.arc(PAD + 34, y + rh / 2 - 6, 34, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = COL.ink; ctx.font = `400 36px ${HEAD}`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText(String(k + 1), PAD + 34, y + rh / 2 - 4);
        ctx.fillStyle = th.fg;
        const f = fit(ctx, txt, HEAD, 400, W - PAD * 2 - 110, rh - 14, 44, 24, 1.1);
        drawBlock(ctx, f, PAD + 100, y, rh - 12, "left", "middle");
      });
      brand(ctx, th, logo);
      break;
    }
    case "weather": {
      headline(PAD, 90, W - PAD * 2, 220, 88, 44, th.fg, "left", "middle");
      const px = 70, py = 340, pw = W - 140, ph = 850;
      ctx.fillStyle = "rgba(0,0,0,0.14)"; rr(ctx, px + 8, py + 12, pw, ph, 50); ctx.fill();
      ctx.fillStyle = COL.white; rr(ctx, px, py, pw, ph, 50); ctx.fill();
      const rows = (p.i ?? []).slice(0, 6);
      const rh = (ph - 60) / Math.max(1, rows.length);
      rows.forEach((raw, k) => {
        const [lab, fc = ""] = raw.split("|");
        const cy = py + 30 + k * rh + rh / 2;
        if (k > 0) { ctx.strokeStyle = "#e5e5e5"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(px + 40, cy - rh / 2); ctx.lineTo(px + pw - 40, cy - rh / 2); ctx.stroke(); }
        ctx.fillStyle = COL.ink;
        const fl = fit(ctx, lab, HEAD, 400, 330, rh - 20, 42, 24, 1.05); drawBlock(ctx, fl, px + 50, cy - rh / 2 + 10, rh - 20, "left", "middle");
        icon(ctx, fc, px + 450, cy, 40);
        ctx.fillStyle = "#355"; const ff = fit(ctx, fc, BODY, 600, 300, rh - 20, 34, 20, 1.1); drawBlock(ctx, ff, px + pw - 50, cy - rh / 2 + 10, rh - 20, "right", "middle");
      });
      brand(ctx, th, logo);
      break;
    }
    case "calendar": {
      const d = p.date ? new Date(`${p.date}T12:00:00`) : new Date();
      const months = ["JANUARY", "FEBRUARY", "MARCH", "APRIL", "MAY", "JUNE", "JULY", "AUGUST", "SEPTEMBER", "OCTOBER", "NOVEMBER", "DECEMBER"];
      const days = ["SUNDAY", "MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY"];
      const x = 150, y = 120, w = 780, h = 690;
      ctx.fillStyle = "rgba(0,0,0,0.16)"; rr(ctx, x + 10, y + 14, w, h, 36); ctx.fill();
      ctx.fillStyle = COL.white; rr(ctx, x, y, w, h, 36); ctx.fill();
      ctx.fillStyle = COL.deep; ctx.beginPath(); ctx.moveTo(x, y + 170); ctx.lineTo(x, y + 36); ctx.arcTo(x, y, x + 36, y, 36); ctx.lineTo(x + w - 36, y); ctx.arcTo(x + w, y, x + w, y + 36, 36); ctx.lineTo(x + w, y + 170); ctx.closePath(); ctx.fill();
      ctx.fillStyle = COL.white; ctx.font = `400 70px ${HEAD}`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(`${months[d.getMonth()]} ${d.getFullYear()}`, W / 2, y + 100);
      for (const cx of [x + 200, x + w - 200]) { ctx.fillStyle = th.bg; ctx.beginPath(); ctx.arc(cx, y, 24, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = "#999"; ctx.fillRect(cx - 6, y - 30, 12, 50); }
      ctx.fillStyle = COL.ink; ctx.font = `400 340px ${HEAD}`; ctx.fillText(String(d.getDate()), W / 2, y + 450);
      ctx.fillStyle = COL.teal; ctx.font = `400 62px ${HEAD}`; ctx.fillText(days[d.getDay()], W / 2, y + 625);
      headline(PAD, 870, W - PAD * 2, 330, 80, 40, th.fg, "center", "middle");
      brand(ctx, th, logo);
      break;
    }
  }
  return cv;
}

function icon(ctx: CanvasRenderingContext2D, text: string, cx: number, cy: number, r: number) {
  const t = text.toLowerCase();
  const sun = (x: number, y: number, s: number) => {
    ctx.fillStyle = COL.yellow; ctx.beginPath(); ctx.arc(x, y, s * 0.55, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = COL.yellow; ctx.lineWidth = 6;
    for (let a = 0; a < 8; a++) { const an = (a * Math.PI) / 4; ctx.beginPath(); ctx.moveTo(x + Math.cos(an) * s * 0.8, y + Math.sin(an) * s * 0.8); ctx.lineTo(x + Math.cos(an) * s * 1.1, y + Math.sin(an) * s * 1.1); ctx.stroke(); }
  };
  const cloud = (x: number, y: number, s: number, col: string) => {
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.arc(x - s * 0.5, y + s * 0.1, s * 0.5, 0, Math.PI * 2); ctx.arc(x, y - s * 0.2, s * 0.6, 0, Math.PI * 2); ctx.arc(x + s * 0.55, y + s * 0.1, s * 0.45, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(x - s * 0.5, y + s * 0.1, s * 1.05, s * 0.45);
  };
  if (/thunder|storm/.test(t)) {
    cloud(cx, cy - 8, r, "#8a9aa0");
    ctx.fillStyle = COL.yellow; ctx.beginPath(); ctx.moveTo(cx + 6, cy + 10); ctx.lineTo(cx - 14, cy + 50); ctx.lineTo(cx, cy + 46); ctx.lineTo(cx - 8, cy + 78); ctx.lineTo(cx + 22, cy + 34); ctx.lineTo(cx + 8, cy + 38); ctx.closePath(); ctx.fill();
  } else if (/heavy|shower|drizzle|rain|scatter|stormy/.test(t)) {
    cloud(cx, cy - 10, r, "#9fb2b8");
    ctx.strokeStyle = COL.teal; ctx.lineWidth = 6; ctx.lineCap = "round";
    for (const dx of [-24, 0, 24]) { ctx.beginPath(); ctx.moveTo(cx + dx, cy + 40); ctx.lineTo(cx + dx - 8, cy + 66); ctx.stroke(); }
  } else if (/sun|bright|clear|glorious|warm|brighten/.test(t)) {
    sun(cx, cy, r);
  } else if (/cloud|fog|muggy|mostly/.test(t)) {
    cloud(cx, cy, r, "#aebfc4");
  } else {
    sun(cx + 18, cy - 14, r * 0.7); cloud(cx - 6, cy + 14, r * 0.8, "#c3d0d4");
  }
}

export function canvasToBlob(cv: HTMLCanvasElement): Promise<Blob> {
  return new Promise((res, rej) => cv.toBlob((b) => (b ? res(b) : rej(new Error("Could not make the image"))), "image/png"));
}
