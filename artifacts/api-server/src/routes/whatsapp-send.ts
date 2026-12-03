import { Router, type IRouter, type Request, type Response, type NextFunction } from "express";
import { sql } from "drizzle-orm";
import { db } from "@workspace/db";
import { sendTemplate, whatsappConfigured } from "../lib/whatsapp";

// Automatic WhatsApp messages from TCS (admin only).
// Only clients ticked as opted in are ever messaged, and only with templates Meta has approved.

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

// The wording to paste into Meta when you create each template. {{1}} is the client's first name.
export const TEMPLATES = [
  { name: "posts_ready", category: "UTILITY", body: "Hi {{1}}, your posts are ready for you to look over and approve. Pop into your portal when you have a minute." },
  { name: "photos_ready", category: "UTILITY", body: "Hi {{1}}, your new photos are ready for you to review in your portal." },
  { name: "form_reminder", category: "UTILITY", body: "Hi {{1}}, I am just waiting on your form so I can carry on with your content. It takes two minutes." },
  { name: "invoice_reminder", category: "UTILITY", body: "Hi {{1}}, a gentle nudge that your invoice is due. Shout if anything is in the way and we will sort it." },
];

let ready: Promise<unknown> | null = null;
function ensureTables(): Promise<unknown> {
  if (!ready) {
    ready = db
      .execute(sql`
        CREATE TABLE IF NOT EXISTS client_whatsapp (
          id SERIAL PRIMARY KEY,
          client_name TEXT NOT NULL UNIQUE,
          phone TEXT NOT NULL DEFAULT '',
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `)
      .then(() => db.execute(sql`ALTER TABLE client_whatsapp ADD COLUMN IF NOT EXISTS first_name TEXT NOT NULL DEFAULT ''`))
      .then(() => db.execute(sql`ALTER TABLE client_whatsapp ADD COLUMN IF NOT EXISTS opt_in BOOLEAN NOT NULL DEFAULT FALSE`))
      .then(() => db.execute(sql`ALTER TABLE client_whatsapp ADD COLUMN IF NOT EXISTS opt_in_at TIMESTAMPTZ`))
      .then(() => db.execute(sql`
        CREATE TABLE IF NOT EXISTS whatsapp_send_log (
          id SERIAL PRIMARY KEY,
          client_name TEXT NOT NULL,
          template TEXT NOT NULL,
          ok BOOLEAN NOT NULL,
          detail TEXT NOT NULL DEFAULT '',
          sent_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `))
      .catch((e) => { ready = null; throw e; });
  }
  return ready;
}

router.get("/whatsapp/status", requireAuth, async (_req, res) => {
  try {
    await ensureTables();
    const r = await db.execute(sql`SELECT client_name, opt_in FROM client_whatsapp`);
    const rows = ((r as any)?.rows ?? []) as { client_name: string; opt_in: boolean }[];
    res.json({
      configured: whatsappConfigured(),
      templates: TEMPLATES,
      optIn: Object.fromEntries(rows.map((x) => [x.client_name.toLowerCase(), !!x.opt_in])),
    });
  } catch (e) {
    res.status(500).json({ error: e instanceof Error ? e.message : "Could not load WhatsApp status" });
  }
});

router.put("/whatsapp/opt-in/:name", requireAuth, async (req, res) => {
  try {
    await ensureTables();
    const name = String(req.params.name || "").trim();
    if (!name) { res.status(400).json({ error: "Client name needed" }); return; }
    const optIn = !!(req.body ?? {}).optIn;
    await db.execute(sql`
      INSERT INTO client_whatsapp (client_name, phone, opt_in, opt_in_at, updated_at)
      VALUES (${name}, '', ${optIn}, ${optIn ? sql`NOW()` : sql`NULL`}, NOW())
      ON CONFLICT (client_name) DO UPDATE SET opt_in = EXCLUDED.opt_in, opt_in_at = EXCLUDED.opt_in_at, updated_at = NOW()
    `);
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: e instanceof Error ? e.message : "Could not save" });
  }
});

// Send one approved template to a list of clients. Clients who have not opted in, or have no number, are skipped and reported.
router.post("/whatsapp/send", requireAuth, async (req, res) => {
  try {
    await ensureTables();
    if (!whatsappConfigured()) { res.status(400).json({ error: "WhatsApp is not connected yet." }); return; }
    const b = (req.body ?? {}) as { template?: unknown; clients?: unknown };
    const template = String(b.template ?? "");
    if (!TEMPLATES.some((t) => t.name === template)) { res.status(400).json({ error: "Unknown template." }); return; }
    const clients = Array.isArray(b.clients) ? (b.clients as unknown[]).map((c) => String(c)).slice(0, 200) : [];
    if (!clients.length) { res.status(400).json({ error: "Pick at least one client." }); return; }

    const results: { client: string; status: "sent" | "skipped" | "failed"; detail: string }[] = [];
    for (const name of clients) {
      const r = await db.execute(sql`SELECT phone, first_name, opt_in FROM client_whatsapp WHERE client_name = ${name}`);
      const row = (((r as any)?.rows ?? []) as { phone: string; first_name: string; opt_in: boolean }[])[0];
      if (!row || !row.phone) { results.push({ client: name, status: "skipped", detail: "No mobile number saved." }); continue; }
      if (!row.opt_in) { results.push({ client: name, status: "skipped", detail: "Has not opted in to WhatsApp." }); continue; }
      const sent = await sendTemplate(row.phone, template, [row.first_name?.trim() || "there"]);
      await db.execute(sql`INSERT INTO whatsapp_send_log (client_name, template, ok, detail) VALUES (${name}, ${template}, ${sent.ok}, ${sent.ok ? sent.messageId : sent.error})`);
      results.push({ client: name, status: sent.ok ? "sent" : "failed", detail: sent.ok ? "" : sent.error });
      await new Promise((ok) => setTimeout(ok, 120));
    }
    res.json({ results });
  } catch (e) {
    res.status(500).json({ error: e instanceof Error ? e.message : "Could not send" });
  }
});

export default router;
