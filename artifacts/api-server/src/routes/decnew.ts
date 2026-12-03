import { Router, type IRouter, type Request, type Response, type NextFunction } from "express";
import multer from "multer";
import sharp from "sharp";
import { randomBytes } from "node:crypto";
import { v4 as uuid } from "uuid";
import { sql } from "drizzle-orm";
import { db } from "@workspace/db";
import { saveObject } from "../lib/photoshootWorker";
import { appLink } from "../lib/freeSampleWorker";
import { notifyOwner } from "../lib/notify";

// DECEMBER-NEW order form at /decnew, the same way /xmasshoot works. A clinic fills in the form, pays on Monzo and taps "I have paid".
// Monzo cannot tell the site who has paid, so Vanessa sees it in her inbox (/decnew-admin), checks Monzo and ticks "payment seen".
// Price is a placeholder of 97 pounds (3 Dec 2026). BOTOX gives half price, SISTER is free. Monzo links come from DECNEW_MONZO_FULL and DECNEW_MONZO_HALF.

const router: IRouter = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 15 * 1024 * 1024, files: 1 } });
const IMAGE_MIMES = ["image/jpeg", "image/png", "image/webp"];
const str = (v: unknown, max = 200) => String(v ?? "").trim().slice(0, max);

const FULL_PENCE = 9700;
const HALF_PENCE = 4850;
const MONZO_FULL = process.env.DECNEW_MONZO_FULL || "";
const MONZO_HALF = process.env.DECNEW_MONZO_HALF || "";
const pounds = (p: number) => (p === 0 ? "free" : `£${(p / 100).toFixed(2).replace(/\.00$/, "")}`);

function requireAuth(req: Request, res: Response, next: NextFunction) {
  const appPassword = process.env.APP_PASSWORD;
  if (!appPassword) return next();
  const expected = appPassword.trim().toLowerCase();
  const provided = (req.headers["x-app-password"] as string | undefined)?.trim().toLowerCase();
  if (provided === expected) return next();
  const h = req.headers.authorization;
  if (h && h.startsWith("Bearer ") && h.slice(7).trim().toLowerCase() === expected) return next();
  res.status(401).json({ error: "Unauthorized" });
}

let ready: Promise<void> | null = null;
function ensureTable(): Promise<void> {
  if (ready) return ready;
  const p: Promise<void> = db
    .execute(sql`CREATE TABLE IF NOT EXISTS decnew_orders (
      id TEXT PRIMARY KEY,
      token TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      clinic TEXT NOT NULL DEFAULT '',
      email TEXT NOT NULL DEFAULT '',
      phone TEXT NOT NULL DEFAULT '',
      insta TEXT NOT NULL DEFAULT '',
      area TEXT NOT NULL DEFAULT '',
      colours TEXT NOT NULL DEFAULT '',
      code TEXT NOT NULL DEFAULT '',
      amount_pence INT NOT NULL DEFAULT 0,
      pay_state TEXT NOT NULL DEFAULT 'unpaid',
      logo_key TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'waiting',
      note TEXT NOT NULL DEFAULT '',
      marketing BOOLEAN NOT NULL DEFAULT false,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )`)
    .then(() => db.execute(sql`ALTER TABLE decnew_orders ADD COLUMN IF NOT EXISTS client_name TEXT NOT NULL DEFAULT ''`))
    .then(() => undefined);
  ready = p;
  p.catch(() => {
    ready = null;
  });
  return p;
}

type CodeInfo = { kind: "none" | "half" | "free" | "bad"; amountPence: number };
function readCode(raw: string): CodeInfo {
  const code = raw.trim().toUpperCase();
  if (!code) return { kind: "none", amountPence: FULL_PENCE };
  if (code === "BOTOX") return { kind: "half", amountPence: HALF_PENCE };
  if (code === "SISTER") return { kind: "free", amountPence: 0 };
  return { kind: "bad", amountPence: FULL_PENCE };
}
const payLink = (pence: number) => (pence === HALF_PENCE ? MONZO_HALF : MONZO_FULL);

const hits = new Map<string, number[]>();
function tooMany(ip: string): boolean {
  const now = Date.now();
  const list = (hits.get(ip) ?? []).filter((t) => now - t < 60 * 60 * 1000);
  list.push(now);
  hits.set(ip, list);
  return list.length > 6;
}

