import { Router, type IRouter, type Request, type Response } from "express";
import { db } from "@workspace/db";
import { sql } from "drizzle-orm";
import nodemailer from "nodemailer";

// Public endpoint behind cybersuite.com/socialsjillclienttab: a business Jill has introduced asks Vanessa about the packages.
// Every enquiry is saved, then Vanessa gets an email straight away.

const router: IRouter = Router();

const NOTIFY_EMAIL = process.env.CLUB_NOTIFY_EMAIL || process.env.NOTIFY_EMAIL || "vanessaviking78@gmail.com";

let tableReady = false;
async function ensureTable() {
  if (tableReady) return;
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS sms_enquiries (
      id SERIAL PRIMARY KEY,
      source TEXT NOT NULL DEFAULT 'jill',
      name TEXT NOT NULL,
      business TEXT,
      email TEXT NOT NULL,
      phone TEXT,
      interest TEXT,
      message TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  tableReady = true;
}

async function emailVanessa(subject: string, lines: string[]): Promise<boolean> {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) return false;
  try {
    const t = nodemailer.createTransport({
      host: SMTP_HOST,
      port: SMTP_PORT ? parseInt(SMTP_PORT, 10) : 587,
      secure: false,
      auth: { user: SMTP_USER, pass: SMTP_PASS },
    });
    await t.sendMail({ from: process.env.EMAIL_FROM || SMTP_USER, to: NOTIFY_EMAIL, subject, text: lines.join("\n") });
    return true;
  } catch {
    return false;
  }
}

const hits = new Map<string, number[]>();
const clean = (v: unknown, max = 600) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const INTERESTS = new Set(["Train Your Team", "Growth", "Authority", "My own Cyber Suite", "Not sure yet"]);

router.post("/sms-enquiry", async (req: Request, res: Response) => {
  try {
    const ip = (req.headers["x-forwarded-for"] as string | undefined)?.split(",")[0]?.trim() || req.ip || "x";
    const recent = (hits.get(ip) ?? []).filter((t) => Date.now() - t < 3600_000);
    if (recent.length >= 8) {
      res.status(429).json({ error: "That is a lot of goes in one hour. Give it a little while and try again." });
      return;
    }
    hits.set(ip, [...recent, Date.now()]);

    const b = req.body as Record<string, unknown>;
    const name = clean(b.name, 120);
    const business = clean(b.business, 160);
    const email = clean(b.email, 160);
    const phone = clean(b.phone, 40);
    const message = clean(b.message, 1500);
    const interestRaw = clean(b.interest, 40);
    const interest = INTERESTS.has(interestRaw) ? interestRaw : "Not sure yet";
    const source = (clean(b.src, 30).replace(/[^A-Za-z0-9_\-]/g, "") || "jill").toLowerCase();

    if (!name || !business || !email || !/^\S+@\S+\.\S+$/.test(email)) {
      res.status(400).json({ error: "Please add your name, your business and a proper email address." });
      return;
    }

    await ensureTable();
    await db.execute(sql`
      INSERT INTO sms_enquiries (source, name, business, email, phone, interest, message)
      VALUES (${source}, ${name}, ${business}, ${email}, ${phone || null}, ${interest}, ${message || null})
    `);

    const emailed = await emailVanessa(`Enquiry via Jill: ${business} (${interest})`, [
      "A business Jill introduced has sent an enquiry through the social media strategy page.",
      "",
      `Name: ${name}`,
      `Business: ${business}`,
      `Email: ${email}`,
      `Phone: ${phone || "-"}`,
      `Interested in: ${interest}`,
      "",
      `Message: ${message || "-"}`,
    ]);
    req.log?.info({ business, email, emailed }, "SMS enquiry via Jill");
    res.json({ success: true });
  } catch (err) {
    req.log?.error({ err }, "sms enquiry failed");
    res.status(500).json({ error: "Something went wrong on my side. Please try again in a minute." });
  }
});

// Vanessa only: see every enquiry.
router.get("/sms-enquiry", async (req: Request, res: Response) => {
  const appPassword = process.env.APP_PASSWORD;
  if (appPassword && req.headers["x-app-password"] !== appPassword) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  try {
    await ensureTable();
    const rows = await db.execute(sql`SELECT * FROM sms_enquiries ORDER BY created_at DESC`);
    res.json({ entries: rows.rows });
  } catch (err) {
    req.log?.error({ err }, "sms enquiry list failed");
    res.status(500).json({ error: "Failed to fetch" });
  }
});

export default router;
