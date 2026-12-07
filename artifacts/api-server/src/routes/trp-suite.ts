import { Router, type IRouter, type Request, type Response } from "express";
import { sql } from "drizzle-orm";
import { db } from "@workspace/db";
import { openai } from "@workspace/integrations-openai-ai-server";
import { buildMore, type Job } from "./trp-more";

// TAILORED RECRUITMENT PARTNERS marketing suite at /trpmarketingsuite: AI writing tools and the saved employer lead board.
const router: IRouter = Router();

const TRP_VOICE = `You write social media content for Tailored Recruitment Partners (TRP), an independent recruitment agency in Morley, Leeds, run by two women, Jill and Jane. Jill opened the business in 2016 at her dining room table and has recruited for 26 years, so the two of them have around fifty years of experience between them. They recruit temporary, permanent and contract roles across Yorkshire in office support, HR, marketing, finance, procurement and buying, supply chain and distribution, plus HR consultancy and salary benchmarking. Jill's favourite people to place are HR professionals.

WHY EMPLOYERS CHOOSE THEM: honest and straight talking with no sales waffle, independent so they can be flexible on cost, one point of contact who covers every vacancy personally, and 26 years of knowing the market. They still meet candidates in person, keep in touch weekly, share market news and give interview preparation. Employers are the priority audience, and many of them use LinkedIn.

VOICE: professional but friendly, warm, never false and never corporate. Like a straight talking friend who happens to know the Yorkshire hiring market inside out. Dry humour is welcome when it fits. Plain words, short lines, the occasional one line paragraph. Write in the first person as Jill or Jane (I, my, we, our).

RULES (non-negotiable)
- UK English. No emojis, symbols or emoticons. Never use em dashes or en dashes; use a comma or a full stop. At most one exclamation mark in a whole piece.
- Never invent facts: no made up statistics, salaries, client names, candidate names, results, quotes or testimonials. Use only what the user gives you. If a detail is missing, leave it out.
- Never mention a website, a web address, a job board or a link. Ask people to engage on the platform instead.
- Never use negative parallelism in any form (no "it's not X, it's Y", "not just X but Y", "less X, more Y", "no X, no Y, just Z").
- No AI patter, no tidy moral at the end, no rhetorical question opener, no "Here's the thing". Banned words: elevate, transform, unlock, journey, empower, game-changer, dive into, leverage, delve, navigate, streamline, cutting-edge, holistic, synergy, bespoke, seamless, tapestry, landscape, realm, testament, fluff, faff, vibes, hack. Avoid tea, biscuit and Tuesday gags.
- Open with a first line that lands within three seconds and is specific, relatable or funny.
- Every post and caption ends with ONE short question that relates to the post, followed by a line reading Comment and then the reply word in capitals, followed by a line of exactly five lowercase hashtags tied to the area and topic (for example leeds, morley, yorkshire, west yorkshire business, plus the topic). Stories are short frames with no hashtags and each ends with an easy prompt to reply.
- Short paragraphs of one or two sentences with a blank line between them.`;

function clean(v: unknown, max: number): string {
  return String(v ?? "")
    .replace(/[–—]/g, ", ")
    .replace(/\s+,/g, ",")
    .replace(/,\s*,/g, ",")
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, "")
    .trim()
    .slice(0, max);
}

const str = (v: unknown, max: number) => String(v ?? "").trim().slice(0, max);

