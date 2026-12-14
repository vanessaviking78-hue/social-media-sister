import type { Month, Post } from "./types";
import { JAN, FEB, MAR } from "./jan-mar";
import { APR, MAY, JUN } from "./apr-jun";
import { JUL, AUG, SEP } from "./jul-sep";
import { OCT, NOV, DEC } from "./oct-dec";

export type { Post, PostType, Month } from "./types";

// The content year. Change YEAR to roll the whole calendar forward.
export const YEAR = 2027;

export const MONTHS: Month[] = [
  { n: 1, name: "January", theme: "New year, new start, new job", posts: JAN },
  { n: 2, name: "February", theme: "Falling back in love with work, and keeping good people", posts: FEB },
  { n: 3, name: "March", theme: "Women at work, spring reset, returners", posts: MAR },
  { n: 4, name: "April", theme: "New tax year, pay and fair rewards", posts: APR },
  { n: 5, name: "May", theme: "Wellbeing, kindness and good managers", posts: MAY },
  { n: 6, name: "June", theme: "Halfway through the year, reviews and speed", posts: JUN },
  { n: 7, name: "July", theme: "Summer slow down, school leavers, planning September", posts: JUL },
  { n: 8, name: "August", theme: "Results season, first jobs, getting ready for September", posts: AUG },
  { n: 9, name: "September", theme: "The new January: back to work, the busiest month", posts: SEP },
  { n: 10, name: "October", theme: "Q4 push, seasonal hiring, Halloween", posts: OCT },
  { n: 11, name: "November", theme: "Budgets, headcount and festive staffing", posts: NOV },
  { n: 12, name: "December", theme: "Thank yous, year in review and January plans", posts: DEC },
];

// Hashtag sets: exactly five, all tied to the area (Morley, Leeds and West Yorkshire).
const TAGS = {
  e: "#LeedsRecruitment #MorleyBusiness #LeedsHR #WestYorkshireBusiness #LeedsEmployers",
  c: "#LeedsJobs #YorkshireJobs #LeedsCareers #MorleyLeeds #WestYorkshireJobs",
  b: "#LeedsRecruitment #MorleyBusiness #YorkshireJobs #LeedsHR #WestYorkshireBusiness",
};

export type DatedPost = import("./types").Post & { id: string; month: number; idx: number; date: string };

// Weekly rhythm: Wednesday is text only (bold type and text thread posts), Sunday is Jill and Jane's face,
// Monday and Friday are stock photo posts (every other design).
const SUN = [0];
const WED = [3];
const MON_FRI = [1, 5];

function pad(n: number) { return String(n).padStart(2, "0"); }

export function postDays(t: Post["t"]): number[] {
  if (t === "face") return [5];
  if (t === "type" || t === "text") return [1];
  return [0, 3];
}

// Receipt, boarding pass, sticky note, text thread, translator, list, weather and calendar designs were removed from the plan.
export const NOVELTY = ["receipt", "boarding", "sticky", "text", "split", "list", "weather", "calendar"];

