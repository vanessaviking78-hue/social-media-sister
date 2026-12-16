import express, { Router, type IRouter, type Request, type Response, type NextFunction } from "express";
import { randomUUID } from "crypto";
import { tmpdir } from "os";
import { join } from "path";
import { mkdir, writeFile, readFile, readdir, rm, stat } from "fs/promises";
import { objectStorageClient } from "../lib/objectStorage";
import { db } from "@workspace/db";
import { clientPresetsTable, scheduledPostsTable } from "@workspace/db/schema";
import { eq, sql } from "drizzle-orm";
import { openai } from "@workspace/integrations-openai-ai-server";
import { logger } from "../lib/logger";
import { britishise } from "../lib/british";
import { HOUSE_VOICE, DENTAL_RULES, clientVoice, isDental } from "../lib/houseRules";
import { notifyReelPlan } from "../lib/notify";

const router: IRouter = Router();

function requireAuth(req: Request, res: Response, next: NextFunction) {
  const appPassword = process.env.APP_PASSWORD;
  if (!appPassword) return next();
  const expected = appPassword.trim().toLowerCase();
  const provided = (req.headers["x-app-password"] as string | undefined)?.trim().toLowerCase();
  if (provided === expected) return next();
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith("Bearer ") && authHeader.slice(7).trim().toLowerCase() === expected) return next();
  res.status(401).json({ error: "Unauthorized" });
}

// Same slug scheme as the client bank and content preview links.
function safeClientSlug(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

async function findPreset(slug: string) {
  const presets = await db.select().from(clientPresetsTable);
  return presets.find((p) => safeClientSlug(p.name) === slug) ?? null;
}

export const PURPOSES = ["followers", "comments", "saves", "dms"] as const;
type Purpose = (typeof PURPOSES)[number];

const PURPOSE_LABELS: Record<Purpose, string> = {
  followers: "New followers",
  comments: "Comments",
  saves: "Saves",
  dms: "DMs",
};

// What each purpose changes about the hook, the script and the closing line.
const PURPOSE_BRIEF: Record<Purpose, string> = {
  followers:
    "PURPOSE: NEW FOLLOWERS. The hook promises something worth coming back for (a series, a part one, a point of view she will want more of) and speaks to someone who has never met me. The script shows quickly who I am and why she would want my next post, and the closing line gives her a reason to follow that is specific to this reel. People watching this are mostly strangers, so make it easy to follow without any background.",
  comments:
    "PURPOSE: COMMENTS. The hook takes a gentle stand, finishes a sentence for her to complete, or asks her to pick a side. The script sets up a question that is easy and fun to answer in a few words. The closing line asks for her answer in the comments.",
  saves:
    "PURPOSE: SAVES. The hook promises something she will want to keep and come back to (a short list, a checklist, a few simple steps). The script is built as clearly numbered points she can pause on. The closing line asks her to save it for later and says why she will want it.",
  dms:
    "PURPOSE: DMS. The hook is a 'someone you know needs to hear this' moment, so she thinks of a specific person straight away. The script is warm, relatable and easy to forward. The closing line asks her to send it to that person, and invites a private message from her.",
};

type Beat = { start: number; end: number; label: string; say: string; onScreen: string };
type Generated = {
  hook: string;
  hookAlternatives: string[];
  secondHook: string;
  beats: Beat[];
  caption: string;
  commentWord: string;
  hashtags: string[];
};

function isSocialMediaSister(name: string): boolean {
  return /social\s*media\s*sister|^sms$/i.test(name.trim());
}

function cleanText(s: unknown): string {
  return britishise(String(s ?? ""))
    .replace(/[—–]/g, ",")
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, "")
    .replace(/[ \t]+\n/g, "\n")
    .trim();
}

