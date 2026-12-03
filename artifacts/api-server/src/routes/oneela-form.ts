import { Router, type IRouter } from "express";
import { sql } from "drizzle-orm";
import { db } from "@workspace/db";
import nodemailer from "nodemailer";

// ONEELA WELCOME QUESTIONS. Answers are kept in Postgres and emailed to NOTIFY_EMAIL.
const router: IRouter = Router();

let ready: Promise<unknown> | null = null;
function ensureTable(): Promise<unknown> {
  if (!ready) {
    ready = db.execute(sql`
      CREATE TABLE IF NOT EXISTS oneela_form (
        id SERIAL PRIMARY KEY,
        answers JSONB NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `).catch((e) => { ready = null; throw e; });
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

router.post("/oneelaform", async (req, res) => {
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
    await db.execute(sql`INSERT INTO oneela_form (answers) VALUES (${JSON.stringify(items)}::jsonb)`);
    const to = Array.from(new Set([process.env.NOTIFY_EMAIL, "vanessa@thecybersuite.com"].filter((x): x is string => !!x)));
    const transporter = getTransporter();
    if (transporter) {
      const body = items.filter((i) => i.answer.trim()).map((i) => `${i.question}\n${i.answer.trim()}`).join("\n\n");
      void transporter.sendMail({
        from: process.env.EMAIL_FROM || process.env.SMTP_USER,
        to,
        subject: "Oneela has sent her answers",
        text: `Oneela Ahmad has answered the Hello Oneela questions.\n\n${body}\n\nThe CyberSuite`,
      }).catch(() => undefined);
    }
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: e instanceof Error ? e.message : "Could not save" });
  }
});

export default router;
