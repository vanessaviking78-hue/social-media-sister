import { renderBundleOg, firstOf } from "../lib/bundleOg";
import { ALL_BUNDLES, MEGA_KEY, bundleByKey } from "../lib/bundleCatalogue";
import { fileIntoApprovedPhotos } from "../lib/aiPortraitWorker";
import { Router, type IRouter, type Request, type Response, type NextFunction } from "express";
import multer from "multer";
import sharp from "sharp";
import { randomBytes } from "node:crypto";
import { v4 as uuid } from "uuid";
import { sql } from "drizzle-orm";
import { db } from "@workspace/db";
import { saveObject, readObject } from "../lib/photoshootWorker";
import { runBundleOrder, sweepExpiredBundles } from "../lib/bundleshootWorker";
import { appLink } from "../lib/freeSampleWorker";
import { notifyOwner } from "../lib/notify";

// PHOTO BUNDLES (SNAPS) at /photobundles. One selfie in, the chosen bundle out.
// Price: 98 pounds. CLIENT takes it to 8 pounds. SISTER is free. Payment is by Monzo link, and Monzo cannot tell the site who has paid,
// so the person taps "I have paid", Vanessa sees it in her inbox, checks Monzo and ticks "payment seen". Only then does Create images work.
// The private link is made from their name (/vanessasnaps) and lasts 30 days, then the selfie and images are deleted.

const router: IRouter = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 15 * 1024 * 1024, files: 2 } });
const IMAGE_MIMES = ["image/jpeg", "image/png", "image/webp"];
const str = (v: unknown, max = 200) => String(v ?? "").trim().slice(0, max);

const FULL_PENCE = 9800;
const HALF_PENCE = 800;
const MEGA_FULL_PENCE = 59700; // all 20 bundles
const MEGA_GROUP_PENCE = 15000; // code GROUP on the MEGA bundle
const SISTER_SLOTS: number | null = null; // no cap on SISTER (was 5, then 10, then removed on 18 Nov 2026). Set a number to cap it again.
const MONZO_FULL = process.env.BUNDLES_MONZO_FULL || "https://monzo.com/pay/r/the-cyber-suite_Kp8JzZS1qZuKg9";
// The 597 pound Monzo link is not set yet: until BUNDLES_MONZO_MEGA_FULL is set (or the link is pasted here) the page tells people to message Vanessa.
const MONZO_MEGA_FULL = process.env.BUNDLES_MONZO_MEGA_FULL || "";
const MONZO_MEGA_GROUP = process.env.BUNDLES_MONZO_MEGA_GROUP || "https://monzo.com/pay/r/the-cyber-suite_0WJGyUxLert2Ni";
const payUrlFor = (pence: number) => (pence === HALF_PENCE ? MONZO_HALF : pence === MEGA_FULL_PENCE ? MONZO_MEGA_FULL : pence === MEGA_GROUP_PENCE ? MONZO_MEGA_GROUP : MONZO_FULL);
const MONZO_HALF = process.env.BUNDLES_MONZO_HALF || "https://monzo.com/pay/r/the-cyber-suite_EujpT9X8WwUFb6";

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
    .execute(sql`CREATE TABLE IF NOT EXISTS bundleshoot_orders (
      id TEXT PRIMARY KEY,
      token TEXT NOT NULL UNIQUE,
      slug TEXT UNIQUE,
      bundle TEXT NOT NULL DEFAULT '',
      name TEXT NOT NULL,
      email TEXT NOT NULL DEFAULT '',
      phone TEXT NOT NULL DEFAULT '',
      colour TEXT NOT NULL DEFAULT '',
      code TEXT NOT NULL DEFAULT '',
      amount_pence INT NOT NULL DEFAULT 0,
      pay_state TEXT NOT NULL DEFAULT 'unpaid',
      selfie_key TEXT NOT NULL DEFAULT '',
      images JSONB NOT NULL DEFAULT '[]'::jsonb,
      status TEXT NOT NULL DEFAULT 'waiting',
      note TEXT NOT NULL DEFAULT '',
      marketing BOOLEAN NOT NULL DEFAULT false,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      ready_at TIMESTAMPTZ,
      expires_at TIMESTAMPTZ
    )`)
    .then(() => db.execute(sql`ALTER TABLE bundleshoot_orders ADD COLUMN IF NOT EXISTS client_name TEXT NOT NULL DEFAULT ''`))
    .then(() => db.execute(sql`ALTER TABLE bundleshoot_orders ADD COLUMN IF NOT EXISTS bundle TEXT NOT NULL DEFAULT ''`))
    .then(() => db.execute(sql`ALTER TABLE bundleshoot_orders ADD COLUMN IF NOT EXISTS room_key TEXT NOT NULL DEFAULT ''`))
    .then(() => db.execute(sql`ALTER TABLE bundleshoot_orders ADD COLUMN IF NOT EXISTS group_slug TEXT NOT NULL DEFAULT ''`))
    .then(() => undefined);
  ready = p;
  p.catch(() => {
    ready = null;
  });
  return p;
}