// Hashtags: exactly 5, lower case, no spaces. Area based for clients, aesthetic marketing tags for Social Media Sister.
function normaliseHashtags(raw: unknown, fallback: string[]): string[] {
  const list = Array.isArray(raw) ? raw : [];
  const tags = list
    .map((t) => "#" + String(t ?? "").toLowerCase().replace(/[^a-z0-9]/g, ""))
    .filter((t) => t.length > 1);
  const out: string[] = [];
  for (const t of [...tags, ...fallback]) {
    if (!out.includes(t)) out.push(t);
    if (out.length === 5) break;
  }
  return out;
}

const SMS_TAGS = ["#aestheticmarketing", "#aestheticclinicmarketing", "#aestheticnursemarketing", "#aestheticsocialmedia", "#clinicmarketingtips"];

function areaFallback(area: string): string[] {
  const a = area.toLowerCase().replace(/[^a-z0-9]/g, "");
  if (!a) return [];
  return [`#${a}`, `#${a}beauty`, `#${a}aesthetics`, `#${a}clinic`, `#${a}mums`];
}

async function generatePlan(opts: {
  presetName: string;
  purpose: Purpose;
  topic: string;
  lengthSecs: number;
  area: string;
  preset: typeof clientPresetsTable.$inferSelect | null;
}): Promise<Generated> {
  const { presetName, purpose, topic, lengthSecs, area, preset } = opts;
  const sms = isSocialMediaSister(presetName);
  const words = Math.round(lengthSecs * 2.5);

  const voiceBlock = sms
    ? "WHO IS SPEAKING: Vanessa, a social media manager for the aesthetics industry, first person. She is warm, blunt and funny, and talks to clinic owners and injectors. She is never a clinician and never talks about treating patients."
    : `WHO IS SPEAKING: the clinician who runs ${presetName}, in the clinic's first person voice ('I', 'my clinic', 'my patients' only in a general sense, never an invented story).`;

  const profile = preset
    ? [
        preset.targetAudience ? `Her audience: ${preset.targetAudience}` : "",
        preset.contentPillars ? `Her content pillars: ${preset.contentPillars}` : "",
        preset.brandNotes ? `Notes on her personality and brand: ${preset.brandNotes}` : "",
      ].filter(Boolean).join("\n")
    : "";

  const hashtagRule = sms
    ? `HASHTAGS: use exactly these 5: ${SMS_TAGS.join(" ")}`
    : `HASHTAGS: exactly 5, lower case, no spaces, all based on the clinic's area (${area || "the clinic's town"}) combined with beauty, aesthetics or mums themes. Never a default region that is not the clinic's own area.`;

  const system = `You write Instagram reel plans for a UK social media agency. ${HOUSE_VOICE}${clientVoice(presetName)}${isDental(presetName) ? `\n\n${DENTAL_RULES}` : ""}

${voiceBlock}
${profile ? `\n${profile}\n` : ""}
${PURPOSE_BRIEF[purpose]}

RULES (all of them apply)
- UK spelling. First person. No dashes of any kind (use commas or full stops). No emojis, emoticons or symbols.
- Never mention a website, a link in bio or a web address. Never mention Botox, anti-wrinkle, wrinkles, injectables, injections, jabs or any prescription only medicine, and never hint at one.
- No negative parallelism (never 'not X, but Y' or 'it is not about X, it is about Y'). No AI patter, never the words 'fluff', 'faff', 'here's the thing', 'game changer', 'unlock' or 'elevate'. No tea, cuppa, biscuit, coffee or Tuesday jokes.
- Never invent a client, a patient, a quote, a result or a number. Share observations, opinions and everyday moments only.
- Include at least one genuinely funny line, dry and warm, never silly.
- The hook must land inside 3 seconds when spoken (no more than 12 words) and must not be a rhetorical question.
- The spoken script is about ${words} words in total for a ${lengthSecs} second reel (about 2.5 words a second), split into short beats. Change the visual or on screen text every 2 to 3 seconds. The final beat loops back to the hook so a replay feels natural.
- Beat timings run from 0 to ${lengthSecs} seconds with no gaps. The first beat is the hook (0 to 3 seconds). The second beat is a second hook that gives her a reason to stay (roughly 3 to 6 seconds). The last beat is the closing line and call to action.
- The reply word is ONE word in capitals that relates to the topic, easy to type (for example the treatment name or the subject).
- The caption is written in the same voice, 3 to 5 short paragraphs, with the first line landing the hook. The final paragraph is ONE question that relates to the post, followed by a sentence starting 'Comment' and the reply word. The caption must not contain hashtags (they are added separately).
- ${hashtagRule}

Return ONLY JSON with this exact shape:
{"hook": string, "hookAlternatives": [string, string], "secondHook": string, "beats": [{"start": number, "end": number, "label": string, "say": string, "onScreen": string}], "commentWord": string, "caption": string, "hashtags": [string, string, string, string, string]}
"label" is one of: Hook, Second hook, Body, Closing line. "onScreen" is a short line of text to show on screen for that beat (under 8 words).`;

  const completion = await openai.chat.completions.create({
    model: "gpt-4o",
    response_format: { type: "json_object" },
    temperature: 0.9,
    max_tokens: 1800,
    messages: [
      { role: "system", content: system },
      { role: "user", content: `Topic for the reel: ${topic}\nLength: ${lengthSecs} seconds\nPurpose: ${PURPOSE_LABELS[purpose]}` },
    ],
  });

  const raw = completion.choices[0]?.message?.content ?? "";
  let parsed: any;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error("The plan came back in a shape I could not read. Please try again.");
  }

  const beatsIn: any[] = Array.isArray(parsed.beats) ? parsed.beats : [];
  const beats: Beat[] = beatsIn
    .map((b) => ({
      start: Math.max(0, Math.round(Number(b?.start) || 0)),
      end: Math.min(lengthSecs, Math.round(Number(b?.end) || 0)),
      label: cleanText(b?.label).slice(0, 30) || "Body",
      say: cleanText(b?.say),
      onScreen: cleanText(b?.onScreen).slice(0, 80),
    }))
    .filter((b) => b.say && b.end > b.start);
  if (beats.length < 3) throw new Error("The plan came back too short. Please try again.");

  const commentWord = cleanText(parsed.commentWord).toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 20) || "REEL";
  let caption = cleanText(parsed.caption);
  if (!new RegExp(`comment\\s+${commentWord}`, "i").test(caption)) caption = `${caption}\n\nComment ${commentWord} and I will send it over.`;

  const hashtags = sms ? SMS_TAGS : normaliseHashtags(parsed.hashtags, areaFallback(area));

  return {
    hook: cleanText(parsed.hook) || beats[0].say,
    hookAlternatives: (Array.isArray(parsed.hookAlternatives) ? parsed.hookAlternatives : []).map(cleanText).filter(Boolean).slice(0, 2),
    secondHook: cleanText(parsed.secondHook),
    beats,
    caption,
    commentWord,
    hashtags,
  };
}

