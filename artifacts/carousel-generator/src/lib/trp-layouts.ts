// Tailored Recruitment Partners: the four post layouts, follow-on slides and Story frame.
// Headline is always Italiana (the logo headline font). Subtitle and later slides are always Poppins (the second logo font).
import { loadFonts, loadImage, getTextAssets } from "./trp-render";
import { getLogo } from "./trp-hub";

export const LW = 1080;
export const LH = 1350;
const HEAD = '"Italiana", "Marcellus", Georgia, serif';
const BODY = '"Poppins", sans-serif';
const TEAL = "#59c3bd";
const DEEP = "#1e5f5b";
const INK = "#0b1f20";
const PAGE = "#f3fbfa";
function darkGreen(ctx: CanvasRenderingContext2D, bg: HTMLImageElement | null) {
  ctx.fillStyle = "#0f3d39"; ctx.fillRect(0, 0, LW, LH);
  if (bg) { ctx.save(); ctx.globalAlpha = 0.18; cover(ctx, bg, 0, 0, LW, LH); ctx.restore(); }
}

export const LAYOUT_NAMES: Record<number, string> = { 1: "Text only", 2: "Split screen", 3: "Full bleed", 4: "Floating box" };

export type LayoutInput = { layout: 1 | 2 | 3 | 4; h: string; sub: string; slides: string[]; w: string; tone?: "dark" | "light" };

function wrap(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const out: string[] = [];
  for (const para of text.split("\n")) {
    let cur = "";
    for (const w of para.split(/\s+/).filter(Boolean)) {
      const t = cur ? `${cur} ${w}` : w;
      if (ctx.measureText(t).width > maxW && cur) { out.push(cur); cur = w; } else cur = t;
    }
    out.push(cur);
  }
  return out;
}

function fitText(ctx: CanvasRenderingContext2D, text: string, family: string, weight: number, maxW: number, maxH: number, max: number, min: number, lh: number) {
  let size = max;
  for (; size >= min; size -= 2) {
    ctx.font = `${weight} ${size}px ${family}`;
    const lines = wrap(ctx, text, maxW);
    if (lines.length * size * lh <= maxH) return { size, lines, lh };
  }
  ctx.font = `${weight} ${min}px ${family}`;
  return { size: min, lines: wrap(ctx, text, maxW), lh };
}

function spaced(ctx: CanvasRenderingContext2D, on: number) {
  try { (ctx as unknown as { letterSpacing: string }).letterSpacing = `${on}px`; } catch { /* older browsers draw it tight */ }
}

function block(ctx: CanvasRenderingContext2D, f: { size: number; lines: string[]; lh: number }, x: number, y: number, align: CanvasTextAlign) {
  ctx.textAlign = align; ctx.textBaseline = "top";
  let yy = y;
  for (const ln of f.lines) { ctx.fillText(ln, x, yy); yy += f.size * f.lh; }
  return yy;
}

function cover(ctx: CanvasRenderingContext2D, im: HTMLImageElement, x: number, y: number, w: number, h: number) {
  const s = Math.max(w / im.width, h / im.height);
  const sw = w / s, sh = h / s;
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  ctx.drawImage(im, (im.width - sw) / 2, (im.height - sh) / 2, sw, sh, x, y, w, h);
  ctx.restore();
}

