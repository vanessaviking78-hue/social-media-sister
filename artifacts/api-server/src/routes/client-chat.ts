import { Router, type IRouter, type Request, type Response, type NextFunction } from "express";
import { db } from "@workspace/db";
import { clientPresetsTable } from "@workspace/db/schema";
import { eq, sql } from "drizzle-orm";
import { notifySubmission } from "../lib/notify";
import { notifyAdmin, notifyClientByToken } from "../lib/push";
import { logger } from "../lib/logger";

// Client chat: clients message you from their portal (a question or a request), every message saves
// against their clinic, and you read and reply from /client-chat. Requests carry a status
// (new, in progress, done) so nothing gets lost.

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

const rowsOf = (r: unknown): any[] => ((r as any)?.rows ?? r ?? []) as any[];

const KINDS = ["Question", "Post request", "Photo or video", "Offer or event", "Change my details", "Something else"];
const STATUSES = ["new", "in_progress", "done"];

let ready: Promise<void> | null = null;
function ensureTables(): Promise<void> {
  if (ready) return ready;
  const p: Promise<void> = (async () => {
    await db.execute(sql`CREATE TABLE IF NOT EXISTS client_chat_messages (
      id SERIAL PRIMARY KEY,
      preset_id INTEGER NOT NULL,
      client_name TEXT NOT NULL DEFAULT '',
      sender TEXT NOT NULL DEFAULT 'client',
      kind TEXT NOT NULL DEFAULT 'Question',
      body TEXT NOT NULL DEFAULT '',
      attachment_url TEXT,
      status TEXT NOT NULL DEFAULT 'new',
      read_by_admin BOOLEAN NOT NULL DEFAULT false,
      read_by_client BOOLEAN NOT NULL DEFAULT false,
      sender_name TEXT NOT NULL DEFAULT '',
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )`);
    await db.execute(sql`CREATE INDEX IF NOT EXISTS client_chat_preset_idx ON client_chat_messages (preset_id, created_at)`);
  })();
  ready = p;
  p.catch(() => { ready = null; });
  return p;
}

async function presetByToken(token: string) {
  const [preset] = await db.select().from(clientPresetsTable).where(eq(clientPresetsTable.clientPortalToken, token));
  return preset ?? null;
}

const SELECT_COLS = sql`id, preset_id AS "presetId", client_name AS "clientName", sender, kind, body,
  attachment_url AS "attachmentUrl", status, sender_name AS "senderName", created_at AS "createdAt"`;

// Public (portal token): the conversation for this clinic. Opening it marks Vanessa's replies as read.
router.get("/portal/:token/chat", async (req: Request, res: Response) => {
  try {
    await ensureTables();
    const preset = await presetByToken(String(req.params.token));
    if (!preset) { res.status(404).json({ error: "not_found" }); return; }
    const messages = rowsOf(await db.execute(sql`
      SELECT ${SELECT_COLS} FROM client_chat_messages WHERE preset_id = ${preset.id} ORDER BY created_at ASC LIMIT 500`));
    const unread = rowsOf(await db.execute(sql`
      SELECT COUNT(*)::int AS n FROM client_chat_messages WHERE preset_id = ${preset.id} AND sender = 'admin' AND read_by_client = false`))[0]?.n ?? 0;
    res.set("Cache-Control", "no-store");
    res.json({ messages, unread, kinds: KINDS });
  } catch (err: any) {
    res.status(500).json({ error: err.message || "Failed to load the chat" });
  }
});

// Public: clinic marks the conversation as seen (called when the chat tab is open).
router.post("/portal/:token/chat/seen", async (req: Request, res: Response) => {
  try {
    await ensureTables();
    const preset = await presetByToken(String(req.params.token));
    if (!preset) { res.status(404).json({ error: "not_found" }); return; }
    await db.execute(sql`UPDATE client_chat_messages SET read_by_client = true WHERE preset_id = ${preset.id} AND sender = 'admin' AND read_by_client = false`);
    res.json({ ok: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message || "Failed" });
  }
});

// Public: a clinic sends a message. It saves straight into the system and pings Vanessa.
router.post("/portal/:token/chat", async (req: Request, res: Response) => {
  try {
    await ensureTables();
    const preset = await presetByToken(String(req.params.token));
    if (!preset) { res.status(404).json({ error: "not_found" }); return; }
    const { body, kind, attachmentUrl, senderName } = req.body as { body?: string; kind?: string; attachmentUrl?: string; senderName?: string };
    const text = (body || "").trim();
    if (!text && !attachmentUrl) { res.status(400).json({ error: "Type a message before sending." }); return; }
    const k = KINDS.includes(kind || "") ? (kind as string) : "Question";
    const name = (senderName || "").trim().slice(0, 200);
    const rows = rowsOf(await db.execute(sql`
      INSERT INTO client_chat_messages (preset_id, client_name, sender, kind, body, attachment_url, status, read_by_admin, read_by_client, sender_name)
      VALUES (${preset.id}, ${preset.name}, 'client', ${k}, ${text.slice(0, 4000)}, ${attachmentUrl || null}, 'new', false, true, ${name})
      RETURNING ${SELECT_COLS}`));
    void notifySubmission({ clientName: preset.name, kind: `chat message (${k.toLowerCase()})`, submitterName: name, story: text }).catch(() => undefined);
    void notifyAdmin({ title: `${preset.name}: ${k}`, body: text.slice(0, 140) || "Sent a photo", url: "/client-chat" })
      .catch((err) => logger.warn({ err }, "Admin push for client chat failed"));
    res.json({ ok: true, message: rows[0] ?? null });
  } catch (err: any) {
    res.status(500).json({ error: err.message || "Failed to send the message" });
  }
});

