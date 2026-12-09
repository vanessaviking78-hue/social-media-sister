import { Router, type IRouter, type Request, type Response, type NextFunction } from "express";
import crypto from "node:crypto";
import { sql } from "drizzle-orm";
import { db } from "@workspace/db";
import { sendText, toWhatsappNumber, whatsappConfigured } from "../lib/whatsapp";
import { notifyAdmin } from "../lib/push";
import { logger } from "../lib/logger";

// Two way WhatsApp inside TCS (admin only, except the webhook Meta calls).
// Meta posts every client reply to /api/whatsapp/webhook. Replies are saved against the client matched by mobile number.
// I can answer with free text within 24 hours of their last message. After that Meta only allows approved templates.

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

let ready: Promise<unknown> | null = null;
function ensureTable(): Promise<unknown> {
  if (!ready) {
    ready = db
      .execute(sql`
        CREATE TABLE IF NOT EXISTS whatsapp_messages (
          id SERIAL PRIMARY KEY,
          phone TEXT NOT NULL,
          client_name TEXT NOT NULL DEFAULT '',
          direction TEXT NOT NULL,
          body TEXT NOT NULL DEFAULT '',
          wa_id TEXT,
          status TEXT NOT NULL DEFAULT '',
          read_by_admin BOOLEAN NOT NULL DEFAULT FALSE,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `)
      .then(() => db.execute(sql`CREATE UNIQUE INDEX IF NOT EXISTS whatsapp_messages_wa_id_idx ON whatsapp_messages (wa_id) WHERE wa_id IS NOT NULL`))
      .then(() => db.execute(sql`CREATE INDEX IF NOT EXISTS whatsapp_messages_phone_idx ON whatsapp_messages (phone, created_at)`))
      .then(() => db.execute(sql`
        CREATE TABLE IF NOT EXISTS client_whatsapp (
          id SERIAL PRIMARY KEY,
          client_name TEXT NOT NULL UNIQUE,
          phone TEXT NOT NULL DEFAULT '',
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `))
      .catch((e) => { ready = null; throw e; });
  }
  return ready;
}

// Which client owns this number. Compares the normalised form so 07123 and +44 7123 match.
async function clientForPhone(phone: string): Promise<string> {
  const r = rowsOf(await db.execute(sql`SELECT client_name, phone FROM client_whatsapp WHERE phone <> ''`));
  const hit = r.find((x) => toWhatsappNumber(x.phone) === phone);
  return hit ? String(hit.client_name) : "";
}

// Meta checks the callback URL once with this handshake.
router.get("/whatsapp/webhook", (req, res) => {
  const token = process.env.WHATSAPP_VERIFY_TOKEN || "";
  if (token && req.query["hub.mode"] === "subscribe" && req.query["hub.verify_token"] === token) {
    res.status(200).send(String(req.query["hub.challenge"] ?? ""));
    return;
  }
  res.sendStatus(403);
});

router.post("/whatsapp/webhook", async (req, res) => {
  // Every call from Meta is signed with the app secret. Anything unsigned is ignored.
  const secret = process.env.META_APP_SECRET || "";
  const raw = (req as any).rawBody as Buffer | undefined;
  const sig = String(req.headers["x-hub-signature-256"] || "");
  if (secret) {
    const want = "sha256=" + crypto.createHmac("sha256", secret).update(raw ?? Buffer.alloc(0)).digest("hex");
    const a = Buffer.from(sig);
    const b = Buffer.from(want);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) { res.sendStatus(401); return; }
  }
  res.sendStatus(200); // answer fast, Meta retries if it waits

  try {
    await ensureTable();
    const entries = (req.body?.entry ?? []) as any[];
    for (const entry of entries) {
      for (const change of entry.changes ?? []) {
        const v = change.value ?? {};
        for (const m of v.messages ?? []) {
          const phone = String(m.from || "");
          const body =
            m.type === "text" ? String(m.text?.body ?? "")
            : m.type === "button" ? String(m.button?.text ?? "")
            : m.type === "interactive" ? String(m.interactive?.button_reply?.title ?? m.interactive?.list_reply?.title ?? "")
            : `[${m.type || "message"}] Open WhatsApp to see this one.`;
          const client = await clientForPhone(phone);
          const ins = await db.execute(sql`
            INSERT INTO whatsapp_messages (phone, client_name, direction, body, wa_id, status)
            VALUES (${phone}, ${client}, 'in', ${body}, ${m.id ?? null}, 'received')
            ON CONFLICT DO NOTHING RETURNING id
          `);
          if (rowsOf(ins).length) {
            const who = client || (v.contacts?.[0]?.profile?.name as string) || phone;
            void notifyAdmin({ title: `WhatsApp from ${who}`, body: body.slice(0, 120), url: "/" }).catch(() => {});
          }
        }
        for (const st of v.statuses ?? []) {
          if (st.id && st.status) await db.execute(sql`UPDATE whatsapp_messages SET status = ${String(st.status)} WHERE wa_id = ${String(st.id)}`);
        }
      }
    }
  } catch (e) {
    logger.error({ err: e }, "whatsapp webhook failed");
  }
});