// ---------- Public: the client's own link ----------

router.get("/reel-planner/client/:slug", async (req, res) => {
  try {
    const preset = await findPreset(String(req.params.slug));
    if (!preset) { res.status(404).json({ error: "This link has not been set up yet." }); return; }
    res.set("Cache-Control", "no-store");
    res.json({
      clientName: preset.name,
      logoUrl: preset.logoUrl || null,
      accentColor: preset.accentColor || "#ff208c",
      fontFamily: preset.fontFamily || null,
      hasArea: !!(preset.seoArea && preset.seoArea.trim()),
    });
  } catch (err) {
    logger.error({ err }, "reel-planner: load client failed");
    res.status(500).json({ error: "Could not load this page." });
  }
});

router.post("/reel-planner/client/:slug/generate", async (req: Request, res: Response) => {
  try {
    const preset = await findPreset(String(req.params.slug));
    if (!preset) { res.status(404).json({ error: "This link has not been set up yet." }); return; }
    const { purpose, topic, lengthSecs, area } = req.body as { purpose?: string; topic?: string; lengthSecs?: number; area?: string };
    if (!PURPOSES.includes(purpose as Purpose)) { res.status(400).json({ error: "Pick what the reel is for first." }); return; }
    const t = (topic || "").trim().slice(0, 300);
    if (!t) { res.status(400).json({ error: "Tell me what the reel is about." }); return; }
    const len = [15, 30, 45].includes(Number(lengthSecs)) ? Number(lengthSecs) : 30;
    const areaText = (preset.seoArea || area || "").trim().slice(0, 80);
    const plan = await generatePlan({ presetName: preset.name, purpose: purpose as Purpose, topic: t, lengthSecs: len, area: areaText, preset });
    res.json({ plan, purpose, topic: t, lengthSecs: len, area: areaText });
  } catch (err: unknown) {
    logger.error({ err }, "reel-planner: generate failed");
    res.status(500).json({ error: err instanceof Error ? err.message : "Could not write the plan. Please try again." });
  }
});


