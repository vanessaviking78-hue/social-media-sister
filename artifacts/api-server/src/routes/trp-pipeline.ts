import { Router, type IRouter, type Request, type Response } from "express";
import { sql } from "drizzle-orm";
import { db } from "@workspace/db";
import { logger } from "../lib/logger";

// TRP Pipeline: the people who follow or connect with Tailored Recruitment Partners on Instagram, LinkedIn and Facebook, tagged as
// employers, candidates and so on. Lists come from each platform's own data export. Re-importing only adds new people and keeps tags.
const router: IRouter = Router();

const rowsOf = (r: unknown): any[] => ((r as any)?.rows ?? r ?? []) as any[];
const PLATFORMS = ["instagram", "linkedin", "facebook"];
const TAGS = ["untagged", "employer", "hiring-manager", "hr-professional", "candidate", "recruiter", "past-client", "jill-jane-network", "ignore"];

let ready: Promise<void> | null = null;
function ensureTables(): Promise<void> {
  if (ready) return ready;
  const p: Promise<void> = (async () => {
    await db.execute(sql`CREATE TABLE IF NOT EXISTS trp_pipeline (
      id SERIAL PRIMARY KEY,
      platform TEXT NOT NULL,
      handle TEXT NOT NULL,
      name TEXT NOT NULL DEFAULT '',
      company TEXT NOT NULL DEFAULT '',
      position TEXT NOT NULL DEFAULT '',
      url TEXT NOT NULL DEFAULT '',
      is_follower BOOLEAN NOT NULL DEFAULT false,
      is_following BOOLEAN NOT NULL DEFAULT false,
      tag TEXT NOT NULL DEFAULT 'untagged',
      note TEXT NOT NULL DEFAULT '',
      added_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      UNIQUE (platform, handle)
    )`);
  })();
  ready = p;
  p.catch(() => { ready = null; });
  return p;
}

router.get("/trp-suite/pipeline", async (req: Request, res: Response) => {
  try {
    await ensureTables();
    const platform = String(req.query.platform || "");
    if (!PLATFORMS.includes(platform)) { res.status(400).json({ error: "Pick a platform" }); return; }
    const r = rowsOf(await db.execute(sql`SELECT id, handle, name, company, position, url, is_follower, is_following, tag, note FROM trp_pipeline WHERE platform = ${platform} ORDER BY lower(name), handle`));
    res.json({ people: r.map((x) => ({ id: Number(x.id), handle: x.handle, name: x.name, company: x.company, position: x.position, url: x.url, follower: x.is_follower, following: x.is_following, tag: x.tag, note: x.note })) });
  } catch (err) {
    logger.error({ err }, "TRP pipeline load failed");
    res.status(500).json({ error: "Could not load the pipeline" });
  }
});

router.get("/trp-suite/pipeline/summary", async (_req: Request, res: Response) => {
  try {
    await ensureTables();
    const r = rowsOf(await db.execute(sql`SELECT platform, COUNT(*) AS total, COUNT(*) FILTER (WHERE tag = 'untagged') AS untagged FROM trp_pipeline GROUP BY platform`));
    res.json({ platforms: r.map((x) => ({ platform: x.platform, total: Number(x.total), untagged: Number(x.untagged) })) });
  } catch {
    res.status(500).json({ error: "Could not load the totals" });
  }
});

router.post("/trp-suite/pipeline/import", async (req: Request, res: Response) => {
  try {
    await ensureTables();
    const platform = String(req.body?.platform || "");
    const kind = req.body?.kind === "following" ? "following" : "followers";
    const list: any[] = Array.isArray(req.body?.people) ? req.body.people : [];
    if (!PLATFORMS.includes(platform) || list.length === 0) { res.status(400).json({ error: "Choose a platform and a file with people in it" }); return; }
    const seen = new Map<string, { handle: string; name: string; company: string; position: string; url: string }>();
    for (const p of list) {
      const handle = String(p?.handle || "").trim().toLowerCase().slice(0, 200);
      if (!handle) continue;
      seen.set(handle, { handle, name: String(p?.name || "").trim().slice(0, 200), company: String(p?.company || "").trim().slice(0, 200), position: String(p?.position || "").trim().slice(0, 200), url: String(p?.url || "").trim().slice(0, 400) });
    }
    const clean = [...seen.values()];
    if (clean.length === 0) { res.status(400).json({ error: "No people found in that file" }); return; }
    const asFollower = kind === "followers";
    let added = 0;
    for (let i = 0; i < clean.length; i += 400) {
      const chunk = clean.slice(i, i + 400);
      const values = sql.join(chunk.map((c) => sql`(${platform}, ${c.handle}, ${c.name}, ${c.company}, ${c.position}, ${c.url}, ${asFollower}, ${!asFollower})`), sql`, `);
      const out = rowsOf(await db.execute(sql`INSERT INTO trp_pipeline (platform, handle, name, company, position, url, is_follower, is_following) VALUES ${values}
        ON CONFLICT (platform, handle) DO UPDATE SET
          is_follower = trp_pipeline.is_follower OR EXCLUDED.is_follower,
          is_following = trp_pipeline.is_following OR EXCLUDED.is_following,
          name = CASE WHEN EXCLUDED.name <> '' THEN EXCLUDED.name ELSE trp_pipeline.name END,
          company = CASE WHEN EXCLUDED.company <> '' THEN EXCLUDED.company ELSE trp_pipeline.company END,
          position = CASE WHEN EXCLUDED.position <> '' THEN EXCLUDED.position ELSE trp_pipeline.position END,
          url = CASE WHEN EXCLUDED.url <> '' THEN EXCLUDED.url ELSE trp_pipeline.url END
        RETURNING (xmax = 0) AS inserted`));
      added += out.filter((o) => o.inserted === true || o.inserted === "t").length;
    }
    res.json({ ok: true, read: clean.length, added });
  } catch (err) {
    logger.error({ err }, "TRP pipeline import failed");
    res.status(500).json({ error: "Import failed" });
  }
});

router.post("/trp-suite/pipeline/tag", async (req: Request, res: Response) => {
  try {
    await ensureTables();
    const ids: number[] = (Array.isArray(req.body?.ids) ? req.body.ids : [req.body?.id]).map(Number).filter(Boolean);
    const tag = String(req.body?.tag || "");
    if (ids.length === 0 || !TAGS.includes(tag)) { res.status(400).json({ error: "Bad tag" }); return; }
    await db.execute(sql`UPDATE trp_pipeline SET tag = ${tag} WHERE id IN (${sql.join(ids.map((i) => sql`${i}`), sql`, `)})`);
    res.json({ ok: true });
  } catch {
    res.status(500).json({ error: "Could not save that tag" });
  }
});

router.post("/trp-suite/pipeline/note", async (req: Request, res: Response) => {
  try {
    await ensureTables();
    const id = Number(req.body?.id);
    if (!id) { res.status(400).json({ error: "Bad request" }); return; }
    await db.execute(sql`UPDATE trp_pipeline SET note = ${String(req.body?.note || "").slice(0, 1000)} WHERE id = ${id}`);
    res.json({ ok: true });
  } catch {
    res.status(500).json({ error: "Could not save that note" });
  }
});

export default router;
