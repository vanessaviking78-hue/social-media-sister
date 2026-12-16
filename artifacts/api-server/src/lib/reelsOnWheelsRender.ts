// Reels on Wheels render helpers: turn "cuts to remove" into segments to keep, remap word
// timings onto the shortened timeline, and write an ASS subtitle file for the caption style
// and sparkle effects. Pure functions so they can be tested without ffmpeg.
import type { Word } from "./reelsOnWheelsAnalyse";

export type Range = { start: number; end: number };
export type Seg = Range & { outStart: number };

export function keepSegments(duration: number, cuts: Range[]): Seg[] {
  const sorted = cuts
    .filter((c) => c.end > c.start)
    .map((c) => ({ start: Math.max(0, c.start), end: Math.min(duration, c.end) }))
    .sort((a, b) => a.start - b.start);
  const segs: Seg[] = [];
  let cursor = 0;
  let out = 0;
  const push = (s: number, e: number) => {
    if (e - s > 0.04) {
      segs.push({ start: s, end: e, outStart: out });
      out += e - s;
    }
  };
  for (const c of sorted) {
    if (c.start > cursor) push(cursor, c.start);
    cursor = Math.max(cursor, c.end);
  }
  if (cursor < duration) push(cursor, duration);
  return segs;
}

export const totalLength = (segs: Seg[]) => segs.reduce((n, s) => n + (s.end - s.start), 0);

export function remap(t: number, segs: Seg[]): number | null {
  for (const s of segs) if (t >= s.start && t <= s.end) return s.outStart + (t - s.start);
  return null;
}

export type CapOpts = {
  style: number; // 0 Word pop, 1 Karaoke, 2 Boxed, 3 Outline, 4 Bold stack, 5 Typewriter, 6 Highlighter, 7 None
  pos: number; // 0 top, 1 middle, 2 bottom
  size: number; // 0 medium, 1 large, 2 huge
  accent: string; // #RRGGBB
  sparkle?: "none" | "twinkle" | "glitter";
  safeFrac?: number; // share of the frame width the captions may use (the inset video width)
};

const assColour = (hex: string, alpha = 0) => {
  const h = hex.replace("#", "").padEnd(6, "0");
  const r = h.slice(0, 2), g = h.slice(2, 4), b = h.slice(4, 6);
  return `&H${alpha.toString(16).toUpperCase().padStart(2, "0")}${b}${g}${r}`.toUpperCase();
};
const tagColour = (hex: string) => `&H${hex.replace("#", "").slice(4, 6)}${hex.replace("#", "").slice(2, 4)}${hex.replace("#", "").slice(0, 2)}&`.toUpperCase();

const SIZES = [64, 84, 108];
const ALIGN = [8, 5, 2];

type Look = { upper?: boolean; lower?: boolean; box?: string; primary: string; outline: number; outlineColour: string; bold: boolean; perLine: number; active: "accent" | "white" | "none"; dim?: string };

function lookFor(style: number, accent: string): Look {
  switch (style) {
    case 0: return { upper: true, primary: "#FFFFFF", outline: 6, outlineColour: "#000000", bold: true, perLine: 3, active: "accent" };
    case 1: return { primary: "#FFFFFF", outline: 5, outlineColour: "#000000", bold: true, perLine: 4, active: "white", dim: "#9A9A9A" };
    case 2: return { primary: "#FFFFFF", box: accent, outline: 14, outlineColour: accent, bold: true, perLine: 3, active: "none" };
    case 3: return { upper: true, primary: "#FFFFFF", outline: 9, outlineColour: "#111111", bold: true, perLine: 3, active: "accent" };
    case 4: return { upper: true, primary: "#FFFFFF", outline: 4, outlineColour: "#000000", bold: true, perLine: 2, active: "accent" };
    case 5: return { lower: true, primary: "#FFFFFF", box: "#000000", outline: 10, outlineColour: "#000000", bold: false, perLine: 4, active: "none" };
    default: return { primary: "#111111", box: "#FFE98A", outline: 12, outlineColour: "#FFE98A", bold: true, perLine: 3, active: "none" };
  }
}