router.post("/decnew/check-code", (req: Request, res: Response) => {
  const info = readCode(str(req.body?.code, 30));
  res.json({ kind: info.kind, amountPence: info.amountPence, label: pounds(info.amountPence) });
});

router.post("/decnew/start", upload.single("logo"), async (req: Request, res: Response) => {
  try {
    await ensureTable();
    if (tooMany(String(req.ip))) { res.status(429).json({ error: "That is a lot of goes in a short time. Please try again in a bit, or message me." }); return; }
    const b = req.body as Record<string, string>;
    const name = str(b.name, 80);
    const clinic = str(b.clinic, 120);
    const email = str(b.email, 160);
    const phone = str(b.phone, 30);
    const insta = str(b.insta, 60).replace(/^@+/, "").replace(/[^a-zA-Z0-9._]/g, "");
    const area = str(b.area, 120);
    const colours = str(b.colours, 120);
    const code = str(b.code, 30).toUpperCase();
    const logo = req.file;
    if (!name) { res.status(400).json({ error: "Please add your name" }); return; }
    if (!clinic) { res.status(400).json({ error: "Please add your clinic name" }); return; }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { res.status(400).json({ error: "Please add your email so I can get in touch" }); return; }
    if (phone.replace(/\D/g, "").length < 10) { res.status(400).json({ error: "Please add your WhatsApp number" }); return; }
    if (!insta) { res.status(400).json({ error: "Please add your Instagram @" }); return; }
    if (!area) { res.status(400).json({ error: "Please tell me your area" }); return; }
    if (!colours) { res.status(400).json({ error: "Please tell me your clinic colours" }); return; }
    if (logo && !IMAGE_MIMES.includes(logo.mimetype)) { res.status(400).json({ error: "Your logo needs to be a JPG, PNG or WebP file." }); return; }
    if (b.consent !== "yes") { res.status(400).json({ error: "Please tick the box so I know you are happy for me to get started" }); return; }
    const info = readCode(code);
    if (info.kind === "bad") { res.status(400).json({ error: "I do not recognise that code. Check the spelling, or clear the box to carry on without one." }); return; }

    let logoKey = "";
    if (logo) {
      try {
        const png = await sharp(logo.buffer).rotate().resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true }).png().toBuffer();
        logoKey = await saveObject(png, "image/png", "decnew-logo");
      } catch {
        res.status(400).json({ error: "I could not open that logo. Please try a different file." });
        return;
      }
    }
    const id = uuid();
    const token = randomBytes(12).toString("hex");
    const free = info.kind === "free";
    await db.execute(sql`INSERT INTO decnew_orders (id, token, name, clinic, email, phone, insta, area, colours, code, amount_pence, pay_state, logo_key, marketing)
      VALUES (${id}, ${token}, ${name}, ${clinic}, ${email}, ${phone}, ${insta}, ${area}, ${colours}, ${code}, ${info.amountPence}, ${free ? "free" : "unpaid"}, ${logoKey}, ${b.marketing === "yes"})`);

    void notifyOwner(
      `DECEMBER-NEW: ${clinic} is waiting`,
      [
        `${name} from ${clinic} has filled in the DECEMBER-NEW form.`,
        free ? "Code SISTER: free, no payment needed." : `They owe ${pounds(info.amountPence)}${code ? ` (code ${code})` : ""}. Look for ${name} in your Monzo feed.`,
        `Area: ${area}`,
        `Colours: ${colours}`,
        `Instagram: @${insta}`,
        `WhatsApp: ${phone}`,
        `Email: ${email}`,
        logoKey ? "Logo: uploaded" : "Logo: none uploaded",
        "",
        "Open your inbox, check the payment and tick payment seen:",
        appLink("/decnew-admin"),
      ].join("\n"),
    );
    res.json({ ok: true, token, label: pounds(info.amountPence), payUrl: free ? "" : payLink(info.amountPence), free });
  } catch {
    res.status(500).json({ error: "Something went wrong, please try again" });
  }
});

