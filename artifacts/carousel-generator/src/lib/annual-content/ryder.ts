// The Ryder Clinic's own Annual content: Dr Shilpa Mistry, first person, calm, sincere and exact.
// Same shape as the master year, written for a high brow, doctor led clinic: no jokes, no prices, no prescription talk.
// Treatment and consultation posts close on the DM line. Everything else rotates through area based lines.
import type { Post } from "./types";
import { R_JAN, R_FEB, R_MAR } from "./ryder-jan-mar";
import { R_APR, R_MAY, R_JUN } from "./ryder-apr-jun";
import { R_JUL, R_AUG, R_SEP, R_OCT, R_NOV, R_DEC } from "./ryder-jul-dec";

export type RyderRow = { h: string; sl: [string, string, string]; q: string; w: string; kind: "t" | "a"; pin?: string; myth?: boolean };

// Three sentences go in as one block and are cut back into slides 2 to 4.
const split3 = (c: string): [string, string, string] => {
  const parts = c.match(/[^.!?]+[.!?]+/g)?.map((x) => x.trim()) ?? [c];
  while (parts.length < 3) parts.push("");
  return [parts[0], parts[1], parts.slice(2).join(" ")];
};

export const r = (h: string, c: string, q: string, w: string, kind: "t" | "a", pin?: string): RyderRow => ({ h, sl: split3(c), q, w, kind, pin });
export const m = (h: string, s2: string, s3: string, s4: string, q: string, w: string, kind: "t" | "a"): RyderRow => ({ h, sl: [s2, s3, s4], q, w, kind, myth: true });

export const isRyderClient = (name: string) => /ryder/i.test(name);

const DM = "If this sounds like something you'd be interested in drop me a DM";
const AREA_LINES = [
  "If you're in Bedford and want to know more, follow along",
  "If you're in Hertfordshire and want clinical excellence with a smile, meet me in the DMs",
  "If you're in Bedfordshire and surrounding areas and are looking for treatment with someone who cares, feel free to ask any questions",
  "If you're in Bedford and would value a considered, medically led opinion, my DMs are open",
  "If this resonates and you're in Bedfordshire, I would be glad to hear from you",
];

// "Doctor" always carries a capital D on the Ryder pages.
const fixDoctor = (t: string) => t.replace(/\bdoctors?\b/gi, (x) => "D" + x.slice(1).toLowerCase());

const BY_MONTH: RyderRow[][] = [R_JAN, R_FEB, R_MAR, R_APR, R_MAY, R_JUN, R_JUL, R_AUG, R_SEP, R_OCT, R_NOV, R_DEC];

/** The Ryder posts for a month (1 to 12), as ordinary Annual posts. */
export function ryderMonth(n: number): Post[] {
  let area = (n * 2) % AREA_LINES.length; // a different start each month so the closing lines vary
  return (BY_MONTH[n - 1] ?? []).map((x) => {
    const line = x.kind === "t" ? DM : AREA_LINES[area++ % AREA_LINES.length];
    const sl = x.sl.map(fixDoctor) as [string, string, string];
    return { h: fixDoctor(x.h), c: sl.join(" "), sl, q: fixDoctor(x.q), w: x.w, x: line, pin: x.pin, myth: x.myth } as Post;
  });
}