const tm = (t: number) => {
  const cs = Math.round(t * 100);
  const h = Math.floor(cs / 360000), m = Math.floor((cs % 360000) / 6000), s = Math.floor((cs % 6000) / 100), c = cs % 100;
  return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}.${String(c).padStart(2, "0")}`;
};

const safe = (t: string) => t.replace(/[{}\\]/g, "").replace(/\n/g, " ");

function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function buildAss(words: Word[], segs: Seg[], o: CapOpts, width: number, height: number): string {
  const look = lookFor(o.style, o.accent);
  const size = SIZES[Math.min(2, Math.max(0, o.size))] * (width / 1080);
  const align = ALIGN[Math.min(2, Math.max(0, o.pos))];
  const marginV = Math.round((o.pos === 2 ? 260 : o.pos === 0 ? 180 : 0) * (height / 1920));
  const borderStyle = look.box ? 3 : 1;
  // captions stay inside the picture they sit on: side margins follow the visible video width
  const frac = Math.min(0.94, Math.max(0.5, o.safeFrac ?? 0.9));
  const pad = Math.round(look.outline * (width / 1080)) + Math.round(24 * (width / 1080));
  const avail = Math.max(200, Math.round(width * frac) - pad * 2);
  const sideMargin = Math.round((width - avail) / 2);
  const charW = 0.74 * size; // League Spartan bold capitals, a little generous
  const back = look.box ? assColour(look.box) : assColour("#000000", 255);

  const lines: string[] = [
    "[Script Info]",
    "ScriptType: v4.00+",
    `PlayResX: ${width}`,
    `PlayResY: ${height}`,
    "WrapStyle: 0",
    "ScaledBorderAndShadow: yes",
    "",
    "[V4+ Styles]",
    "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding",
    `Style: Cap,${o.style === 5 ? "DejaVu Sans Mono" : "League Spartan"},${Math.round(size)},${assColour(look.primary)},${assColour(look.primary)},${assColour(look.outlineColour)},${back},${look.bold ? -1 : 0},0,0,0,100,100,0,0,${borderStyle},${look.outline},0,${align},${sideMargin},${sideMargin},${marginV},1`,
    "Style: Fx,DejaVu Sans,40,&H00FFFFFF,&H00FFFFFF,&H00000000,&H00000000,0,0,0,0,100,100,0,0,1,0,0,7,0,0,0,1",
    "",
    "[Events]",
    "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text",
  ];

  if (o.style !== 7) {
    // keep only words that survive the cuts, on the new timeline
    const kept: { text: string; start: number; end: number }[] = [];
    for (const w of words) {
      const mid = (w.start + w.end) / 2;
      const s = remap(w.start, segs) ?? remap(mid, segs);
      const e = remap(w.end, segs) ?? remap(mid, segs);
      if (s === null || e === null) continue;
      const text = safe(w.word.trim());
      if (!text) continue;
      kept.push({ text: look.upper ? text.toUpperCase() : look.lower ? text.toLowerCase() : text, start: s, end: Math.max(e, s + 0.12) });
    }
    const perLineChars = Math.max(6, Math.floor(avail / charW));
    const chunks: (typeof kept)[] = [];
    {
      let cur: typeof kept = [];
      let chars = 0;
      for (const w of kept) {
        const add = w.text.length + (cur.length ? 1 : 0);
        if (cur.length && (cur.length >= Math.max(2, look.perLine) || chars + add > perLineChars * 2)) {
          chunks.push(cur);
          cur = [];
          chars = 0;
        }
        cur.push(w);
        chars += w.text.length + (cur.length > 1 ? 1 : 0);
      }
      if (cur.length) chunks.push(cur);
    }
    for (const chunk of chunks) {
      const longest = Math.max(...chunk.map((c) => c.text.length));
      const fit = longest * charW > avail ? Math.max(40, Math.floor(avail / (longest * 0.74))) : 0;
      const fs = fit ? `{\\fs${fit}}` : "";
      for (let k = 0; k < chunk.length; k++) {
        const start = chunk[k].start;
        const end = k + 1 < chunk.length ? chunk[k + 1].start : chunk[k].end + 0.15;
        const body = chunk
          .map((c, j) => {
            if (look.active === "accent" && j === k) return `{\\c${tagColour(o.accent)}}${c.text}{\\c${tagColour(look.primary)}}`;
            if (look.active === "white") return j <= k ? c.text : `{\\c${tagColour(look.dim || "#9A9A9A")}}${c.text}{\\c${tagColour(look.primary)}}`;
            return c.text;
          })
          .join(look.perLine === 2 && o.style === 4 ? "\\N" : " ");
        lines.push(`Dialogue: 1,${tm(start)},${tm(end)},Cap,,0,0,0,,${fs}${body}`);
      }
    }
  }

  // Sparkles: drawn four-point stars that fade in and out, no emoji font needed.
  if (o.sparkle && o.sparkle !== "none") {
    const total = totalLength(segs);
    const rand = rng(Math.round(total * 100) + 7);
    const glitter = o.sparkle === "glitter";
    const gap = glitter ? 0.12 : 0.45;
    const colours = glitter ? ["#FFD76A", "#FFFFFF", "#FFB6E1"] : ["#FFFFFF", "#FFE9A8"];
    for (let t = 0; t < total; t += gap) {
      const x = Math.round(rand() * width);
      const y = Math.round(rand() * height);
      const sc = glitter ? 30 + Math.round(rand() * 60) : 100 + Math.round(rand() * 150);
      const life = glitter ? 0.7 : 1.1;
      const col = tagColour(colours[Math.floor(rand() * colours.length)]);
      const star = "m 0 -20 b 3 -4 4 -3 20 0 b 4 3 3 4 0 20 b -3 4 -4 3 -20 0 b -4 -3 -3 -4 0 -20";
      lines.push(
        `Dialogue: 2,${tm(t)},${tm(Math.min(total, t + life))},Fx,,0,0,0,,{\\pos(${x},${y})\\an5\\p1\\fscx${sc}\\fscy${sc}\\c${col}\\1a&H00&\\fad(200,400)\\t(\\frz90)}${star}{\\p0}`,
      );
    }
  }
  return lines.join("\n") + "\n";
}
