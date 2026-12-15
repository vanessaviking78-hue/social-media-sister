import { Router, type IRouter, type Request, type Response } from "express";
import { lookup as dnsLookup } from "node:dns/promises";
import multer from "multer";
import { v4 as uuid } from "uuid";
import { db } from "@workspace/db";
import {
  aiSourcePhotosTable,
  aiGeneratedPortraitsTable,
  aiCustomPromptsTable,
  approvalBatchesTable,
  approvalImagesTable,
  contentLibraryTable,
} from "@workspace/db/schema";
import { eq, desc } from "drizzle-orm";
import { objectStorageClient } from "../lib/objectStorage";
import { logger } from "../lib/logger";
import { TEXTBLAZE_PRESETS } from "../lib/textblazePresets";
import { DECNEW_PRESETS } from "../lib/decnewPresets";
import { HOMEOFFICE_PRESETS } from "../lib/homeofficePresets";
import { XMASDECS_PRESETS } from "../lib/xmasdecsPresets";
import { SELFIES_PRESETS } from "../lib/selfiesPresets";
import { DSLR_PRESETS } from "../lib/dslrPresets";
import { STYLISHBW_PRESETS } from "../lib/stylishBwPresets";
import { JILL_PRESETS } from "../lib/jillPresets";
import { SUITS_YOU_SIR_PRESETS } from "../lib/suitsYouSirPresets";
import { SMTH_PRESETS } from "../lib/smthPresets";
import { STOIC_PRESETS } from "../lib/stoicPresets";
import { OSJ_PRESETS } from "../lib/osjPresets";
import { BIZ_PRESETS } from "../lib/bizPresets";
import { ADHD_PRESETS } from "../lib/adhdPresets";
import { VV_SHOOT_PRESETS } from "../lib/vvShootPresets";
import { AI_PORTRAIT_SCENARIOS, PHOTO_STUDIO_PRESETS, INJECTOR_COLLECTION_PRESETS, MEN_STUDIO_PRESETS, RANDOM_PROMPT_PRESETS, NEW_PORTRAITS_PRESETS, JULY_2ND_SHOOT_PRESETS, HOMEWORK_SHOTS_PRESETS, CLASSY_CORPORATE_PRESETS, WINTER_WOOLIES_PRESETS, TWEAKED_PRESETS, AUTUMN_PRESETS, HALLOWEEN_PRESETS, XMAS_PRESETS, XMAS_COUPLES_PRESETS, CASUAL_PRESETS, MIX_PRESETS, DINLEYS_PRESETS, SAME_ROOM_PRESETS, BAILEY_PRESETS, ACADEMY_PRESETS, ROCK_GRANNY_PRESETS, ROCK_GRANNY_COLOUR_PRESETS, NEW_XMAS_PRESETS, REALISTIC_XMAS_PRESETS, TWEAKED_XMAS_PRESETS, TIMELESS_XMAS_PRESETS, HAPPYFACE_XMAS_PRESETS, TEVIOT_XMAS_PRESETS, RYDERWEB_PRESETS } from "../lib/aiPortraitScenarios";
import {
  createJob,
  getJob,
  processPortraitJob,
  regenerateSingleCard,
  removeBackgroundTransparent,
} from "../lib/aiPortraitWorker";
import {
  createMotionJob,
  getMotionJob,
  processMotionJob,
  saveMotionReelToLibrary,
  type CameraMotion,
} from "../lib/motionReelWorker";

const router: IRouter = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 20 * 1024 * 1024 } });

async function uploadBuf(buffer: Buffer, filename: string, folder: string, mime = "image/jpeg"): Promise<string> {
  const bucketId = process.env.DEFAULT_OBJECT_STORAGE_BUCKET_ID;
  if (!bucketId) throw new Error("DEFAULT_OBJECT_STORAGE_BUCKET_ID not set");
  const key = `${folder}/${uuid()}/${filename}`;
  await objectStorageClient.bucket(bucketId).file(key).save(buffer, {
    contentType: mime,
    metadata: { cacheControl: "private, max-age=3600" },
  });
  return `/api/media/${key}`;
}

