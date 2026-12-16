// Reels on Wheels looks, filters and effects. Builds the ffmpeg filter graph plus the
// "wall" and "fx" ASS files. Everything here is pure except the emoji loader.
import { readFile } from "fs/promises";
import { fileURLToPath } from "url";
import { join } from "path";
import type { Seg } from "./reelsOnWheelsRender";

export const W = 1080;
export const H = 1920;

export type Effects = {
  confetti?: boolean;
  punch?: boolean;
  progress?: boolean;
  endcard?: boolean;
  hearts?: boolean;
  snow?: boolean;
  shimmer?: boolean;
  grain?: boolean;
  leak?: boolean;
  glitch?: boolean;
  emoji?: string[]; // twemoji codes, for example "2728"
};

export const EMOJI_CODES = ["2728", "2764", "1f525", "1f929", "1f496", "1f485", "1f60d", "1f389", "1f31f", "1f4af"];

type Colour = string; // "#RRGGBB" or "accent"
type Look = {
  name: string;
  bg: Colour | "blur";
  wall?: { mode: "grid" | "big"; colour: Colour; alpha: number; word: string; size?: number };
  inset?: { scale: number; cy: number; border?: { px: number; colour: Colour; bottom?: number } };
  vignette?: boolean;
  band?: { text: string; bg: string; fg: string };
};

// word "USER" means the word chosen on the Words step
export const LOOKS: Look[] = [
  { name: "Word wall", bg: "#111111", wall: { mode: "grid", colour: "accent", alpha: 0x14, word: "USER" }, inset: { scale: 0.8, cy: 0.5 } },
  { name: "Magazine cover", bg: "#F4EEE8", wall: { mode: "big", colour: "#111111", alpha: 0, word: "USER" }, inset: { scale: 0.86, cy: 0.58 } },
  { name: "Reel wall", bg: "accent", wall: { mode: "grid", colour: "#111111", alpha: 0x38, word: "REEL" }, inset: { scale: 0.74, cy: 0.5 } },
  { name: "Neon", bg: "#0B0B12", wall: { mode: "big", colour: "accent", alpha: 0, word: "USER" }, inset: { scale: 0.8, cy: 0.58, border: { px: 8, colour: "accent" } } },
  { name: "Butter yellow", bg: "#FFE98A", wall: { mode: "big", colour: "#111111", alpha: 0, word: "HELLO" }, inset: { scale: 0.82, cy: 0.58 } },
  { name: "Polaroid", bg: "#EDE6DC", inset: { scale: 0.76, cy: 0.5, border: { px: 36, colour: "#FFFFFF", bottom: 120 } } },
  { name: "Colour block", bg: "accent", inset: { scale: 0.86, cy: 0.5 } },
  { name: "Spotlight", bg: "#050505", vignette: true },
  { name: "Blur glow", bg: "blur", inset: { scale: 0.78, cy: 0.5 } },
  { name: "Newsflash", bg: "#C4122F", inset: { scale: 0.8, cy: 0.46 }, band: { text: "BREAKING", bg: "#FFFFFF", fg: "#C4122F" } },
  { name: "Sticker pop", bg: "#FFD6EC", wall: { mode: "grid", colour: "accent", alpha: 0x40, word: "USER", size: 150 }, inset: { scale: 0.78, cy: 0.5, border: { px: 14, colour: "#FFFFFF" } } },
];

export const FILTER_NAMES = ["None", "Soft skin", "Glow", "Smooth+", "Clean bright", "Warm"];

// Returns the ffmpeg segment turning [in] into [out], or null for "None".
export function filterSegment(id: number, i: string, o: string): string | null {
  switch (id) {
    case 1: return `${i}smartblur=lr=2:ls=0.6:lt=15[${o}]`;
    case 2: return `${i}split[ga][gb];[gb]gblur=sigma=22[gc];[ga][gc]blend=all_mode=screen:all_opacity=0.28,eq=saturation=1.06[${o}]`;
    case 3: return `${i}smartblur=lr=3:ls=1.0:lt=25,eq=brightness=0.02[${o}]`;
    case 4: return `${i}eq=brightness=0.04:contrast=1.05:saturation=1.08[${o}]`;
    case 5: return `${i}colorbalance=rs=.06:gs=.02:bs=-.06,eq=saturation=1.05[${o}]`;
    default: return null;
  }
}

