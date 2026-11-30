import { Router, type IRouter, type Request, type Response, type NextFunction } from "express";
import { sql } from "drizzle-orm";
import { db } from "@workspace/db";
import { logger } from "../lib/logger";

// Studio look scoreboard. Every post made in the Studio is tagged with its look (content.studioLook) and every Monday reel with its motion (content.studioMotion).
// This joins those tags to the Instagram numbers the performance tracker already keeps (post_metrics) and gives the average score per look for one client, so the
// Studio can lean towards the looks that client's followers actually save and comment on. Score = likes + 2 x comments + 3 x saves + 4 x shares, the same as the performance page.
const router: IRouter = Router();

function requireAuth(req: Request, res: Response, next: NextFunction) {
  const appPassword = process.env.APP_PASSWORD;
  if (!appPassword) return next();
  const expected = appPassword.trim().toLowerCase();
  const provided = (req.headers["x-app-password"] as string | undefined)?.trim().toLowerCase();
  if (provided === expected) return next();
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith("Bearer ") && authHeader.slice(7).trim().toLowerCase() === expected) return next();
  res.status(401).json({ error: "Unauthorized" });
}

const rowsOf = (r: unknown): any[] => ((r as any)?.rows ?? r ?? []) as any[];

router.get("/studio/scoreboard", requireAuth, async (req, res) => {
  try {
    const presetId = Number(req.query.presetId) || 0;
    if (!presetId) { res.status(400).json({ error: "presetId needed" }); return; }
    // The metrics table is made by the performance tracker. If it has never run, there is simply nothing to show yet.
    await db.execute(sql`CREATE TABLE IF NOT EXISTS post_metrics (
      scheduled_post_id INTEGER PRIMARY KEY, preset_id INTEGER NOT NULL, ig_media_id TEXT NOT NULL, permalink TEXT,
      likes INTEGER, comments INTEGER, saved INTEGER, shares INTEGER, reach INTEGER, insights_error TEXT NOT NULL DEFAULT '', fetched_at TIMESTAMPTZ NOT NULL DEFAULT now())`);
    const rows = rowsOf(await db.execute(sql`SELECT sp.post_type, sp.content->>'studioLook' AS look, sp.content->>'studioMotion' AS motion,
        m.likes, m.comments, m.saved, m.shares, m.reach
      FROM scheduled_posts sp
      LEFT JOIN post_metrics m ON m.scheduled_post_id = sp.id
      WHERE sp.preset_id = ${presetId} AND sp.status = 'published' AND sp.post_type NOT ILIKE '%story%' AND sp.content->>'studioLook' IS NOT NULL`));
    type Agg = { name: string; posts: number; tracked: number; score: number; reach: number; saved: number; comments: number };
    const agg = (key: "look" | "motion", only: (t: string) => boolean) => {
      const m = new Map<string, Agg>();
      for (const r of rows) {
        const name = String(r[key] || "");
        if (!name || !only(String(r.post_type || ""))) continue;
        const a = m.get(name) ?? { name, posts: 0, tracked: 0, score: 0, reach: 0, saved: 0, comments: 0 };
        a.posts++;
        if (r.likes != null || r.comments != null) {
          a.tracked++;
          a.score += Number(r.likes ?? 0) + 2 * Number(r.comments ?? 0) + 3 * Number(r.saved ?? 0) + 4 * Number(r.shares ?? 0);
          a.reach += Number(r.reach ?? 0);
          a.saved += Number(r.saved ?? 0);
          a.comments += Number(r.comments ?? 0);
        }
        m.set(name, a);
      }
      return [...m.values()].map((a) => ({ ...a, avgScore: a.tracked ? Math.round((a.score / a.tracked) * 10) / 10 : null })).sort((x, y) => (y.avgScore ?? -1) - (x.avgScore ?? -1));
    };
    res.json({ looks: agg("look", (t) => !/reel/i.test(t)), motions: agg("motion", (t) => /reel/i.test(t)) });
  } catch (err) {
    logger.error({ err }, "studio scoreboard failed");
    res.status(500).json({ error: "Could not load the scoreboard" });
  }
});

export default router;