// Hourly tidy: after 30 days the selfie and images are deleted.
const sweepTimer = setInterval(() => void sweepExpiredBundles(), 60 * 60 * 1000);
sweepTimer.unref?.();
setTimeout(() => void ensureTable().then(sweepExpiredBundles).catch(() => undefined), 90 * 1000).unref?.();

type CodeInfo = { kind: "none" | "half" | "free" | "bad" | "gone"; amountPence: number; slotsLeft?: number };

async function sisterUsed(): Promise<number> {
  const n = (await db.execute(sql`SELECT count(*)::int AS n FROM bundleshoot_orders WHERE upper(code) = 'SISTER'`)).rows[0] as { n: number };
  return n?.n ?? 0;
}

async function readCode(raw: string, bundleKey = ""): Promise<CodeInfo> {
  const code = raw.trim().toUpperCase();
  if (bundleKey === MEGA_KEY) {
    // The MEGA bundle (all 20): 597 pounds, GROUP makes it 150. CLIENT, GROUP (8 pounds) and SISTER are for single bundles only.
    if (!code) return { kind: "none", amountPence: MEGA_FULL_PENCE };
    if (code === "GROUP") return { kind: "half", amountPence: MEGA_GROUP_PENCE };
    return { kind: "bad", amountPence: MEGA_FULL_PENCE };
  }
  if (!code) return { kind: "none", amountPence: FULL_PENCE };
  if (code === "CLIENT" || code === "GROUP") return { kind: "half", amountPence: HALF_PENCE };
  if (code === "SISTER") {
    if (SISTER_SLOTS === null) return { kind: "free", amountPence: 0 };
    const left = SISTER_SLOTS - (await sisterUsed());
    return left > 0 ? { kind: "free", amountPence: 0, slotsLeft: left } : { kind: "gone", amountPence: FULL_PENCE, slotsLeft: 0 };
  }
  return { kind: "bad", amountPence: FULL_PENCE };
}

const pounds = (p: number) => (p === 0 ? "free" : `£${(p / 100).toFixed(2).replace(/\.00$/, "")}`);

const hits = new Map<string, number[]>();
function tooMany(ip: string): boolean {
  const now = Date.now();
  const list = (hits.get(ip) ?? []).filter((t) => now - t < 60 * 60 * 1000);
  list.push(now);
  hits.set(ip, list);
  return list.length > 6;
}

async function makeSlug(name: string): Promise<string> {
  const first = name.trim().split(/\s+/)[0] || "";
  const base = first.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]/g, "").slice(0, 20) || "guest";
  for (let n = 1; n < 500; n++) {
    const slug = n === 1 ? `${base}snaps` : `${base}${n}snaps`;
    const hit = (await db.execute(sql`SELECT 1 FROM bundleshoot_orders WHERE slug = ${slug}`)).rows.length;
    if (!hit) return slug;
  }
  return `${base}${randomBytes(3).toString("hex")}snaps`;
}

router.post("/bundleshoot/check-code", async (req: Request, res: Response) => {
  try {
    await ensureTable();
    const info = await readCode(str(req.body?.code, 30), str(req.body?.bundle, 30));
    res.json({ kind: info.kind, amountPence: info.amountPence, label: pounds(info.amountPence), slotsLeft: info.slotsLeft });
  } catch {
    res.status(500).json({ error: "Something went wrong, please try again" });
  }
});

