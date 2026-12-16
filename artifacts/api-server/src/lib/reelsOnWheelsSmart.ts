// Reels on Wheels "Smart edit": reads what is being said and plans the edit like an editor would.
// Key words get the accent colour, headline cards and tick lists appear when the words are said,
// the picture punches in on the big moments and each graphic gets a sound effect.
import { openai } from "@workspace/integrations-openai-ai-server";
import { fileURLToPath } from "url";
import { join } from "path";
import { access } from "fs/promises";
import { remap, totalLength, type Seg } from "./reelsOnWheelsRender";
import type { Word } from "./reelsOnWheelsAnalyse";

export type SmartCard =
  | { type: "headline"; at: number; text: string }
  | { type: "question"; at: number; text: string }
  | { type: "checklist"; title?: string; items: { at: number; text: string }[] };

export type SmartPlan = {
  emphasis: number[]; // indexes into the words list
  cards: SmartCard[];
};

const clean = (t: unknown, n: number) =>
  String(t ?? "")
    .replace(/[^\p{L}\p{N} '!?&.,%£$+-]/gu, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, n);

const EMPTY: SmartPlan = { emphasis: [], cards: [] };

// Quiet fallback if the model is unavailable: emphasise the longest words, no cards.
function fallback(words: Word[]): SmartPlan {
  const idx = words
    .map((w, i) => ({ i, len: w.word.replace(/[^A-Za-z]/g, "").length }))
    .filter((x) => x.len >= 7)
    .slice(0, Math.max(3, Math.round(words.length / 12)))
    .map((x) => x.i);
  return { emphasis: idx, cards: [] };
}

export async function planSmart(words: Word[]): Promise<SmartPlan> {
  if (words.length < 6) return EMPTY;
  const dur = words[words.length - 1].end;
  const maxCards = Math.max(2, Math.min(8, Math.floor(dur / 7)));
  const numbered = words.map((w, i) => `${i}:${w.word.trim()}@${w.start.toFixed(1)}`).join(" ");
  try {
    const r = await openai.chat.completions.create({
      model: "gpt-4o",
      temperature: 0.4,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content:
            "You are a short-form video editor for UK small businesses. You are given a spoken transcript as index:word@seconds. " +
            "Plan the on-screen edit. Reply with JSON only: {\"emphasis\":[word indexes],\"cards\":[...]}. " +
            "emphasis: the single words that carry the meaning (a result, a feeling, a number, the surprising word). About one word in ten, never two next to each other, never filler words. " +
            "cards: graphics shown when the idea is said. Use either {\"type\":\"headline\",\"wordIndex\":n,\"text\":\"2 to 5 words\"} for the one big idea, or " +
            "{\"type\":\"question\",\"wordIndex\":n,\"text\":\"a question to the viewer, under 9 words\"} for a moment worth asking the viewer something (use the speaker's own question when they ask one), or " +
            "{\"type\":\"checklist\",\"title\":\"2 to 4 words\",\"items\":[{\"wordIndex\":n,\"text\":\"1 to 4 words\"}]} when the speaker lists 2 to 4 things. " +
            `At most ${maxCards} cards in total, spaced well apart, wordIndex must be where the idea is spoken. ` +
            "UK English. No emojis. No dashes. Text in plain words the speaker actually said or a tight version of them.",
        },
        { role: "user", content: numbered.slice(0, 14000) },
      ],
    });
    const j = JSON.parse(r.choices[0]?.message?.content || "{}");
    const at = (n: unknown) => {
      const i = Number(n);
      return Number.isInteger(i) && i >= 0 && i < words.length ? words[i].start : null;
    };
    const emphasis: number[] = [];
    for (const n of Array.isArray(j.emphasis) ? j.emphasis : []) {
      const i = Number(n);
      if (!Number.isInteger(i) || i < 0 || i >= words.length) continue;
      if (emphasis.some((e) => Math.abs(e - i) < 2)) continue;
      emphasis.push(i);
    }
    const cards: SmartCard[] = [];
    let lastAt = -99;
    for (const c of (Array.isArray(j.cards) ? j.cards : []).slice(0, maxCards)) {
      if (c?.type === "headline") {
        const t = at(c.wordIndex);
        const text = clean(c.text, 40);
        if (t === null || !text || t - lastAt < 4) continue;
        cards.push({ type: "headline", at: t, text });
        lastAt = t;
      } else if (c?.type === "question") {
        const t = at(c.wordIndex);
        const text = clean(c.text, 60);
        if (t === null || !text || t - lastAt < 4) continue;
        cards.push({ type: "question", at: t, text });
        lastAt = t;
      } else if (c?.type === "checklist" && Array.isArray(c.items)) {
        const items = c.items
          .map((it: any) => ({ at: at(it?.wordIndex), text: clean(it?.text, 28) }))
          .filter((it: any) => it.at !== null && it.text)
          .sort((a: any, b: any) => a.at - b.at)
          .slice(0, 4) as { at: number; text: string }[];
        if (items.length < 2 || items[0].at - lastAt < 4) continue;
        cards.push({ type: "checklist", title: clean(c.title, 28) || undefined, items });
        lastAt = items[items.length - 1].at;
      }
    }
    return { emphasis: emphasis.slice(0, Math.ceil(words.length / 8)), cards };
  } catch {
    return fallback(words);
  }
}