export function monthPosts(m: Month): DatedPost[] {
  const days = new Date(YEAR, m.n, 0).getDate();
  const taken = new Set<string>();
  const pinned = new Map<number, string>();
  m.posts.forEach((p, idx) => {
    if (p.pin && !NOVELTY.includes(p.t)) { const d = `${YEAR}-${p.pin}`; pinned.set(idx, d); taken.add(d); }
  });
  const free: { date: string; dow: number }[] = [];
  for (let d = 1; d <= days; d++) {
    const dow = new Date(YEAR, m.n - 1, d).getDay();
    const date = `${YEAR}-${pad(m.n)}-${pad(d)}`;
    if ([0, 1, 3, 5].includes(dow) && !taken.has(date)) free.push({ date, dow });
  }
  const dates = new Map<number, string>();
  m.posts.forEach((p, idx) => {
    if (pinned.has(idx) || NOVELTY.includes(p.t)) return;
    const i = free.findIndex((f) => postDays(p.t).includes(f.dow));
    if (i >= 0) { dates.set(idx, free[i].date); free.splice(i, 1); }
  });
  m.posts.forEach((p, idx) => {
    if (pinned.has(idx) || dates.has(idx) || NOVELTY.includes(p.t)) return;
    const f = free.shift();
    if (f) dates.set(idx, f.date);
  });
  return m.posts.map((p, idx) => ({ p, idx })).filter(({ p }) => !NOVELTY.includes(p.t)).map(({ p, idx }) => {
    const date = pinned.get(idx) ?? dates.get(idx) ?? `${YEAR}-${pad(m.n)}-${pad(days)}`;
    const dow = new Date(`${date}T12:00:00`).getDay();
    // Wednesday text only; Sunday Jill and Jane floating box; Monday split screen; Friday full bleed with a turquoise gradient.
    const layout = p.layout ?? (dow === 1 ? 1 : dow === 0 ? 3 : 4);
    // Half the photo posts sit on black, half on white; Monday and Friday swap each week so both colours mix.
    const week = Math.floor((Number(date.slice(8)) - 1) / 7);
    const tone = p.tone ?? (dow === 5 ? "light" : (week + (dow === 5 ? 1 : 0) + (p.t === "face" ? 1 : 0)) % 2 === 0 ? "dark" : "light");
    return { ...p, id: `${pad(m.n)}-${pad(idx + 1)}`, month: m.n, idx, layout, tone, date };
  });
}

export function allPosts(): DatedPost[] {
  return MONTHS.flatMap(monthPosts);
}

export function buildCaption(p: { c: string; q: string; w: string; a: "e" | "c" | "b"; tags?: string }): string {
  return `${p.c}\n\n${p.q}\n\nComment ${p.w} and we will message you.\n\n${p.tags || TAGS[p.a]}`;
}

// Bank of area hashtags. Every post gets exactly five, rotated so no two neighbouring posts match.
const TAG_BANK: Record<"e" | "c" | "b", string[]> = {
  e: ["#LeedsRecruitment", "#MorleyBusiness", "#LeedsHR", "#WestYorkshireBusiness", "#LeedsEmployers", "#YorkshireBusiness", "#LeedsSMEs", "#MorleyLeeds", "#YorkshireHiring", "#LeedsBusinessOwners", "#WestYorkshireRecruitment", "#LeedsHiring", "#YorkshireEmployers", "#LeedsWorkplace", "#MorleyYorkshire"],
  c: ["#LeedsJobs", "#YorkshireJobs", "#LeedsCareers", "#MorleyLeeds", "#WestYorkshireJobs", "#LeedsJobSearch", "#YorkshireCareers", "#MorleyJobs", "#LeedsWork", "#NewJobLeeds", "#LeedsWomenInWork", "#YorkshireWorkingWomen", "#LeedsVacancies", "#CareerChangeLeeds", "#WestYorkshireCareers"],
  b: ["#LeedsRecruitment", "#YorkshireJobs", "#LeedsHR", "#MorleyBusiness", "#WestYorkshireBusiness", "#LeedsCareers", "#YorkshireBusiness", "#MorleyLeeds", "#LeedsWork", "#LeedsHiring", "#YorkshireHiring", "#LeedsJobs", "#WestYorkshireJobs", "#LeedsWomenInWork", "#LeedsWorkplace"],
};
export function tagsFor(a: "e" | "c" | "b", seed: number): string {
  const bank = TAG_BANK[a];
  const out: string[] = [];
  for (let k = 0; k < 5; k++) out.push(bank[(seed * 3 + k * 2 + (k > 2 ? 1 : 0)) % bank.length]);
  return Array.from(new Set(out)).concat(bank.filter((x) => !out.includes(x))).slice(0, 5).join(" ");
}

export const WHO_NAMES: Record<string, string> = { jill: "Jill", jane: "Jane", both: "Jill and Jane" };