router.post("/bundleshoot/start", upload.fields([{ name: "selfie", maxCount: 1 }, { name: "room", maxCount: 1 }]), async (req: Request, res: Response) => {
  try {
    await ensureTable();
    if (tooMany(String(req.ip))) {
      res.status(429).json({ error: "That is a lot of goes in a short time. Please try again in a bit, or message me." });
      return;
    }
    const b = req.body as Record<string, string>;
    const name = str(b.name, 80);
    const email = str(b.email, 160);
    const phone = str(b.phone, 30);
    const bundleKey = str(b.bundle, 30);
    const colour = str(b.colour, 40).toLowerCase().replace(/[^a-z \-]/g, "").trim();
    const code = str(b.code, 30).toUpperCase();
    const files = req.files as Record<string, Express.Multer.File[]> | undefined;
    const file = files?.selfie?.[0];
    const roomFile = files?.room?.[0];
    if (!name) { res.status(400).json({ error: "Please add your name" }); return; }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { res.status(400).json({ error: "Please add your email so I can send your images" }); return; }
    if (phone.replace(/\D/g, "").length < 10) { res.status(400).json({ error: "Please add your WhatsApp number" }); return; }
    if (!bundleByKey(bundleKey)) { res.status(400).json({ error: "Please choose a bundle" }); return; }
    if (!file) { res.status(400).json({ error: "Please add your selfie" }); return; }
    if (bundleKey === "inclinic" && !roomFile) { res.status(400).json({ error: "Please add a photo of your clinic room" }); return; }
    if (bundleKey === "inclinic" && !colour) { res.status(400).json({ error: "Please add your scrubs colour so your gloves can match" }); return; }
    if (roomFile && !IMAGE_MIMES.includes(roomFile.mimetype)) { res.status(400).json({ error: "Please upload your clinic photo as a JPG, PNG or WebP." }); return; }
    if (!IMAGE_MIMES.includes(file.mimetype)) { res.status(400).json({ error: "Please upload a JPG, PNG or WebP photo. If your phone saves photos as HEIC, take a screenshot of your selfie and upload that instead." }); return; }
    if (b.consent !== "yes") { res.status(400).json({ error: "Please tick the box so I know you are happy for me to make the images" }); return; }

    const info = await readCode(code, bundleKey);
    if (info.kind === "bad") { res.status(400).json({ error: "I do not recognise that code. Check the spelling, or clear the box to carry on without one." }); return; }
    if (info.kind === "gone") { res.status(409).json({ error: "All the SISTER spaces have gone. Clear the code box to carry on at the usual price." }); return; }

    let jpg: Buffer;
    try {
      jpg = await sharp(file.buffer).rotate().resize({ width: 2048, height: 2048, fit: "inside", withoutEnlargement: true }).jpeg({ quality: 90 }).toBuffer();
    } catch {
      res.status(400).json({ error: "I could not open that photo. Please try a different selfie." });
      return;
    }
    const selfieKey = await saveObject(jpg, "image/jpeg", "selfie");
    let roomKey = "";
    if (roomFile) {
      try {
        const rj = await sharp(roomFile.buffer).rotate().resize({ width: 2048, height: 2048, fit: "inside", withoutEnlargement: true }).jpeg({ quality: 90 }).toBuffer();
        roomKey = await saveObject(rj, "image/jpeg", "clinicroom");
      } catch {
        res.status(400).json({ error: "I could not open the clinic photo. Please try a different one." });
        return;
      }
    }
    const id = uuid();
    const token = randomBytes(12).toString("hex");
    const free = info.kind === "free";
    const payState = free ? "free" : "unpaid";
    // The SISTER cap is checked inside the insert itself, so two people pressing at once cannot both take the last space.
    const ins = await db.execute(sql`INSERT INTO bundleshoot_orders (id, token, name, email, phone, bundle, colour, code, amount_pence, pay_state, selfie_key, room_key, marketing)
      SELECT ${id}, ${token}, ${name}, ${email}, ${phone}, ${bundleKey}, ${colour}, ${code}, ${info.amountPence}, ${payState}, ${selfieKey}, ${roomKey}, ${b.marketing === "yes"}
      WHERE ${free && SISTER_SLOTS !== null ? sql`(SELECT count(*) FROM bundleshoot_orders WHERE upper(code) = 'SISTER') < ${SISTER_SLOTS}` : sql`true`}
      RETURNING id`);
    if (!ins.rows.length) { res.status(409).json({ error: "All the SISTER spaces have gone. Clear the code box to carry on at the usual price." }); return; }

    void notifyOwner(
      `Photo bundle: ${name} is waiting`,
      [
        `${name} has sent a selfie for the ${bundleByKey(bundleKey)?.label ?? bundleKey} photo bundle.`,
        free ? "Code SISTER: free, no payment needed." : `They owe ${pounds(info.amountPence)}${code ? ` (code ${code})` : ""}. Look for ${name} in your Monzo feed.`,
        `Colour: ${colour || "none chosen"}`,
        `WhatsApp: ${phone}`,
        `Email: ${email}`,
        "",
        "Open your inbox, check the payment, tick payment seen and press Create images:",
        appLink("/bundleshoot-admin"),
      ].join("\n"),
    );
    res.json({ ok: true, token, amountPence: info.amountPence, label: pounds(info.amountPence), payUrl: free ? "" : payUrlFor(info.amountPence), free });
  } catch {
    res.status(500).json({ error: "Something went wrong, please try again" });
  }
});

