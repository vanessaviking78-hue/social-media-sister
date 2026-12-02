import { Router, type IRouter } from "express";
import { sql } from "drizzle-orm";
import { db } from "@workspace/db";
import nodemailer from "nodemailer";

// WAR WITHIN A BREATH band info page (/ratm). One row per member submission,
// kept in Postgres and emailed to NOTIFY_EMAIL.
const router: IRouter = Router();

let ready: Promise<unknown> | null = null;
function ensureTable(): Promise<unknown> {
  if (!ready) {
    ready = db.execute(sql`
      CREATE TABLE IF NOT EXISTS ratm_answers (
        id SERIAL PRIMARY KEY,
        member TEXT NOT NULL,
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

type Item = { question: string; answer: string };

router.post("/ratmform", async (req, res) => {
  try {
    await ensureTable();
    const raw = (req.body ?? {}) as { member?: unknown; answers?: unknown };
    const member = String(raw.member ?? "").trim().slice(0, 60);
    if (!member) { res.status(400).json({ error: "Missing member name" }); return; }
    const list = Array.isArray(raw.answers) ? raw.answers : [];
    const items: Item[] = list.slice(0, 80).map((x) => {
      const o = (x ?? {}) as Record<string, unknown>;
      return {
        question: String(o.question ?? "").slice(0, 400),
        answer: String(o.answer ?? "").slice(0, 5000),
      };
    }).filter((i) => i.answer.trim());
    if (!items.length) { res.status(400).json({ error: "Please answer at least one question" }); return; }
    await db.execute(sql`INSERT INTO ratm_answers (member, answers) VALUES (${member}, ${JSON.stringify(items)}::jsonb)`);
    const to = process.env.NOTIFY_EMAIL;
    const transporter = getTransporter();
    if (to && transporter) {
      const body = items.map((i) => `${i.question}\n${i.answer.trim()}`).join("\n\n");
      void transporter.sendMail({
        from: process.env.EMAIL_FROM || process.env.SMTP_USER,
        to,
        subject: `War Within A Breath: ${member} has sent their answers`,
        text: `${member} has sent their answers on the War Within A Breath band info page.\n\n${body}\n\nThe CyberSuite`,
      }).catch(() => undefined);
    }
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: e instanceof Error ? e.message : "Could not save" });
  }
});

export default router;
