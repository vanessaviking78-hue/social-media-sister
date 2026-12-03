import { GoogleGenAI } from "@google/genai";
import { sql } from "drizzle-orm";
import { db } from "@workspace/db";
import { buildPhotoStudioPrompt } from "./aiPortraitScenarios";
import { bundleByKey } from "./bundleCatalogue";
import { readObject, saveObject } from "./photoshootWorker";
import { fileIntoApprovedPhotos } from "./aiPortraitWorker";
import { objectStorageClient } from "./objectStorage";
import { genOne } from "./xmasshootWorker";
import { logger } from "./logger";

// PHOTO BUNDLES (SNAPS). One selfie in, the chosen bundle (up to ten images) out. Same shape as the Christmas shoot:
// images are saved on the order as they finish, so a half finished order never loses what it has made.

const GAP_MS = 4000;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

type OrderRow = {
  id: string;
  bundle: string;
  colour: string;
  selfie_key: string;
  images: { n: number; label: string; url: string }[];
  client_name?: string;
};

const mimeOf = (k: string) => (k.endsWith(".png") ? "image/png" : k.endsWith(".webp") ? "image/webp" : "image/jpeg");

const running = new Set<string>();

/** Makes whichever of the bundle's images are missing (or just `only` when given). */
export async function runBundleOrder(id: string, only?: number[]): Promise<void> {
  if (running.has(id)) return;
  running.add(id);
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    const o = ((await db.execute(sql`SELECT id, bundle, colour, selfie_key, images, client_name FROM bundleshoot_orders WHERE id = ${id}`)).rows as unknown as OrderRow[])[0];
    if (!o) return;
    const bundle = bundleByKey(o.bundle);
    if (!bundle) {
      await db.execute(sql`UPDATE bundleshoot_orders SET status = 'failed', note = 'Unknown bundle', updated_at = now() WHERE id = ${id}`);
      return;
    }
    if (!apiKey) {
      await db.execute(sql`UPDATE bundleshoot_orders SET status = 'failed', note = 'GEMINI_API_KEY is not set', updated_at = now() WHERE id = ${id}`);
      return;
    }
    await db.execute(sql`UPDATE bundleshoot_orders SET status = 'working', updated_at = now() WHERE id = ${id}`);
    const ai = new GoogleGenAI({ apiKey });
    const buf = await readObject(o.selfie_key);
    const ref = { mimeType: mimeOf(o.selfie_key), data: buf.toString("base64") };
    let images = [...(o.images ?? [])];
    let failed = 0;
    for (let i = 0; i < bundle.presets.length; i++) {
      const n = i + 1;
      if (only ? !only.includes(n) : images.some((x) => x.n === n)) continue;
      const preset = bundle.presets[i];
      try {
        const colour = (o.colour || "").trim();
        const prompt = buildPhotoStudioPrompt(preset, colour || undefined, bundle.aspects?.[i] ?? bundle.aspect, { xmasColour: colour || undefined, scrubColour: colour || undefined });
        const out = await genOne(ai, ref, prompt);
        const key = await saveObject(out, "image/png", `bundle-${bundle.key}-${n}`);
        images = images.filter((x) => x.n !== n);
        images.push({ n, label: preset.name, url: `/api/media/${key}` });
        images.sort((a, b) => a.n - b.n);
        await db.execute(sql`UPDATE bundleshoot_orders SET images = ${JSON.stringify(images)}::jsonb, updated_at = now() WHERE id = ${id}`);
        const cl = (((await db.execute(sql`SELECT client_name FROM bundleshoot_orders WHERE id = ${id}`)).rows[0] as { client_name?: string } | undefined)?.client_name || "").trim();
        if (cl) await fileIntoApprovedPhotos(cl, `/api/media/${key}`);
      } catch (e) {
        failed++;
        logger.warn({ err: e, id, n }, "bundleshoot image failed");
      }
      await sleep(GAP_MS);
    }
    const done = images.length >= bundle.presets.length;
    await db.execute(sql`UPDATE bundleshoot_orders SET status = ${done ? "ready" : "partial"},
      ready_at = CASE WHEN ${done} THEN COALESCE(ready_at, now()) ELSE ready_at END,
      expires_at = CASE WHEN ${done} AND client_name = '' THEN COALESCE(expires_at, now() + interval '30 days') ELSE expires_at END,
      note = ${failed ? `${failed} image(s) failed, press Make missing` : ""}, updated_at = now() WHERE id = ${id}`);
  } catch (e) {
    logger.error({ err: e, id }, "bundleshoot order failed");
    await db.execute(sql`UPDATE bundleshoot_orders SET status = 'failed', note = ${String(e instanceof Error ? e.message : e).slice(0, 300)}, updated_at = now() WHERE id = ${id}`).catch(() => undefined);
  } finally {
    running.delete(id);
  }
}

const keyOf = (url: string) => url.replace(/^\/api\/media\//, "");

/** Deletes the selfie and every image once the 30 days are up, and marks the order expired. Runs hourly. */
export async function sweepExpiredBundles(): Promise<void> {
  try {
    const bucketId = process.env.DEFAULT_OBJECT_STORAGE_BUCKET_ID;
    const rows = (await db.execute(sql`SELECT id, selfie_key, images FROM bundleshoot_orders WHERE expires_at IS NOT NULL AND client_name = '' AND expires_at < now() AND status <> 'expired'`)).rows as unknown as OrderRow[];
    for (const r of rows) {
      if (bucketId) {
        const keys = [r.selfie_key, ...(r.images ?? []).map((i) => keyOf(i.url))].filter(Boolean);
        for (const k of keys) await objectStorageClient.bucket(bucketId).file(k).delete({ ignoreNotFound: true }).catch(() => undefined);
      }
      await db.execute(sql`UPDATE bundleshoot_orders SET status = 'expired', images = '[]'::jsonb, selfie_key = '', updated_at = now() WHERE id = ${r.id}`);
    }
  } catch (e) {
    logger.warn({ err: e }, "bundleshoot expiry sweep failed");
  }
}