// ---------- Client video upload (public, scoped to a client link) ----------
// A phone sends the film in small pieces so a patchy signal cannot drop the whole thing. The pieces are
// joined, checked to be a real video, and saved to permanent storage. Nothing is edited on the client side.

const UP_DIR = join(tmpdir(), "reel-planner-uploads");
const ID_RE = /^[0-9a-f-]{36}$/;
const MAX_VIDEO = 100 * 1024 * 1024;
const MAX_PIECES = 40;
const RAW_URL_RE = /^\/api\/media\/reel-planner\/[0-9a-f-]{36}\.(mp4|mov|webm)$/;
let activeUploads = 0;

async function sweepUploads() {
  try {
    for (const n of await readdir(UP_DIR)) {
      const p = join(UP_DIR, n);
      const st = await stat(p).catch(() => null);
      if (st && Date.now() - st.mtimeMs > 2 * 3600 * 1000) await rm(p, { recursive: true, force: true }).catch(() => {});
    }
  } catch { /* nothing uploaded yet */ }
}

function videoKind(b: Buffer): "mp4" | "mov" | "webm" | null {
  if (b.length > 12 && b.subarray(4, 8).toString("latin1") === "ftyp") {
    return b.subarray(8, 12).toString("latin1").startsWith("qt") ? "mov" : "mp4";
  }
  if (b.length > 4 && b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3) return "webm";
  return null;
}

router.post("/reel-planner/client/:slug/upload/start", async (req: Request, res: Response) => {
  try {
    const preset = await findPreset(String(req.params.slug));
    if (!preset) { res.status(404).json({ error: "This link has not been set up yet." }); return; }
    if (activeUploads >= 8) { res.status(429).json({ error: "A lot of videos are arriving right now. Please try again in a few minutes." }); return; }
    void sweepUploads();
    const id = randomUUID();
    await mkdir(join(UP_DIR, id), { recursive: true });
    res.json({ id });
  } catch (err) {
    logger.error({ err }, "reel-planner: upload start failed");
    res.status(500).json({ error: "Could not start the upload. Please try again." });
  }
});

router.post(
  "/reel-planner/client/:slug/upload/:id/chunk/:n",
  express.raw({ type: () => true, limit: "8mb" }),
  async (req: Request, res: Response) => {
    try {
      const id = String(req.params.id);
      const n = Number(req.params.n);
      if (!ID_RE.test(id) || !Number.isInteger(n) || n < 0 || n >= MAX_PIECES) { res.status(400).json({ error: "Bad upload piece" }); return; }
      if (!(await findPreset(String(req.params.slug)))) { res.status(404).json({ error: "This link has not been set up yet." }); return; }
      if (!Buffer.isBuffer(req.body) || !req.body.length) { res.status(400).json({ error: "Empty upload piece" }); return; }
      const dir = join(UP_DIR, id);
      if (!(await stat(dir).catch(() => null))) { res.status(400).json({ error: "That upload has expired. Please pick the video again." }); return; }
      await writeFile(join(dir, `${String(n).padStart(4, "0")}.part`), req.body);
      res.json({ ok: true });
    } catch (err) {
      logger.error({ err }, "reel-planner: upload piece failed");
      res.status(500).json({ error: "Could not save that piece. Please try again." });
    }
  },
);

