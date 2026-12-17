import type { Month, Post } from "./types";
import { JAN, FEB, MAR } from "./jan-mar";
import { APR, MAY, JUN } from "./apr-jun";
import { JUL, AUG, SEP } from "./jul-sep";
import { OCT, NOV, DEC } from "./oct-dec";
import { NOVELTY } from "./novelty";
import { mythsForMonth } from "./myths";
import { problemsForMonth } from "./problems";
import { EXTRAS } from "./extras";
import { ryderMonth, isRyderClient } from "./ryder";
import { nationalMonth } from "./national-days";
import { personalForMonth, type PersonalAnswers } from "./personal";
export { hasPersonal, type PersonalAnswers } from "./personal";
export { isRyderClient } from "./ryder";
export { MARY_12_DAYS, isMaryClient, maryPosts } from "./mary-12-days";
export { NEWIDEAS, isNewIdeasClient, newIdeasPosts } from "./newideas";
export { ONEELA, ONEELA_MONTHS, isOneelaClient, oneelaPosts } from "./oneela";
import { isNewIdeasClient } from "./newideas";
import { isOneelaClient } from "./oneela";
import { DECFEB_ROWS } from "../decfeb";

export type { Post, Month } from "./types";

// The aesthetics content year. Change YEAR to roll the whole calendar forward (seasonal dates such as Easter will need a look).
export const YEAR = new Date().getFullYear(); // the default; the page lets her pick another

export const MONTHS: Month[] = [
  { n: 1, name: "January", theme: "New year, winter skin and a fresh start", posts: JAN },
  { n: 2, name: "February", theme: "Self love, Valentine's and Galentine's", posts: FEB },
  { n: 3, name: "March", theme: "Mothering Sunday, Women's Day and the spring reset", posts: MAR },
  { n: 4, name: "April", theme: "Spring skin, Easter and occasions", posts: APR },
  { n: 5, name: "May", theme: "Skin Cancer Awareness, SPF and wedding season", posts: MAY },
  { n: 6, name: "June", theme: "Summer skin, weddings and Father's Day", posts: JUN },
  { n: 7, name: "July", theme: "School holidays, sun care and summer skin", posts: JUL },
  { n: 8, name: "August", theme: "Post holiday recovery and back to school", posts: AUG },
  { n: 9, name: "September", theme: "The new January: autumn skin reset", posts: SEP },
  { n: 10, name: "October", theme: "Autumn treatments, menopause and Halloween", posts: OCT },
  { n: 11, name: "November", theme: "Party prep, gifting and winter skin", posts: NOV },
  { n: 12, name: "December", theme: "Christmas, thank yous and a new year plan", posts: DEC },
];

/** How many posts a client sends a month. The Myths count towards it. */
export const QUOTA = 16;

/** The free Monday, Wednesday, Friday and Sunday dates of a month (pinned days left out). */
export function monthSlots(m: Month, YEAR_: number = YEAR): string[] {
  const days = new Date(YEAR_, m.n, 0).getDate();
  const pins = new Set(m.posts.filter((x) => x.pin).map((x) => `${YEAR_}-${x.pin}`));
  const out: string[] = [];
  for (let d = 1; d <= days; d++) { const date = `${YEAR_}-${pad(m.n)}-${pad(d)}`; if (POST_DAYS.includes(new Date(YEAR_, m.n - 1, d).getDay()) && !pins.has(date)) out.push(date); }
  return out;
}

export type DatedPost = Post & { id: string; month: number; idx: number; date: string };

const pad = (n: number) => String(n).padStart(2, "0");
const POST_DAYS = [1, 3, 5, 0]; // Monday, Wednesday, Friday, Sunday

/** Three novelty posts a month take the place of three regular ones (never a pinned post), spread across the month. */
function withNovelty(m: Month): Post[] {
  const nov = NOVELTY[m.n - 1] ?? [];
  const free = m.posts.map((x, i) => (x.pin ? -1 : i)).filter((i) => i >= 0);
  const spots = nov.map((_, k) => free[Math.min(free.length - 1, Math.floor(free.length * [0.2, 0.55, 0.88][k]))]);
  return m.posts.map((x, i) => { const k = spots.indexOf(i); return k >= 0 ? nov[k] : x; });
}

/** Two Myths posts a month take the place of two regular ones, on weeks 1 and 3 (never a pinned or novelty post). */
function withMyths(m: Month, list: Post[]): Post[] {
  const mine = mythsForMonth(m.n);
  const out = [...list];
  const free = (from: number) => { for (let i = Math.min(from, out.length - 1); i < out.length; i++) if (!out[i].pin && !out[i].nov && !out[i].myth) return i; for (let i = out.length - 1; i >= 0; i--) if (!out[i].pin && !out[i].nov && !out[i].myth) return i; return -1; };
  [1, 8].forEach((at, k) => { const j = free(at); if (mine[k] && j >= 0) out[j] = mine[k]; });
  return out;
}