function buildJob(tool: string, f: Record<string, unknown>): Job | null {
  const word = str(f.replyWord, 20).toUpperCase().replace(/[^A-Z]/g, "") || "HIRE";
  if (tool === "advert") {
    return {
      titles: ["LinkedIn post", "Facebook post", "Instagram caption", "Story frames", "Reel idea"],
      system: `${TRP_VOICE}\n\nTASK: turn a live vacancy into content. Return JSON only: {"sections":[{"title":"LinkedIn post","text":"..."},{"title":"Facebook post","text":"..."},{"title":"Instagram caption","text":"..."},{"title":"Story frames","text":"Frame 1: ...\\nFrame 2: ...\\nFrame 3: ...\\nFrame 4: ...\\nFrame 5: ..."},{"title":"Reel idea","text":"..."}]}. The LinkedIn post is aimed at candidates and also shows employers how TRP works. The reply word for the question line is ${word}. Say how to apply by commenting the reply word or sending a message. Keep any salary exactly as given and never add one. The reel idea is a 20 to 30 second script Jill or Jane could say, with an on screen text suggestion.`,
      user: `Role: ${str(f.role, 120)}\nLocation: ${str(f.location, 120)}\nContract type: ${str(f.type, 60)}\nPay: ${str(f.pay, 120)}\nSector: ${str(f.sector, 120)}\nKey points and what makes it a good role: ${str(f.points, 1500)}\nExtra context: ${str(f.extra, 600)}`,
    };
  }
  if (tool === "testimonial") {
    return {
      titles: ["LinkedIn caption", "Facebook caption", "Story frames"],
      system: `${TRP_VOICE}\n\nTASK: write captions to go with a testimonial graphic. Quote the testimonial text exactly as supplied, never change or add to it. Say thank you in Jill or Jane's own warm voice without bragging. Return JSON only: {"sections":[{"title":"LinkedIn caption","text":"..."},{"title":"Facebook caption","text":"..."},{"title":"Story frames","text":"Frame 1: ...\\nFrame 2: ...\\nFrame 3: ..."}]}. The reply word for the question line is ${word}.`,
      user: `Testimonial: ${str(f.quote, 900)}\nFrom: ${str(f.who, 120)}\nTheir role or business: ${str(f.role, 160)}\nWas it from an employer or a candidate: ${str(f.side, 40)}`,
    };
  }
  if (tool === "podcast-plan") {
    return {
      titles: ["Episode title ideas", "Run sheet", "Questions", "Moments to clip", "Episode description"],
      system: `${TRP_VOICE}\n\nTASK: plan an episode of the podcast Hired and Fired, hosted by Jill and Jane. Always call the show Hired and Fired. The podcast is for employers and employees. Neither is comfortable on camera, so keep it a relaxed conversation that Vanessa, the social media manager, interviews them for. Return JSON only: {"sections":[{"title":"Episode title ideas","text":"five titles, one per line"},{"title":"Run sheet","text":"a timed running order for roughly 25 minutes"},{"title":"Questions","text":"eight open questions, one per line, warm and conversational"},{"title":"Moments to clip","text":"five short moments to listen for and cut into reels, each with a one line hook"},{"title":"Episode description","text":"a short YouTube description in the TRP voice, no hashtags or links"}]}.`,
      user: `Topic: ${str(f.topic, 200)}\nAudience: ${str(f.audience, 60)}\nGuest, if any: ${str(f.guest, 160)}\nPoints they want to cover: ${str(f.points, 900)}`,
    };
  }
  if (tool === "episode-week") {
    return {
      titles: ["LinkedIn post", "Carousel outline", "Story frames", "Reel scripts", "Facebook post", "YouTube description"],
      system: `${TRP_VOICE}\n\nTASK: turn one podcast episode summary or transcript into a week of content. Use only what the summary says. Return JSON only: {"sections":[{"title":"LinkedIn post","text":"..."},{"title":"Carousel outline","text":"Slide 1 hook, then slides 2 to 7 of three short friendly sentences each, and a final call to action slide reading Comment ${word}"},{"title":"Story frames","text":"Frame 1: ...\\nFrame 2: ...\\nFrame 3: ...\\nFrame 4: ...\\nFrame 5: ..."},{"title":"Reel scripts","text":"two reel scripts of 20 to 30 seconds with on screen text"},{"title":"Facebook post","text":"..."},{"title":"YouTube description","text":"..."}]}. The reply word for the question line is ${word}.`,
      user: `Episode title: ${str(f.title, 200)}\nSummary or transcript:\n${str(f.summary, 6000)}`,
    };
  }
  if (tool === "post") {
    return {
      titles: ["LinkedIn post", "Facebook post", "Instagram caption"],
      system: `${TRP_VOICE}\n\nTASK: write one post from the idea given, for all three platforms. Return JSON only: {"sections":[{"title":"LinkedIn post","text":"..."},{"title":"Facebook post","text":"..."},{"title":"Instagram caption","text":"..."}]}. The reply word for the question line is ${word}.`,
      user: `Idea or hook: ${str(f.idea, 600)}\nWho it is for: ${str(f.audience, 60)}\nExtra detail: ${str(f.extra, 800)}`,
    };
  }
  return buildMore(tool, f, word, TRP_VOICE);
}

