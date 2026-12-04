import { Router, type Request, type Response, type NextFunction } from "express";
import crypto from "crypto";
import { db } from "@workspace/db";
import { dmAutomationsTable, dmInteractionsTable, clientPresetsTable } from "@workspace/db/schema";
import { eq, and, sql } from "drizzle-orm";

// TRP lead magnets: email signups from the landing pages, and the comment-a-word, get-a-DM automation.
const router = Router();

const SITE = (process.env.PUBLIC_SITE_URL ?? "https://www.thecybersuite.com").replace(/\/$/, "");
const GRAPH = "v22.0";
const VERIFY = process.env.META_WEBHOOK_VERIFY_TOKEN ?? "sms-cybersuite-webhook";
const SECRET = process.env.META_APP_SECRET ?? "";

// Reply word, name shown in the DM, and landing page. Add a line here as each new landing page goes live.
export const LIVE_MAGNETS: Record<string, { title: string; slug: string }> = {
  COST: { title: "the Bad Hire Cost Calculator", slug: "bad-hire-cost-calculator" },
  ADVERT: { title: "the Job Advert Glow Up", slug: "job-advert-glow-up" },
  QUESTIONS: { title: "15 Interview Questions That Get the Truth", slug: "15-interview-questions" },
};

export function dmText(title: string, slug: string, src = "dm"): string {
  return `Hi! Thanks for commenting, I see you'd like to know more about ${title}. Click this link and grab our free download: ${SITE}/${slug}?src=${src} If you need anything after that, drop us a message.`;
}

function requireAuth(req: Request, res: Response, next: NextFunction) {
  const pw = process.env.APP_PASSWORD;
  if (!pw) return next();
  const expected = pw.trim().toLowerCase();
  const given = (req.headers["x-app-password"] as string | undefined)?.trim().toLowerCase();
  const bearer = req.headers.authorization?.startsWith("Bearer ") ? req.headers.authorization.slice(7).trim().toLowerCase() : "";
  if (given === expected || bearer === expected) return next();
  res.status(401).json({ error: "Unauthorized" });
}

let ready: Promise<unknown> | null = null;
function ensureTable() {
  if (!ready) {
    ready = db.execute(sql`
      CREATE TABLE IF NOT EXISTS trp_magnet_signups (
        id SERIAL PRIMARY KEY,
        slug TEXT NOT NULL,
        email TEXT NOT NULL,
        name TEXT NOT NULL DEFAULT '',
        source TEXT NOT NULL DEFAULT '',
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `).catch((e) => { ready = null; throw e; });
  }
  return ready;
}

// Public: a landing page saves an email.
router.post("/trp-magnets/signup", async (req: Request, res: Response) => {
  try {
    const b = (req.body ?? {}) as { slug?: string; email?: string; name?: string; source?: string };
    const email = String(b.email ?? "").trim().toLowerCase().slice(0, 200);
    const slug = String(b.slug ?? "").trim().slice(0, 100);
    if (!/^\S+@\S+\.\S+$/.test(email) || !slug) { res.status(400).json({ error: "Please check the email address" }); return; }
    await ensureTable();
    await db.execute(sql`INSERT INTO trp_magnet_signups (slug, email, name, source) VALUES (${slug}, ${email}, ${String(b.name ?? "").trim().slice(0, 100)}, ${String(b.source ?? "").slice(0, 50)})`);
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: e instanceof Error ? e.message : "Could not save" });
  }
});

// Private: the list of signups, for Jill and Vanessa.
router.get("/trp-magnets/signups", requireAuth, async (_req: Request, res: Response) => {
  try {
    await ensureTable();
    const r = await db.execute(sql`SELECT id, slug, email, name, source, created_at FROM trp_magnet_signups ORDER BY created_at DESC LIMIT 1000`);
    res.json({ signups: r.rows });
  } catch (e) {
    res.status(500).json({ error: e instanceof Error ? e.message : "Could not load" });
  }
});

// Public: what the automatic message would say for a comment. Used by the demo and the video, nothing is sent.
router.get("/trp-magnets/simulate", (req: Request, res: Response) => {
  const word = String(req.query.word ?? "").trim().toUpperCase();
  const m = LIVE_MAGNETS[word];
  if (!m) { res.json({ matched: false }); return; }
  res.json({ matched: true, message: dmText(m.title, m.slug), link: `${SITE}/${m.slug}` });
});

// Private: set up the rules for one client preset (the comment words above) so they show in its DM automations list.
router.post("/trp-magnets/seed-rules", requireAuth, async (req: Request, res: Response) => {
  try {
    const presetId = Number((req.body ?? {}).presetId);
    if (!presetId) { res.status(400).json({ error: "presetId required" }); return; }
    const have = await db.select().from(dmAutomationsTable).where(eq(dmAutomationsTable.presetId, presetId));
    const added: string[] = [];
    for (const [word, m] of Object.entries(LIVE_MAGNETS)) {
      if (have.some((a) => a.keyword.toUpperCase() === word)) continue;
      await db.insert(dmAutomationsTable).values({ presetId, keyword: word, replyTemplate: dmText(m.title, m.slug), isActive: true, matchExact: false, caseSensitive: false });
      added.push(word);
    }
    res.json({ added });
  } catch (e) {
    res.status(500).json({ error: e instanceof Error ? e.message : "Could not set up" });
  }
});