// One row per client who has ever messaged or been messaged, newest first.
router.get("/whatsapp/inbox", requireAuth, async (_req, res) => {
  try {
    await ensureTable();
    const r = rowsOf(await db.execute(sql`
      SELECT DISTINCT ON (phone) phone, client_name, body, direction, created_at,
        (SELECT COUNT(*) FROM whatsapp_messages u WHERE u.phone = m.phone AND u.direction = 'in' AND u.read_by_admin = FALSE) AS unread
      FROM whatsapp_messages m ORDER BY phone, created_at DESC
    `));
    r.sort((a, b) => +new Date(b.created_at) - +new Date(a.created_at));
    res.json({ configured: whatsappConfigured(), threads: r.map((x) => ({ phone: x.phone, clientName: x.client_name, lastBody: x.body, lastDirection: x.direction, lastAt: x.created_at, unread: Number(x.unread) })) });
  } catch (e) {
    res.status(500).json({ error: e instanceof Error ? e.message : "Could not load the inbox" });
  }
});

// A client's conversation by name. Marks their replies as read.
router.get("/whatsapp/thread/:name", requireAuth, async (req, res) => {
  try {
    await ensureTable();
    const name = String(req.params.name || "");
    const num = rowsOf(await db.execute(sql`SELECT phone FROM client_whatsapp WHERE LOWER(client_name) = LOWER(${name})`))[0]?.phone ?? "";
    const phone = toWhatsappNumber(num);
    if (phone.length < 11) { res.json({ phone: "", messages: [], windowOpen: false }); return; }
    await db.execute(sql`UPDATE whatsapp_messages SET read_by_admin = TRUE WHERE phone = ${phone} AND direction = 'in'`);
    const msgs = rowsOf(await db.execute(sql`SELECT id, direction, body, status, created_at FROM whatsapp_messages WHERE phone = ${phone} ORDER BY created_at ASC LIMIT 200`));
    const lastIn = [...msgs].reverse().find((m) => m.direction === "in");
    const windowOpen = !!lastIn && Date.now() - new Date(lastIn.created_at).getTime() < 24 * 3600 * 1000;
    res.json({ phone, windowOpen, messages: msgs.map((m) => ({ id: m.id, direction: m.direction, body: m.body, status: m.status, createdAt: m.created_at })) });
  } catch (e) {
    res.status(500).json({ error: e instanceof Error ? e.message : "Could not load the chat" });
  }
});

router.post("/whatsapp/reply", requireAuth, async (req, res) => {
  try {
    await ensureTable();
    const name = String(req.body?.client || "").trim();
    const text = String(req.body?.text || "").trim().slice(0, 4000);
    if (!name || !text) { res.status(400).json({ error: "Pick a client and type a message." }); return; }
    const num = rowsOf(await db.execute(sql`SELECT phone FROM client_whatsapp WHERE LOWER(client_name) = LOWER(${name})`))[0]?.phone ?? "";
    const phone = toWhatsappNumber(num);
    if (phone.length < 11) { res.status(400).json({ error: `${name} has no mobile number yet. Add it on the Chase page.` }); return; }
    const sent = await sendText(phone, text);
    if (!sent.ok) { res.status(502).json({ error: sent.error }); return; }
    await db.execute(sql`INSERT INTO whatsapp_messages (phone, client_name, direction, body, wa_id, status, read_by_admin) VALUES (${phone}, ${name}, 'out', ${text}, ${sent.messageId}, 'sent', TRUE) ON CONFLICT DO NOTHING`);
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: e instanceof Error ? e.message : "Could not send" });
  }
});

export default router;