router.post("/trp-suite/generate", async (req: Request, res: Response) => {
  try {
    const b = (req.body ?? {}) as { tool?: unknown; fields?: unknown };
    const job = buildJob(str(b.tool, 40), (b.fields ?? {}) as Record<string, unknown>);
    if (!job) { res.status(400).json({ error: "Unknown tool" }); return; }
    const BAD = /(\bfluff|\bfaff|\bjourney\b|deep dive|\bdelve|\belevate|\btransform|\bunlock|game.?changer|\bleverage|\bseamless|\bbespoke|\btapestry|\bsynergy|\bholistic|cutting.edge|\bvibes\b|\bhack\b|\btale\b|biscuit|cuppa|tuesday|here.?s the thing|\bnot just\b|\bnot only\b|it.?s not [^.\n]{1,50}, it.?s|\bno [a-z]+, no [a-z]+|[\u2014\u2013])/i;
    const messages: { role: "system" | "user" | "assistant"; content: string }[] = [{ role: "system", content: job.system }, { role: "user", content: job.user }];
    let completion = await openai.chat.completions.create({ model: "gpt-4o", temperature: 0.8, response_format: { type: "json_object" }, messages });
    const firstBad = (completion.choices[0]?.message?.content ?? "").match(BAD);
    if (firstBad) {
      messages.push({ role: "assistant", content: completion.choices[0]?.message?.content ?? "" });
      messages.push({ role: "user", content: `Rewrite the whole answer in the same JSON shape without the phrase "${firstBad[0]}" or anything like it. Never use the banned words, em dashes or negative parallelism such as "not just X but Y". Keep everything else the same.` });
      completion = await openai.chat.completions.create({ model: "gpt-4o", temperature: 0.7, response_format: { type: "json_object" }, messages });
    }
    const raw = completion.choices[0]?.message?.content ?? "{}";
    const parsed = JSON.parse(raw) as { sections?: { title?: unknown; text?: unknown }[] };
    const sections = (parsed.sections ?? []).slice(0, 10).map((s, i) => ({
      title: clean(s.title, 80) || job.titles[i] || "Draft",
      text: clean(s.text, 6000),
    })).filter((s) => s.text);
    if (!sections.length) { res.status(502).json({ error: "Nothing came back, please try again" }); return; }
    res.json({ sections });
  } catch (e) {
    res.status(500).json({ error: e instanceof Error ? e.message : "Could not write that" });
  }
});

const KEYS = new Set(["downloads", "whatsapp", "magnets", "websites", "drafts", "postbank", "reels", "annual-brand"]);
let kvReady: Promise<unknown> | null = null;
function ensureKv(): Promise<unknown> {
  if (!kvReady) {
    kvReady = db.execute(sql`
      CREATE TABLE IF NOT EXISTS trp_kv (
        k TEXT PRIMARY KEY,
        v JSONB NOT NULL DEFAULT 'null'::jsonb,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `).catch((e) => { kvReady = null; throw e; });
  }
  return kvReady;
}

router.get("/trp-suite/store/:key", async (req: Request, res: Response) => {
  try {
    const key = String(req.params.key);
    if (!KEYS.has(key)) { res.status(400).json({ error: "Unknown store" }); return; }
    await ensureKv();
    const r = await db.execute(sql`SELECT v FROM trp_kv WHERE k = ${key}`);
    const row = (r.rows as { v: unknown }[])[0];
    res.json({ value: row ? row.v : null });
  } catch (e) {
    res.status(500).json({ error: e instanceof Error ? e.message : "Could not load" });
  }
});