function rr(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath(); ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

function wordmark(ctx: CanvasRenderingContext2D, color: string, y: number, cx = LW / 2) {
  ctx.save();
  ctx.fillStyle = color; ctx.font = `500 21px ${BODY}`; ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";
  spaced(ctx, 7);
  ctx.fillText("TAILORED RECRUITMENT PARTNERS", cx + 3, y);
  ctx.restore();
}

function logoDot(ctx: CanvasRenderingContext2D, logo: HTMLImageElement | null, cx: number, cy: number, r: number) {
  if (!logo) return;
  ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.clip();
  ctx.drawImage(logo, cx - r, cy - r, r * 2, r * 2); ctx.restore();
}

function newCanvas(h = LH) { const cv = document.createElement("canvas"); cv.width = LW; cv.height = h; return { cv, ctx: cv.getContext("2d")! }; }

export function renderCover(p: LayoutInput, photo: HTMLImageElement | null, logo: HTMLImageElement | null): HTMLCanvasElement {
  const { cv, ctx } = newCanvas();
  const sub = p.sub.toUpperCase();
  const drawSub = (x: number, y: number, color: string, align: CanvasTextAlign) => {
    ctx.save(); ctx.fillStyle = color; ctx.font = `500 26px ${BODY}`; ctx.textAlign = align; ctx.textBaseline = "alphabetic"; spaced(ctx, 6);
    ctx.fillText(sub, x, y); ctx.restore();
  };

  if (p.layout === 1) {
    const { bg, rect } = getTextAssets();
    darkGreen(ctx, bg);
    const f = fitText(ctx, p.h.toUpperCase(), HEAD, 400, 860, 760, 130, 52, 1.1);
    const total = f.lines.length * f.size * f.lh;
    ctx.fillStyle = "#ffffff"; block(ctx, f, LW / 2, 190 + (760 - total) / 2, "center");
    if (rect) { const lw = 300, lh = Math.round(lw * rect.height / rect.width); ctx.drawImage(rect, (LW - lw) / 2, LH - 70 - lh, lw, lh); }
  } else if (p.layout === 2) {
    ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, LW, LH);
    if (photo) cover(ctx, photo, 0, 0, 540, LH); else { ctx.fillStyle = TEAL; ctx.fillRect(0, 0, 540, LH); }
    ctx.fillStyle = TEAL; ctx.fillRect(540, 0, 8, LH);
    ctx.fillStyle = PAGE; ctx.fillRect(548, 0, LW - 548, LH);
    const f = fitText(ctx, p.h, HEAD, 400, 404, 760, 96, 40, 1.08);
    const total = f.lines.length * f.size * f.lh;
    ctx.fillStyle = INK; const end = block(ctx, f, 604, 190 + (760 - total) / 2, "left");
    ctx.fillStyle = TEAL; ctx.fillRect(604, end + 24, 70, 4);
    const sf = fitText(ctx, sub, BODY, 500, 400, 120, 22, 16, 1.5);
    ctx.save(); spaced(ctx, 4); ctx.fillStyle = DEEP; ctx.font = `500 ${sf.size}px ${BODY}`; block(ctx, sf, 604, end + 54, "left"); ctx.restore();
    logoDot(ctx, logo, 640, 110, 36);
    wordmark(ctx, DEEP, 1262, 814 - 12);
  } else if (p.layout === 3) {
    if (photo) cover(ctx, photo, 0, 0, LW, LH); else { ctx.fillStyle = DEEP; ctx.fillRect(0, 0, LW, LH); }
    const g = ctx.createLinearGradient(0, 300, 0, LH);
    g.addColorStop(0, "rgba(30,160,152,0)"); g.addColorStop(0.55, "rgba(30,160,152,0.72)"); g.addColorStop(1, "rgba(22,122,116,0.96)");
    ctx.fillStyle = g; ctx.fillRect(0, 300, LW, LH - 300);
    const f = fitText(ctx, p.h, HEAD, 400, 900, 560, 140, 60, 1.05);
    const total = f.lines.length * f.size * f.lh;
    ctx.fillStyle = "#ffffff"; block(ctx, f, 90, 1070 - total, "left");
    drawSub(93, 1130, "#d9f3f1", "left");
    logoDot(ctx, logo, 140, 120, 44);
    wordmark(ctx, "#ffffff", 1262);
  } else {
    if (photo) cover(ctx, photo, 0, 0, LW, LH); else { ctx.fillStyle = TEAL; ctx.fillRect(0, 0, LW, LH); }
    const bx = 90, bw = 900, by = 700, bh = 450;
    ctx.save(); ctx.shadowColor = "rgba(0,0,0,0.28)"; ctx.shadowBlur = 40; ctx.shadowOffsetY = 14;
    ctx.fillStyle = "rgba(255,255,255,0.95)"; rr(ctx, bx, by, bw, bh, 28); ctx.fill(); ctx.restore();
    ctx.fillStyle = TEAL; ctx.fillRect(bx + 56, by + 46, 80, 4);
    const f = fitText(ctx, p.h, HEAD, 400, bw - 112, bh - 190, 100, 44, 1.06);
    ctx.fillStyle = INK; block(ctx, f, bx + 56, by + 78, "left");
    drawSub(bx + 59, by + bh - 40, DEEP, "left");
    logoDot(ctx, logo, 140, 120, 44);
    wordmark(ctx, "#ffffff", 1262);
  }
  return cv;
}

// Slides 2 to 6 reuse the cover photo, a little more faded each time (n = 2 is the lightest fade) into black or white.
// Text sits bottom left: white on black pages, black on white pages.
export function renderSlide(text: string, n: number, total: number, logo: HTMLImageElement | null, photo: HTMLImageElement | null = null, tone: "dark" | "light" = "light", photoPost = false): HTMLCanvasElement {
  const { cv, ctx } = newCanvas();
  if (!photoPost) {
    darkGreen(ctx, getTextAssets().bg);
    ctx.fillStyle = TEAL; ctx.fillRect(0, 0, LW, 14);
    logoDot(ctx, logo, 130, 120, 40);
    ctx.save(); ctx.fillStyle = DEEP; ctx.font = `500 24px ${BODY}`; ctx.textAlign = "right"; ctx.textBaseline = "alphabetic"; spaced(ctx, 6);
    ctx.fillText(`${n} / ${total}`, LW - 96, 132); ctx.restore();
    const sentences = text.replace(/\s+/g, " ").match(/[^.!?]+[.!?]+/g)?.map((x) => x.trim()) ?? [text];
    const f = fitText(ctx, sentences.join("\n\n"), BODY, 400, 860, 800, 50, 32, 1.5);
    const th = f.lines.length * f.size * f.lh;
    ctx.fillStyle = "#ffffff"; block(ctx, f, 110, 230 + (800 - th) / 2, "left");
    ctx.fillStyle = "#f5c746"; ctx.fillRect(110, 1140, 70, 4);
    wordmark(ctx, "#ffffff", 1262);
    return cv;
  }
  const dark = tone === "dark";
  ctx.fillStyle = dark ? "#000000" : "#ffffff"; ctx.fillRect(0, 0, LW, LH);
  if (photo) {
    cover(ctx, photo, 0, 0, LW, LH);
    const a = Math.min(0.92, 0.45 + (n - 2) * 0.12);
    ctx.fillStyle = dark ? `rgba(0,0,0,${a})` : `rgba(255,255,255,${a})`; ctx.fillRect(0, 0, LW, LH);
  }
  const fg = dark ? "#ffffff" : "#000000";
  logoDot(ctx, logo, 130, 120, 40);
  ctx.save(); ctx.fillStyle = fg; ctx.font = `500 24px ${BODY}`; ctx.textAlign = "right"; ctx.textBaseline = "alphabetic"; spaced(ctx, 6);
  ctx.fillText(`${n} / ${total}`, LW - 96, 132); ctx.restore();
  const sentences = text.replace(/\s+/g, " ").match(/[^.!?]+[.!?]+/g)?.map((x) => x.trim()) ?? [text];
  const f = fitText(ctx, sentences.join("\n\n"), BODY, 400, 860, 760, 48, 30, 1.5);
  const th = f.lines.length * f.size * f.lh;
  ctx.fillStyle = fg; block(ctx, f, 110, 1180 - th, "left");
  ctx.fillStyle = TEAL; ctx.fillRect(110, 1216, 70, 4);
  wordmark(ctx, fg, 1290);
  return cv;
}

