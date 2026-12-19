// POST PLAN ENGINE. Takes one client's facts (published posts with Instagram numbers, what is already scheduled, the treatments they tick,
// photos, connection) and works out: what to post, when to post it, what is needed, and why it will work.
//
// Nothing in here touches the network or the page, so it can be tested on its own. The rhythm is the house rhythm Vanessa already uses in the
// 4 week bundles: Monday treatment carousel, Wednesday reel, Friday safety and trust carousel, Sunday tweet style static post.
//
// Times and days come from the client's own numbers once there are enough of them. Until then they are a starting point and the plan says so.

export type Job = "treatment" | "reel" | "safety" | "emotive" | "greeting";

export type HistoryPost = {
  id: number; type: string; at: string; title: string; caption: string;
  likes: number | null; comments: number | null; saved: number | null; shares: number | null; reach: number | null; hasData: boolean;
};
export type UpcomingPost = { id: number; type: string; at: string; status: string; title: string; caption: string };
export type PlanInput = {
  client: { id: number; name: string; defaultPostTime: string; area: string; hasPersonalityNotes: boolean; igConnected: boolean };
  treatments: string[];
  treatmentsOther: string;
  approvedPhotos: number;
  history: HistoryPost[];
  upcoming: UpcomingPost[];
};

export type Format = "carousel" | "reel" | "single" | "other";
type Bucket = { n: number; avg: number };

export type Insights = {
  published: number;
  tracked: number;
  confidence: "none" | "thin" | "some" | "strong";
  usesRate: boolean;
  formats: { format: Format; label: string; n: number; avg: number }[];
  bestFormat: { format: Format; label: string; n: number; lift: number } | null;
  days: { dow: number; label: string; n: number; avg: number }[];
  bestDay: { dow: number; label: string; n: number; lift: number } | null;
  bestWindow: { from: number; to: number; n: number; lift: number; time: string } | null;
  topPosts: { title: string; score: number; format: Format }[];
  daysSinceLastPost: number | null;
  postsLast30: number;
  scheduledNext14: number;
};

export type NeededItem = { label: string; status: "ok" | "missing" | "check"; detail: string };

export type Slot = {
  dateKey: string;
  dow: number;
  job: Job;
  jobLabel: string;
  format: string;
  time: string;
  timeSource: "numbers" | "starting point";
  timeWhy: string;
  covered: { title: string; time: string; type: string } | null;
  coveredNote: string;
  topic: string;
  hooks: string[];
  replyWord: string;
  closing: string;
  moment: string;
  needed: NeededItem[];
  why: { data: string; psychology: string; quietSale: string };
  tool: { name: string; href: string };
};

export type Plan = {
  insights: Insights;
  beforeYouStart: NeededItem[];
  slots: Slot[];
  treatmentQueue: { id: string; label: string; lastMentionedDays: number | null; avg: number | null }[];
};

// ---------- London time helpers ----------

const LONDON = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/London", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", weekday: "short", hourCycle: "h23",
});
const DOW: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
const DOW_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export function londonParts(d: Date): { key: string; dow: number; minutes: number } {
  const p: Record<string, string> = {};
  for (const part of LONDON.formatToParts(d)) p[part.type] = part.value;
  return { key: `${p.year}-${p.month}-${p.day}`, dow: DOW[p.weekday] ?? 0, minutes: Number(p.hour) * 60 + Number(p.minute) };
}

export function addDays(key: string, n: number): string {
  const [y, m, d] = key.split("-").map(Number);
  const t = new Date(Date.UTC(y, m - 1, d + n));
  return `${t.getUTCFullYear()}-${String(t.getUTCMonth() + 1).padStart(2, "0")}-${String(t.getUTCDate()).padStart(2, "0")}`;
}

const keyMs = (key: string): number => {
  const [y, m, d] = key.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
};