// The person's own status page, found by the order token. Shows the right Monzo link until payment is seen.
router.get("/bundleshoot/order/:token", async (req: Request, res: Response) => {
  try {
    await ensureTable();
    const r = (await db.execute(sql`SELECT name, code, amount_pence, pay_state, status, slug FROM bundleshoot_orders WHERE token = ${str(req.params.token, 60)}`)).rows[0] as
      | { name: string; code: string; amount_pence: number; pay_state: string; status: string; slug: string | null }
      | undefined;
    if (!r) { res.status(404).json({ error: "Not found" }); return; }
    const owes = r.pay_state === "unpaid" || r.pay_state === "claimed";
    res.json({
      name: r.name,
      label: pounds(r.amount_pence),
      payState: r.pay_state,
      payUrl: owes && r.amount_pence > 0 ? payUrlFor(r.amount_pence) : "",
      status: r.status,
      slug: r.status === "ready" ? r.slug : null,
    });
  } catch {
    res.status(500).json({ error: "Something went wrong" });
  }
});

const paidHits = new Map<string, number>();
router.post("/bundleshoot/order/:token/paid", async (req: Request, res: Response) => {
  try {
    await ensureTable();
    const token = str(req.params.token, 60);
    const r = (await db.execute(sql`SELECT id, name, amount_pence, pay_state, phone, email FROM bundleshoot_orders WHERE token = ${token}`)).rows[0] as
      | { id: string; name: string; amount_pence: number; pay_state: string; phone: string; email: string }
      | undefined;
    if (!r) { res.status(404).json({ error: "That link does not look right." }); return; }
    if (r.pay_state === "free" || r.pay_state === "seen") { res.json({ ok: true }); return; }
    const last = paidHits.get(r.id) ?? 0;
    if (Date.now() - last < 60_000) { res.json({ ok: true }); return; }
    paidHits.set(r.id, Date.now());
    await db.execute(sql`UPDATE bundleshoot_orders SET pay_state = 'claimed', updated_at = now() WHERE id = ${r.id}`);
    void notifyOwner(
      `Photo bundle: ${r.name} says she has paid`,
      [
        `${r.name} has pressed "I have paid" for ${pounds(r.amount_pence)}.`,
        `Please check your Monzo feed for a payment from ${r.name}.`,
        `WhatsApp: ${r.phone}`,
        `Email: ${r.email}`,
        "",
        appLink("/bundleshoot-admin"),
      ].join("\n"),
    );
    res.json({ ok: true });
  } catch {
    res.status(500).json({ error: "Something went wrong, please try again" });
  }
});

