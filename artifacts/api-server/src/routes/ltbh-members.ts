import { Router, type IRouter, type Request, type Response } from "express";
import { sql } from "drizzle-orm";
import { db } from "@workspace/db";
import multer from "multer";
import nodemailer from "nodemailer";
import { saveSampleFile } from "../lib/freeSampleWorker";

// LET THERE BE HOUSE PEOPLE. Everyone uses the one /bandmembers link. Each person's answers and photos are kept under their own name,
// so Jill lands on /ltbh_jill, the band on /ltbh_band, and so on. Stored in Postgres (table ltbh_people) and emailed to NOTIFY_EMAIL.
const router: IRouter = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 12 * 1024 * 1024, files: 1 } });
const IMAGE_MIMES = ["image/jpeg", "image/png", "image/webp"];

let ready: Promise<unknown> | null = null;
export function ensureTable(): Promise<unknown> {
  if (!ready) {
    ready = db.execute(sql`
      CREATE TABLE IF NOT EXISTS ltbh_people (
        slug TEXT PRIMARY KEY,
        display_name TEXT NOT NULL,
        role TEXT NOT NULL DEFAULT 'member',
        answers JSONB NOT NULL DEFAULT '[]'::jsonb,
        photos JSONB NOT NULL DEFAULT '[]'::jsonb,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `).then(() => db.execute(sql`ALTER TABLE ltbh_people ADD COLUMN IF NOT EXISTS seen_at TIMESTAMPTZ`))
      .catch((e) => { ready = null; throw e; });
  }
  return ready;
}

const slugOf = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 40);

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

router.post("/bandmembers/photo", upload.single("image"), async (req: Request, res: Response) => {
  try {
    const file = req.file;
    if (!file) { res.status(400).json({ error: "Please choose a photo" }); return; }
    if (!IMAGE_MIMES.includes(file.mimetype)) { res.status(400).json({ error: "Please use a JPG, PNG or WebP photo" }); return; }
    const key = await saveSampleFile(file.buffer, file.mimetype, "ltbh");
    res.json({ url: `/api/free-samples/media/${key}` });
  } catch (e) {
    res.status(500).json({ error: e instanceof Error ? e.message : "Upload failed" });
  }
});

router.post("/bandmembers", async (req: Request, res: Response) => {
  try {
    await ensureTable();
    const b = (req.body ?? {}) as { kind?: unknown; name?: unknown; answers?: unknown; photos?: unknown };
    const kind = b.kind === "band" || b.kind === "manager" ? b.kind : "member";
    const name = kind === "band" ? "The band" : String(b.name ?? "").trim().slice(0, 80);
    const slug = kind === "band" ? "band" : slugOf(name);
    if (!slug) { res.status(400).json({ error: "Please type your name at the top first" }); return; }
    const list = Array.isArray(b.answers) ? b.answers : [];
    const items = list.slice(0, 60).map((x) => {
      const o = (x ?? {}) as Record<string, unknown>;
      return { question: String(o.question ?? "").slice(0, 400), answer: String(o.answer ?? "").slice(0, 5000) };
    });
    const photos = (Array.isArray(b.photos) ? b.photos : []).map(String).filter((u) => u.startsWith("/api/free-samples/media/free-samples/")).slice(0, 3);
    if (!items.some((i) => i.answer.trim()) && photos.length === 0) { res.status(400).json({ error: "Please answer at least one question" }); return; }
    await db.execute(sql`
      INSERT INTO ltbh_people (slug, display_name, role, answers, photos, updated_at)
      VALUES (${slug}, ${name}, ${kind}, ${JSON.stringify(items)}::jsonb, ${JSON.stringify(photos)}::jsonb, NOW())
      ON CONFLICT (slug) DO UPDATE SET display_name = EXCLUDED.display_name, role = EXCLUDED.role, answers = EXCLUDED.answers, photos = EXCLUDED.photos, updated_at = NOW()
    `);
    const to = process.env.NOTIFY_EMAIL;
    const transporter = getTransporter();
    if (to && transporter) {
      const body = items.filter((i) => i.answer.trim()).map((i) => `${i.question}\n${i.answer.trim()}`).join("\n\n");
      const base = process.env.PUBLIC_BASE_URL || "";
      void transporter.sendMail({
        from: process.env.EMAIL_FROM || process.env.SMTP_USER,
        to,
        subject: `Let There Be House: answers from ${name}`,
        text: `New answers from ${name}. Their page: ${base}/ltbh_${slug}\n\n${body}\n\nPhotos added: ${photos.length}\n\nThe CyberSuite`,
      }).catch(() => undefined);
    }
    res.json({ ok: true, slug });
  } catch (e) {
    res.status(500).json({ error: e instanceof Error ? e.message : "Could not save" });
  }
});

router.get("/bandmembers", async (_req: Request, res: Response) => {
  try {
    await ensureTable();
    const r = await db.execute(sql`SELECT slug, display_name, role, photos, updated_at, (seen_at IS NULL OR updated_at > seen_at) AS unseen FROM ltbh_people ORDER BY role DESC, display_name`);
    res.json({ people: (r.rows as { slug: string; display_name: string; role: string; photos: unknown; updated_at: string; unseen: boolean }[]).map((x) => ({ slug: x.slug, name: x.display_name, role: x.role, photo: Array.isArray(x.photos) ? String(x.photos[0] ?? "") : "", updatedAt: x.updated_at, unseen: !!x.unseen })) });
  } catch (e) {
    res.status(500).json({ error: e instanceof Error ? e.message : "Could not load" });
  }
});

router.post("/bandmembers/:slug/seen", async (req: Request, res: Response) => {
  try {
    await ensureTable();
    const slug = slugOf(String(req.params.slug ?? ""));
    await db.execute(sql`UPDATE ltbh_people SET seen_at = NOW() WHERE slug = ${slug}`);
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: e instanceof Error ? e.message : "Could not update" });
  }
});

router.get("/bandmembers/:slug", async (req: Request, res: Response) => {
  try {
    await ensureTable();
    const slug = slugOf(String(req.params.slug ?? ""));
    const r = await db.execute(sql`SELECT slug, display_name, role, answers, photos, updated_at FROM ltbh_people WHERE slug = ${slug}`);
    const x = r.rows[0] as { slug: string; display_name: string; role: string; answers: unknown; photos: unknown; updated_at: string } | undefined;
    if (!x) { res.status(404).json({ error: "Nothing here yet" }); return; }
    res.json({ slug: x.slug, name: x.display_name, role: x.role, answers: x.answers, photos: x.photos, updatedAt: x.updated_at });
  } catch (e) {
    res.status(500).json({ error: e instanceof Error ? e.message : "Could not load" });
  }
});

export default router;