const hex = (c: string, accent: string) => (c === "accent" ? accent : c).replace("#", "").toUpperCase();
const bgr = (h: string) => h.slice(4, 6) + h.slice(2, 4) + h.slice(0, 2);
const tagC = (c: string, accent: string) => `&H${bgr(hex(c, accent))}&`;

function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const ms = (s: number) => Math.round(s * 1000);
const tm = (t: number) => {
  const cs = Math.max(0, Math.round(t * 100));
  const h = Math.floor(cs / 360000), m = Math.floor((cs % 360000) / 6000), s = Math.floor((cs % 6000) / 100), c = cs % 100;
  return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}.${String(c).padStart(2, "0")}`;
};

const header = (extraStyles: string[]) =>
  [
    "[Script Info]",
    "ScriptType: v4.00+",
    `PlayResX: ${W}`,
    `PlayResY: ${H}`,
    "WrapStyle: 2",
    "ScaledBorderAndShadow: yes",
    "",
    "[V4+ Styles]",
    "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding",
    ...extraStyles,
    "",
    "[Events]",
    "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text",
  ];

const WALL_STYLE = "Style: Wall,League Spartan,190,&H00FFFFFF,&H00FFFFFF,&H00000000,&H00000000,-1,0,0,0,100,100,0,0,1,0,0,7,0,0,0,1";
const HOOK_STYLE = "Style: Hook,League Spartan,104,&H00FFFFFF,&H00FFFFFF,&H00000000,&H00000000,-1,0,0,0,100,100,0,0,1,9,0,8,90,90,0,1";
const END_STYLE = "Style: End,League Spartan,96,&H00FFFFFF,&H00FFFFFF,&H00000000,&H00000000,-1,0,0,0,100,100,0,0,1,6,0,5,90,90,0,1";

const safeText = (t: string) => t.replace(/[{}\\]/g, "").replace(/\n/g, " ").trim();

// The background wall (word wall, big word) drawn on the plain colour behind the video.
export function buildWallAss(look: Look, wallWord: string, accent: string, total: number, shimmer: boolean): string | null {
  if (!look.wall) return null;
  const w = look.wall;
  const word = safeText(w.word === "USER" ? wallWord : w.word).toUpperCase() || "HELLO";
  const lines = header([WALL_STYLE]);
  const base = hex(w.colour, accent);
  const shimmerTags = shimmer
    ? Array.from({ length: Math.min(60, Math.ceil(total / 2)) }, (_, k) => `\\t(${k * 2000},${k * 2000 + 1000},\\1c&H4FD0FF&)\\t(${k * 2000 + 1000},${k * 2000 + 2000},\\1c&HFFFFFF&)`).join("")
    : "";
  const common = (x: number, y: number, size: number) =>
    `{\\an7\\pos(${x},${y})\\fs${size}\\1c&H${bgr(base)}&\\1a&H${w.alpha.toString(16).toUpperCase().padStart(2, "0")}&${look.name === "Neon" ? "\\bord10\\3c&H" + bgr(base) + "&\\blur6\\3a&H60&" : ""}${shimmerTags}}`;
  if (w.mode === "big") {
    const size = Math.min(380, Math.floor(980 / (0.7 * word.length)));
    lines.push(`Dialogue: 0,${tm(0)},${tm(total)},Wall,,0,0,0,,${common(50, 70, size)}${word}`);
  } else {
    const size = w.size ?? 190;
    const pitch = Math.round(size * 1.12);
    const unit = (word.length + 3) * 0.7 * size;
    const speed = 110; // pixels a second, rows alternate direction
    const travel = Math.round(Math.min(total, 90) * speed);
    const reps = Math.ceil((W + travel + 4 * size) / unit) + 1;
    const row = Array.from({ length: reps }, () => word).join("   ");
    const endMs = Math.round(total * 1000);
    for (let r = 0, y = -20; y < H; r++, y += pitch) {
      const off = r % 2 ? Math.round(size * 2.2) : 40;
      const x1 = r % 2 ? -(travel + off) : -off;
      const x2 = r % 2 ? -off : -(travel + off);
      const tags = common(x1, y, size).replace(/\\pos\([^)]*\)/, `\\move(${x1},${y},${x2},${y},0,${endMs})`);
      lines.push(`Dialogue: 0,${tm(0)},${tm(total)},Wall,,0,0,0,,${tags}${row}`);
    }
  }
  return lines.join("\n") + "\n";
}

const STAR = "m 0 -20 b 3 -4 4 -3 20 0 b 4 3 3 4 0 20 b -3 4 -4 3 -20 0 b -4 -3 -3 -4 0 -20";
const HEART = "m 0 -12 b -10 -30 -42 -12 0 28 b 42 -12 10 -30 0 -12";
const CIRCLE = "m 0 -10 b 6 -10 10 -6 10 0 b 10 6 6 10 0 10 b -6 10 -10 6 -10 0 b -10 -6 -6 -10 0 -10";
const RECT = "m 0 0 l 12 0 l 12 20 l 0 20";

export type FxInput = {
  total: number;
  accent: string;
  look: Look | null;
  hook?: string;
  replyWord?: string;
  effects: Effects;
  segs: Seg[];
};

export function fxEvents(f: FxInput): string[] {
  const out: string[] = [];
  const e = f.effects;
  const rand = rng(Math.round(f.total * 100) + 99);
  const T = f.total;
  const A = f.accent;

  if (f.hook) {
    const t = safeText(f.hook).toUpperCase();
    out.push(`Dialogue: 3,${tm(0)},${tm(Math.min(T, 2.8))},Hook,,0,0,0,,{\\an8\\pos(540,230)\\fad(120,300)\\fscx70\\fscy70\\t(0,220,\\fscx100\\fscy100)\\1c&H${bgr(hex(A, A))}&}${t}`);
  }

  if (e.confetti) {
    const cols = [A, "#FFD76A", "#FFFFFF", "#FF9EC9", "#7DE2D1"];
    for (let i = 0; i < 80; i++) {
      const t0 = rand() * 0.9;
      const dur = 2 + rand() * 1.8;
      const x = Math.round(rand() * W);
      const x2 = x + Math.round((rand() - 0.5) * 260);
      const sc = 60 + Math.round(rand() * 80);
      const c = tagC(cols[Math.floor(rand() * cols.length)], A);
      out.push(`Dialogue: 4,${tm(t0)},${tm(Math.min(T, t0 + dur))},Wall,,0,0,0,,{\\an5\\move(${x},-40,${x2},${H + 60})\\p1\\fscx${sc}\\fscy${sc}\\1c${c}\\t(\\frz${400 + Math.round(rand() * 500)})}${RECT}{\\p0}`);
    }
  }

  if (e.hearts) {
    const cols = [A, "#FF9EC9", "#FFFFFF"];
    for (let t = 0.8; t < T; t += 0.85) {
      const x = 80 + Math.round(rand() * (W - 160));
      const x2 = x + Math.round((rand() - 0.5) * 220);
      const sc = 90 + Math.round(rand() * 90);
      const c = tagC(cols[Math.floor(rand() * cols.length)], A);
      out.push(`Dialogue: 4,${tm(t)},${tm(Math.min(T, t + 3.4))},Wall,,0,0,0,,{\\an5\\move(${x},${H + 50},${x2},-80)\\p1\\fscx${sc}\\fscy${sc}\\1c${c}\\1a&H20&\\fad(200,600)}${HEART}{\\p0}`);
    }
  }

  if (e.snow) {
    for (let t = 0; t < T; t += 0.1) {
      const x = Math.round(rand() * W);
      const x2 = x + Math.round((rand() - 0.5) * 160);
      const sc = 25 + Math.round(rand() * 70);
      const d = 3 + rand() * 3;
      out.push(`Dialogue: 4,${tm(t)},${tm(Math.min(T, t + d))},Wall,,0,0,0,,{\\an5\\move(${x},-30,${x2},${H + 30})\\p1\\fscx${sc}\\fscy${sc}\\1c&HFFFFFF&\\1a&H30&\\blur1}${CIRCLE}{\\p0}`);
    }
  }

  if (e.leak) {
    const cols = ["&H2F7FFF&", "&H9A4FFF&", "&H40C8FF&"];
    for (let t = 1.2, k = 0; t < T - 0.5; t += 4.5, k++) {
      const dir = k % 2 ? 1 : -1;
      const x0 = dir > 0 ? -500 : W + 100;
      const x1 = dir > 0 ? W + 100 : -500;
      out.push(`Dialogue: 4,${tm(t)},${tm(Math.min(T, t + 1.8))},Wall,,0,0,0,,{\\an7\\move(${x0},0,${x1},0)\\p1\\fscx60\\fscy${Math.round((H / 20) * 5)}\\1c${cols[k % 3]}\\1a&H78&\\blur90\\fad(500,700)}m 0 0 l 700 0 l 700 20 l 0 20{\\p0}`);
    }
  }

  if (e.progress) {
    out.push(`Dialogue: 5,${tm(0)},${tm(T)},Wall,,0,0,0,,{\\an7\\pos(0,${H - 16})\\p1\\1c&H${bgr(hex(A, A))}&\\fscx0\\fscy100\\t(0,${ms(T)},\\fscx100)}m 0 0 l ${W} 0 l ${W} 16 l 0 16{\\p0}`);
  }

  if (e.endcard && T > 4) {
    const word = safeText(f.replyWord || "INFO").toUpperCase();
    const t0 = T - 2.4;
    out.push(`Dialogue: 6,${tm(t0)},${tm(T)},Wall,,0,0,0,,{\\an7\\pos(0,0)\\p1\\1c&H000000&\\1a&H40&\\fad(300,0)}m 0 0 l ${W} 0 l ${W} ${H} l 0 ${H}{\\p0}`);
    out.push(`Dialogue: 7,${tm(t0)},${tm(T)},End,,0,0,0,,{\\an5\\pos(540,900)\\fad(300,0)}COMMENT`);
    out.push(`Dialogue: 7,${tm(t0)},${tm(T)},End,,0,0,0,,{\\an5\\pos(540,1050)\\fs170\\1c&H${bgr(hex(A, A))}&\\fad(300,0)\\fscx80\\fscy80\\t(0,300,\\fscx100\\fscy100)}${word}`);
  }

  if (f.look?.band) {
    const b = f.look.band;
    out.push(`Dialogue: 3,${tm(0)},${tm(T)},End,,0,0,0,,{\\an7\\pos(0,1560)\\p1\\1c&H${bgr(b.bg.replace("#", ""))}&}m 0 0 l ${W} 0 l ${W} 150 l 0 150{\\p0}`);
    out.push(`Dialogue: 4,${tm(0)},${tm(T)},End,,0,0,0,,{\\an4\\pos(60,1635)\\fs84\\1c&H${bgr(b.fg.replace("#", ""))}&\\bord0}${b.text}`);
  }
  return out;
}

export type RenderPlan = {
  look: number; // -1 means as filmed
  filter: number;
  effects: Effects;
  wallWord: string;
  hook: string;
  replyWord: string;
  accent: string;
  cutout?: boolean; // person matte available: the speaker sits in front of the wall
  matte?: string; // filter label of the matte video, already cut to the same pieces
  lavfiBase?: number; // input number of the first generated colour source
};

export function fxAss(f: FxInput): string {
  return [...header([WALL_STYLE, HOOK_STYLE, END_STYLE]), ...fxEvents(f)].join("\n") + "\n";
}

export type Graph = {
  parts: string[];
  lavfiInputs: string[]; // extra "-f lavfi -i" sources, input index starts at 1
  wallAss: string | null;
  look: Look | null;
  out: string; // label to continue from (before captions)
  w: number;
  h: number;
};

// Takes [cv] (concatenated video) and returns the graph up to, but not including, the caption subtitles.
export function planGraph(p: RenderPlan, segs: Seg[], total: number, src: { w: number; h: number }): Graph {
  const look = p.look >= 0 && p.look < LOOKS.length ? LOOKS[p.look] : null;
  const accent = p.accent;
  const parts: string[] = [];
  const lavfiInputs: string[] = [];
  let cur = "[cv]";
  let wallAss: string | null = null;

  const fseg = filterSegment(p.filter, cur, "g");
  if (fseg) {
    parts.push(fseg);
    cur = "[g]";
  }
  let graded = cur;
  if (look && look.bg === "blur" && look.inset) {
    parts.push(`${cur}split[s1][s2]`);
    cur = "[s1]";
    graded = "[s2]";
  }

  let outW = W;
  let outH = H; // always 9:16, whatever the phone filmed

  if (!look) {
    parts.push(`${cur}scale=${W}:${H}:force_original_aspect_ratio=increase:flags=lanczos,crop=${W}:${H},unsharp=5:5:0.45:5:5:0[sc]`);
    cur = "[sc]";
  } else {
    outH = H;
    const full = !look.inset;
    let bw = W, bh = H;
    if (!full) {
      bw = Math.round((W * look.inset!.scale) / 2) * 2;
      bh = Math.round((bw * src.h) / src.w / 2) * 2;
      const maxH = Math.round((H * 0.86) / 2) * 2;
      if (bh > maxH) {
        bh = maxH;
        bw = Math.round((bh * src.w) / src.h / 2) * 2;
      }
    }
    const cut = !!(p.cutout && p.matte && look.inset && !look.inset.border && !look.band && look.bg !== "blur");
    if (cut) {
      // the speaker fills the frame and the matte lifts her off the background, so the wall sits behind her
      bw = W;
      bh = H;
      parts.push(`${cur}scale=${W}:${H}:force_original_aspect_ratio=increase:flags=lanczos,crop=${W}:${H},unsharp=5:5:0.45:5:5:0,format=yuva420p[sv]`);
      parts.push(`${p.matte}scale=${W}:${H}:force_original_aspect_ratio=increase:flags=bicubic,crop=${W}:${H},format=gray[mk]`);
      parts.push(`[sv][mk]alphamerge[sc]`);
    } else if (full) parts.push(`${cur}scale=${W}:${H}:force_original_aspect_ratio=increase:flags=lanczos,crop=${W}:${H},unsharp=5:5:0.45:5:5:0[sc]`);
    else parts.push(`${cur}scale=${bw}:${bh}:flags=lanczos,unsharp=5:5:0.45:5:5:0[sc]`);
    cur = "[sc]";

    if (p.effects.punch) {
      const z = "(1+0.12*between(mod(t,6),3.2,6))";
      parts.push(`${cur}scale=w='trunc(${bw}*${z}/2)*2':h='trunc(${bh}*${z}/2)*2':eval=frame,crop=${bw}:${bh}[zm]`);
      cur = "[zm]";
    }
    if (look.vignette) {
      parts.push(`${cur}vignette=angle=0.9,eq=brightness=-0.04[vg]`);
      cur = "[vg]";
    }
    if (!full) {
      const b = cut ? undefined : look.inset!.border;
      if (b) {
        const col = hex(b.colour, accent);
        parts.push(`${cur}pad=${bw + 2 * b.px}:${bh + 2 * b.px + (b.bottom ?? 0)}:${b.px}:${b.px}:color=0x${col}[pd]`);
        cur = "[pd]";
      }
      if (look.bg === "blur") {
        parts.push(`${graded}scale=${W}:${H}:force_original_aspect_ratio=increase,crop=${W}:${H},boxblur=40:2,eq=brightness=-0.12:saturation=1.3[bg]`);
      } else {
        lavfiInputs.push(`color=c=0x${hex(look.bg, accent)}:s=${W}x${H}:r=30:d=${total.toFixed(2)}`);
        wallAss = buildWallAss(look, p.wallWord, accent, total, !!p.effects.shimmer);
        const li = p.lavfiBase ?? 1;
        parts.push(wallAss ? `[${li}:v]subtitles='__WALL__':fontsdir='__FONTS__'[bg]` : `[${li}:v]null[bg]`);
      }
      parts.push(cut ? `[bg][sc]overlay=0:0:shortest=1:format=auto[comp]` : `[bg]${cur}overlay=x=(main_w-overlay_w)/2:y=main_h*${look.inset!.cy}-overlay_h/2:shortest=1[comp]`);
      cur = "[comp]";
    }
  }

  if (p.effects.glitch) {
    const wins = segs.slice(1).map((s) => `between(t,${s.outStart.toFixed(2)},${(s.outStart + 0.28).toFixed(2)})`);
    if (wins.length) {
      parts.push(`${cur}rgbashift=rh=14:bh=-14:gv=6:enable='${wins.join("+")}'[gl]`);
      cur = "[gl]";
    }
  }
  if (p.effects.grain) {
    parts.push(`${cur}noise=alls=14:allf=t[gr]`);
    cur = "[gr]";
  }
  return { parts, lavfiInputs, wallAss, look, out: cur, w: outW, h: outH };
}

// Loads emoji SVGs as 150px PNG buffers.
export async function loadEmoji(codes: string[]): Promise<{ code: string; png: Buffer }[]> {
  const sharp = (await import("sharp")).default;
  const here = fileURLToPath(new URL(".", import.meta.url));
  const dirs = [join(here, "assets/emoji"), join(here, "../assets/emoji"), join(here, "../../assets/emoji"), join(process.cwd(), "artifacts/api-server/assets/emoji")];
  const out: { code: string; png: Buffer }[] = [];
  for (const code of codes.filter((c) => EMOJI_CODES.includes(c)).slice(0, 4)) {
    for (const d of dirs) {
      try {
        const svg = await readFile(join(d, `${code}.svg`));
        out.push({ code, png: await sharp(svg, { density: 300 }).resize(170, 170).png().toBuffer() });
        break;
      } catch {
        /* try next folder */
      }
    }
  }
  return out;
}

