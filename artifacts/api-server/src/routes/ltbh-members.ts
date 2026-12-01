import { Router, type IRouter } from "express";
import { sql } from "drizzle-orm";
import { db } from "@workspace/db";
import nodemailer from "nodemailer";

// LET THERE BE HOUSE BAND MEMBERS. Slot 0 is the shared band tab, slots 1 and up are one per member.
// Each tab is saved on its own in Postgres (table ltbh_members) and emailed to NOTIFY_EMAIL.
const router: IRouter = Router();

let ready: Promise<unknown> | null = null;
function ensureTable(): Promise<unknown> {
  if (!ready) {
    ready = db.execute(sql`
      CREATE TABLE IF NOT EXISTS ltbh_members (
        slot INTEGER PRIMARY KEY,
        member_name TEXT NOT NULL DEFAULT '',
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

router.post("/bandmembers", async (req, res) => {
  try {
    await ensureTable();
    const b = (req.body ?? {}) as { slot?: unknown; name?: unknown; answers?: unknown };
    const slot = Number(b.slot);
    if (!Number.isInteger(slot) || slot < 0 || slot > 20) { res.status(400).json({ error: "Unknown tab" }); return; }
    const name = String(b.name ?? "").trim().slice(0, 80);
    if (slot > 0 && !name) { res.status(400).json({ error: "Please type your name at the top first" }); return; }
    const list = Array.isArray(b.answers) ? b.answers : [];
    const items = list.slice(0, 60).map((x) => {
      const o = (x ?? {}) as Record<string, unknown>;
      return { question: String(o.question ?? "").slice(0, 400), answer: String(o.answer ?? "").slice(0, 5000) };
    });
    if (!items.some((i) => i.answer.trim())) { res.status(400).json({ error: "Please answer at least one question" }); return; }
    await db.execute(sql`
      INSERT INTO ltbh_members (slot, member_name, answers, updated_at)
      VALUES (${slot}, ${name}, ${JSON.stringify(items)}::jsonb, NOW())
      ON CONFLICT (slot) DO UPDATE SET member_name = EXCLUDED.member_name, answers = EXCLUDED.answers, updated_at = NOW()
    `);
    const to = process.env.NOTIFY_EMAIL;
    const transporter = getTransporter();
    if (to && transporter) {
      const who = slot === 0 ? "the band" : name;
      const body = items.filter((i) => i.answer.trim()).map((i) => `${i.question}\n${i.answer.trim()}`).join("\n\n");
      void transporter.sendMail({
        from: process.env.EMAIL_FROM || process.env.SMTP_USER,
        to,
        subject: `Let There Be House: answers from ${who}`,
        text: `New answers from ${who} on the Let There Be House band members page.\n\n${body}\n\nThe CyberSuite`,
      }).catch(() => undefined);
    }
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: e instanceof Error ? e.message : "Could not save" });
  }
});

export default router;