// Public: the person's private page at /<name>snaps. Shows the ten images until the 30 days are up.
router.get("/bundleshoot/view/:slug", async (req: Request, res: Response) => {
  try {
    await ensureTable();
    const r = (await db.execute(sql`SELECT name, bundle, status, images, expires_at FROM bundleshoot_orders WHERE slug = ${str(req.params.slug, 60).toLowerCase()}`)).rows[0] as
      | { name: string; bundle: string; status: string; images: unknown[]; expires_at: string | null }
      | undefined;
    if (!r) {
      // One private page that holds several of one person's bundles (Xmas 1, 2 and 3 together).
      const g = (await db.execute(sql`SELECT name, bundle, status, images, expires_at FROM bundleshoot_orders WHERE group_slug = ${str(req.params.slug, 60).toLowerCase()} ORDER BY bundle`)).rows as unknown as { name: string; bundle: string; status: string; images: { n: number; label: string; url: string }[]; expires_at: string | null }[];
      if (!g.length) { res.status(404).json({ error: "Not found" }); return; }
      const gone = g.every((x) => x.status === "expired" || (!!x.expires_at && new Date(x.expires_at).getTime() < Date.now()));
      const allReady = g.every((x) => x.status === "ready");
      const exp = g.map((x) => x.expires_at).filter(Boolean).sort()[0] ?? null;
      res.json({
        name: g[0].name,
        bundle: g.map((x) => bundleByKey(x.bundle)?.label ?? x.bundle).join(", "),
        expired: gone,
        ready: allReady && !gone,
        images: [],
        expiresAt: exp,
        shoots: gone ? [] : g.map((x) => ({ key: x.bundle, label: bundleByKey(x.bundle)?.label ?? x.bundle, ready: x.status === "ready", images: x.images ?? [] })),
      });
      return;
    }
    const expired = r.status === "expired" || (!!r.expires_at && new Date(r.expires_at).getTime() < Date.now());
    if (expired) { res.json({ name: r.name, bundle: bundleByKey(r.bundle)?.label ?? "", expired: true, ready: false, images: [] }); return; }
    const ok = r.status === "ready";
    res.json({ name: r.name, bundle: bundleByKey(r.bundle)?.label ?? "", expired: false, ready: ok, images: ok ? r.images : [], expiresAt: r.expires_at });
  } catch {
    res.status(500).json({ error: "Something went wrong" });
  }
});

// Link preview pictures. /bundleshoot/og/photobundles.jpg is for the order page, /bundleshoot/og/izzysnaps.jpg says "IZZY'S PHOTO BUNDLE".
router.get("/bundleshoot/og/:file", async (req: Request, res: Response) => {
  try {
    const slug = str(req.params.file, 80).toLowerCase().replace(/\.(png|jpg)$/, "");
    let first: string | null = null;
    let bundleLabel = "";
    if (slug !== "photobundles" && ALL_BUNDLES.some((b) => b.key === slug && !b.mega)) {
      bundleLabel = bundleByKey(slug)?.label || "";
    } else if (slug !== "photobundles") {
      if (!/^[a-z0-9]+snaps$/.test(slug)) { res.status(404).end(); return; }
      await ensureTable();
      let r = (await db.execute(sql`SELECT name, bundle FROM bundleshoot_orders WHERE slug = ${slug}`)).rows[0] as { name: string; bundle: string } | undefined;
      let grouped = false;
      if (!r) { r = (await db.execute(sql`SELECT name, bundle FROM bundleshoot_orders WHERE group_slug = ${slug} LIMIT 1`)).rows[0] as { name: string; bundle: string } | undefined; grouped = !!r; }
      first = firstOf(r?.name || "", slug) || "Your";
      bundleLabel = grouped ? "Xmas 1, 2 and 3" : bundleByKey(r?.bundle || "")?.label || "";
    }
    const jpg = await renderBundleOg(first, bundleLabel);
    res.set("Content-Type", "image/jpeg").set("Cache-Control", "public, max-age=86400").send(jpg);
  } catch {
    res.status(500).end();
  }
});

// The bundle list for the order page.
router.get("/bundleshoot/bundles", (_req: Request, res: Response) => {
  res.json({ bundles: ALL_BUNDLES.map((b) => ({ key: b.key, label: b.label, blurb: b.blurb, count: b.presets.length, needsRoom: !!b.room, price: pounds(b.mega ? MEGA_FULL_PENCE : FULL_PENCE) })), fullLabel: pounds(FULL_PENCE), snapsLabel: pounds(HALF_PENCE), megaLabel: pounds(MEGA_FULL_PENCE), megaGroupLabel: pounds(MEGA_GROUP_PENCE) });
});

