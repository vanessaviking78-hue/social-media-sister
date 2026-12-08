import { Router, type IRouter } from "express";
import { sql } from "drizzle-orm";
import { db } from "@workspace/db";
import nodemailer from "nodemailer";
import { matchClient } from "./client-profiles";

// WEBSITE QUESTIONNAIRE at /webquestionaire. One link for each client having a website made: landing page, treatments page, contact page.
// Answers are kept in Postgres (a resend replaces the earlier answers for the same clinic) and the full set is emailed to NOTIFY_EMAIL.
const router: IRouter = Router();

let ready: Promise<unknown> | null = null;
function ensureTable(): Promise<unknown> {
  if (!ready) {
    ready = db.execute(sql`
      CREATE TABLE IF NOT EXISTS web_questionnaire (
        id SERIAL PRIMARY KEY,
        client_name TEXT NOT NULL UNIQUE,
        typed_name TEXT NOT NULL,
        matched BOOLEAN NOT NULL DEFAULT FALSE,
        answers JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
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

router.post("/webquestionaire", async (req, res) => {
  try {
    await ensureTable();
    const raw = (req.body ?? {}) as { businessName?: unknown; answers?: unknown };
    const typed = String(raw.businessName ?? "").trim().slice(0, 120);
    if (typed.length < 2) { res.status(400).json({ error: "Please tell me your clinic name first" }); return; }
    const list = Array.isArray(raw.answers) ? raw.answers : [];
    const items: Item[] = list.slice(0, 200).map((x) => {
      const o = (x ?? {}) as Record<string, unknown>;
      return {
        section: String(o.section ?? "").slice(0, 120),
        question: String(o.question ?? "").slice(0, 400),
        answer: String(o.answer ?? "").slice(0, 8000),
      };
    }).filter((i) => i.answer.trim());
    if (items.length < 3) { res.status(400).json({ error: "Please answer a few more questions first" }); return; }

    const matchedName = await matchClient(typed).catch(() => null);
    const key = matchedName ?? typed;
    await db.execute(sql`
      INSERT INTO web_questionnaire (client_name, typed_name, matched, answers, updated_at)
      VALUES (${key}, ${typed}, ${!!matchedName}, ${JSON.stringify(items)}::jsonb, NOW())
      ON CONFLICT (client_name) DO UPDATE
        SET typed_name = EXCLUDED.typed_name, matched = EXCLUDED.matched, answers = EXCLUDED.answers, updated_at = NOW()
    `);

    const to = process.env.NOTIFY_EMAIL;
    const transporter = getTransporter();
    if (to && transporter) {
      let last = "";
      const body = items.map((i) => {
        const head = i.section !== last ? `\n==== ${i.section.toUpperCase()} ====\n\n` : "";
        last = i.section;
        return `${head}${i.question}\n${i.answer.trim()}\n`;
      }).join("\n");
      void transporter.sendMail({
        from: process.env.EMAIL_FROM || process.env.SMTP_USER,
        to,
        subject: `Website questionnaire from ${key}`,
        text: `${key} has filled in the website questionnaire.${matchedName ? "" : " I could not match this name to a client, so it needs linking."}\n${body}\nThe CyberSuite`,
      }).catch(() => undefined);
    }
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: e instanceof Error ? e.message : "Could not save" });
  }
});

export default router;