async function fetchBufFromStorage(urlOrPath: string): Promise<Buffer> {
  const bucketId = process.env.DEFAULT_OBJECT_STORAGE_BUCKET_ID;
  if (!bucketId) throw new Error("DEFAULT_OBJECT_STORAGE_BUCKET_ID not set");
  // Accepts /api/media/<key>, legacy /api/ai-portrait/images/<key>, or GCS https:// URLs
  let key: string;
  if (urlOrPath.startsWith("/api/media/")) {
    key = urlOrPath.slice("/api/media/".length);
  } else if (urlOrPath.startsWith("/api/ai-portrait/images/")) {
    key = urlOrPath.slice("/api/ai-portrait/images/".length);
  } else if (urlOrPath.startsWith("https://storage.googleapis.com/")) {
    const u = new URL(urlOrPath);
    key = u.pathname.slice(1).replace(`${bucketId}/`, "");
  } else {
    throw new Error(`Cannot resolve portrait image path: ${urlOrPath}`);
  }
  const [buffer] = await objectStorageClient.bucket(bucketId).file(key).download();
  return buffer;
}

const PRIVATE_IP_PATTERNS = [
  /^127\./,
  /^10\./,
  /^172\.(1[6-9]|2\d|3[01])\./,
  /^192\.168\./,
  /^169\.254\./,
  /^0\.0\.0\.0/,
  /^::1$/,
  /^fc00:/i,
  /^fe80:/i,
];

export async function validateHost(host: string): Promise<void> {
  const h = host.toLowerCase();
  if (h === "localhost" || h === "metadata.google.internal") {
    throw new Error("URL points to a private or reserved address");
  }
  for (const pattern of PRIVATE_IP_PATTERNS) {
    if (pattern.test(h)) throw new Error("URL points to a private or reserved address");
  }
  try {
    const resolved = await dnsLookup(h, { all: true });
    for (const { address } of resolved) {
      for (const pattern of PRIVATE_IP_PATTERNS) {
        if (pattern.test(address)) throw new Error("URL resolves to a private or reserved address");
      }
    }
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "";
    if (msg.includes("private") || msg.includes("reserved")) throw e;
    throw new Error("Could not resolve URL hostname");
  }
}

async function fetchBufSecure(rawUrl: string): Promise<Buffer> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error("Invalid URL format");
  }
  if (parsed.protocol !== "https:") {
    throw new Error("Only HTTPS URLs are accepted");
  }
  await validateHost(parsed.hostname);

  const MAX_BYTES = 20 * 1024 * 1024;
  const MAX_REDIRECTS = 5;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15_000);

  try {
    let currentUrl = rawUrl;
    for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
      if (hop === MAX_REDIRECTS) throw new Error("Too many redirects");

      const r = await fetch(currentUrl, {
        signal: controller.signal,
        redirect: "manual",
        headers: { "User-Agent": "CyberSuite/1.0 (image-ingestion)" },
      });

      if (r.status >= 300 && r.status < 400) {
        const location = r.headers.get("location");
        if (!location) throw new Error("Redirect with no Location header");
        const redirectParsed = new URL(location, currentUrl);
        if (redirectParsed.protocol !== "https:") throw new Error("Redirect must use HTTPS");
        await validateHost(redirectParsed.hostname);
        currentUrl = redirectParsed.href;
        continue;
      }

      if (!r.ok) throw new Error(`Remote server returned ${r.status}`);
      const contentType = r.headers.get("content-type") ?? "";
      if (!contentType.startsWith("image/")) {
        throw new Error("URL must point to an image (got: " + contentType + ")");
      }
      const rawLength = parseInt(r.headers.get("content-length") ?? "0", 10);
      if (rawLength > MAX_BYTES) throw new Error("Image exceeds 20 MB limit");
      const arrayBuf = await r.arrayBuffer();
      if (arrayBuf.byteLength > MAX_BYTES) throw new Error("Image exceeds 20 MB limit");
      return Buffer.from(arrayBuf);
    }
    throw new Error("Too many redirects");
  } finally {
    clearTimeout(timer);
  }
}