router.post("/trp-suite/store/:key", async (req: Request, res: Response) => {
  try {
    const key = String(req.params.key);
    if (!KEYS.has(key)) { res.status(400).json({ error: "Unknown store" }); return; }
    const raw = JSON.stringify((req.body ?? {}).value ?? null);
    if (raw.length > 400000) { res.status(413).json({ error: "Too much to save" }); return; }
    await ensureKv();
    await db.execute(sql`INSERT INTO trp_kv (k, v, updated_at) VALUES (${key}, ${raw}::jsonb, NOW()) ON CONFLICT (k) DO UPDATE SET v = EXCLUDED.v, updated_at = NOW()`);
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: e instanceof Error ? e.message : "Could not save" });
  }
});

let ready: Promise<unknown> | null = null;
function ensureTable(): Promise<unknown> {
  if (!ready) {
    ready = db.execute(sql`
      CREATE TABLE IF NOT EXISTS trp_leads (
        id TEXT PRIMARY KEY,
        leads JSONB NOT NULL DEFAULT '[]'::jsonb,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `).catch((e) => { ready = null; throw e; });
  }
  return ready;
}

router.get("/trp-suite/leads", async (_req: Request, res: Response) => {
  try {
    await ensureTable();
    const r = await db.execute(sql`SELECT leads FROM trp_leads WHERE id = 'main'`);
    const first = r.rows[0] as { leads: unknown } | undefined;
    res.json({ leads: Array.isArray(first?.leads) ? first.leads : [] });
  } catch (e) {
    res.status(500).json({ error: e instanceof Error ? e.message : "Could not load leads" });
  }
});

router.post("/trp-suite/leads", async (req: Request, res: Response) => {
  try {
    await ensureTable();
    const b = (req.body ?? {}) as { leads?: unknown };
    const items = (Array.isArray(b.leads) ? b.leads : []).slice(0, 500).map((x) => {
      const o = (x ?? {}) as Record<string, unknown>;
      return {
        id: str(o.id, 40) || Math.random().toString(36).slice(2, 10),
        name: str(o.name, 120),
        business: str(o.business, 160),
        source: str(o.source, 80),
        note: str(o.note, 1000),
        stage: ["spotted", "chatted", "call", "signed", "later"].includes(str(o.stage, 20)) ? str(o.stage, 20) : "spotted",
        added: str(o.added, 40),
      };
    });
    await db.execute(sql`
      INSERT INTO trp_leads (id, leads, updated_at) VALUES ('main', ${JSON.stringify(items)}::jsonb, NOW())
      ON CONFLICT (id) DO UPDATE SET leads = EXCLUDED.leads, updated_at = NOW()
    `);
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: e instanceof Error ? e.message : "Could not save leads" });
  }
});

// ---------- Content Hub and Design Suite: saved edits, schedule and image bank ----------
let hubReady: Promise<unknown> | null = null;
function ensureHub(): Promise<unknown> {
  if (!hubReady) {
    hubReady = db.execute(sql`
      CREATE TABLE IF NOT EXISTS trp_hub (
        id TEXT PRIMARY KEY,
        data JSONB NOT NULL DEFAULT '{}'::jsonb,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `).catch((e) => { hubReady = null; throw e; });
  }
  return hubReady;
}

const POST_ID = /^\d{2}-\d{2}$/;
const PLATFORMS = ["facebook", "instagram", "linkedin"];