// ---------- ASS output ----------

const tm = (s: number) => {
  const t = Math.max(0, s);
  const h = Math.floor(t / 3600);
  const m = Math.floor((t % 3600) / 60);
  const sec = (t % 60).toFixed(2).padStart(5, "0");
  return `${h}:${String(m).padStart(2, "0")}:${sec}`;
};
const assC = (hex: string) => {
  const h = hex.replace("#", "");
  return `&H00${h.slice(4, 6)}${h.slice(2, 4)}${h.slice(0, 2)}`.toUpperCase();
};
const safe = (t: string) => t.replace(/[{}\\]/g, "").replace(/\n/g, " ");
function wrap(text: string, per0: number) {
  // even lines, so a single word is never left on its own
  const n = Math.max(1, Math.ceil(text.length / per0));
  const per = Math.ceil(text.length / n) + 2;
  const out: string[] = [];
  let line = "";
  for (const w of text.split(" ")) {
    if ((line + " " + w).trim().length > per && line) {
      out.push(line);
      line = w;
    } else line = (line + " " + w).trim();
  }
  if (line) out.push(line);
  return out.join("\\N");
}

export type SmartTimes = { cards: number[]; ticks: number[]; zooms: number[] }; // output timeline seconds

export function smartAss(
  words: Word[],
  segs: Seg[],
  plan: SmartPlan,
  width: number,
  height: number,
  accent: string,
  font: string,
): { ass: string; times: SmartTimes } {
  const k = width / 1080;
  const P = (n: number) => Math.round(n * k);
  const total = totalLength(segs);
  const lines: string[] = [
    "[Script Info]",
    "ScriptType: v4.00+",
    `PlayResX: ${width}`,
    `PlayResY: ${height}`,
    "WrapStyle: 2",
    "ScaledBorderAndShadow: yes",
    "",
    "[V4+ Styles]",
    "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding",
    `Style: Cap,${font},${P(84)},&H00FFFFFF,&H00FFFFFF,&H00000000,&H64000000,-1,0,0,0,100,100,0,0,1,${P(9)},${P(3)},2,${P(50)},${P(50)},${P(330)},1`,
    `Style: Head,${font},${P(92)},&H00FFFFFF,&H00FFFFFF,${assC(accent)},${assC(accent)},-1,0,0,0,100,100,0,0,3,${P(26)},0,8,${P(60)},${P(60)},${P(300)},1`,
    `Style: Card,${font},${P(58)},&H00111111,&H00111111,&H00FFFFFF,&H00FFFFFF,-1,0,0,0,100,100,0,0,3,${P(20)},0,7,0,0,0,1`,
    `Style: CardT,${font},${P(46)},&H00FFFFFF,&H00FFFFFF,${assC(accent)},${assC(accent)},-1,0,0,0,100,100,2,0,3,${P(16)},0,7,0,0,0,1`,
    `Style: Tick,${font},40,${assC(accent)},${assC(accent)},&H00000000,&H00000000,0,0,0,0,100,100,0,0,1,0,0,7,0,0,0,1`,
    "",
    "[Events]",
    "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text",
  ];

  const empSet = new Set(plan.emphasis);
  const kept: { text: string; start: number; end: number; emp: boolean }[] = [];
  const zoomTimes: number[] = [];
  words.forEach((w, i) => {
    const mid = (w.start + w.end) / 2;
    const s = remap(w.start, segs) ?? remap(mid, segs);
    const e = remap(w.end, segs) ?? remap(mid, segs);
    if (s === null || e === null) return;
    const text = safe(w.word.trim()).replace(/[.,!?;:]+$/, "");
    if (!text) return;
    const emp = empSet.has(i);
    kept.push({ text: emp ? text.toUpperCase() : text, start: s, end: Math.max(e, s + 0.12), emp });
    if (emp) zoomTimes.push(s);
  });

  // captions: short lines of up to three words, shown together, key words in the accent colour and a size up
  for (let i = 0; i < kept.length; ) {
    const chunk: typeof kept = [];
    let chars = 0;
    while (i < kept.length && chunk.length < 3 && chars + kept[i].text.length < 22) {
      chunk.push(kept[i]);
      chars += kept[i].text.length + 1;
      i++;
    }
    if (!chunk.length) {
      chunk.push(kept[i++]);
    }
    const start = chunk[0].start;
    const nextStart = i < kept.length ? kept[i].start : chunk[chunk.length - 1].end + 0.2;
    const end = Math.min(nextStart, chunk[chunk.length - 1].end + 0.5);
    const body = chunk
      .map((c) => (c.emp ? `{\\c${assC(accent)}\\fscx118\\fscy118}${c.text}{\\c&HFFFFFF&\\fscx100\\fscy100}` : c.text))
      .join(" ");
    lines.push(`Dialogue: 2,${tm(start)},${tm(end)},Cap,,0,0,0,,{\\fscx86\\fscy86\\t(0,110,\\fscx100\\fscy100)}${body}`);
  }

  // cards
  const cardTimes: number[] = [];
  const tickTimes: number[] = [];
  const mapT = (t: number) => remap(t, segs);
  for (const c of plan.cards) {
    if (c.type === "headline") {
      const s = mapT(c.at);
      if (s === null) continue;
      const e = Math.min(total, s + 2.6);
      cardTimes.push(s);
      zoomTimes.push(s);
      lines.push(
        `Dialogue: 3,${tm(s)},${tm(e)},Head,,0,0,0,,{\\fad(60,140)\\fscx55\\fscy55\\t(0,170,\\fscx106\\fscy106)\\t(170,260,\\fscx100\\fscy100)}${wrap(safe(c.text).toUpperCase(), 14)}`,
      );
    } else if (c.type === "question") {
      const s = mapT(c.at);
      if (s === null) continue;
      const e = Math.min(total, s + 3.2);
      cardTimes.push(s);
      zoomTimes.push(s);
      const x0 = P(110);
      lines.push(`Dialogue: 3,${tm(s)},${tm(e)},CardT,,0,0,0,,{\\pos(${x0},${P(300)})\\fad(60,140)\\fscx60\\fscy60\\t(0,160,\\fscx100\\fscy100)}QUESTION FOR YOU`);
      lines.push(`Dialogue: 3,${tm(s + 0.12)},${tm(e)},Card,,0,0,0,,{\\pos(${x0},${P(400)})\\fad(60,140)\\fscx80\\fscy80\\t(0,200,\\fscx100\\fscy100)}${wrap(safe(c.text), 18)}`);
    } else {
      const items = c.items.map((it) => ({ s: mapT(it.at), text: it.text })).filter((it) => it.s !== null) as { s: number; text: string }[];
      if (items.length < 2) continue;
      const first = items[0].s;
      const end = Math.min(total, items[items.length - 1].s + 2.6);
      cardTimes.push(first);
      const x0 = P(110);
      const y0 = P(420);
      const gap = P(118);
      if (c.title) {
        lines.push(`Dialogue: 3,${tm(first - 0.15)},${tm(end)},CardT,,0,0,0,,{\\pos(${x0},${y0 - P(110)})\\fad(80,140)\\fscx60\\fscy60\\t(0,160,\\fscx100\\fscy100)}${safe(c.title).toUpperCase()}`);
      }
      items.forEach((it, n) => {
        const y = y0 + n * gap;
        tickTimes.push(it.s);
        lines.push(`Dialogue: 3,${tm(it.s)},${tm(end)},Card,,0,0,0,,{\\pos(${x0 + P(78)},${y})\\fad(60,140)\\fscx70\\fscy70\\t(0,150,\\fscx100\\fscy100)}${safe(it.text)}`);
        // tick, drawn as a shape so no emoji font is needed
        lines.push(
          `Dialogue: 4,${tm(it.s)},${tm(end)},Tick,,0,0,0,,{\\pos(${x0 + P(8)},${y + P(10)})\\p1\\fscx${Math.round(k * 190)}\\fscy${Math.round(k * 190)}\\c${assC(accent)}\\3c&H000000&\\bord${P(4)}\\fad(60,140)}m 0 14 l 7 21 l 23 0 l 19 -3 l 7 12 l 3 8 l 0 14{\\p0}`,
        );
      });
    }
  }

  // punch-ins: on the key words and the cards, never closer than 2.5 seconds
  const zooms: number[] = [];
  for (const t of zoomTimes.sort((a, b) => a - b)) {
    if (t < 0.4 || t > total - 0.5) continue;
    if (zooms.length && t - zooms[zooms.length - 1] < 2.5) continue;
    zooms.push(t);
  }
  return { ass: lines.join("\n") + "\n", times: { cards: cardTimes, ticks: tickTimes, zooms: zooms.slice(0, 10) } };
}