router.post("/ai-portrait/source", upload.single("photo"), async (req: Request, res: Response) => {
  try {
    const file = req.file;
    if (!file) {
      res.status(400).json({ error: "photo file required" });
      return;
    }
    const { clientName = "", notes = "" } = req.body as { clientName?: string; notes?: string };
    const photoUrl = await uploadBuf(file.buffer, "source.jpg", "ai-portraits/source", file.mimetype);
    const [row] = await db
      .insert(aiSourcePhotosTable)
      .values({ clientName, photoUrl, notes })
      .returning();
    res.json(row);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Upload failed";
    req.log.error({ err }, "ai-portrait/source upload failed");
    res.status(500).json({ error: msg });
  }
});

// Vanessa's own saved-prompt library for "Generate without a photo" — lets
// her add new prompts on the fly from the UI instead of needing a code
// change each time. Shared across all clinicians (one list, reused for any).
router.get("/ai-portrait/custom-prompts", async (_req: Request, res: Response) => {
  try {
    const prompts = await db.select().from(aiCustomPromptsTable).orderBy(desc(aiCustomPromptsTable.createdAt));
    res.json({ prompts });
  } catch (err: any) {
    res.status(500).json({ error: err.message || "Failed to load saved prompts" });
  }
});

router.post("/ai-portrait/custom-prompts", async (req: Request, res: Response) => {
  try {
    const { name, promptText } = req.body as { name?: string; promptText?: string };
    if (!name?.trim() || !promptText?.trim()) { res.status(400).json({ error: "Name and prompt text are required" }); return; }
    const [prompt] = await db.insert(aiCustomPromptsTable).values({ name: name.trim(), promptText: promptText.trim() }).returning();
    res.json({ prompt });
  } catch (err: any) {
    res.status(500).json({ error: err.message || "Failed to save prompt" });
  }
});

router.delete("/ai-portrait/custom-prompts/:id", async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
    await db.delete(aiCustomPromptsTable).where(eq(aiCustomPromptsTable.id, id));
    res.json({ ok: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message || "Failed to delete prompt" });
  }
});

router.get("/ai-portrait/scenarios", (_req: Request, res: Response) => {
  res.json(AI_PORTRAIT_SCENARIOS);
});

router.post("/ai-portrait/background-image", upload.single("image"), async (req: Request, res: Response) => {
  try {
    const file = req.file;
    if (!file) {
      res.status(400).json({ error: "image file required" });
      return;
    }
    const imageUrl = await uploadBuf(file.buffer, "background.jpg", "ai-portraits/background", file.mimetype);
    res.json({ url: imageUrl });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Upload failed";
    req.log.error({ err }, "ai-portrait/background-image upload failed");
    res.status(500).json({ error: msg });
  }
});

// Legacy image URL redirect — forwards old /api/ai-portrait/images/<key> URLs
// to the working /api/media/<key> handler which uses the same bucket and key
router.get("/ai-portrait/images/*key", (req: Request, res: Response) => {
  const rawKey = (req.params as Record<string, string | string[]>).key;
  const key = Array.isArray(rawKey) ? rawKey.join("/") : rawKey;
  if (!key) { res.status(400).json({ error: "No key specified" }); return; }
  res.redirect(301, `/api/media/${key}`);
});

