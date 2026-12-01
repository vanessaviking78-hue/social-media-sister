import { Router, type IRouter } from "express";
import { sql } from "drizzle-orm";
import { db } from "@workspace/db";
import nodemailer from "nodemailer";
import { ensureTable as ensurePeopleTable } from "./ltbh-members";

// LET THERE BE HOUSE DETAILS FORM. Answers are kept in Postgres and emailed to NOTIFY_EMAIL.
const router: IRouter = Router();

let ready: Promise<unknown> | null = null;
function ensureTable(): Promise<unknown> {
  if (!ready) {
    ready = db.execute(sql`
      CREATE TABLE IF NOT EXISTS ltbh_form (
        id SERIAL PRIMARY KEY,
        answers JSONB NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `).then(() => db.execute(sql`ALTER TABLE ltbh_form ADD COLUMN IF NOT EXISTS seen_at TIMESTAMPTZ`))
      .catch((e) => { ready = null; throw e; });
  }
  return ready;
}

function getTransporter() {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) return null;
  return nodemailer.createTransport({
    host: SMTP_HOST,
    port: SMTP_PORT ? parseInt(SMTP_PORT, 10) : 587,
    secure: false,
    auth: { user: SMTP_USER, pass: SMTP_PASS },
  });
}

type Item = { section: string; question: string; answer: string };

router.post("/ltbhform", async (req, res) => {
  try {
    await ensureTable();
    const raw = (req.body ?? {}) as { answers?: unknown };
    const list = Array.isArray(raw.answers) ? raw.answers : [];
    const items: Item[] = list.slice(0, 80).map((x) => {
      const o = (x ?? {}) as Record<string, unknown>;
      return {
        section: String(o.section ?? "").slice(0, 120),
        question: String(o.question ?? "").slice(0, 400),
        answer: String(o.answer ?? "").slice(0, 5000),
      };
    });
    if (!items.some((i) => i.answer.trim())) { res.status(400).json({ error: "Please answer at least one question" }); return; }
    await db.execute(sql`INSERT INTO ltbh_form (answers) VALUES (${JSON.stringify(items)}::jsonb)`);
    const to = process.env.NOTIFY_EMAIL;
    const transporter = getTransporter();
    if (to && transporter) {
      const body = items.filter((i) => i.answer.trim()).map((i) => `${i.question}\n${i.answer.trim()}`).join("\n\n");
      void transporter.sendMail({
        from: process.env.EMAIL_FROM || process.env.SMTP_USER,
        to,
        subject: "Let There Be House details form submitted",
        text: `New answers on the Let There Be House Details Form.\n\n${body}\n\nThe CyberSuite`,
      }).catch(() => undefined);
    }
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: e instanceof Error ? e.message : "Could not save" });
  }
});

// New responses waiting for her: people who have sent or changed answers since she last opened their page, plus form replies not yet opened.
router.get("/ltbh-unseen", async (_req, res) => {
  try {
    await ensureTable(); await ensurePeopleTable();
    const p = await db.execute(sql`SELECT COUNT(*)::int AS n FROM ltbh_people WHERE seen_at IS NULL OR updated_at > seen_at`);
    const f = await db.execute(sql`SELECT COUNT(*)::int AS n FROM ltbh_form WHERE seen_at IS NULL`);
    const people = Number((p.rows[0] as { n: number }).n), form = Number((f.rows[0] as { n: number }).n);
    res.json({ people, form, total: people + form });
  } catch (e) {
    res.status(500).json({ error: e instanceof Error ? e.message : "Could not load" });
  }
});

router.get("/ltbhform/responses", async (_req, res) => {
  try {
    await ensureTable();
    const r = await db.execute(sql`SELECT id, answers, created_at, (seen_at IS NULL) AS unseen FROM ltbh_form ORDER BY created_at DESC LIMIT 50`);
    res.json({ responses: (r.rows as { id: number; answers: Item[]; created_at: string; unseen: boolean }[]).map((x) => ({ id: x.id, answers: x.answers, createdAt: x.created_at, unseen: !!x.unseen })) });
  } catch (e) {
    res.status(500).json({ error: e instanceof Error ? e.message : "Could not load" });
  }
});

router.post("/ltbhform/seen", async (_req, res) => {
  try {
    await ensureTable();
    await db.execute(sql`UPDATE ltbh_form SET seen_at = NOW() WHERE seen_at IS NULL`);
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: e instanceof Error ? e.message : "Could not update" });
  }
});

export default router;