// ffmpeg expression for the gentle punch-ins: a quick ease in, a short hold, a quick ease out.
export function zoomExpr(zooms: number[]): string | null {
  if (!zooms.length) return null;
  const pulses = zooms.map((t) => `clip(min((t-${(t - 0.05).toFixed(2)})/0.18,(${(t + 1.35).toFixed(2)}-t)/0.35),0,1)`);
  let e = pulses[0];
  for (const p of pulses.slice(1)) e = `max(${e},${p})`;
  return `(1+0.1*${e})`;
}

// ---------- sound effects, made here so nothing has to be downloaded ----------

export async function makeSfx(dir: string, run: (c: string, a: string[]) => Promise<string>) {
  const whoosh = join(dir, "sfx-whoosh.wav");
  const pop = join(dir, "sfx-pop.wav");
  const ok = await access(whoosh).then(() => access(pop)).then(() => true).catch(() => false);
  if (!ok) {
    await run("ffmpeg", [
      "-y", "-f", "lavfi", "-i", "anoisesrc=d=0.45:c=pink:a=0.8",
      "-af", "highpass=f=300,lowpass=f=5200,afade=t=in:d=0.18,afade=t=out:st=0.2:d=0.25,volume=1.4",
      "-ar", "44100", "-ac", "2", whoosh,
    ]);
    await run("ffmpeg", [
      "-y", "-f", "lavfi", "-i", "sine=f=1040:d=0.16",
      "-af", "afade=t=in:d=0.005,afade=t=out:st=0.02:d=0.14,volume=0.9",
      "-ar", "44100", "-ac", "2", pop,
    ]);
  }
  return { whoosh, pop };
}

export function fontsDir(): string {
  const here = fileURLToPath(new URL(".", import.meta.url));
  // resolved at render time by the caller with a stat; the first folder that exists wins
  return [join(here, "assets/fonts"), join(here, "../assets/fonts"), join(here, "../../assets/fonts"), join(process.cwd(), "artifacts/api-server/assets/fonts")].join("|");
}