router.post("/ai-portrait/generate", async (req: Request, res: Response) => {
  try {
    const { sourcePhotoId, clientName = "", scenarios } = req.body as {
      sourcePhotoId?: number;
      clientName?: string;
      scenarios: Array<{
        id: string;
        scrubColor?: string;
        outfitStyle?: string;
        outfitType?: string;
        backgroundType?: string;
        backdropColor?: string;
        backgroundImageUrl?: string;
        aspectRatio: string;
        textOnly?: boolean;
        cartoon?: boolean;
        cartoonRedraw?: boolean;
        promptVars?: { xmasColour?: string; colour?: string; detail?: string; name?: string; skills?: string; knownAs?: string; hairColour?: string; number?: string; numberColour?: string; outfit?: string; studioColour?: string; customText?: string; month?: string; mixStyle?: string };
      }>;
    };

    if (!Array.isArray(scenarios) || scenarios.length === 0) { res.status(400).json({ error: "scenarios array required" }); return; }
    if (scenarios.length > 30) { res.status(400).json({ error: "Maximum 30 scenarios per job" }); return; }

    const allTextOnly = scenarios.every((s) => s.textOnly);
    if (!sourcePhotoId && !allTextOnly) { res.status(400).json({ error: "sourcePhotoId required" }); return; }

    let resolvedSourcePhotoId = sourcePhotoId;
    let sourceBuf = Buffer.alloc(0);

    if (resolvedSourcePhotoId) {
      const [source] = await db.select().from(aiSourcePhotosTable).where(eq(aiSourcePhotosTable.id, resolvedSourcePhotoId));
      if (!source) { res.status(404).json({ error: "Source photo not found" }); return; }
      sourceBuf = await fetchBufFromStorage(source.photoUrl);
    } else {
      // Text-only generation — no photo uploaded. Insert a placeholder source
      // record purely so the ai_generated_portraits.source_photo_id foreign
      // key has something valid to point at; it's never read as an image.
      const [placeholder] = await db.insert(aiSourcePhotosTable).values({
        clientName: clientName || "",
        uploader: "text-only",
        photoUrl: "",
        notes: "Text-only generation — no photo uploaded",
      }).returning();
      resolvedSourcePhotoId = placeholder.id;
    }

    const jobId = `ap_${Date.now()}_${uuid().slice(0, 8)}`;
    createJob(jobId, scenarios.map((s) => s.id));

    setImmediate(async () => {
      try {
        await processPortraitJob(jobId, sourceBuf, resolvedSourcePhotoId!, clientName, scenarios);
      } catch (err) {
        logger.error({ err, jobId }, "Portrait job failed at top level");
      }
    });

    res.status(202).json({ jobId });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Generate failed";
    req.log.error({ err }, "ai-portrait/generate failed");
    res.status(500).json({ error: msg });
  }
});

router.get("/ai-portrait/jobs/:jobId/status", (req: Request, res: Response) => {
  const job = getJob(String(req.params.jobId));
  if (!job) {
    res.status(404).json({ error: "Job not found or expired" });
    return;
  }
  res.json({ cards: job.cards });
});

router.post("/ai-portrait/:portraitId/save-to-library", async (req: Request, res: Response) => {
  try {
    const portraitId = Number(req.params.portraitId);
    const { applyWatermark = true, clientName: bodyClientName } = req.body as { applyWatermark?: boolean; clientName?: string };

    const [portrait] = await db.select().from(aiGeneratedPortraitsTable).where(eq(aiGeneratedPortraitsTable.id, portraitId));
    if (!portrait) { res.status(404).json({ error: "Portrait not found" }); return; }

    const imageUrl = applyWatermark
      ? (portrait.outputImageUrl ?? portrait.originalImageUrl)
      : (portrait.originalImageUrl ?? portrait.outputImageUrl);

    if (!imageUrl) { res.status(400).json({ error: "Portrait has no output image yet" }); return; }

    const effectiveClientName = bodyClientName?.trim() || portrait.clientName || "Unknown";

    await db.update(aiGeneratedPortraitsTable).set({ savedToLibrary: true }).where(eq(aiGeneratedPortraitsTable.id, portraitId));

    const batchName = `AI Portrait — ${effectiveClientName} — ${new Date().toLocaleDateString("en-GB")}`;
    const token = uuid();
    const [batch] = await db
      .insert(approvalBatchesTable)
      .values({ name: batchName, clientName: effectiveClientName, token, status: "pending" })
      .returning();

    const complianceNote = "This image was generated using artificial intelligence. It does not represent a real photograph. Created in accordance with ASA/CAP guidelines — AI-generated content.";
    await db
      .insert(approvalImagesTable)
      .values({ batchId: batch.id, imageUrl, status: "pending", clientNote: complianceNote });

    res.json({ success: true, batchId: batch.id, approvalToken: token, clientName: effectiveClientName });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Save failed";
    req.log.error({ err }, "ai-portrait/save-to-library failed");
    res.status(500).json({ error: msg });
  }
});

