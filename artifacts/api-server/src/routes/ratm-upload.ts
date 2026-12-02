import { Router, type IRouter, type Request, type Response } from "express";
import { sql } from "drizzle-orm";
import { db } from "@workspace/db";
import multer from "multer";
import nodemailer from "nodemailer";
import { v4 as uuid } from "uuid";
import { objectStorageClient } from "../lib/objectStorage";

// WAR WITHIN A BREATH photo and video uploads (/ratm). Files go to object storage,
// a row per file goes to Postgres, and each upload is emailed to NOTIFY_EMAIL with a link.
const router: IRouter = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 150 * 1024 * 1024, files: 1 } });

let ready: Promise<unknown> | null = null;
function ensureTable(): Promise<unknown> {
  if (!ready) {
    ready = db.execute(sql`
      CREATE TABLE IF NOT EXISTS ratm_uploads (
        id SERIAL PRIMARY KEY,
        member TEXT NOT NULL,
        filename TEXT NOT NULL,
        storage_key TEXT NOT NULL,
        mime TEXT NOT NULL,
        size_bytes BIGINT NOT NULL,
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

const EXT: Record<string, string> = {
  "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/heic": "heic", "image/heif": "heif", "image/gif": "gif",
  "video/mp4": "mp4", "video/quicktime": "mov", "video/webm": "webm", "video/x-m4v": "m4v",
};

router.post("/ratmupload", upload.single("file"), async (req: Request, res: Response) => {
  try {
    await ensureTable();
    const file = req.file;
    if (!file) { res.status(400).json({ error: "Please choose a photo or video" }); return; }
    const ext = EXT[file.mimetype];
    if (!ext) { res.status(400).json({ error: "Please use a JPG, PNG, HEIC, MP4 or MOV file" }); return; }
    const member = String((req.body as Record<string, unknown>)?.member ?? "").trim().slice(0, 60);
    if (!member) { res.status(400).json({ error: "Missing member name" }); return; }
    const bucketId = process.env.DEFAULT_OBJECT_STORAGE_BUCKET_ID;
    if (!bucketId) { res.status(500).json({ error: "Storage is not set up" }); return; }
    const key = `ratm-uploads/${uuid()}/upload.${ext}`;
    await objectStorageClient.bucket(bucketId).file(key).save(file.buffer, { contentType: file.mimetype });
    const filename = String(file.originalname || `upload.${ext}`).slice(0, 200);
    const r = await db.execute(sql`INSERT INTO ratm_uploads (member, filename, storage_key, mime, size_bytes) VALUES (${member}, ${filename}, ${key}, ${file.mimetype}, ${file.size}) RETURNING id`);
    const id = (r.rows[0] as { id: number }).id;
    const to = process.env.NOTIFY_EMAIL;
    const transporter = getTransporter();
    if (to && transporter) {
      const base = `https://${req.get("host")}`;
      void transporter.sendMail({
        from: process.env.EMAIL_FROM || process.env.SMTP_USER,
        to,
        subject: `War Within A Breath: ${member} uploaded a ${file.mimetype.startsWith("video") ? "video" : "photo"}`,
        text: `${member} uploaded ${filename} (${(file.size / 1048576).toFixed(1)} MB) on the War Within A Breath page.\n\nOpen it: ${base}/api/ratmupload/${id}\n\nThe CyberSuite`,
      }).catch(() => undefined);
    }
    res.json({ ok: true, id });
  } catch (e) {
    res.status(500).json({ error: e instanceof Error ? e.message : "Could not upload" });
  }
});

// Opens an uploaded file (used by the email link).
router.get("/ratmupload/:id", async (req: Request, res: Response) => {
  try {
    await ensureTable();
    const id = parseInt(String(req.params.id), 10);
    if (!Number.isFinite(id)) { res.status(400).json({ error: "Bad id" }); return; }
    const r = await db.execute(sql`SELECT storage_key FROM ratm_uploads WHERE id = ${id}`);
    const row = r.rows[0] as { storage_key: string } | undefined;
    if (!row) { res.status(404).json({ error: "Not found" }); return; }
    const bucketId = process.env.DEFAULT_OBJECT_STORAGE_BUCKET_ID ?? "";
    const [url] = await objectStorageClient.bucket(bucketId).file(row.storage_key).getSignedUrl({ action: "read" });
    res.redirect(url);
  } catch (e) {
    res.status(500).json({ error: e instanceof Error ? e.message : "Could not open" });
  }
});

export default router;