router.get("/decnew/order/:token", async (req: Request, res: Response) => {
  try {
    await ensureTable();
    const r = (await db.execute(sql`SELECT name, clinic, amount_pence, pay_state, status FROM decnew_orders WHERE token = ${str(req.params.token, 60)}`)).rows[0] as
      | { name: string; clinic: string; amount_pence: number; pay_state: string; status: string }
      | undefined;
    if (!r) { res.status(404).json({ error: "Not found" }); return; }
    const owes = r.pay_state === "unpaid" || r.pay_state === "claimed";
    res.json({ name: r.name, clinic: r.clinic, label: pounds(r.amount_pence), payState: r.pay_state, payUrl: owes && r.amount_pence > 0 ? payLink(r.amount_pence) : "", status: r.status });
  } catch {
    res.status(500).json({ error: "Something went wrong" });
  }
});

const paidHits = new Map<string, number>();
router.post("/decnew/order/:token/paid", async (req: Request, res: Response) => {
  try {
    await ensureTable();
    const r = (await db.execute(sql`SELECT id, name, clinic, amount_pence, pay_state, phone, email FROM decnew_orders WHERE token = ${str(req.params.token, 60)}`)).rows[0] as
      | { id: string; name: string; clinic: string; amount_pence: number; pay_state: string; phone: string; email: string }
      | undefined;
    if (!r) { res.status(404).json({ error: "That link does not look right." }); return; }
    if (r.pay_state === "free" || r.pay_state === "seen") { res.json({ ok: true }); return; }
    const last = paidHits.get(r.id) ?? 0;
    if (Date.now() - last < 60_000) { res.json({ ok: true }); return; }
    paidHits.set(r.id, Date.now());
    await db.execute(sql`UPDATE decnew_orders SET pay_state = 'claimed', updated_at = now() WHERE id = ${r.id}`);
    void notifyOwner(
      `DECEMBER-NEW: ${r.clinic} says they have paid`,
      [
        `${r.name} from ${r.clinic} has pressed "I have paid" for ${pounds(r.amount_pence)}.`,
        `Please check your Monzo feed for a payment from ${r.name}.`,
        `WhatsApp: ${r.phone}`,
        `Email: ${r.email}`,
        "",
        appLink("/decnew-admin"),
      ].join("\n"),
    );
    res.json({ ok: true });
  } catch {
    res.status(500).json({ error: "Something went wrong, please try again" });
  }
});

// Vanessa's side.
router.get("/decnew/orders", requireAuth, async (_req: Request, res: Response) => {
  await ensureTable();
  const rows = (await db.execute(sql`SELECT id, name, clinic, email, phone, insta, area, colours, code, amount_pence, pay_state, status, note, marketing, client_name, logo_key, created_at
    FROM decnew_orders ORDER BY created_at DESC LIMIT 200`)).rows as unknown as Record<string, unknown>[];
  res.json({
    orders: rows.map((r) => ({ ...r, logo_url: r.logo_key ? `/api/media/${r.logo_key}` : "", logo_key: undefined, label: pounds(Number(r.amount_pence)) })),
  });
});

router.post("/decnew/orders/:id/payment-seen", requireAuth, async (req: Request, res: Response) => {
  await ensureTable();
  const seen = req.body?.seen !== false;
  await db.execute(sql`UPDATE decnew_orders SET pay_state = ${seen ? "seen" : "claimed"}, updated_at = now() WHERE id = ${str(req.params.id, 60)} AND pay_state <> 'free'`);
  res.json({ ok: true });
});

router.post("/decnew/orders/:id/status", requireAuth, async (req: Request, res: Response) => {
  await ensureTable();
  const status = req.body?.status === "done" ? "done" : "waiting";
  await db.execute(sql`UPDATE decnew_orders SET status = ${status}, updated_at = now() WHERE id = ${str(req.params.id, 60)}`);
  res.json({ ok: true });
});

// Link an order to one of her existing clients, so DECEMBER-NEW opens on that client's colours, logo and approved images.
router.post("/decnew/orders/:id/client", requireAuth, async (req: Request, res: Response) => {
  await ensureTable();
  await db.execute(sql`UPDATE decnew_orders SET client_name = ${str(req.body?.clientName, 120)}, updated_at = now() WHERE id = ${str(req.params.id, 60)}`);
  res.json({ ok: true });
});

export default router;
