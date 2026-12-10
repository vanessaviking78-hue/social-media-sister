import { Router, type IRouter, type Request, type Response } from "express";
import { db } from "@workspace/db";
import { sql } from "drizzle-orm";

const router: IRouter = Router();

// Shared tick list and notes for the Jill meeting page (/jill101226).
// The page key is the only gate, the page itself is unlisted and noindex.
const PAGE_KEY = "jill101226";

type Rec = { ts?: number; [k: string]: unknown };
type Bag = Record<string, Rec>;

let ready: Promise<unknown> | null = null;
function ensureTable() {
  if (!ready) {
    ready = db.execute(sql`
      CREATE TABLE IF NOT EXISTS shared_page_state (
        page_key text PRIMARY KEY,
        data jsonb NOT NULL DEFAULT '{}'::jsonb,
        updated_at timestamptz NOT NULL DEFAULT now()
      )
    `).catch((e) => { ready = null; throw e; });
  }
  return ready;
}

function mergeBag(a: Bag, b: Bag): Bag {
  const out: Bag = { ...a };
  for (const k of Object.keys(b || {})) {
    const inc = b[k];
    if (!inc || typeof inc !== "object") continue;
    const cur = out[k];
    if (!cur || (Number(inc.ts) || 0) >= (Number(cur.ts) || 0)) out[k] = inc;
  }
  return out;
}

function clean(bag: unknown): Bag {
  const out: Bag = {};
  if (!bag || typeof bag !== "object") return out;
  for (const k of Object.keys(bag as Bag).slice(0, 400)) {
    const r = (bag as Bag)[k] as Rec;
    if (!r || typeof r !== "object") continue;
    const rec: Rec = { ts: Number(r.ts) || 0 };
    if (typeof r.done === "boolean") rec.done = r.done;
    if (typeof r.note === "string") rec.note = r.note.slice(0, 4000);
    if (typeof r.t === "string") rec.t = r.t.slice(0, 300);
    if (typeof r.sec === "string") rec.sec = r.sec.slice(0, 40);
    if (typeof r.deleted === "boolean") rec.deleted = r.deleted;
    out[k.slice(0, 60)] = rec;
  }
  return out;
}

async function load(): Promise<{ items: Bag; extras: Bag }> {
  await ensureTable();
  const r = await db.execute(sql`SELECT data FROM shared_page_state WHERE page_key = ${PAGE_KEY}`);
  const row = ((r as { rows?: { data?: { items?: Bag; extras?: Bag } }[] }).rows ?? [])[0];
  return { items: row?.data?.items ?? {}, extras: row?.data?.extras ?? {} };
}

router.get("/jill-meeting", async (req: Request, res: Response) => {
  try {
    if (req.query.key !== PAGE_KEY) { res.status(404).json({ error: "Not found" }); return; }
    res.set("Cache-Control", "no-store");
    res.json(await load());
  } catch (err: any) {
    res.status(500).json({ error: err.message || "Failed to load" });
  }
});

router.post("/jill-meeting", async (req: Request, res: Response) => {
  try {
    const body = (req.body || {}) as { key?: string; items?: unknown; extras?: unknown };
    if (body.key !== PAGE_KEY) { res.status(404).json({ error: "Not found" }); return; }
    const cur = await load();
    const merged = {
      items: mergeBag(cur.items, clean(body.items)),
      extras: mergeBag(cur.extras, clean(body.extras)),
    };
    await db.execute(sql`
      INSERT INTO shared_page_state (page_key, data) VALUES (${PAGE_KEY}, ${JSON.stringify(merged)}::jsonb)
      ON CONFLICT (page_key) DO UPDATE SET data = ${JSON.stringify(merged)}::jsonb, updated_at = NOW()
    `);
    res.set("Cache-Control", "no-store");
    res.json(merged);
  } catch (err: any) {
    res.status(500).json({ error: err.message || "Failed to save" });
  }
});

export default router;