export function dowOfKey(key: string): number {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

export function formatDateKey(key: string): string {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
}

const hhmm = (mins: number) => `${String(Math.floor(mins / 60)).padStart(2, "0")}:${String(mins % 60).padStart(2, "0")}`;
export function niceTime(t: string): string {
  const [h, m] = t.split(":").map(Number);
  const hr = h % 12 === 0 ? 12 : h % 12;
  return `${hr}${m ? ":" + String(m).padStart(2, "0") : ""}${h >= 12 ? "pm" : "am"}`;
}

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
const pick = <T,>(list: T[], seed: string, offset = 0): T => list[(hash(seed) + offset) % list.length];
const pickThree = (list: string[], seed: string): string[] => {
  const start = hash(seed) % list.length;
  return [0, 1, 2].map((i) => list[(start + i * 3) % list.length]);
};

// ---------- Numbers ----------

const scoreOf = (p: HistoryPost) => (p.likes ?? 0) + 2 * (p.comments ?? 0) + 3 * (p.saved ?? 0) + 4 * (p.shares ?? 0);

export function formatOf(type: string): Format {
  const t = (type || "").toLowerCase();
  if (t.includes("reel") || t.includes("video")) return "reel";
  if (t.includes("single")) return "single";
  if (t.includes("carousel") || t.includes("seamless") || t.includes("about")) return "carousel";
  return "other";
}
const FORMAT_LABEL: Record<Format, string> = { carousel: "Carousels", reel: "Reels", single: "Single image posts", other: "Other posts" };

const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

export function analyse(input: PlanInput, todayKey: string): Insights {
  const tracked = input.history.filter((p) => p.hasData);
  const withReach = tracked.filter((p) => (p.reach ?? 0) > 0);
  const usesRate = tracked.length > 0 && withReach.length / tracked.length >= 0.7;
  const val = (p: HistoryPost) => (usesRate ? ((p.reach ?? 0) > 0 ? (scoreOf(p) / (p.reach as number)) * 100 : 0) : scoreOf(p));
  const base = usesRate ? withReach : tracked;
  const overall = base.length ? base.reduce((a, p) => a + val(p), 0) / base.length : 0;

  const group = <K extends string | number>(key: (p: HistoryPost) => K): Map<K, Bucket> => {
    const m = new Map<K, { n: number; sum: number }>();
    for (const p of base) {
      const k = key(p);
      const cur = m.get(k) ?? { n: 0, sum: 0 };
      cur.n += 1; cur.sum += val(p);
      m.set(k, cur);
    }
    return new Map([...m].map(([k, v]) => [k, { n: v.n, avg: v.sum / v.n }]));
  };

  const fmtMap = group((p) => formatOf(p.type));
  const formats = [...fmtMap].map(([format, b]) => ({ format, label: FORMAT_LABEL[format], n: b.n, avg: b.avg })).sort((a, b) => b.avg - a.avg);
  const bestF = formats.find((f) => f.n >= 3 && overall > 0 && f.avg >= overall * 1.15 && f.format !== "other");

  const dowMap = group((p) => londonParts(new Date(p.at)).dow);
  const days = [...dowMap].map(([dow, b]) => ({ dow, label: DOW_NAMES[dow], n: b.n, avg: b.avg })).sort((a, b) => b.avg - a.avg);
  const bestD = days.find((d) => d.n >= 3 && overall > 0 && d.avg >= overall * 1.15);

  // Two hour windows, so a handful of posts is enough to see a pattern without chasing single posts.
  const winMap = group((p) => Math.floor(londonParts(new Date(p.at)).minutes / 120) * 2);
  let bestWindow: Insights["bestWindow"] = null;
  if (base.length >= 8) {
    const cands = [...winMap].filter(([, b]) => b.n >= 3 && overall > 0 && b.avg >= overall * 1.1).sort((a, b) => b[1].avg - a[1].avg);
    if (cands.length) {
      const [from, b] = cands[0];
      const inside = base.filter((p) => Math.floor(londonParts(new Date(p.at)).minutes / 120) * 2 === from).sort((a, b2) => val(b2) - val(a));
      const topHalf = inside.slice(0, Math.max(2, Math.ceil(inside.length / 2)));
      const mid = Math.round(median(topHalf.map((p) => londonParts(new Date(p.at)).minutes)) / 15) * 15;
      bestWindow = { from, to: from + 2, n: b.n, lift: overall > 0 ? b.avg / overall : 1, time: hhmm(mid) };
    }
  }

  const sorted = [...base].sort((a, b) => val(b) - val(a)).slice(0, 3);
  const last = input.history.length ? new Date(input.history[0].at) : null;
  const lastKey = last ? londonParts(last).key : null;
  const daysSince = lastKey == null ? null : Math.max(0, Math.round((keyMs(todayKey) - keyMs(lastKey)) / 86400000));
  const thirtyAgo = addDays(todayKey, -30);
  const in14 = addDays(todayKey, 14);

  return {
    published: input.history.length,
    tracked: tracked.length,
    confidence: tracked.length === 0 ? "none" : tracked.length < 8 ? "thin" : tracked.length < 20 ? "some" : "strong",
    usesRate,
    formats,
    bestFormat: bestF ? { format: bestF.format, label: bestF.label, n: bestF.n, lift: bestF.avg / overall } : null,
    days,
    bestDay: bestD ? { dow: bestD.dow, label: bestD.label, n: bestD.n, lift: bestD.avg / overall } : null,
    bestWindow,
    topPosts: sorted.map((p) => ({ title: p.title || p.caption.slice(0, 60) || "Untitled post", score: Math.round(val(p) * 10) / 10, format: formatOf(p.type) })),
    daysSinceLastPost: daysSince,
    postsLast30: input.history.filter((p) => londonParts(new Date(p.at)).key >= thirtyAgo).length,
    scheduledNext14: input.upcoming.filter((p) => !/stor/i.test(p.type)).filter((p) => { const k = londonParts(new Date(p.at)).key; return k >= todayKey && k <= in14; }).length,
  };
}

// ---------- Treatments ----------

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

function treatmentQueue(input: PlanInput, labelOf: (id: string) => string, todayKey: string, horizonEnd: string) {
  const all = [...input.history.map((p) => ({ key: londonParts(new Date(p.at)).key, text: norm(`${p.title} ${p.caption}`), p, scheduled: false })),
    ...input.upcoming.filter((p) => !/stor/i.test(p.type)).map((p) => ({ key: londonParts(new Date(p.at)).key, text: norm(`${p.title} ${p.caption}`), p: null as HistoryPost | null, scheduled: true }))];
  const usesRate = analyse(input, todayKey).usesRate;
  const valOf = (p: HistoryPost) => (usesRate ? ((p.reach ?? 0) > 0 ? (scoreOf(p) / (p.reach as number)) * 100 : 0) : scoreOf(p));
  const queue = input.treatments.map((id) => {
    const label = labelOf(id);
    const needle = norm(label);
    const hits = needle ? all.filter((x) => x.text.includes(needle)) : [];
    const past = hits.filter((h) => !h.scheduled && h.key <= todayKey);
    const inDiary = hits.some((h) => h.scheduled && h.key >= todayKey && h.key <= horizonEnd);
    const lastKey = past.length ? past.map((h) => h.key).sort().pop()! : null;
    const lastDays: number | null = lastKey ? Math.round((keyMs(todayKey) - keyMs(lastKey)) / 86400000) : null;
    const scored = past.filter((h) => h.p && h.p.hasData).map((h) => valOf(h.p as HistoryPost));
    const avg = scored.length ? scored.reduce((a, b) => a + b, 0) / scored.length : null;
    return { id, label, lastMentionedDays: lastDays, avg, inDiary };
  });
  // Never posted about first, then the longest gap. A treatment already in the diary in this window waits its turn.
  return queue
    .filter((q) => !q.inDiary)
    .sort((a, b) => {
      const an = a.lastMentionedDays == null, bn = b.lastMentionedDays == null;
      if (an !== bn) return an ? -1 : 1;
      if (!an && !bn && a.lastMentionedDays !== b.lastMentionedDays) return (b.lastMentionedDays as number) - (a.lastMentionedDays as number);
      return (b.avg ?? 0) - (a.avg ?? 0) || a.label.localeCompare(b.label);
    });
}

// ---------- The banks ----------
// Written to be true for any clinic, to make no promises about results and to name no prescription only medicine.
// Closing questions and reply words follow the house rules: a reply word on every post, never "tag a friend".

const TREATMENT_HOOKS = [
  "The question I get asked most about {T}, answered honestly",
  "{T} in 7 slides: what it is, who it suits and who I would ask to wait",
  "Three things worth knowing before you book {T}",
  "What a {T} appointment looks like, from the minute you sit down",
  "How I decide whether {T} is right for someone",
  "The aftercare I give my own clients for {T}",
  "{T}: how long it takes, what it feels like and when you can get back to normal",
  "Who {T} suits best, and who should wait",
  "What changes the price of {T}",
  "My consultation checklist for {T}",
  "What I ask every client before {T}",
  "How I would explain {T} to my best friend",
];

const REEL_HOOKS = [
  "Walk through the treatment room before the first client arrives",
  "Three things in my kit I would never be without, said straight to camera",
  "What I do in the five minutes before a consultation",
  "Answer one question from a client's message, on camera, in under 30 seconds",
  "A day in the clinic in ten clips",
  "Where I trained, why I started and the thing that still makes me laugh at work",
  "Reply to a comment with a video",
  "Set up the room for {T} and talk through what each thing is for",
  "My top three skin habits, filmed at the bathroom mirror",
  "What is on my trolley today and why",
];

const SAFETY_HOOKS = [
  "What a safe consultation looks like, step by step",
  "Six questions to ask any practitioner before you book",
  "What I will do, what I will not do, and why",
  "Why I sometimes say not today",
  "How to check a practitioner's insurance and qualifications",
  "What good aftercare looks like",
  "The green flags I look for when I choose a clinic for my own family",
  "Why I take a full medical history before anything else",
  "What changes the price of a treatment",
  "Why I message my clients two weeks after their appointment",
  "What happens if something does not go to plan, and how I look after you",
];

const EMOTIVE_HOOKS = [
  "What are you done apologising for?",
  "What would you tell your 30 year old self about her skin?",
  "Name one thing you are better at now than you were at 25",
  "What did you stop doing that you wish you had kept?",
  "When did you last do something just for you?",
  "What does looking after yourself mean to you this year?",
  "Which ten minutes of your day change the whole of it?",
  "The compliment you still remember. Who gave it to you?",
  "What are you saying yes to next month?",
  "What is the kindest thing you have done for yourself lately?",
  "Which part of getting older do you actually like?",
  "What do you wish people asked you more often?",
  "What is a small thing that makes you feel put together?",
  "Who taught you the way you look after your skin?",
];

const CLOSERS = [
  "Tell me yours in the comments, I read every one",
  "Pop your answer below and I will reply to each of you",
  "Save this for the day you need the reminder",
  "Comment {WORD} if this is you and I will say hello",
  "Send me your answer in a message and I will tell you mine",
  "Write the first word that comes to mind below",
  "Drop {WORD} below if you nodded along",
  "Leave your answer in the comments and I will pin my favourite",
];

type Moment = {
  from: string; to: string; name: string; note: string;
  hooks?: Partial<Record<Job, string[]>>;
  days?: Record<string, { job: Job; topic: string; hooks: string[] }>;
};

// Dated moments for the coming months. Add a line here when a new one comes up. Anything in the past is ignored.
const MOMENTS: Moment[] = [
  {
    from: "2026-12-14", to: "2026-12-24", name: "Christmas week",
    note: "Warm and unhurried. Few people book a treatment in the last days before Christmas, so the job this week is to be the kind voice in her feed.",
    hooks: {
      emotive: [
        "Check in on the person who always says she is fine",
        "What is the one thing you want to feel more of next year?",
        "Be gentle with whoever is missing someone this week",
        "What is the one thing nobody sees you do for everyone else at Christmas?",
      ],
      reel: ["Wrap a present with me while I say what I am grateful for this year", "Last client of the year: what I will remember about this one"],
      safety: ["Looking after your skin over Christmas: the five minute routine I give my own clients"],
      treatment: ["Book your January consultation now and start the year with one thing done"],
    },
  },
  {
    from: "2026-12-25", to: "2026-12-25", name: "Christmas Day",
    note: "One warm line and a photo. Nothing to sell today.",
    days: { "2026-12-25": { job: "greeting", topic: "Christmas Day greeting", hooks: ["Merry Christmas from all of us", "Wherever you are today, I hope someone is looking after you", "Thank you for letting me look after you this year"] } },
  },
  {
    from: "2026-12-26", to: "2026-12-31", name: "The week in between",
    note: "Everyone is on the sofa with a phone. Reflective posts and gentle planning do well here.",
    hooks: {
      emotive: ["What did this year teach you about looking after yourself?", "What are you leaving behind in 2026?", "One word for the year ahead. What is yours?"],
      reel: ["What this year taught me, said straight to camera", "My favourite moment from the clinic this year"],
      safety: ["Questions to ask yourself before you book anything in January"],
      treatment: ["Planning your January: what a first consultation looks like"],
    },
  },
  {
    from: "2027-01-01", to: "2027-01-01", name: "New Year's Day",
    note: "A greeting only. Keep the selling for the following week.",
    days: { "2027-01-01": { job: "greeting", topic: "New Year greeting", hooks: ["Happy New Year. Here is to a kind year", "A new year and a fresh start, at whatever pace suits you", "Thank you for 2026. I am looking forward to what we do next"] } },
  },
  {
    from: "2027-01-02", to: "2027-01-17", name: "New year, kind start",
    note: "January is when she starts researching. Consultation led, honest and unhurried posts win here, and so do posts she can save and come back to.",
    hooks: {
      emotive: ["What are you doing differently this year, and what are you keeping the same?", "What would a kind January look like for you?"],
      reel: ["My plan for the clinic this year, in 30 seconds", "What I wish every new client knew before the first consultation"],
      safety: ["Six questions to ask before you book anything this January", "What a safe consultation looks like, step by step"],
      treatment: ["New year, no pressure: what your first {T} consultation looks like"],
    },
  },
  {
    from: "2027-01-18", to: "2027-01-18", name: "Blue Monday",
    note: "A heavy day for plenty of people. Lead with kindness and keep the sell very light.",
  },
  {
    from: "2027-02-05", to: "2027-02-14", name: "Valentine's and Galentine's",
    note: "Gift vouchers and looking after yourself first. Both do well with this audience.",
    hooks: {
      emotive: ["Who in your life deserves a Galentine's treat this year?", "What is the nicest thing someone has done for you without being asked?"],
      treatment: ["The gift voucher she will actually use: how I help someone choose"],
    },
  },
  {
    from: "2027-03-01", to: "2027-03-07", name: "Mother's Day",
    note: "Mums, daughters and vouchers. Mothering Sunday is 7 March.",
    hooks: {
      emotive: ["What is the best thing your mum ever told you?", "Who looked after you as a child, and who looks after you now?"],
      treatment: ["The voucher a mum will actually use: how I help someone choose"],
    },
    days: { "2027-03-07": { job: "greeting", topic: "Mother's Day greeting", hooks: ["Happy Mother's Day to everyone who looks after someone", "Thinking of everyone who finds today tricky as well as everyone celebrating it"] } },
  },
  {
    from: "2027-03-26", to: "2027-03-28", name: "Easter weekend",
    note: "Slow weekend, lots of scrolling. Light and warm.",
    days: { "2027-03-28": { job: "greeting", topic: "Easter greeting", hooks: ["Happy Easter from all of us", "Wishing you a slow, happy Easter Sunday"] } },
  },
];

function momentFor(key: string): Moment | null {
  return MOMENTS.find((m) => key >= m.from && key <= m.to) ?? null;
}

// ---------- Job details ----------

const JOB_BY_DOW: Record<number, Job> = { 1: "treatment", 3: "reel", 5: "safety", 0: "emotive" };

const JOB_META: Record<Job, { label: string; format: string; fmt: Format; tool: { name: string; href: string }; defaultTime: string; word: string }> = {
  treatment: { label: "Treatment carousel", format: "Swipeable carousel, 7 slides", fmt: "carousel", tool: { name: "Universal", href: "/universal" }, defaultTime: "19:30", word: "" },
  reel: { label: "Reel", format: "Reel, 15 to 30 seconds", fmt: "reel", tool: { name: "Magazine Flip", href: "/magazine" }, defaultTime: "12:30", word: "HELLO" },
  safety: { label: "Safety and trust carousel", format: "Swipeable carousel, 5 to 7 slides", fmt: "carousel", tool: { name: "Basic posts", href: "/basic-posts" }, defaultTime: "19:00", word: "SAFE" },
  emotive: { label: "Tweet style single image", format: "Single image with a short line", fmt: "single", tool: { name: "Tweet Maker", href: "/tweet-maker" }, defaultTime: "19:30", word: "SAME" },
  greeting: { label: "Warm greeting", format: "Single image, one line", fmt: "single", tool: { name: "Tweet Maker", href: "/tweet-maker" }, defaultTime: "10:00", word: "" },
};

const PSYCHOLOGY: Record<Job, string> = {
  treatment:
    "Women over 35 research before they book, often over several weeks. A carousel she can save gives her somewhere to come back to, and saves are one of the strongest signals Instagram gets that a post deserves a wider audience.",
  reel:
    "A reel is how someone new meets you. Seeing and hearing the clinician builds trust faster than a still picture can, and reels are the format Instagram shows to people who do not follow you yet.",
  safety:
    "Safety is the thing this audience quietly worries about. Saying plainly what you will and will not do tells her you are the careful one, and posts like this are the ones people send to a friend who is wavering.",
  emotive:
    "Sunday evening is when she finally sits down with her phone. A line she recognises in herself gets comments, and comments are what put the post in front of the people who then go and look at your profile.",
  greeting:
    "A warm hello costs nothing and keeps you in her feed on the days she is not shopping. People remember the clinic that was kind when it had nothing to sell.",
};

const QUIET_SALE: Record<Job, string> = {
  treatment: "The closing slide gives her one easy step, the comment word. It opens a private chat with her and she makes the first move.",
  reel: "She sees you, hears you and decides she likes you before any treatment is mentioned. The comment word turns that into a conversation.",
  safety: "She leaves knowing exactly how you work. The clinic that explains its rules is the one she books when she is ready.",
  emotive: "The sale happens a week later, when she remembers which clinic made her feel understood and sends a message.",
  greeting: "The sale is the goodwill. She will think of you first when she is ready to book.",
};

const psychologyForData = (job: Job, ins: Insights): string => {
  if (ins.confidence === "none" || ins.confidence === "thin") {
    const n = ins.tracked;
    return n === 0
      ? "I have no Instagram numbers for this client yet, so the day and time are a starting point. Connect Instagram with insights and refresh, and this plan will start using their own results."
      : `I only have numbers for ${n} of their posts, which is too few to call. The day and time are a starting point and will sharpen once there are 8 or more.`;
  }
  const meta = JOB_META[job];
  const f = ins.formats.find((x) => x.format === meta.fmt);
  const parts: string[] = [];
  if (ins.bestFormat && ins.bestFormat.format === meta.fmt) {
    parts.push(`${ins.bestFormat.label} are their strongest format, scoring ${ins.bestFormat.lift.toFixed(1)} times their average across ${ins.bestFormat.n} posts.`);
  } else if (f && f.n >= 3) {
    const best = ins.bestFormat ? ` Their strongest format is ${ins.bestFormat.label.toLowerCase()}, so this slot earns its place in the rhythm and the extra boost comes from there.` : "";
    parts.push(`${f.label} have been posted ${f.n} times for this client.${best}`);
  }
  if (job === "treatment" && ins.topPosts[0]) parts.push(`Their best post so far is "${ins.topPosts[0].title}", which is worth borrowing the angle from.`);
  return parts.join(" ") || "Their numbers do not point strongly one way yet, so this follows the house rhythm.";
};

// ---------- The plan ----------

export function buildPlan(input: PlanInput, opts: { from: Date; days: number; labelOf: (id: string) => string }): Plan {
  const today = londonParts(opts.from).key;
  const end = addDays(today, opts.days - 1);
  const ins = analyse(input, today);
  const queue = treatmentQueue(input, opts.labelOf, today, end);
  let queueIdx = 0;
  const area = input.client.area.split(",")[0].trim();

  const beforeYouStart: NeededItem[] = [];
  if (!input.client.igConnected) beforeYouStart.push({ label: "Instagram connection", status: "missing", detail: "This client is not connected, so nothing can post for them yet. Connect them first." });
  if (!input.treatments.length) beforeYouStart.push({ label: "Treatments they offer", status: "missing", detail: "They have not ticked their treatments on the treatments form, so the Monday posts are general until they do." });
  if (!area) beforeYouStart.push({ label: "Clinic area", status: "missing", detail: "There is no area saved on their preset, and the five area hashtags need one." });
  if (!input.client.hasPersonalityNotes) beforeYouStart.push({ label: "Getting to know you", status: "check", detail: "No personality notes yet, so the captions will use the house voice until they fill it in." });
  if (input.approvedPhotos === 0) beforeYouStart.push({ label: "Approved photos", status: "missing", detail: "There are no approved photos in their bank. Send a photo approval link before building anything with a face on it." });
  if (ins.scheduledNext14 === 0) beforeYouStart.push({ label: "Diary", status: "check", detail: "Nothing is scheduled for the next 14 days, so every slot below needs a post." });

  const upcomingByDay = new Map<string, UpcomingPost[]>();
  for (const u of input.upcoming) {
    if (/stor/i.test(u.type)) continue;
    const k = londonParts(new Date(u.at)).key;
    upcomingByDay.set(k, [...(upcomingByDay.get(k) ?? []), u]);
  }

  const slots: Slot[] = [];
  for (let i = 0; i < opts.days; i++) {
    const key = addDays(today, i);
    const dow = dowOfKey(key);
    const moment = momentFor(key);
    const dayOverride = moment?.days?.[key];
    const job: Job | undefined = dayOverride?.job ?? JOB_BY_DOW[dow];
    if (!job) continue;
    const meta = JOB_META[job];
    const seed = `${input.client.id}-${key}`;

    // When
    let time = meta.defaultTime;
    let timeSource: Slot["timeSource"] = "starting point";
    let timeWhy = "A starting point for women over 35: she is free once the working day, the school run and dinner are done. It will sharpen once I have enough of their own numbers.";
    if (job === "greeting") {
      timeWhy = "Greetings land best in the morning, while people are opening presents and messages.";
    } else if (ins.bestWindow) {
      time = ins.bestWindow.time;
      timeSource = "numbers";
      timeWhy = `Their posts between ${niceTime(hhmm(ins.bestWindow.from * 60))} and ${niceTime(hhmm(ins.bestWindow.to * 60))} score ${ins.bestWindow.lift.toFixed(1)} times their average across ${ins.bestWindow.n} posts.`;
    }

    // What
    let topic = "";
    let hooks: string[] = [];
    let replyWord = meta.word;
    let treatmentLabel = "";
    let featured: (typeof queue)[number] | null = null;
    if (dayOverride) {
      topic = dayOverride.topic;
      hooks = dayOverride.hooks;
    } else if (job === "treatment") {
      if (queue.length) {
        featured = queue[queueIdx % queue.length];
        queueIdx += 1;
        treatmentLabel = featured.label;
        topic = featured.label;
        replyWord = featured.label.replace(/\s+/g, " ").trim().toUpperCase();
      } else {
        topic = "Consultation first: how I work";
        replyWord = "HELLO";
      }
      const seasonal = (moment?.hooks?.treatment ?? []).map((h) => h.replace(/\{T\}/g, treatmentLabel || "treatment"));
      const generic = TREATMENT_HOOKS.map((h) => h.replace(/\{T\}/g, treatmentLabel || "your first treatment"));
      hooks = seasonal.length ? [...seasonal.slice(0, 1), ...pickThree(generic, seed).slice(0, 2)] : pickThree(generic, seed);
    } else {
      const bank = job === "reel" ? REEL_HOOKS : job === "safety" ? SAFETY_HOOKS : EMOTIVE_HOOKS;
      const filled = bank.map((h) => h.replace(/\{T\}/g, input.treatments.length ? opts.labelOf(input.treatments[hash(seed) % input.treatments.length]) : "a treatment"));
      const seasonal = moment?.hooks?.[job] ?? [];
      hooks = seasonal.length ? [...seasonal.slice(0, 2), pickThree(filled, seed)[0]] : pickThree(filled, seed);
      topic = hooks[0];
    }
    const closer = pick(CLOSERS, seed, 2).replace("{WORD}", replyWord || "YES");
    const closing = job === "greeting" ? "No call to action. Just the greeting." : job === "treatment" ? `Last slide and caption: "Comment ${replyWord} for more info"` : closer;

    // Already in the diary?
    const inDiary = upcomingByDay.get(key) ?? [];
    let covered: Slot["covered"] = null;
    let coveredNote = "";
    if (inDiary.length) {
      const u = inDiary[0];
      const t = hhmm(londonParts(new Date(u.at)).minutes);
      covered = { title: u.title || u.caption.slice(0, 70) || "Scheduled post", time: t, type: u.type };
      const off = Math.abs(londonParts(new Date(u.at)).minutes - (Number(time.slice(0, 2)) * 60 + Number(time.slice(3))));
      coveredNote = off > 90 && timeSource === "numbers" ? `Their numbers favour ${niceTime(time)}, so moving it could help.` : "";
    }

    // What is needed
    const needed: NeededItem[] = [];
    const photoItem = (why: string): NeededItem => ({ label: "Photo", status: input.approvedPhotos > 0 ? "ok" : "missing", detail: input.approvedPhotos > 0 ? `${input.approvedPhotos} approved photos in their bank. ${why}` : `No approved photos yet. ${why}` });
    if (job === "treatment") {
      needed.push({
        label: "Treatment",
        status: treatmentLabel ? "ok" : input.treatments.length ? "check" : "missing",
        detail: featured
          ? `${treatmentLabel}, ticked by the client and ${featured.lastMentionedDays == null ? "not posted about yet" : `last posted about ${featured.lastMentionedDays} days ago`}.`
          : input.treatments.length ? "Every treatment they tick is already in the diary for this period, so this one is a general consultation post." : "No treatments ticked yet, so this one is a general consultation post.",
      });
      needed.push(photoItem("Use one for the cover."));
      needed.push({ label: "Reply word", status: "ok", detail: `${replyWord}. It goes on the last slide and at the end of the caption.` });
      needed.push({ label: "Story to go with it", status: "check", detail: "A three frame story the same day, so followers who missed the post see it." });
    } else if (job === "reel") {
      needed.push({ label: "A clip", status: "check", detail: "15 to 30 seconds filmed on the phone by the clinician, or a photo to build a Magazine Flip from." });
      needed.push({ label: "On screen words", status: "check", detail: "Hook for the first two seconds, then captions. Most people watch with the sound off." });
      needed.push({ label: "Reply word", status: "ok", detail: `${replyWord}, said in the video and written in the caption.` });
    } else if (job === "safety") {
      needed.push({ label: "Facts from the clinic", status: "check", detail: "Check the qualifications, insurance and rules with the clinic first. Only say what is true for them." });
      needed.push(photoItem("The clinician's face on the cover builds trust."));
      needed.push({ label: "Reply word", status: "ok", detail: `${replyWord}, on the last slide and in the caption.` });
    } else if (job === "emotive") {
      needed.push({ label: "Image", status: "ok", detail: "A plain colour in their branding is enough. The line does the work." });
      needed.push({ label: "Caption", status: "ok", detail: "A few lines in their voice that end on the question." });
    } else {
      needed.push(photoItem("A warm photo of the clinician or the clinic."));
    }
    if (job !== "greeting") needed.push({ label: "Hashtags", status: area ? "ok" : "missing", detail: area ? `Five for ${area}, mixing the area with beauty or mums themes.` : "No area saved, so I cannot pick the five area hashtags." });

    slots.push({
      dateKey: key, dow, job, jobLabel: meta.label, format: meta.format, time, timeSource, timeWhy, covered, coveredNote,
      topic, hooks, replyWord, closing, moment: moment ? `${moment.name}: ${moment.note}` : "", needed,
      why: {
        data: job === "greeting" ? "Nothing to measure today. This one is about goodwill." : psychologyForData(job, ins),
        psychology: PSYCHOLOGY[job],
        quietSale: QUIET_SALE[job],
      },
      tool: meta.tool,
    });
  }

  return { insights: ins, beforeYouStart, slots, treatmentQueue: queue.slice(0, 8).map((q) => ({ id: q.id, label: q.label, lastMentionedDays: q.lastMentionedDays, avg: q.avg })) };
}

// ---------- Plain text, for copying to a message ----------

export function planToText(clientName: string, plan: Plan): string {
  const lines: string[] = [`Post plan for ${clientName}`, ""];
  for (const s of plan.slots) {
    lines.push(`${formatDateKey(s.dateKey)} at ${niceTime(s.time)}: ${s.jobLabel}`);
    lines.push(`Post about: ${s.topic}`);
    lines.push(`Hook ideas: ${s.hooks.join(" / ")}`);
    lines.push(`Ending: ${s.closing}`);
    lines.push(`Why it should work: ${s.why.psychology}`);
    if (s.covered) lines.push(`Already scheduled: ${s.covered.title} at ${niceTime(s.covered.time)}`);
    lines.push("");
  }
  return lines.join("\n").trim();
}