// ---- Comment handling ----

const seen = new Set<string>();
function firstTime(id: string): boolean {
  if (seen.has(id)) return false;
  seen.add(id);
  if (seen.size > 5000) seen.delete(seen.values().next().value as string);
  return true;
}

const hasWord = (text: string, word: string) =>
  new RegExp(`(^|[^A-Za-z0-9])${word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^A-Za-z0-9]|$)`, "i").test(text);

async function privateReply(fromId: string, commentId: string, token: string, text: string, platform: "instagram" | "facebook") {
  const r = await fetch(`https://graph.facebook.com/${GRAPH}/${fromId}/messages`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ recipient: { comment_id: commentId }, message: { text }, ...(platform === "facebook" ? { messaging_type: "RESPONSE" } : {}) }),
  });
  if (!r.ok) throw new Error(`Meta private reply failed: ${r.status} ${await r.text()}`);
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Log = any;

async function handleComment(opts: { platform: "instagram" | "facebook"; accountId: string; commentId: string; text: string; commenterId: string; log: Log }) {
  const { platform, accountId, commentId, text, commenterId, log } = opts;
  if (!commentId || !text || commenterId === accountId || !firstTime(commentId)) return;
  const presets = await db.select().from(clientPresetsTable).where(
    platform === "instagram" ? eq(clientPresetsTable.metaInstagramAccountId, accountId) : eq(clientPresetsTable.metaFacebookPageId, accountId),
  );
  const preset = presets[0];
  if (!preset) return;

  // Rules set up in the DM automations list come first, then the built in lead magnet words.
  const rules = await db.select().from(dmAutomationsTable).where(and(eq(dmAutomationsTable.presetId, preset.id), eq(dmAutomationsTable.isActive, true)));
  let reply: string | null = null;
  let matchedWord = "";
  let automationId: number | null = null;
  for (const a of rules) {
    if (hasWord(text, a.keyword)) { reply = a.replyTemplate; matchedWord = a.keyword; automationId = a.id; break; }
  }
  if (!reply) {
    for (const [word, m] of Object.entries(LIVE_MAGNETS)) {
      if (hasWord(text, word)) { reply = dmText(m.title, m.slug); matchedWord = word; break; }
    }
  }
  if (!reply) return;

  let sent = false;
  let error: string | null = null;
  try {
    if (!preset.metaPageAccessToken) throw new Error("No page access token configured for this client");
    await privateReply(accountId, commentId, preset.metaPageAccessToken, reply, platform);
    sent = true;
  } catch (e) {
    error = e instanceof Error ? e.message : String(e);
    log.error({ err: e, platform }, "Comment DM failed");
  }
  await db.insert(dmInteractionsTable).values({
    automationId, presetId: preset.id, senderId: commenterId || "unknown", igAccountId: accountId,
    messageText: `[${platform} comment] ${text}`.slice(0, 1000), matchedKeyword: matchedWord, replySent: sent, replyText: sent ? reply : null, errorMessage: error,
  });
}

// Called from the Instagram webhook for each entry.
export async function handleInstagramChanges(entry: { id: string; changes?: any[] }, log: Log) {
  for (const ch of entry.changes ?? []) {
    if (ch?.field !== "comments") continue;
    const v = ch.value ?? {};
    try {
      await handleComment({ platform: "instagram", accountId: entry.id, commentId: String(v.id ?? ""), text: String(v.text ?? ""), commenterId: String(v.from?.id ?? ""), log });
    } catch (err) { log.error({ err }, "Instagram comment event failed"); }
  }
}

function signatureOk(req: Request): boolean {
  const raw = (req as any).rawBody as Buffer | undefined;
  const sig = req.headers["x-hub-signature-256"] as string | undefined;
  if (!raw || !SECRET || !sig) return true; // same behaviour as the Instagram webhook
  const expected = "sha256=" + crypto.createHmac("sha256", SECRET).update(raw).digest("hex");
  try { return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(sig)); } catch { return false; }
}

router.get("/webhooks/facebook", (req: Request, res: Response) => {
  if (req.query["hub.mode"] === "subscribe" && req.query["hub.verify_token"] === VERIFY) res.status(200).send(req.query["hub.challenge"]);
  else res.status(403).json({ error: "Forbidden" });
});

router.post("/webhooks/facebook", async (req: Request, res: Response) => {
  if (!signatureOk(req)) { res.status(403).json({ error: "Invalid signature" }); return; }
  res.status(200).json({ status: "ok" });
  const body = req.body as any;
  if (body?.object !== "page" || !Array.isArray(body.entry)) return;
  for (const entry of body.entry) {
    for (const ch of entry.changes ?? []) {
      const v = ch?.value ?? {};
      if (ch?.field !== "feed" || v.item !== "comment" || v.verb !== "add") continue;
      try {
        await handleComment({ platform: "facebook", accountId: String(entry.id), commentId: String(v.comment_id ?? ""), text: String(v.message ?? ""), commenterId: String(v.from?.id ?? ""), log: req.log });
      } catch (err) { req.log.error({ err }, "Facebook comment event failed"); }
    }
  }
});

export default router;