router.post("/ai-portrait/save-batch-to-library", async (req: Request, res: Response) => {
  try {
    const { portraitIds, applyWatermark = true, clientName: bodyClientName } = req.body as {
      portraitIds: number[];
      applyWatermark?: boolean;
      clientName?: string;
    };
    if (!Array.isArray(portraitIds) || portraitIds.length === 0) {
      res.status(400).json({ error: "portraitIds must be a non-empty array" }); return;
    }

    const portraits = await db.select().from(aiGeneratedPortraitsTable)
      .where(eq(aiGeneratedPortraitsTable.status, "success"));
    const matching = portraits.filter((p) => portraitIds.includes(p.id));
    if (matching.length === 0) { res.status(404).json({ error: "No matching portraits found" }); return; }

    const effectiveClientName = bodyClientName?.trim() || matching[0].clientName || "Unknown";

    const toInsert = [];
    for (const portrait of matching) {
      const imageUrl = applyWatermark
        ? (portrait.outputImageUrl ?? portrait.originalImageUrl)
        : (portrait.originalImageUrl ?? portrait.outputImageUrl);
      if (!imageUrl) continue;

      const scenario = AI_PORTRAIT_SCENARIOS.find((s) => s.id === portrait.scenarioId)
        ?? NEW_PORTRAITS_PRESETS.find((s) => s.id === portrait.scenarioId) ?? JULY_2ND_SHOOT_PRESETS.find((s) => s.id === portrait.scenarioId)
        ?? PHOTO_STUDIO_PRESETS.find((s) => s.id === portrait.scenarioId)
        ?? INJECTOR_COLLECTION_PRESETS.find((s) => s.id === portrait.scenarioId)
        ?? MEN_STUDIO_PRESETS.find((s) => s.id === portrait.scenarioId)
              ?? HOMEWORK_SHOTS_PRESETS.find((s) => s.id === portrait.scenarioId)
        ?? CLASSY_CORPORATE_PRESETS.find((s) => s.id === portrait.scenarioId)
        ?? WINTER_WOOLIES_PRESETS.find((s) => s.id === portrait.scenarioId)
        ?? TWEAKED_PRESETS.find((s) => s.id === portrait.scenarioId)
        ?? AUTUMN_PRESETS.find((s) => s.id === portrait.scenarioId)
        ?? HALLOWEEN_PRESETS.find((s) => s.id === portrait.scenarioId)
        ?? XMAS_PRESETS.find((s) => s.id === portrait.scenarioId)
        ?? XMAS_COUPLES_PRESETS.find((s) => s.id === portrait.scenarioId)
        ?? CASUAL_PRESETS.find((s) => s.id === portrait.scenarioId)
        ?? MIX_PRESETS.find((s) => s.id === portrait.scenarioId)
        ?? DINLEYS_PRESETS.find((s) => s.id === portrait.scenarioId)
        ?? SAME_ROOM_PRESETS.find((s) => s.id === portrait.scenarioId)
        ?? BAILEY_PRESETS.find((s) => s.id === portrait.scenarioId)
        ?? ACADEMY_PRESETS.find((s) => s.id === portrait.scenarioId)
        ?? ROCK_GRANNY_PRESETS.find((s) => s.id === portrait.scenarioId)
        ?? ROCK_GRANNY_COLOUR_PRESETS.find((s) => s.id === portrait.scenarioId)
        ?? NEW_XMAS_PRESETS.find((s) => s.id === portrait.scenarioId)
        ?? REALISTIC_XMAS_PRESETS.find((s) => s.id === portrait.scenarioId)
        ?? TWEAKED_XMAS_PRESETS.find((s) => s.id === portrait.scenarioId)
        ?? TIMELESS_XMAS_PRESETS.find((s) => s.id === portrait.scenarioId)
        ?? HAPPYFACE_XMAS_PRESETS.find((s) => s.id === portrait.scenarioId)
        ?? TEVIOT_XMAS_PRESETS.find((s) => s.id === portrait.scenarioId)
        ?? RYDERWEB_PRESETS.find((s) => s.id === portrait.scenarioId)
        ?? TEXTBLAZE_PRESETS.find((s) => s.id === portrait.scenarioId)
        ?? DECNEW_PRESETS.find((s) => s.id === portrait.scenarioId)
        ?? HOMEOFFICE_PRESETS.find((s) => s.id === portrait.scenarioId)
        ?? XMASDECS_PRESETS.find((s) => s.id === portrait.scenarioId)
        ?? SELFIES_PRESETS.find((s) => s.id === portrait.scenarioId)
        ?? DSLR_PRESETS.find((s) => s.id === portrait.scenarioId)
        ?? STYLISHBW_PRESETS.find((s) => s.id === portrait.scenarioId)
        ?? JILL_PRESETS.find((s) => s.id === portrait.scenarioId)
        ?? SUITS_YOU_SIR_PRESETS.find((s) => s.id === portrait.scenarioId)
        ?? SMTH_PRESETS.find((s) => s.id === portrait.scenarioId)
        ?? STOIC_PRESETS.find((s) => s.id === portrait.scenarioId)
        ?? OSJ_PRESETS.find((s) => s.id === portrait.scenarioId)
        ?? BIZ_PRESETS.find((s) => s.id === portrait.scenarioId)
        ?? ADHD_PRESETS.find((s) => s.id === portrait.scenarioId)
        ?? VV_SHOOT_PRESETS.find((s) => s.id === portrait.scenarioId)
        ?? RANDOM_PROMPT_PRESETS.find((s) => s.id === portrait.scenarioId);
      const scenarioName = scenario?.name ?? portrait.scenarioId;

      toInsert.push({
        clientName: effectiveClientName,
        postType: "single",
        caption: scenarioName,
        mediaUrl: imageUrl,
        metadata: {
          source: "ai-portrait",
          scenarioId: portrait.scenarioId,
          scenarioName,
          portraitId: portrait.id,
          hasWatermark: applyWatermark,
        } as Record<string, unknown>,
      });
    }

    if (!toInsert.length) {
      res.status(400).json({ error: "No portraits had a valid image URL" }); return;
    }

    await db.insert(contentLibraryTable).values(toInsert);
    await Promise.all(
      matching.map((p) =>
        db.update(aiGeneratedPortraitsTable).set({ savedToLibrary: true }).where(eq(aiGeneratedPortraitsTable.id, p.id))
      )
    );

    res.json({ success: true, clientName: effectiveClientName, count: toInsert.length });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Batch save failed";
    req.log.error({ err }, "ai-portrait/save-batch-to-library failed");
    res.status(500).json({ error: msg });
  }
});

