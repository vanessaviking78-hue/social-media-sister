import { Router, type IRouter, type Request, type Response, type NextFunction } from "express";
import { sql } from "drizzle-orm";
import { db } from "@workspace/db";

// WhatsApp numbers for the Chase page (admin only, never shown to clients).
// One number per client, keyed by the client name, used to open a WhatsApp chat with the message already typed.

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
function ensureTable(): Promise<unknown> {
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
      .catch((e) => { ready = null; throw e; });
  }
  return ready;
}

router.get("/client-whatsapp", requireAuth, async (_req, res) => {
  try {
    await ensureTable();
    const r = await db.execute(sql`SELECT client_name, phone, first_name FROM client_whatsapp`);
    const rows = ((r as any)?.rows ?? []) as { client_name: string; phone: string; first_name: string }[];
    res.json({ numbers: rows.map((x) => ({ clientName: x.client_name, phone: x.phone, firstName: x.first_name })) });
  } catch (e) {
    res.status(500).json({ error: e instanceof Error ? e.message : "Could not load the numbers" });
  }
});

router.put("/client-whatsapp/:name", requireAuth, async (req, res) => {
  try {
    await ensureTable();
    const name = String(req.params.name || "").trim();
    if (!name) { res.status(400).json({ error: "Client name needed" }); return; }
    const b = (req.body ?? {}) as { phone?: unknown; firstName?: unknown };
    const phone = String(b.phone ?? "").trim().slice(0, 30);
    const firstName = String(b.firstName ?? "").trim().slice(0, 40);
    await db.execute(sql`
      INSERT INTO client_whatsapp (client_name, phone, first_name, updated_at) VALUES (${name}, ${phone}, ${firstName}, NOW())
      ON CONFLICT (client_name) DO UPDATE SET phone = EXCLUDED.phone, first_name = EXCLUDED.first_name, updated_at = NOW()
    `);
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: e instanceof Error ? e.message : "Could not save the number" });
  }
});

export default router;