// Vanessa's side.
router.get("/bundleshoot/orders", requireAuth, async (_req: Request, res: Response) => {
  await ensureTable();
  const rows = (await db.execute(sql`SELECT id, name, email, phone, bundle, colour, code, amount_pence, pay_state, status, note, slug, marketing, client_name, selfie_key, jsonb_array_length(images) AS done, created_at, expires_at
    FROM bundleshoot_orders ORDER BY created_at DESC LIMIT 200`)).rows as unknown as Record<string, unknown>[];
  res.json({
    sisterSlots: SISTER_SLOTS,
    sisterUsed: await sisterUsed(),
    sisterLeft: SISTER_SLOTS === null ? null : Math.max(0, SISTER_SLOTS - (await sisterUsed())),
    orders: rows.map((r) => ({
      ...r,
      selfie_url: r.selfie_key ? `/api/media/${r.selfie_key}` : "",
      selfie_key: undefined,
      label: pounds(Number(r.amount_pence)),
      bundle_label: bundleByKey(String(r.bundle))?.label ?? String(r.bundle),
      total: bundleByKey(String(r.bundle))?.presets.length ?? 10,
      link: r.slug ? appLink(`/${r.slug}`) : "",
    })),
  });
});

router.get("/bundleshoot/orders/:id", requireAuth, async (req: Request, res: Response) => {
  await ensureTable();
  const r = (await db.execute(sql`SELECT * FROM bundleshoot_orders WHERE id = ${str(req.params.id, 60)}`)).rows[0] as Record<string, unknown> | undefined;
  if (!r) { res.status(404).json({ error: "Not found" }); return; }
  res.json({ order: { ...r, selfie_url: r.selfie_key ? `/api/media/${r.selfie_key}` : "" }, link: r.slug ? appLink(`/${r.slug}`) : "" });
});

router.post("/bundleshoot/orders/:id/payment-seen", requireAuth, async (req: Request, res: Response) => {
  await ensureTable();
  const seen = req.body?.seen !== false;
  await db.execute(sql`UPDATE bundleshoot_orders SET pay_state = ${seen ? "seen" : "claimed"}, updated_at = now() WHERE id = ${str(req.params.id, 60)} AND pay_state <> 'free'`);
  res.json({ ok: true });
});

// Marks an order as a client's. Their images go straight into that client's approved photos (the ones already made are filed now,
// the rest as they land), and the order no longer expires after 30 days because the approved photos use the same files.
router.post("/bundleshoot/orders/:id/client", requireAuth, async (req: Request, res: Response) => {
  await ensureTable();
  const id = str(req.params.id, 60);
  const clientName = str(req.body?.clientName, 120).trim();
  const r = (await db.execute(sql`SELECT images, status FROM bundleshoot_orders WHERE id = ${id}`)).rows[0] as { images: { url: string }[]; status: string } | undefined;
  if (!r) { res.status(404).json({ error: "Not found" }); return; }
  if (r.status === "expired") { res.status(409).json({ error: "Those images have already expired" }); return; }
  await db.execute(sql`UPDATE bundleshoot_orders SET client_name = ${clientName}, expires_at = CASE WHEN ${clientName} <> '' THEN NULL ELSE expires_at END, updated_at = now() WHERE id = ${id}`);
  let filed = 0;
  if (clientName) for (const im of r.images ?? []) { await fileIntoApprovedPhotos(clientName, im.url); filed++; }
  res.json({ ok: true, filed });
});

// Gives a SISTER space back. The order and its images stay; only the code is relabelled so it stops counting towards the 5.
router.post("/bundleshoot/orders/:id/release-sister", requireAuth, async (req: Request, res: Response) => {
  await ensureTable();
  const r = await db.execute(sql`UPDATE bundleshoot_orders SET code = 'SISTER (space given back)', note = coalesce(note, '') || ' [SISTER space given back]', updated_at = now() WHERE id = ${str(req.params.id, 60)} AND upper(code) = 'SISTER' RETURNING id`);
  if (!r.rows.length) { res.status(404).json({ error: "That one is not using a SISTER space" }); return; }
  res.json({ ok: true });
});

