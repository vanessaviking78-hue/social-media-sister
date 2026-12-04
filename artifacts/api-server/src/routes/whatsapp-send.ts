import { Router, type IRouter, type Request, type Response, type NextFunction } from "express";
import { sql } from "drizzle-orm";
import { db } from "@workspace/db";
import { sendTemplate, whatsappConfigured, templatesConfigured, listRemoteTemplates, createRemoteTemplate } from "../lib/whatsapp";
import { TEMPLATES, variableCount, exampleRow } from "../lib/whatsapp-templates";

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

// Every template TCS knows about, with its live status from Meta.
router.get("/whatsapp/templates", requireAuth, async (_req, res) => {
  const remote = await listRemoteTemplates();
  const byName = new Map<string, { status: string; rejectedReason?: string; category: string }>();
  const extra: { name: string; status: string; category: string; body: string; rejectedReason?: string }[] = [];
  if (remote.ok) {
    for (const t of remote.templates) {
      if (t.language !== "en_GB") continue;
      byName.set(t.name, { status: t.status, rejectedReason: t.rejectedReason, category: t.category });
      if (!TEMPLATES.some((c) => c.name === t.name)) extra.push({ name: t.name, status: t.status, category: t.category, body: t.body, rejectedReason: t.rejectedReason });
    }
  }
  res.json({
    ready: templatesConfigured(),
    error: remote.ok ? "" : remote.error,
    templates: TEMPLATES.map((t) => ({ ...t, status: byName.get(t.name)?.status || "NOT_SUBMITTED", rejectedReason: byName.get(t.name)?.rejectedReason })),
    custom: extra,
  });
});

// Submit catalogue templates (by name) or one custom template to Meta for approval.
router.post("/whatsapp/templates/submit", requireAuth, async (req, res) => {
  const b = (req.body ?? {}) as { names?: unknown; custom?: { name?: unknown; category?: unknown; body?: unknown; example?: unknown } };
  const remote = await listRemoteTemplates();
  if (!remote.ok) { res.status(400).json({ error: remote.error }); return; }
  const have = new Set(remote.templates.filter((t) => t.language === "en_GB").map((t) => t.name));
  const results: { name: string; ok: boolean; detail: string }[] = [];

  const todo: { name: string; category: "UTILITY" | "MARKETING"; body: string; examples: string[] }[] = [];
  if (b.custom) {
    const name = String(b.custom.name ?? "").trim().toLowerCase().replace(/[^a-z0-9_]+/g, "_").replace(/^_+|_+$/g, "");
    const body = String(b.custom.body ?? "").trim();
    const category = b.custom.category === "MARKETING" ? "MARKETING" : "UTILITY";
    if (!name || !body) { res.status(400).json({ error: "A custom template needs a name and wording." }); return; }
    const n = variableCount(body);
    const ex = String(b.custom.example ?? "this week").trim() || "this week";
    todo.push({ name, category, body, examples: ["Sarah", ex].slice(0, n) });
  } else {
    const names = Array.isArray(b.names) ? (b.names as unknown[]).map(String) : [];
    for (const n of names) {
      const t = TEMPLATES.find((x) => x.name === n);
      if (t) todo.push({ name: t.name, category: t.category, body: t.body, examples: exampleRow(t) });
    }
  }
  for (const t of todo) {
    if (have.has(t.name)) { results.push({ name: t.name, ok: true, detail: "Already with Meta." }); continue; }
    const r = await createRemoteTemplate(t);
    results.push({ name: t.name, ok: r.ok, detail: r.ok ? r.status : r.error });
    await new Promise((ok) => setTimeout(ok, 400));
  }
  res.json({ results });
});

// Send one approved template to a list of clients. Clients who have not opted in, or have no number, are skipped and reported.
router.post("/whatsapp/send", requireAuth, async (req, res) => {
  try {
    await ensureTables();
    if (!whatsappConfigured()) { res.status(400).json({ error: "WhatsApp is not connected yet." }); return; }
    const b = (req.body ?? {}) as { template?: unknown; clients?: unknown; detail?: unknown };
    const template = String(b.template ?? "");
    const known = TEMPLATES.find((t) => t.name === template);
    let needed = known ? variableCount(known.body) : 0;
    if (!known) {
      const remote = await listRemoteTemplates();
      const found = remote.ok ? remote.templates.find((t) => t.name === template && t.language === "en_GB") : undefined;
      if (!found) { res.status(400).json({ error: "Unknown template." }); return; }
      needed = variableCount(found.body);
    }
    const detail = String(b.detail ?? "").trim();
    if (needed > 1 && !detail) { res.status(400).json({ error: "That template needs its detail line filled in." }); return; }
    const clients = Array.isArray(b.clients) ? (b.clients as unknown[]).map((c) => String(c)).slice(0, 200) : [];
    if (!clients.length) { res.status(400).json({ error: "Pick at least one client." }); return; }

    const results: { client: string; status: "sent" | "skipped" | "failed"; detail: string }[] = [];
    for (const name of clients) {
      const r = await db.execute(sql`SELECT phone, first_name, opt_in FROM client_whatsapp WHERE client_name = ${name}`);
      const row = (((r as any)?.rows ?? []) as { phone: string; first_name: string; opt_in: boolean }[])[0];
      if (!row || !row.phone) { results.push({ client: name, status: "skipped", detail: "No mobile number saved." }); continue; }
      if (!row.opt_in) { results.push({ client: name, status: "skipped", detail: "Has not opted in to WhatsApp." }); continue; }
      const params = [row.first_name?.trim() || "there", ...(needed > 1 ? [detail] : [])].slice(0, Math.max(needed, 1));
      const sent = await sendTemplate(row.phone, template, params);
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