router.post("/reel-planner/client/:slug/upload/:id/finish", async (req: Request, res: Response) => {
  const id = String(req.params.id);
  const dir = join(UP_DIR, id);
  activeUploads++;
  try {
    const count = Number(req.body?.count);
    if (!ID_RE.test(id) || !Number.isInteger(count) || count < 1 || count > MAX_PIECES) { res.status(400).json({ error: "Bad upload" }); return; }
    if (!(await findPreset(String(req.params.slug)))) { res.status(404).json({ error: "This link has not been set up yet." }); return; }
    const parts: Buffer[] = [];
    let total = 0;
    for (let i = 0; i < count; i++) {
      const b = await readFile(join(dir, `${String(i).padStart(4, "0")}.part`)).catch(() => null);
      if (!b) { res.status(400).json({ error: `Piece ${i + 1} of ${count} did not arrive. Please try again.` }); return; }
      total += b.length;
      if (total > MAX_VIDEO) { res.status(413).json({ error: "That video is over 100MB. Try filming a slightly shorter one." }); return; }
      parts.push(b);
    }
    const buf = Buffer.concat(parts);
    const kind = videoKind(buf);
    if (!kind) { res.status(400).json({ error: "That does not look like a video. Please pick the film from your camera roll." }); return; }
    const bucketId = process.env.DEFAULT_OBJECT_STORAGE_BUCKET_ID;
    if (!bucketId) { res.status(500).json({ error: "Video storage is not set up yet. Please tell Vanessa." }); return; }
    const key = `reel-planner/${randomUUID()}.${kind}`;
    await objectStorageClient.bucket(bucketId).file(key).save(buf, {
      contentType: kind === "webm" ? "video/webm" : kind === "mov" ? "video/quicktime" : "video/mp4",
      metadata: { cacheControl: "public, max-age=31536000" },
    });
    res.json({ ok: true, url: `/api/media/${key}`, bytes: total });
  } catch (err) {
    logger.error({ err }, "reel-planner: upload finish failed");
    res.status(500).json({ error: "Could not save your video. Please try again." });
  } finally {
    activeUploads = Math.max(0, activeUploads - 1);
    await rm(dir, { recursive: true, force: true }).catch(() => {});
  }
});

router.post("/reel-planner/client/:slug/submit", async (req: Request, res: Response) => {
  try {
    const preset = await findPreset(String(req.params.slug));
    if (!preset) { res.status(404).json({ error: "This link has not been set up yet." }); return; }
    const b = req.body as {
      purpose?: string; topic?: string; lengthSecs?: number; area?: string; plan?: Generated; note?: string; submitterName?: string; rawVideoUrl?: string;
    };
    // Only a video this link's own upload made is accepted, never a web address typed in by someone.
    const rawVideoUrl = RAW_URL_RE.test(String(b.rawVideoUrl || "")) ? String(b.rawVideoUrl) : "";
    if (!PURPOSES.includes(b.purpose as Purpose) || !b.plan?.hook || !Array.isArray(b.plan.beats)) {
      res.status(400).json({ error: "Nothing to send yet." });
      return;
    }
    const plan = b.plan;
    const result = await db.execute(sql`
      INSERT INTO reel_plans (preset_id, client_name, purpose, topic, length_secs, area, hook, hook_alternatives, second_hook, beats, caption, comment_word, hashtags, client_note, submitter_name, raw_video_url)
      VALUES (${preset.id}, ${preset.name}, ${b.purpose}, ${(b.topic || "").slice(0, 300)}, ${Number(b.lengthSecs) || 30}, ${(b.area || "").slice(0, 80)},
        ${cleanText(plan.hook).slice(0, 300)}, ${JSON.stringify((plan.hookAlternatives || []).map(cleanText))}, ${cleanText(plan.secondHook).slice(0, 300)},
        ${JSON.stringify(plan.beats)}, ${String(plan.caption || "").slice(0, 4000)}, ${String(plan.commentWord || "").slice(0, 20)},
        ${JSON.stringify((plan.hashtags || []).slice(0, 5))}, ${(b.note || "").trim().slice(0, 1000)}, ${(b.submitterName || "").trim().slice(0, 200)}, ${rawVideoUrl})
      RETURNING id
    `);
    const id = (result as unknown as { rows?: { id: number }[] }).rows?.[0]?.id;
    void notifyReelPlan({
      id,
      clientName: preset.name,
      purposeLabel: PURPOSE_LABELS[b.purpose as Purpose],
      topic: b.topic || "",
      lengthSecs: Number(b.lengthSecs) || 30,
      hook: plan.hook,
      secondHook: plan.secondHook,
      beats: plan.beats,
      caption: plan.caption,
      hashtags: plan.hashtags || [],
      note: b.note || "",
      hasVideo: !!rawVideoUrl,
    });
    res.json({ ok: true });
  } catch (err) {
    logger.error({ err }, "reel-planner: submit failed");
    res.status(500).json({ error: "Could not send that to Vanessa. Please try again." });
  }
});

