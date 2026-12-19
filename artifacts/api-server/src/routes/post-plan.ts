import { Router, type IRouter, type Request, type Response, type NextFunction } from "express";
import { sql } from "drizzle-orm";
import { db } from "@workspace/db";
import { logger } from "../lib/logger";
import { ensureTable as ensureMetricsTable } from "./sms-performance";
import { ensureTable as ensureTreatmentsTable } from "./client-treatments";

// POST PLAN. One client at a time: the raw material for "what to post, when to post, what is needed and why it will work".
// This route only gathers the facts (their published posts with Instagram numbers, what is already scheduled, the treatments they
// tick, how many approved photos they have, whether Instagram is connected). The planning itself happens on the page, in
// carousel-generator/src/lib/post-plan-engine.ts, so the wording can change without touching the server.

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
const numOrNull = (v: unknown): number | null => (v == null ? null : Number(v));

router.get("/post-plan/:presetId", requireAuth, async (req, res) => {
  res.set("Cache-Control", "no-store");
  try {
    const presetId = Number(req.params.presetId);
    if (!Number.isInteger(presetId) || presetId <= 0) {
      res.status(400).json({ error: "Pick a client first" });
      return;
    }
    await ensureMetricsTable();
    await ensureTreatmentsTable();

    const presetRows = rowsOf(await db.execute(sql`SELECT id, name, default_post_time, seo_area, brand_notes, target_audience, content_pillars,
        voice_style, (meta_page_access_token IS NOT NULL AND meta_instagram_account_id IS NOT NULL) AS ig_connected
      FROM client_presets WHERE id = ${presetId} LIMIT 1`));
    const preset = presetRows[0];
    if (!preset) {
      res.status(404).json({ error: "I could not find that client" });
      return;
    }

    // Everything they have published in the last eight months that is not a story, with the numbers where Instagram has given them.
    const historyRows = rowsOf(await db.execute(sql`SELECT sp.id, sp.post_type, sp.scheduled_at, sp.content->>'title' AS title,
        left(coalesce(sp.content->>'caption', ''), 600) AS caption,
        m.likes, m.comments, m.saved, m.shares, m.reach, m.fetched_at
      FROM scheduled_posts sp
      LEFT JOIN post_metrics m ON m.scheduled_post_id = sp.id
      WHERE sp.preset_id = ${presetId} AND sp.status = 'published' AND sp.post_type NOT ILIKE '%story%' AND sp.post_type NOT ILIKE '%stories%'
        AND sp.scheduled_at >= now() - interval '240 days'
      ORDER BY sp.scheduled_at DESC LIMIT 400`));

    // What is already lined up, from yesterday onwards, so the plan can tell which days are covered.
    const upcomingRows = rowsOf(await db.execute(sql`SELECT sp.id, sp.post_type, sp.scheduled_at, sp.status, sp.content->>'title' AS title,
        left(coalesce(sp.content->>'caption', ''), 600) AS caption
      FROM scheduled_posts sp
      WHERE sp.preset_id = ${presetId} AND sp.status IN ('pending', 'processing') AND sp.scheduled_at >= now() - interval '1 day'
        AND sp.scheduled_at <= now() + interval '60 days'
      ORDER BY sp.scheduled_at ASC LIMIT 300`));

    const treatmentRows = rowsOf(await db.execute(sql`SELECT treatments_json, other_text FROM client_treatments WHERE client_name = ${String(preset.name)} LIMIT 1`));
    let treatments: string[] = [];
    let treatmentsOther = "";
    if (treatmentRows[0]) {
      try {
        const parsed = JSON.parse(String(treatmentRows[0].treatments_json || "[]"));
        if (Array.isArray(parsed)) treatments = parsed.map((t: unknown) => String(t)).filter(Boolean);
      } catch { /* an unreadable list counts as none ticked */ }
      treatmentsOther = String(treatmentRows[0].other_text || "");
    }

    const photoRows = rowsOf(await db.execute(sql`SELECT count(*)::int AS n
      FROM approval_images ai
      JOIN approval_batches ab ON ab.id = ai.batch_id
      WHERE ai.status = 'approved' AND (ab.preset_id = ${presetId} OR (ab.preset_id IS NULL AND ab.client_name = ${String(preset.name)}))`));

    res.json({
      generatedAt: new Date().toISOString(),
      client: {
        id: Number(preset.id),
        name: String(preset.name),
        defaultPostTime: String(preset.default_post_time || "18:00"),
        area: String(preset.seo_area || ""),
        hasPersonalityNotes: Boolean(String(preset.brand_notes || "").trim() || String(preset.content_pillars || "").trim()),
        igConnected: Boolean(preset.ig_connected),
      },
      treatments,
      treatmentsOther,
      approvedPhotos: Number(photoRows[0]?.n ?? 0),
      history: historyRows.map((r) => ({
        id: Number(r.id),
        type: String(r.post_type || ""),
        at: r.scheduled_at,
        title: String(r.title || ""),
        caption: String(r.caption || ""),
        likes: numOrNull(r.likes),
        comments: numOrNull(r.comments),
        saved: numOrNull(r.saved),
        shares: numOrNull(r.shares),
        reach: numOrNull(r.reach),
        hasData: r.fetched_at != null,
      })),
      upcoming: upcomingRows.map((r) => ({
        id: Number(r.id),
        type: String(r.post_type || ""),
        at: r.scheduled_at,
        status: String(r.status || ""),
        title: String(r.title || ""),
        caption: String(r.caption || ""),
      })),
    });
  } catch (err) {
    logger.error({ err }, `Post plan failed: ${err instanceof Error ? err.message : String(err)}`);
    res.status(500).json({ error: "I could not build the plan. Refresh the page and try again." });
  }
});

export default router;