// The one button. Needs the payment ticked (or a free code), gives the order its /<name>snaps link and starts the bundle.
router.post("/bundleshoot/orders/:id/create", requireAuth, async (req: Request, res: Response) => {
  await ensureTable();
  const id = str(req.params.id, 60);
  const r = (await db.execute(sql`SELECT id, name, pay_state, slug, status FROM bundleshoot_orders WHERE id = ${id}`)).rows[0] as
    | { id: string; name: string; pay_state: string; slug: string | null; status: string }
    | undefined;
  if (!r) { res.status(404).json({ error: "Not found" }); return; }
  if (r.pay_state !== "free" && r.pay_state !== "seen") { res.status(402).json({ error: "Tick payment seen first" }); return; }
  if (r.status === "expired") { res.status(410).json({ error: "This one has expired and the photos are deleted" }); return; }
  const slug = r.slug || (await makeSlug(r.name));
  if (!r.slug) await db.execute(sql`UPDATE bundleshoot_orders SET slug = ${slug}, updated_at = now() WHERE id = ${id}`);
  void runBundleOrder(id);
  res.json({ ok: true, slug, link: appLink(`/${slug}`) });
});

router.post("/bundleshoot/orders/:id/make", requireAuth, async (req: Request, res: Response) => {
  await ensureTable();
  const row = (await db.execute(sql`SELECT bundle FROM bundleshoot_orders WHERE id = ${str(req.params.id, 60)}`)).rows[0] as { bundle?: string } | undefined;
  const total = bundleByKey(String(row?.bundle ?? ""))?.presets.length ?? 10;
  const only = Array.isArray(req.body?.only) ? (req.body.only as unknown[]).map(Number).filter((n) => n >= 1 && n <= total) : undefined;
  void runBundleOrder(str(req.params.id, 60), only && only.length ? only : undefined);
  res.json({ ok: true });
});

router.delete("/bundleshoot/orders/:id/images/:n", requireAuth, async (req: Request, res: Response) => {
  await ensureTable();
  const n = Number(req.params.n);
  await db.execute(sql`UPDATE bundleshoot_orders SET images = COALESCE((SELECT jsonb_agg(e) FROM jsonb_array_elements(images) e WHERE (e->>'n')::int <> ${n}), '[]'::jsonb), updated_at = now() WHERE id = ${str(req.params.id, 60)}`);
  res.json({ ok: true });
});

// ONE PRIVATE PAGE FOR XMAS 1, 2 AND 3. Takes someone's existing Christmas shoot (the selfie, name, contact and colour from /<name>xmas),
// makes one free bundle order each for Xmas 1, 2 and 3, gives them all one page at /<name>xmas123snaps, and makes the images one bundle at a time.
router.post("/bundleshoot/orders/xmas-trio", requireAuth, async (req: Request, res: Response) => {
  try {
    await ensureTable();
    const fromSlug = str(req.body?.fromSlug, 60).toLowerCase();
    const src = (await db.execute(sql`SELECT name, email, phone, colour, selfie_key FROM xmasshoot_orders WHERE slug = ${fromSlug}`)).rows[0] as
      | { name: string; email: string; phone: string; colour: string; selfie_key: string }
      | undefined;
    if (!src || !src.selfie_key) { res.status(404).json({ error: "I could not find that Christmas shoot, or its selfie has been deleted" }); return; }
    const first = src.name.trim().split(/\s+/)[0].toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]/g, "").slice(0, 20) || "guest";
    const groupSlug = `${first}xmas123snaps`;
    if ((await db.execute(sql`SELECT 1 FROM bundleshoot_orders WHERE group_slug = ${groupSlug}`)).rows.length) { res.status(409).json({ error: "That page already exists", link: appLink(`/${groupSlug}`) }); return; }
    const selfie = await readObject(src.selfie_key);
    const ids: string[] = [];
    for (const bundleKey of ["xmas1", "xmas2", "xmas3"]) {
      const id = uuid();
      const selfieKey = await saveObject(selfie, "image/jpeg", "selfie");
      const slug = await makeSlug(src.name);
      await db.execute(sql`INSERT INTO bundleshoot_orders (id, token, slug, name, email, phone, bundle, colour, code, amount_pence, pay_state, selfie_key, status, group_slug)
        VALUES (${id}, ${randomBytes(12).toString("hex")}, ${slug}, ${src.name}, ${src.email}, ${src.phone}, ${bundleKey}, ${src.colour || ""}, 'GIFT', 0, 'free', ${selfieKey}, 'working', ${groupSlug})`);
      ids.push(id);
    }
    void (async () => { for (const id of ids) await runBundleOrder(id); })();
    res.json({ ok: true, groupSlug, link: appLink(`/${groupSlug}`) });
  } catch {
    res.status(500).json({ error: "Something went wrong, please try again" });
  }
});

export default router;