router.post("/ai-portrait/source-from-url", async (req: Request, res: Response) => {
  try {
    const { photoUrl, clientName = "", notes = "" } = req.body as { photoUrl: string; clientName?: string; notes?: string };
    if (!photoUrl) { res.status(400).json({ error: "photoUrl required" }); return; }

    const imageBuf = await fetchBufSecure(photoUrl);
    const uploadedUrl = await uploadBuf(imageBuf, "source.jpg", "ai-portraits/source", "image/jpeg");

    const [row] = await db
      .insert(aiSourcePhotosTable)
      .values({ clientName, photoUrl: uploadedUrl, notes })
      .returning();

    res.json(row);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "URL ingestion failed";
    req.log.error({ err }, "ai-portrait/source-from-url failed");
    res.status(500).json({ error: msg });
  }
});

router.post("/ai-portrait/:portraitId/animate", async (req: Request, res: Response) => {
  try {
    const portraitId = Number(req.params.portraitId);
    const { cameraMotion = "cinematic-drift", clientName: reqClientName } = req.body as {
      cameraMotion?: CameraMotion;
      clientName?: string;
    };

    const [portrait] = await db
      .select()
      .from(aiGeneratedPortraitsTable)
      .where(eq(aiGeneratedPortraitsTable.id, portraitId));
    if (!portrait) { res.status(404).json({ error: "Portrait not found" }); return; }

    const imageUrl = portrait.originalImageUrl ?? portrait.outputImageUrl;
    if (!imageUrl) { res.status(400).json({ error: "Portrait has no image URL" }); return; }

    const [source] = await db
      .select()
      .from(aiSourcePhotosTable)
      .where(eq(aiSourcePhotosTable.id, portrait.sourcePhotoId));

    const clientName = reqClientName || source?.clientName || "";
    const scenarioName = portrait.scenarioId;

    const imageBuf = await fetchBufFromStorage(imageUrl);
    const imageMime = "image/jpeg";

    const jobId = `mr_${Date.now()}_${uuid().slice(0, 8)}`;
    createMotionJob(jobId);

    setImmediate(async () => {
      try {
        await processMotionJob(jobId, imageBuf, imageMime, cameraMotion, clientName, scenarioName);
      } catch (err) {
        logger.error({ err, jobId }, "processMotionJob wrapper failed");
      }
    });

    res.status(202).json({ jobId });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Animate failed";
    req.log.error({ err }, "ai-portrait/animate failed");
    res.status(500).json({ error: msg });
  }
});