export function renderCta(word: string, n: number, total: number, logo: HTMLImageElement | null): HTMLCanvasElement {
  const { cv, ctx } = newCanvas();
  ctx.fillStyle = DEEP; ctx.fillRect(0, 0, LW, LH);
  ctx.fillStyle = TEAL; ctx.fillRect(0, 0, LW, 14);
  logoDot(ctx, logo, LW / 2, 140, 52);
  ctx.save(); ctx.fillStyle = "#d9f3f1"; ctx.font = `500 24px ${BODY}`; ctx.textAlign = "right"; ctx.textBaseline = "alphabetic"; spaced(ctx, 6);
  ctx.fillText(`${n} / ${total}`, LW - 96, 132); ctx.restore();
  ctx.fillStyle = "#ffffff"; ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";
  ctx.font = `400 110px ${HEAD}`; ctx.fillText("Comment", LW / 2, 560);
  let size = 260; ctx.font = `400 ${size}px ${HEAD}`;
  while (ctx.measureText(word).width > 880 && size > 80) { size -= 8; ctx.font = `400 ${size}px ${HEAD}`; }
  ctx.fillStyle = "#bfe6e3"; ctx.fillText(word, LW / 2, 560 + size * 0.95);
  ctx.fillStyle = "#ffffff"; ctx.font = `400 36px ${BODY}`; ctx.fillText("and we will message you.", LW / 2, 560 + size * 0.95 + 110);
  wordmark(ctx, "#d9f3f1", 1262);
  return cv;
}

// 1080 x 1920 Story frame: the first card sits centred on the page shade, so it matches the post exactly.
export function renderStory(card: HTMLCanvasElement): HTMLCanvasElement {
  const { cv, ctx } = newCanvas(1920);
  ctx.fillStyle = PAGE; ctx.fillRect(0, 0, LW, 1920);
  ctx.fillStyle = TEAL; ctx.fillRect(0, 0, LW, 14);
  ctx.save(); ctx.fillStyle = DEEP; ctx.font = `500 26px ${BODY}`; ctx.textAlign = "center"; ctx.textBaseline = "alphabetic"; spaced(ctx, 8);
  ctx.fillText("NEW POST", LW / 2 + 4, 200); ctx.restore();
  ctx.save(); ctx.shadowColor = "rgba(30,95,91,0.3)"; ctx.shadowBlur = 36; ctx.shadowOffsetY = 12;
  ctx.drawImage(card, 0, 285); ctx.restore();
  ctx.save(); ctx.fillStyle = DEEP; ctx.font = `500 26px ${BODY}`; ctx.textAlign = "center"; ctx.textBaseline = "alphabetic"; spaced(ctx, 8);
  ctx.fillText("SWIPE UP IN THE FEED", LW / 2 + 4, 1745); ctx.restore();
  wordmark(ctx, DEEP, 1840);
  return cv;
}

export async function renderSet(p: LayoutInput, photoUrl: string): Promise<{ cards: HTMLCanvasElement[]; story: HTMLCanvasElement }> {
  await loadFonts();
  const [logo, photo] = await Promise.all([getLogo(), loadImage(photoUrl)]);
  const mid = (p.slides ?? []).filter((x) => x.trim()).slice(0, 5);
  const total = 2 + mid.length;
  const cards = [renderCover(p, photo, logo), ...mid.map((t, k) => renderSlide(t, k + 2, total, logo, p.layout > 1 ? photo : null, p.tone ?? "light", p.layout > 1)), renderCta(p.w || "WORD", total, total, logo)];
  return { cards, story: renderStory(cards[0]) };
}
