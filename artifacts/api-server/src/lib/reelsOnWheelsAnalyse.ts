// Reels on Wheels: works out what to cut from a talking-to-camera video, using
// word timings from Whisper. Pure functions, no network, so they can be tested alone.

export type Word = { word: string; start: number; end: number };

export type Cut = {
  id: string;
  kind: "pause" | "filler" | "retake";
  start: number;
  end: number;
  label: string;
  keep: boolean; // false means the cut is applied by default
};

const FILLERS = new Set(["um", "umm", "uh", "uhh", "er", "erm", "ah", "hmm", "mm"]);
const PAUSE_OVER = 0.7; // seconds of silence before we call it a pause
const BREATH = 0.25; // seconds of the pause we leave in so it still sounds human

const STOP = new Set(
  (
    "a an and are as at be been but by can could did do does for from had has have he her him his how i if in into is it its just like me my no not of on one or our out she so some than that the their them then there these they this to up us was we were what when which who will with would you your yeah really very also about because get got go going know make people thing things think want well actually basically literally right okay ok say said see way"
  ).split(" "),
);

const clean = (w: string) => w.toLowerCase().replace(/[^a-z0-9']/g, "");

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

export function findCuts(words: Word[]): Cut[] {
  const cuts: Cut[] = [];
  let n = 0;
  const id = () => `c${++n}`;

  // Fillers
  for (const w of words) {
    if (FILLERS.has(clean(w.word))) {
      cuts.push({
        id: id(),
        kind: "filler",
        start: w.start,
        end: w.end,
        label: `The word "${clean(w.word)}" at ${fmt(w.start)}`,
        keep: false,
      });
    }
  }

  // Pauses
  for (let i = 0; i < words.length - 1; i++) {
    const gap = words[i + 1].start - words[i].end;
    if (gap > PAUSE_OVER) {
      cuts.push({
        id: id(),
        kind: "pause",
        start: words[i].end + BREATH / 2,
        end: words[i + 1].start - BREATH / 2,
        label: `Long pause at ${fmt(words[i].end)} (${gap.toFixed(1)}s)`,
        keep: false,
      });
    }
  }

  // Retakes: the same three opening words said again shortly after.
  // Drop everything from the first attempt up to the second attempt.
  const keys = words.map((_, i) =>
    words
      .slice(i, i + 3)
      .map((w) => clean(w.word))
      .join(" "),
  );
  const used = new Set<number>();
  for (let i = 0; i < words.length - 3; i++) {
    if (used.has(i) || keys[i].split(" ").length < 3 || keys[i].split(" ").some((t) => !t)) continue;
    for (let j = i + 3; j < Math.min(words.length - 2, i + 40); j++) {
      if (keys[j] === keys[i]) {
        cuts.push({
          id: id(),
          kind: "retake",
          start: words[i].start,
          end: words[j].start,
          label: `Retake of the line at ${fmt(words[i].start)}`,
          keep: false,
        });
        for (let k = i; k < j; k++) used.add(k);
        i = j - 1;
        break;
      }
    }
  }

  // Merge overlaps so nothing is cut twice, then order by time.
  cuts.sort((a, b) => a.start - b.start);
  const merged: Cut[] = [];
  for (const c of cuts) {
    const last = merged[merged.length - 1];
    if (last && c.start < last.end) {
      if (c.end > last.end) last.end = c.end;
      if (c.kind === "retake") {
        last.kind = "retake";
        last.label = c.label;
      }
    } else merged.push({ ...c });
  }
  return merged.map((c, i) => ({ ...c, id: `c${i + 1}` }));
}

// Most used meaningful words, for the "word for the wall" chips.
export function suggestWallWords(words: Word[], max = 4): string[] {
  const counts = new Map<string, number>();
  for (const w of words) {
    const t = clean(w.word);
    if (t.length < 3 || STOP.has(t) || FILLERS.has(t) || /^\d+$/.test(t)) continue;
    counts.set(t, (counts.get(t) || 0) + 1);
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || b[0].length - a[0].length)
    .slice(0, max)
    .map(([t]) => t.toUpperCase());
}

// First spoken sentence, as a starting point for the hook.
export function suggestHooks(words: Word[]): string[] {
  const out: string[] = [];
  let cur: string[] = [];
  for (const w of words) {
    cur.push(w.word.trim());
    if (/[.!?]$/.test(w.word.trim()) || cur.length >= 8) {
      out.push(cur.join(" ").replace(/[.,!?]+$/, "").toUpperCase());
      cur = [];
      if (out.length >= 3) break;
    }
  }
  return out;
}