// ---------- Admin: Reel Review queue ----------

const COLS = sql`id, preset_id AS "presetId", client_name AS "clientName", purpose, topic, length_secs AS "lengthSecs", area, hook,
  hook_alternatives AS "hookAlternatives", second_hook AS "secondHook", beats, caption, comment_word AS "commentWord", hashtags,
  client_note AS "clientNote", submitter_name AS "submitterName", status, video_url AS "videoUrl", raw_video_url AS "rawVideoUrl", seen, created_at AS "createdAt", updated_at AS "updatedAt"`;

router.get("/reel-plans", requireAuth, async (_req, res) => {
  try {
    const result = await db.execute(sql`SELECT ${COLS} FROM reel_plans ORDER BY created_at DESC LIMIT 300`);
    res.set("Cache-Control", "no-store");
    res.json((result as { rows?: unknown[] }).rows ?? []);
  } catch (err: any) {
    res.status(500).json({ error: err.message || "Failed to load reel plans" });
  }
});

router.get("/reel-plans/unseen-count", requireAuth, async (_req, res) => {
  try {
    const result = await db.execute(sql`SELECT COUNT(*)::int AS count FROM reel_plans WHERE seen = FALSE`);
    res.set("Cache-Control", "no-store");
    res.json({ count: (result as unknown as { rows?: { count: number }[] }).rows?.[0]?.count ?? 0 });
  } catch (err: any) {
    res.status(500).json({ error: err.message || "Failed to count" });
  }
});

router.get("/reel-plans/:id", requireAuth, async (req, res) => {
  try {
    if (!Number.isFinite(Number(req.params.id))) { res.status(400).json({ error: "Invalid id" }); return; }
    const result = await db.execute(sql`SELECT ${COLS} FROM reel_plans WHERE id = ${Number(req.params.id)}`);
    const row = (result as { rows?: unknown[] }).rows?.[0];
    if (!row) { res.status(404).json({ error: "Plan not found" }); return; }
    res.set("Cache-Control", "no-store");
    res.json(row);
  } catch (err: any) {
    res.status(500).json({ error: err.message || "Failed to load" });
  }
});