router.get("/ai-portrait/animate/:jobId/status", (req: Request, res: Response) => {
  const job = getMotionJob(req.params.jobId);
  if (!job) { res.status(404).json({ error: "Job not found" }); return; }
  res.json(job);
});

router.post("/ai-portrait/animate/:jobId/save-to-library", async (req: Request, res: Response) => {
  try {
    const { clientName } = req.body as { clientName?: string };
    if (!clientName?.trim()) { res.status(400).json({ error: "clientName required" }); return; }
    const libraryId = await saveMotionReelToLibrary(req.params.jobId, clientName.trim());
    res.json({ ok: true, libraryId });
  } catch (err: any) {
    res.status(500).json({ error: err?.message || "Failed to save reel to library" });
  }
});

router.post("/ai-portrait/:portraitId/regenerate", async (req: Request, res: Response) => {
  try {
    const portraitId = Number(req.params.portraitId);
    const [portrait] = await db.select().from(aiGeneratedPortraitsTable).where(eq(aiGeneratedPortraitsTable.id, portraitId));
    if (!portrait) { res.status(404).json({ error: "Portrait not found" }); return; }

    const [source] = await db.select().from(aiSourcePhotosTable).where(eq(aiSourcePhotosTable.id, portrait.sourcePhotoId));
    if (!source) { res.status(404).json({ error: "Source photo not found" }); return; }

    const jobId = `ap_regen_${Date.now()}_${uuid().slice(0, 8)}`;

    // Create job entry before dispatching async work so polling never races to a 404
    createJob(jobId, [portrait.scenarioId]);
    const _seedJob = getJob(jobId);
    if (_seedJob?.cards[0]) _seedJob.cards[0].portraitId = portraitId;

    setImmediate(async () => {
      try {
        const buf = await fetchBufFromStorage(source.photoUrl);
        await regenerateSingleCard(jobId, portraitId, buf);
      } catch (err) {
        logger.error({ err, jobId, portraitId }, "Regen failed");
      }
    });

    res.status(202).json({ jobId, portraitId });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Regen failed";
    req.log.error({ err }, "ai-portrait/regenerate failed");
    res.status(500).json({ error: msg });
  }
});

router.post("/ai-portrait/remove-background", async (req: Request, res: Response) => {
  try {
    const imageUrl = req.body?.imageUrl;
    if (!imageUrl || typeof imageUrl !== "string") {
      return res.status(400).json({ error: "imageUrl is required" });
    }
    const srcBuf = await fetchBufSecure(imageUrl);
    const processed = await removeBackgroundTransparent(srcBuf);
    const url = await uploadBuf(processed, `${uuid()}.png`, "bg-removed", "image/png");
    res.json({ url });
  } catch (err) {
    logger.warn(`remove-background route failed: ${err instanceof Error ? err.message : String(err)}`);
    res.status(500).json({ error: "Background removal failed" });
  }
});

export default router;