/** Gives every post in a month a date. Pinned dates stay put, the rest fall on Mon, Wed, Fri and Sun in order. */
export function monthPosts(m: Month, YEAR_: number = YEAR, personal?: PersonalAnswers | null): DatedPost[] {
  const YEAR = YEAR_;
  const core = withMyths(m, withNovelty(m));
  const list = [...core, ...(EXTRAS[m.n - 1] ?? []), ...problemsForMonth(m.n), ...personalForMonth(personal, m.n)]; // the first 16 are the standard month, anything after is the bigger bundle to choose from
  return datePosts(m, list, YEAR);
}

/** Gives a list of posts their dates for a month: pinned dates stay put, the rest fall on Mon, Wed, Fri and Sun in order. */
function datePosts(m: Month, list: Post[], YEAR: number, idPrefix = ""): DatedPost[] {
  const days = new Date(YEAR, m.n, 0).getDate();
  const taken = new Set<string>();
  list.forEach((x) => { if (x.pin) taken.add(`${YEAR}-${x.pin}`); });
  const free: string[] = [];
  for (let d = 1; d <= days; d++) {
    const date = `${YEAR}-${pad(m.n)}-${pad(d)}`;
    if (POST_DAYS.includes(new Date(YEAR, m.n - 1, d).getDay()) && !taken.has(date)) free.push(date);
  }
  let f = 0;
  return list.map((x, idx) => ({ ...x, id: `${idPrefix}${m.n}-${idx}`, month: m.n, idx, date: x.pin ? `${YEAR}-${x.pin}` : (free.length ? free[(f++) % free.length] : `${YEAR}-${pad(m.n)}-${pad(days)}`) }));
}

// Rebecca Webster Hairdressing has her own ready written posts for 11 Dec to 14 Feb. In those months her Annual calendar shows them, on their own dates, in place of the master aesthetics posts.
const REBECCA = /rebecca\s*webster/i;
const splitQ = (cap: string) => { const last = cap.split("\n\n").pop() ?? ""; return (last.match(/[^.!?]*\?/)?.[0] ?? "").trim(); };
const REBECCA_POSTS: DatedPost[] = DECFEB_ROWS.map((r, i) => ({
  h: r.hook, c: `${r.s2} ${r.s3} ${r.s4}`, sl: [r.s2, r.s3, r.s4], q: splitQ(r.caption), w: r.word, x: r.cta, cap: r.caption, hair: true,
  id: `rw-${r.id}`, month: Number(r.date.slice(5, 7)), idx: i, date: r.date,
}));

/** monthPosts, except that a client with her own ready written posts for that month gets those instead. */
export function monthPostsFor(m: Month, YEAR_: number, clientName?: string, personal?: PersonalAnswers | null, mode?: "national"): DatedPost[] {
  if (clientName && isOneelaClient(clientName)) return []; // Oneela Protects has her own ONEELA section, never the aesthetics year
  if (clientName && isNewIdeasClient(clientName)) return []; // Social Media Sister and VVMG use the NEWIDEAS section, never the aesthetics year
  if (mode === "national") return datePosts(m, nationalMonth(m.n, YEAR_), YEAR_, "nat-"); // the NATIONAL DAYS tab: two posts a month, on their days
  if (clientName && isRyderClient(clientName)) return datePosts(m, ryderMonth(m.n, personal), YEAR_); // The Ryder Clinic has its own highbrow year, written by hand
  if (clientName && REBECCA.test(clientName)) {
    const mine = REBECCA_POSTS.filter((x) => x.month === m.n && x.date.startsWith(`${YEAR_}-`));
    if (mine.length) return mine;
  }
  return monthPosts(m, YEAR_, personal);
}

export function allPosts(): DatedPost[] {
  return MONTHS.flatMap((m) => monthPosts(m)).sort((a, b) => a.date.localeCompare(b.date));
}

/** Exactly five hashtags built from the client's area, with beauty and mums themes. */
export function hashtags(area: string, hair = false): string {
  const a = area.replace(/[^A-Za-z0-9]/g, "");
  if (!a) return "";
  if (hair) return [`#${a}Hair`, `#${a}Hairdresser`, `#${a}Hairstylist`, `#${a}Beauty`, `#${a}Mums`].join(" ");
  return [`#${a}Aesthetics`, `#${a}Skincare`, `#${a}Beauty`, `#${a}Mums`, `#${a}Glow`].join(" ");
}

/** Oneela Protects: five hashtags from the area with wills, probate and family protection themes (nothing aesthetic). */
export function oneelaHashtags(area: string): string {
  const a = area.replace(/[^A-Za-z0-9]/g, "");
  if (!a) return "";
  return [`#${a}Wills`, `#${a}Probate`, `#${a}Solicitor`, `#${a}FamilyProtection`, `#${a}Mums`].join(" ");
}

export function ctaLine(x: Post): string {
  return x.x ?? `Comment ${x.w} for more info`;
}

export function buildCaption(x: Post, area: string): string {
  const tags = x.newideas ? "" : x.oneela ? oneelaHashtags(area) : hashtags(area, x.hair);
  if (x.cap) return [x.cap, tags ? "" : null, tags || null].filter((l) => l !== null).join("\n");
  return [x.h, "", x.c, "", x.q, "", ctaLine(x), tags ? "" : null, tags || null].filter((l) => l !== null).join("\n");
}
