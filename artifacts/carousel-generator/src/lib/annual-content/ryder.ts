// The Ryder Clinic's own Annual content: Dr Shilpa Mistry, first person, calm, sincere and exact.
// Same shape as the master year, written for a high brow, doctor led clinic: no jokes, no prices, no prescription talk.
// Treatment and consultation posts close on the DM line. Everything else rotates through area based lines.
import type { Post } from "./types";
import type { PersonalAnswers } from "./personal";
import { R_JAN, R_FEB, R_MAR } from "./ryder-jan-mar";
import { R_APR, R_MAY, R_JUN } from "./ryder-apr-jun";
import { R_JUL, R_AUG, R_SEP, R_OCT, R_NOV, R_DEC } from "./ryder-jul-dec";
import { RYDER_PROBLEMS } from "./ryder-problems";
import { ryderPersonalBank } from "./ryder-personal";
import type { RyderRow } from "./ryder-kit";
export type { RyderRow } from "./ryder-kit";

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

// Which Problems sit in which month: the master library's months, minus the four posts the clinic does not suit.
const PROBLEM_MONTHS: number[][] = [
  [17, 2, 3], [28, 26], [12, 24], [25, 14, 22], [13, 16, 15], [6, 19],
  [23, 18], [1, 30], [4, 10], [11, 5], [27], [29],
];

function toPosts(rows: RyderRow[], n: number, flag?: Partial<Post>): Post[] {
  let area = (n * 2) % AREA_LINES.length; // a different start each month so the closing lines vary
  return rows.map((x) => {
    const line = x.kind === "t" ? DM : AREA_LINES[area++ % AREA_LINES.length];
    const sl = x.sl.map(fixDoctor) as [string, string, string];
    return { h: fixDoctor(x.h), c: sl.join(" "), sl, q: fixDoctor(x.q), w: x.w, x: line, pin: x.pin, myth: x.myth, ...flag } as Post;
  });
}

/** The Ryder posts for a month (1 to 12). The first 16 are the standard month, then the Problems and Personal posts as extra choices. */
export function ryderMonth(n: number, personal?: PersonalAnswers | null): Post[] {
  const problems = (PROBLEM_MONTHS[n - 1] ?? []).map((k) => RYDER_PROBLEMS[k]).filter(Boolean).map((row) => toPosts([row], n + 3, { problem: true })[0]);
  const mine = ryderPersonalBank(personal).slice((n - 1) * 2, (n - 1) * 2 + 2);
  return [...toPosts(BY_MONTH[n - 1] ?? [], n), ...problems, ...toPosts(mine, n + 1, { personal: true })];
}
