import { Router, type IRouter, type Request, type Response } from "express";
import { sql } from "drizzle-orm";
import { db } from "@workspace/db";
import multer from "multer";
import nodemailer from "nodemailer";
import { saveSampleFile } from "../lib/freeSampleWorker";

// TAILORED RECRUITMENT PARTNERS questions at /tailoredform. One saved set of answers and photos, emailed to NOTIFY_EMAIL.
const router: IRouter = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 12 * 1024 * 1024, files: 1 } });
const IMAGE_MIMES = ["image/jpeg", "image/png", "image/webp"];
const MAX_PHOTOS = 12;

let ready: Promise<unknown> | null = null;
function ensureTable(): Promise<unknown> {
  if (!ready) {
    ready = db.execute(sql`
      CREATE TABLE IF NOT EXISTS trp_answers (
        id TEXT PRIMARY KEY,
        answers JSONB NOT NULL DEFAULT '[]'::jsonb,
        photos JSONB NOT NULL DEFAULT '[]'::jsonb,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `).catch((e) => { ready = null; throw e; });
  }
  return ready;
}

function getTransporter() {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) return null;
  return nodemailer.createTransport({ host: SMTP_HOST, port: SMTP_PORT ? parseInt(SMTP_PORT, 10) : 587, secure: false, auth: { user: SMTP_USER, pass: SMTP_PASS } });
}

router.post("/trp/photo", upload.single("image"), async (req: Request, res: Response) => {
  try {
    const file = req.file;
    if (!file) { res.status(400).json({ error: "Please choose a photo" }); return; }
    if (!IMAGE_MIMES.includes(file.mimetype)) { res.status(400).json({ error: "Please use a JPG, PNG or WebP photo" }); return; }
    const key = await saveSampleFile(file.buffer, file.mimetype, "trp");
    res.json({ url: `/api/free-samples/media/${key}` });
  } catch (e) {
    res.status(500).json({ error: e instanceof Error ? e.message : "Upload failed" });
  }
});

router.post("/trp", async (req: Request, res: Response) => {
  try {
    await ensureTable();
    const b = (req.body ?? {}) as { answers?: unknown; photos?: unknown };
    const items = (Array.isArray(b.answers) ? b.answers : []).slice(0, 80).map((x) => {
      const o = (x ?? {}) as Record<string, unknown>;
      return { question: String(o.question ?? "").slice(0, 400), answer: String(o.answer ?? "").slice(0, 5000) };
    });
    const photos = (Array.isArray(b.photos) ? b.photos : []).map(String).filter((u) => u.startsWith("/api/free-samples/media/free-samples/")).slice(0, MAX_PHOTOS);
    if (!items.some((i) => i.answer.trim()) && photos.length === 0) { res.status(400).json({ error: "Please answer at least one question" }); return; }
    await db.execute(sql`
      INSERT INTO trp_answers (id, answers, photos, updated_at)
      VALUES ('main', ${JSON.stringify(items)}::jsonb, ${JSON.stringify(photos)}::jsonb, NOW())
      ON CONFLICT (id) DO UPDATE SET answers = EXCLUDED.answers, photos = EXCLUDED.photos, updated_at = NOW()
    `);
    const to = Array.from(new Set([process.env.NOTIFY_EMAIL, "vanessa@thecybersuite.com"].filter((x): x is string => !!x)));
    const transporter = getTransporter();
    if (transporter) {
      const body = items.filter((i) => i.answer.trim()).map((i) => `${i.question}\n${i.answer.trim()}`).join("\n\n");
      const base = process.env.PUBLIC_BASE_URL || "";
      const links = photos.map((p) => `${base}${p}`).join("\n");
      void transporter.sendMail({
        from: process.env.EMAIL_FROM || process.env.SMTP_USER,
        to,
        subject: "Tailored Recruitment Partners: answers received",
        text: `New answers from Tailored Recruitment Partners.\n\n${body}\n\nPhotos added: ${photos.length}\n${links}\n\nThe CyberSuite`,
      }).catch(() => undefined);
    }
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: e instanceof Error ? e.message : "Could not save" });
  }
});

router.get("/trp", async (_req: Request, res: Response) => {
  try {
    await ensureTable();
    const r = await db.execute(sql`SELECT answers, photos, updated_at FROM trp_answers WHERE id = 'main'`);
    const x = r.rows[0] as { answers: unknown; photos: unknown; updated_at: string } | undefined;
    res.json({ answers: x?.answers ?? [], photos: x?.photos ?? [], updatedAt: x?.updated_at ?? null });
  } catch (e) {
    res.status(500).json({ error: e instanceof Error ? e.message : "Could not load" });
  }
});

export default router;
