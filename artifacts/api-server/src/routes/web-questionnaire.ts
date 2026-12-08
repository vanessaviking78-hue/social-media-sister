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

// Wording of the Getting to know you questions, so what is already on a client's profile reads properly in the email.
const KNOW_ME: [string, string][] = [
  ["who", "Clinician name and clinic town"], ["words", "Three words for their personality"], ["adore", "What patients adore about them"],
  ["colours", "Brand colours"], ["font", "Font vibe"], ["patient", "Their ideal patient"], ["worries", "What that patient worries about before booking"],
  ["treatments", "Signature treatments"], ["humour", "Their sense of humour"], ["never", "Off limits"], ["links", "Website and Instagram handle"],
  ["extra", "Anything else that makes them them"], ["facts", "5 facts about them"], ["favtreatments", "5 favourite treatments to do"], ["howstarted", "How they got into aesthetics"],
];

type KnownRow = { treatments_json?: string; other_text?: string; answers_json?: string };
async function known(name: string) {
  const out: { treatments: string[]; other: string; profile: Record<string, string> } = { treatments: [], other: "", profile: {} };
  try {
    const t = await db.execute(sql`SELECT treatments_json, other_text FROM client_treatments WHERE lower(client_name) = lower(${name}) LIMIT 1`);
    const r = t.rows[0] as KnownRow | undefined;
    if (r) { try { const a = JSON.parse(r.treatments_json ?? "[]"); if (Array.isArray(a)) out.treatments = a.map(String); } catch { /* none */ } out.other = r.other_text ?? ""; }
  } catch { /* table not made yet, so nothing on file */ }
  try {
    const p = await db.execute(sql`SELECT answers_json FROM client_profiles WHERE lower(client_name) = lower(${name}) LIMIT 1`);
    const r = p.rows[0] as KnownRow | undefined;
    if (r) { try { const o = JSON.parse(r.answers_json ?? "{}"); if (o && typeof o === "object") for (const [k, v] of Object.entries(o)) if (typeof v === "string" && k !== "reviewImages" && v.trim()) out.profile[k] = v; } catch { /* none */ } }
  } catch { /* table not made yet, so nothing on file */ }
  return out;
}

// Tells the form what is already on file for this clinic, so it does not ask twice. Only the treatment ticks and a yes or no on the profile go back.
router.get("/webquestionaire/known", async (req, res) => {
  try {
    const typed = String(req.query.name ?? "").trim().slice(0, 120);
    const matchedName = typed.length >= 3 ? await matchClient(typed).catch(() => null) : null;
    if (!matchedName) { res.json({ matched: false, treatments: [], other: "", hasProfile: false }); return; }
    const k = await known(matchedName);
    res.json({ matched: true, treatments: k.treatments, other: k.other, hasProfile: Object.keys(k.profile).length > 0 });
  } catch {
    res.json({ matched: false, treatments: [], other: "", hasProfile: false });
  }
});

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
    if (matchedName) {
      const k = await known(matchedName);
      KNOW_ME.forEach(([id, q]) => { if (k.profile[id]) items.push({ section: "Already on file: Getting to know you", question: q, answer: k.profile[id].slice(0, 8000) }); });
    }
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