// Admin: how many client messages are waiting (drives the hub badge).
router.get("/client-chat/unseen-count", requireAuth, async (_req: Request, res: Response) => {
  try {
    await ensureTables();
    const n = rowsOf(await db.execute(sql`
      SELECT COUNT(*)::int AS n FROM client_chat_messages WHERE sender = 'client' AND read_by_admin = false`))[0]?.n ?? 0;
    res.set("Cache-Control", "no-store");
    res.json({ count: n });
  } catch (err: any) {
    res.status(500).json({ error: err.message || "Failed to count messages" });
  }
});

// Admin: one row per clinic that has chatted, newest first, with unread and open request counts.
router.get("/client-chat/threads", requireAuth, async (_req: Request, res: Response) => {
  try {
    await ensureTables();
    const threads = rowsOf(await db.execute(sql`
      SELECT m.preset_id AS "presetId", MAX(m.client_name) AS "clientName", MAX(m.created_at) AS "lastAt",
        COUNT(*) FILTER (WHERE m.sender = 'client' AND m.read_by_admin = false)::int AS unread,
        COUNT(*) FILTER (WHERE m.sender = 'client' AND m.status <> 'done')::int AS "openCount",
        (SELECT body FROM client_chat_messages l WHERE l.preset_id = m.preset_id ORDER BY l.created_at DESC LIMIT 1) AS "lastBody",
        (SELECT sender FROM client_chat_messages l WHERE l.preset_id = m.preset_id ORDER BY l.created_at DESC LIMIT 1) AS "lastSender"
      FROM client_chat_messages m GROUP BY m.preset_id ORDER BY MAX(m.created_at) DESC`));
    res.set("Cache-Control", "no-store");
    res.json({ threads });
  } catch (err: any) {
    res.status(500).json({ error: err.message || "Failed to list chats" });
  }
});

// Admin: every open request across every clinic, oldest first (the to do list view).
router.get("/client-chat/requests", requireAuth, async (_req: Request, res: Response) => {
  try {
    await ensureTables();
    const items = rowsOf(await db.execute(sql`
      SELECT ${SELECT_COLS} FROM client_chat_messages
      WHERE sender = 'client' AND status <> 'done' ORDER BY created_at ASC LIMIT 300`));
    res.set("Cache-Control", "no-store");
    res.json({ items });
  } catch (err: any) {
    res.status(500).json({ error: err.message || "Failed to list requests" });
  }
});

// Admin: open a clinic's conversation. Marks their messages read.
router.get("/client-chat/:presetId", requireAuth, async (req: Request, res: Response) => {
  try {
    await ensureTables();
    const presetId = Number(req.params.presetId);
    if (!Number.isFinite(presetId)) { res.status(400).json({ error: "Invalid clinic" }); return; }
    const messages = rowsOf(await db.execute(sql`
      SELECT ${SELECT_COLS} FROM client_chat_messages WHERE preset_id = ${presetId} ORDER BY created_at ASC LIMIT 500`));
    res.set("Cache-Control", "no-store");
    res.json({ messages });
    void db.execute(sql`UPDATE client_chat_messages SET read_by_admin = true WHERE preset_id = ${presetId} AND sender = 'client' AND read_by_admin = false`);
  } catch (err: any) {
    res.status(500).json({ error: err.message || "Failed to load the chat" });
  }
});

// Admin: reply to a clinic (works even if they have never messaged first).
router.post("/client-chat/:presetId", requireAuth, async (req: Request, res: Response) => {
  try {
    await ensureTables();
    const presetId = Number(req.params.presetId);
    const text = ((req.body as { body?: string }).body || "").trim();
    if (!Number.isFinite(presetId)) { res.status(400).json({ error: "Invalid clinic" }); return; }
    if (!text) { res.status(400).json({ error: "Type a reply first." }); return; }
    const [preset] = await db.select().from(clientPresetsTable).where(eq(clientPresetsTable.id, presetId));
    if (!preset) { res.status(404).json({ error: "Clinic not found" }); return; }
    const rows = rowsOf(await db.execute(sql`
      INSERT INTO client_chat_messages (preset_id, client_name, sender, kind, body, status, read_by_admin, read_by_client, sender_name)
      VALUES (${preset.id}, ${preset.name}, 'admin', 'Reply', ${text.slice(0, 4000)}, 'done', true, false, 'Vanessa')
      RETURNING ${SELECT_COLS}`));
    if (preset.clientPortalToken) {
      void notifyClientByToken(preset.clientPortalToken, { title: "A message from Vanessa", body: text.slice(0, 140), url: `/portal/${preset.clientPortalToken}` })
        .catch((err) => logger.warn({ err }, "Client push for chat reply failed"));
    }
    res.json({ ok: true, message: rows[0] ?? null });
  } catch (err: any) {
    res.status(500).json({ error: err.message || "Failed to send the reply" });
  }
});

// Admin: move a request between new, in progress and done.
router.patch("/client-chat/messages/:id", requireAuth, async (req: Request, res: Response) => {
  try {
    await ensureTables();
    const { status } = req.body as { status?: string };
    if (!status || !STATUSES.includes(status)) { res.status(400).json({ error: "status must be new, in_progress or done" }); return; }
    await db.execute(sql`UPDATE client_chat_messages SET status = ${status} WHERE id = ${Number(req.params.id)} AND sender = 'client'`);
    res.json({ ok: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message || "Failed to update" });
  }
});

export default router;