function cleanState(raw: unknown) {
  const o = (raw ?? {}) as Record<string, unknown>;
  const edits: Record<string, Record<string, unknown>> = {};
  for (const [id, v] of Object.entries((o.edits ?? {}) as Record<string, unknown>)) {
    if (!POST_ID.test(id) || typeof v !== "object" || v === null) continue;
    const e = v as Record<string, unknown>;
    const out: Record<string, unknown> = {};
    for (const k of ["h", "c", "q", "w", "s"]) if (typeof e[k] === "string") out[k] = clean(e[k], 2200);
    if (Array.isArray(e.i)) out.i = e.i.slice(0, 8).map((x) => clean(x, 200));
    if (typeof e.t === "string") out.t = str(e.t, 20);
    if (typeof e.who === "string") out.who = str(e.who, 10);
    if (typeof e.theme === "number" && e.theme >= 0 && e.theme <= 3) out.theme = Math.floor(e.theme);
    if (typeof e.a === "string" && ["e", "c", "b"].includes(e.a)) out.a = e.a;
    if (typeof e.layout === "number" && e.layout >= 1 && e.layout <= 4) out.layout = Math.floor(e.layout);
    if (Array.isArray(e.slides)) out.slides = e.slides.slice(0, 5).map((x) => clean(x, 600));
    if (typeof e.tags === "string") out.tags = clean(e.tags, 300);
    edits[id] = out;
  }
  const sched: Record<string, Record<string, unknown>> = {};
  for (const [id, v] of Object.entries((o.sched ?? {}) as Record<string, unknown>)) {
    if (!POST_ID.test(id) || typeof v !== "object" || v === null) continue;
    const e = v as Record<string, unknown>;
    const date = str(e.date, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) continue;
    const time = /^\d{2}:\d{2}$/.test(str(e.time, 5)) ? str(e.time, 5) : "08:30";
    const platforms = (Array.isArray(e.platforms) ? e.platforms : []).filter((p) => PLATFORMS.includes(String(p))).map(String);
    sched[id] = {
      date, time,
      platforms: platforms.length ? platforms : PLATFORMS,
      status: e.status === "scheduled" ? "scheduled" : "planned",
      img: str(e.img, 400),
      imgs: (Array.isArray(e.imgs) ? e.imgs : []).slice(0, 6).map((x) => str(x, 400)).filter((x) => x.startsWith("/api/")),
      story: str(e.story, 400).startsWith("/api/") ? str(e.story, 400) : "",
      at: str(e.at, 40),
    };
  }
  const photos: Record<string, string> = {};
  for (const [id, v] of Object.entries((o.photos ?? {}) as Record<string, unknown>)) {
    if (POST_ID.test(id) && typeof v === "string" && v.startsWith("/api/")) photos[id] = str(v, 400);
  }
  return { edits, sched, photos };
}

function cleanBank(raw: unknown) {
  const arr = Array.isArray(raw) ? raw : [];
  return arr.slice(0, 600).map((x) => {
    const o = (x ?? {}) as Record<string, unknown>;
    return {
      id: str(o.id, 40) || Math.random().toString(36).slice(2, 10),
      url: str(o.url, 400),
      who: ["jill", "jane", "both", "place", "object", "other"].includes(str(o.who, 10)) ? str(o.who, 10) : "other",
      month: Number(o.month) >= 1 && Number(o.month) <= 12 ? Number(o.month) : 0,
      note: str(o.note, 200),
      section: ["jj", "employers", "employees", "documents"].includes(str(o.section, 12)) ? str(o.section, 12) : "jj",
      src: ["shoot", "tcs", "stock", "client"].includes(str(o.src, 10)) ? str(o.src, 10) : "shoot",
    };
  }).filter((x) => x.url.startsWith("/api/"));
}

router.get("/trp-suite/hub", async (_req: Request, res: Response) => {
  try {
    await ensureHub();
    const r = await db.execute(sql`SELECT id, data FROM trp_hub WHERE id IN ('state', 'bank')`);
    const rows = r.rows as { id: string; data: unknown }[];
    const state = rows.find((x) => x.id === "state")?.data;
    const bank = rows.find((x) => x.id === "bank")?.data;
    res.json({ state: cleanState(state), bank: cleanBank(Array.isArray(bank) ? bank : (bank as { items?: unknown } | undefined)?.items) });
  } catch (e) {
    res.status(500).json({ error: e instanceof Error ? e.message : "Could not load" });
  }
});

router.post("/trp-suite/hub", async (req: Request, res: Response) => {
  try {
    await ensureHub();
    const b = (req.body ?? {}) as { state?: unknown; bank?: unknown };
    if (b.state !== undefined) {
      const st = cleanState(b.state);
      await db.execute(sql`
        INSERT INTO trp_hub (id, data, updated_at) VALUES ('state', ${JSON.stringify(st)}::jsonb, NOW())
        ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = NOW()
      `);
    }
    if (b.bank !== undefined) {
      const bk = cleanBank(b.bank);
      await db.execute(sql`
        INSERT INTO trp_hub (id, data, updated_at) VALUES ('bank', ${JSON.stringify({ items: bk })}::jsonb, NOW())
        ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = NOW()
      `);
    }
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: e instanceof Error ? e.message : "Could not save" });
  }
});

export default router;