router.patch("/reel-plans/:id", requireAuth, async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) { res.status(400).json({ error: "Invalid id" }); return; }
    const b = req.body as { hook?: string; secondHook?: string; beats?: Beat[]; caption?: string; hashtags?: string[]; videoUrl?: string; seen?: boolean };
    const sets = [sql`updated_at = NOW()`];
    const edited = b.hook !== undefined || b.secondHook !== undefined || b.beats !== undefined || b.caption !== undefined || b.hashtags !== undefined;
    if (b.hook !== undefined) sets.push(sql`hook = ${String(b.hook).slice(0, 300)}`);
    if (b.secondHook !== undefined) sets.push(sql`second_hook = ${String(b.secondHook).slice(0, 300)}`);
    if (b.beats !== undefined) sets.push(sql`beats = ${JSON.stringify(b.beats)}`);
    if (b.caption !== undefined) sets.push(sql`caption = ${String(b.caption).slice(0, 4000)}`);
    if (b.hashtags !== undefined) sets.push(sql`hashtags = ${JSON.stringify(b.hashtags.slice(0, 5))}`);
    if (b.videoUrl !== undefined) sets.push(sql`video_url = ${String(b.videoUrl).slice(0, 2000)}`);
    if (b.seen !== undefined) sets.push(sql`seen = ${!!b.seen}`);
    if (edited) sets.push(sql`status = CASE WHEN status = 'new' THEN 'tweaked' ELSE status END`);
    await db.execute(sql`UPDATE reel_plans SET ${sql.join(sets, sql`, `)} WHERE id = ${id}`);
    const result = await db.execute(sql`SELECT ${COLS} FROM reel_plans WHERE id = ${id}`);
    res.json((result as { rows?: unknown[] }).rows?.[0] ?? null);
  } catch (err: any) {
    res.status(500).json({ error: err.message || "Failed to save" });
  }
});

router.delete("/reel-plans/:id", requireAuth, async (req, res) => {
  try {
    await db.execute(sql`DELETE FROM reel_plans WHERE id = ${Number(req.params.id)}`);
    res.json({ ok: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message || "Failed to delete" });
  }
});

function captionWithTags(caption: string, hashtags: string[]): string {
  return `${caption.trim()}\n\n${hashtags.join(" ")}`;
}

// Send the tweaked plan to the Client Bank (a draft in the waiting room) or schedule it.
router.post("/reel-plans/:id/send", requireAuth, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { destination, scheduledAt } = req.body as { destination?: "bank" | "schedule"; scheduledAt?: string };
    const result = await db.execute(sql`SELECT ${COLS} FROM reel_plans WHERE id = ${id}`);
    const plan = (result as { rows?: any[] }).rows?.[0];
    if (!plan) { res.status(404).json({ error: "Plan not found" }); return; }
    const isSchedule = destination === "schedule";
    if (isSchedule && !scheduledAt) { res.status(400).json({ error: "Pick a date and time first." }); return; }
    if (isSchedule && !plan.videoUrl) { res.status(400).json({ error: "Add the finished video link first, a reel cannot post without its video. Or send it to the Client Bank." }); return; }

    const content = {
      caption: captionWithTags(plan.caption, plan.hashtags || []),
      title: plan.hook,
      videoUrl: plan.videoUrl || undefined,
      sourceTool: "reel-planner",
      question: plan.topic,
    };
    const [preset] = await db.select().from(clientPresetsTable).where(eq(clientPresetsTable.id, plan.presetId));
    const [post] = await db
      .insert(scheduledPostsTable)
      .values({
        presetId: plan.presetId,
        clientName: preset?.name || plan.clientName,
        postType: "reel",
        content,
        scheduledAt: isSchedule ? new Date(scheduledAt as string) : new Date(),
        status: isSchedule ? "pending" : "draft",
        notes: `Reel Planner: ${PURPOSE_LABELS[plan.purpose as Purpose] || plan.purpose}`,
      })
      .returning();
    await db.execute(sql`UPDATE reel_plans SET status = ${isSchedule ? "scheduled" : "banked"}, seen = TRUE, updated_at = NOW() WHERE id = ${id}`);
    res.json({ ok: true, postId: post.id });
  } catch (err: any) {
    logger.error({ err }, "reel-planner: send failed");
    res.status(500).json({ error: err.message || "Failed to send" });
  }
});

export default router;
