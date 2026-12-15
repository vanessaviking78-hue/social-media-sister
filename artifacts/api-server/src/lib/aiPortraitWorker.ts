import { GoogleGenAI } from "@google/genai";
import sharp from "sharp";
import { v4 as uuid } from "uuid";
import { db } from "@workspace/db";
import { aiGeneratedPortraitsTable, approvalBatchesTable, approvalImagesTable } from "@workspace/db/schema";
import { eq, and } from "drizzle-orm";
import { randomBytes } from "crypto";
import { objectStorageClient } from "./objectStorage";
import { logger } from "./logger";
import { geminiOk, geminiFailed } from "./aiCreditAlert";
import { buildPrompt, buildCustomPrompt, buildPhotoStudioPrompt, buildTextOnlyPrompt, buildCustomTextWithPhotoPrompt, buildCartoonPrompt, AI_PORTRAIT_SCENARIOS, PHOTO_STUDIO_PRESETS, INJECTOR_COLLECTION_PRESETS, MEN_STUDIO_PRESETS, RANDOM_PROMPT_PRESETS, NEW_PORTRAITS_PRESETS, JULY_2ND_SHOOT_PRESETS, HOMEWORK_SHOTS_PRESETS, CLASSY_CORPORATE_PRESETS, WINTER_WOOLIES_PRESETS, TWEAKED_PRESETS, AUTUMN_PRESETS, HALLOWEEN_PRESETS, XMAS_PRESETS, XMAS_COUPLES_PRESETS, CASUAL_PRESETS, MIX_PRESETS, DINLEYS_PRESETS, SAME_ROOM_PRESETS, SAME_ROOM_WITH_ROOM_BASE, SAME_ROOM_BASE, BAILEY_PRESETS, ACADEMY_PRESETS, ROCK_GRANNY_PRESETS, ROCK_GRANNY_COLOUR_PRESETS, NEW_XMAS_PRESETS, REALISTIC_XMAS_PRESETS, TWEAKED_XMAS_PRESETS, TIMELESS_XMAS_PRESETS, HAPPYFACE_XMAS_PRESETS, TEVIOT_XMAS_PRESETS, RYDERWEB_PRESETS } from "./aiPortraitScenarios";
import { TEXTBLAZE_PRESETS } from "./textblazePresets";
import { DECNEW_PRESETS } from "./decnewPresets";
import { HOMEOFFICE_PRESETS } from "./homeofficePresets";
import { XMASDECS_PRESETS, buildXmasDecPrompt } from "./xmasdecsPresets";
import { SELFIES_PRESETS } from "./selfiesPresets";
import { DSLR_PRESETS } from "./dslrPresets";
import { STYLISHBW_PRESETS } from "./stylishBwPresets";
import { JILL_PRESETS } from "./jillPresets";
import { SUITS_YOU_SIR_PRESETS } from "./suitsYouSirPresets";
import { SMTH_PRESETS } from "./smthPresets";
import { STOIC_PRESETS, STOIC_BOOK_NOTE } from "./stoicPresets";
import { OSJ_PRESETS, OSJ_NOTE } from "./osjPresets";
import { BIZ_PRESETS } from "./bizPresets";
import { ADHD_PRESETS } from "./adhdPresets";
import { VV_SHOOT_PRESETS, VV_DRUM_NOTE } from "./vvShootPresets";

// Every photo shoot image goes straight into that client's approved photos, so it shows up under
// "Add approved photos" next to their name with no review step. One batch per client, repeats are skipped.
const approvedFilingQueue = new Map<string, Promise<unknown>>();
export async function fileIntoApprovedPhotos(clientName: string, url: string): Promise<void> {
  const name = (clientName ?? "").trim();
  if (!name || name.toLowerCase() === "unknown" || !url) return;
  const key = name.toLowerCase();
  const run = async () => {
    const batchName = `AI Photo Shoots - ${name}`;
    const [existing] = await db.select().from(approvalBatchesTable)
      .where(and(eq(approvalBatchesTable.name, batchName), eq(approvalBatchesTable.clientName, name)));
    const batch = existing ?? (await db.insert(approvalBatchesTable).values({
      name: batchName, clientName: name, token: randomBytes(6).toString("hex"), expiresAt: null, status: "reviewed",
    }).returning())[0];
    const dupe = await db.select({ id: approvalImagesTable.id }).from(approvalImagesTable)
      .where(and(eq(approvalImagesTable.batchId, batch.id), eq(approvalImagesTable.imageUrl, url)));
    if (dupe.length) return;
    await db.insert(approvalImagesTable).values({ batchId: batch.id, imageUrl: url, status: "approved", clientNote: "" });
  };
  // Run one at a time per client so images landing together don't create two batches.
  const prev = approvedFilingQueue.get(key) ?? Promise.resolve();
  const next = prev.catch(() => undefined).then(run);
  approvedFilingQueue.set(key, next);
  try { await next; } catch (err: unknown) {
    logger.error({ err: err instanceof Error ? err.message : String(err), clientName: name }, "Could not file photo shoot image into approved photos");
  }
}

const GEMINI_MODEL = "gemini-2.5-flash-image";
const REQUEST_GAP_MS = 4_000;
const RATE_LIMIT_BACKOFF_MS = 30_000;
const OVERLOAD_BACKOFF_MS = 8_000;
const MAX_GENERATION_ATTEMPTS = 4;

export type CardStatus = "idle" | "generating" | "success" | "failed" | "rate-limited";

export interface CardState {
  portraitId?: number;
  scenarioId: string;
  status: CardStatus;
  outputImageUrl?: string;
  originalImageUrl?: string;
  failureReason?: string;
  retryAfter?: number;
}

export interface PortraitJob {
  cards: CardState[];
  startedAt: number;
}

const jobs = new Map<string, PortraitJob>();

setInterval(() => {
  const cutoff = Date.now() - 30 * 60_000;
  for (const [id, job] of jobs) {
    if (job.startedAt < cutoff) jobs.delete(id);
  }
}, 10 * 60_000).unref();

export function getJob(jobId: string): PortraitJob | undefined {
  return jobs.get(jobId);
}

export function createJob(jobId: string, scenarioIds: string[]): void {
  jobs.set(jobId, {
    cards: scenarioIds.map((id) => ({ scenarioId: id, status: "idle" })),
    startedAt: Date.now(),
  });
}

async function uploadBuf(buffer: Buffer, filename: string, folder: string, mime = "image/png"): Promise<string> {
  const bucketId = process.env.DEFAULT_OBJECT_STORAGE_BUCKET_ID;
  if (!bucketId) throw new Error("DEFAULT_OBJECT_STORAGE_BUCKET_ID not set");
  const key = `${folder}/${uuid()}/${filename}`;
  await objectStorageClient.bucket(bucketId).file(key).save(buffer, {
    contentType: mime,
    metadata: { cacheControl: "private, max-age=3600" },
  });
  return `/api/media/${key}`;
}

async function fetchBufFromStorageLocal(urlOrPath: string): Promise<Buffer> {
  const bucketId = process.env.DEFAULT_OBJECT_STORAGE_BUCKET_ID;
  if (!bucketId) throw new Error("DEFAULT_OBJECT_STORAGE_BUCKET_ID not set");
  let key: string;
  if (urlOrPath.startsWith("/api/media/")) {
    key = urlOrPath.slice("/api/media/".length);
  } else if (urlOrPath.startsWith("/api/ai-portrait/images/")) {
    key = urlOrPath.slice("/api/ai-portrait/images/".length);
  } else if (urlOrPath.startsWith("https://storage.googleapis.com/")) {
    const u = new URL(urlOrPath);
    key = u.pathname.slice(1).replace(`${bucketId}/`, "");
  } else {
    throw new Error(`Cannot resolve image path: ${urlOrPath}`);
  }
  const [buffer] = await objectStorageClient.bucket(bucketId).file(key).download();
  return buffer;
}

async function applyPhotoroomBackground(buffer: Buffer, colour: string): Promise<Buffer> {
  const apiKey = process.env.PHOTOROOM_API_KEY;
  if (!apiKey) {
    logger.warn("PHOTOROOM_API_KEY not set, skipping Homework Shots background replacement");
    return buffer;
  }
  try {
    const form = new FormData();
    form.append("imageFile", new Blob([buffer], { type: "image/png" }), "portrait.png");
    form.append("removeBackground", "true");
    form.append("background.color", colour);
    const res = await fetch("https://image-api.photoroom.com/v2/edit", {
      method: "POST",
      headers: { "x-api-key": apiKey },
      body: form,
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      logger.warn(`Photoroom background replace failed (${res.status}): ${errText}`);
      return buffer;
    }
    const arrayBuf = await res.arrayBuffer();
    return Buffer.from(arrayBuf);
  } catch (err) {
    logger.warn(`Photoroom background replace threw: ${err instanceof Error ? err.message : String(err)}`);
    return buffer;
  }
}

export async function removeBackgroundTransparent(buffer: Buffer): Promise<Buffer> {
  const apiKey = process.env.PHOTOROOM_API_KEY;
  if (!apiKey) {
    logger.warn("PHOTOROOM_API_KEY not set, skipping background removal");
    return buffer;
  }
  try {
    const form = new FormData();
    form.append("imageFile", new Blob([buffer], { type: "image/png" }), "photo.png");
    form.append("removeBackground", "true");
    form.append("format", "png");
    const res = await fetch("https://image-api.photoroom.com/v2/edit", {
      method: "POST",
      headers: { "x-api-key": apiKey },
      body: form,
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      logger.warn(`Photoroom transparent background removal failed (${res.status}): ${errText}`);
      return buffer;
    }
    const arrayBuf = await res.arrayBuffer();
    return Buffer.from(arrayBuf);
  } catch (err) {
    logger.warn(`Photoroom transparent background removal threw: ${err instanceof Error ? err.message : String(err)}`);
    return buffer;
  }
}

interface ScenarioConfig {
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
  promptVars?: { xmasColour?: string; outfit?: string; detail?: string; colour?: string; name?: string; skills?: string; knownAs?: string; customText?: string; month?: string; mixStyle?: string; scrubs?: string };
}

export async function processPortraitJob(
  jobId: string,
  sourcePhotoBuffer: Buffer,
  sourcePhotoId: number,
  clientName: string,
  scenarios: ScenarioConfig[],
  extraPhotos: Buffer[] = [],
): Promise<void> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    logger.error("GEMINI_API_KEY not set — portrait generation disabled");
    const job = jobs.get(jobId);
    if (job) {
      job.cards = job.cards.map((c) => ({
        ...c,
        status: "failed",
        failureReason: "GEMINI_API_KEY is not configured.",
      }));
    }
    return;
  }

  const genAI = new GoogleGenAI({ apiKey });

  for (let i = 0; i < scenarios.length; i++) {
    const cfg = scenarios[i];
    const job = jobs.get(jobId);
    if (!job) return;

    const cardIdx = job.cards.findIndex((c) => c.scenarioId === cfg.id);
    if (cardIdx === -1) continue;

    const patchCard = (update: Partial<CardState>) => {
      const j = jobs.get(jobId);
      if (!j) return;
      j.cards[cardIdx] = { ...j.cards[cardIdx], ...update };
    };

    patchCard({ status: "generating" });

    // Build prompt — photo studio presets take priority, then custom outfit/background, then legacy scenarios
    let prompt: string;
    let backgroundImageUrl = cfg.backgroundImageUrl;
    // Same Room shots remember their room photo in outfitStyle ("room:<url>") so a regenerate keeps the same room
    // Injector Collection shots (ic-) can also carry an optional clinic room photo the same way
    const usesRoomPhoto = cfg.id.startsWith("sr-") || cfg.id.startsWith("ic-") || cfg.id === "vv-01" || cfg.id === "vv-02" || cfg.id === "sto-01" || cfg.id.startsWith("osj-");
    if (usesRoomPhoto && !backgroundImageUrl && cfg.outfitStyle?.startsWith("room:")) {
      backgroundImageUrl = cfg.outfitStyle.slice(5);
    }
    const sameRoomStyle = usesRoomPhoto && backgroundImageUrl ? `room:${backgroundImageUrl}` : undefined;

    let photoStudioPreset;
    try {
      photoStudioPreset =
        NEW_PORTRAITS_PRESETS.find((p) => p.id === cfg.id) ??
        JULY_2ND_SHOOT_PRESETS.find((p) => p.id === cfg.id) ??
        PHOTO_STUDIO_PRESETS.find((p) => p.id === cfg.id) ??
        INJECTOR_COLLECTION_PRESETS.find((p) => p.id === cfg.id) ??
        MEN_STUDIO_PRESETS.find((p) => p.id === cfg.id) ??
        HOMEWORK_SHOTS_PRESETS.find((p) => p.id === cfg.id) ??
        CLASSY_CORPORATE_PRESETS.find((p) => p.id === cfg.id) ??
        WINTER_WOOLIES_PRESETS.find((p) => p.id === cfg.id) ??
        TWEAKED_PRESETS.find((p) => p.id === cfg.id) ??
        AUTUMN_PRESETS.find((p) => p.id === cfg.id) ??
        HALLOWEEN_PRESETS.find((p) => p.id === cfg.id) ??
        XMAS_PRESETS.find((p) => p.id === cfg.id) ??
        XMAS_COUPLES_PRESETS.find((p) => p.id === cfg.id) ??
        CASUAL_PRESETS.find((p) => p.id === cfg.id) ??
        MIX_PRESETS.find((p) => p.id === cfg.id) ??
        DINLEYS_PRESETS.find((p) => p.id === cfg.id) ??
        SAME_ROOM_PRESETS.find((p) => p.id === cfg.id) ??
        BAILEY_PRESETS.find((p) => p.id === cfg.id) ??
        ACADEMY_PRESETS.find((p) => p.id === cfg.id) ??
        ROCK_GRANNY_PRESETS.find((p) => p.id === cfg.id) ??
        ROCK_GRANNY_COLOUR_PRESETS.find((p) => p.id === cfg.id) ??
        NEW_XMAS_PRESETS.find((p) => p.id === cfg.id) ??
        REALISTIC_XMAS_PRESETS.find((p) => p.id === cfg.id) ??
        TWEAKED_XMAS_PRESETS.find((p) => p.id === cfg.id) ??
        TIMELESS_XMAS_PRESETS.find((p) => p.id === cfg.id) ??
        HAPPYFACE_XMAS_PRESETS.find((p) => p.id === cfg.id) ??
        TEVIOT_XMAS_PRESETS.find((p) => p.id === cfg.id) ??
        RYDERWEB_PRESETS.find((p) => p.id === cfg.id) ??
        TEXTBLAZE_PRESETS.find((p) => p.id === cfg.id) ??
        DECNEW_PRESETS.find((p) => p.id === cfg.id) ??
        HOMEOFFICE_PRESETS.find((p) => p.id === cfg.id) ??
        SELFIES_PRESETS.find((p) => p.id === cfg.id) ??
        DSLR_PRESETS.find((p) => p.id === cfg.id) ??
        VV_SHOOT_PRESETS.find((p) => p.id === cfg.id) ??
        STYLISHBW_PRESETS.find((p) => p.id === cfg.id) ??
        JILL_PRESETS.find((p) => p.id === cfg.id) ??
        SUITS_YOU_SIR_PRESETS.find((p) => p.id === cfg.id) ??
        SMTH_PRESETS.find((p) => p.id === cfg.id) ??
        STOIC_PRESETS.find((p) => p.id === cfg.id) ??
        OSJ_PRESETS.find((p) => p.id === cfg.id) ??
        BIZ_PRESETS.find((p) => p.id === cfg.id) ??
        ADHD_PRESETS.find((p) => p.id === cfg.id) ??
        RANDOM_PROMPT_PRESETS.find((p) => p.id === cfg.id);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      logger.error({ jobId, scenarioId: cfg.id, err: msg }, "Preset lookup crashed before generation started");
      patchCard({ status: "failed", failureReason: `Preset lookup error: ${msg}` });
      continue;
    }

    if (cfg.cartoon) {
      prompt = buildCartoonPrompt(cfg.promptVars?.customText || "", cfg.aspectRatio, !cfg.textOnly, !!cfg.cartoonRedraw);
    } else if (cfg.textOnly && cfg.id.startsWith("xd-") && XMASDECS_PRESETS.some((p) => p.id === cfg.id)) {
      prompt = buildXmasDecPrompt(XMASDECS_PRESETS.find((p) => p.id === cfg.id)!, cfg.promptVars?.xmasColour, cfg.promptVars?.customText, cfg.aspectRatio);
    } else if (cfg.textOnly) {
      prompt = buildTextOnlyPrompt(cfg.promptVars?.customText || "", cfg.aspectRatio);
    } else if (photoStudioPreset) {
      // Outfit choice is saved in outfitStyle so a regenerate keeps the same outfit
      const studioVars = photoStudioPreset.hasOutfit && !cfg.promptVars?.outfit?.trim() && cfg.outfitStyle
        ? { ...(cfg.promptVars ?? {}), outfit: cfg.outfitStyle }
        : cfg.promptVars;
      prompt = buildPhotoStudioPrompt(photoStudioPreset, cfg.scrubColor, cfg.aspectRatio, studioVars);
    } else if (cfg.outfitType) {
      prompt = buildCustomPrompt({
        outfitType: cfg.outfitType as Parameters<typeof buildCustomPrompt>[0]["outfitType"],
        backgroundType: (cfg.backgroundType ?? "white-studio") as Parameters<typeof buildCustomPrompt>[0]["backgroundType"],
        scrubColor: cfg.scrubColor,
        backdropColor: cfg.backdropColor,
        aspectRatio: cfg.aspectRatio,
      });
    } else if (cfg.outfitStyle?.startsWith("{")) {
      // Regen of a custom portrait — outfitStyle stores the original config as JSON
      try {
        const parsed = JSON.parse(cfg.outfitStyle) as {
          outfitType?: string; backgroundType?: string;
          scrubColor?: string; backdropColor?: string; backgroundImageUrl?: string;
        };
        if (parsed.backgroundImageUrl && !backgroundImageUrl) backgroundImageUrl = parsed.backgroundImageUrl;
        prompt = buildCustomPrompt({
          outfitType: (parsed.outfitType ?? "white-shirt-jeans") as Parameters<typeof buildCustomPrompt>[0]["outfitType"],
          backgroundType: (parsed.backgroundType ?? "white-studio") as Parameters<typeof buildCustomPrompt>[0]["backgroundType"],
          scrubColor: cfg.scrubColor ?? parsed.scrubColor,
          backdropColor: parsed.backdropColor,
          aspectRatio: cfg.aspectRatio,
        });
      } catch {
        prompt = buildCustomPrompt({ outfitType: "white-shirt-jeans", backgroundType: "white-studio", aspectRatio: cfg.aspectRatio });
      }
    } else if (cfg.promptVars?.customText?.trim()) {
        prompt = buildCustomTextWithPhotoPrompt(cfg.promptVars.customText, cfg.aspectRatio);
      } else {
      const scenario = AI_PORTRAIT_SCENARIOS.find((s) => s.id === cfg.id);
      if (!scenario) {
        patchCard({ status: "failed", failureReason: "Unknown scenario id." });
        continue;
      }
      prompt = buildPrompt(scenario, cfg.scrubColor, cfg.outfitStyle, cfg.aspectRatio);
    }

    // Same Room shots with an uploaded room photo: place the clinician into that room instead of keeping her own background.
    if (cfg.id.startsWith("sr-") && backgroundImageUrl && !cfg.textOnly) {
      prompt = prompt.replace(SAME_ROOM_BASE, SAME_ROOM_WITH_ROOM_BASE);
    }
    // Injector Collection shots with an uploaded clinic room photo: keep her outfit and pose from the preset but set her in that room.
    if (cfg.id.startsWith("ic-") && backgroundImageUrl && !cfg.textOnly) {
      prompt = `You are given two reference photos. The FIRST photo is the clinician. The SECOND photo is her own clinic room. Create one new photograph of the clinician from the first photo inside the room from the second photo. Keep the second photo's room, walls, floor, furniture, objects, window light, colours and atmosphere exactly as they are, with nothing added to or removed from the room, and match its camera angle, perspective, scale and lighting so she looks genuinely photographed there, with correct shadows and grounding. Wherever the description below mentions a location, corridor, treatment room, set or background, use the room from the second photo instead and ignore the first photo's background completely. Keep the outfit, pose, expression, props and mood described below, and keep her face, skin tone, freckles, eye colour, hairstyle and body shape exactly the same as the first photo.\n\n${prompt}`;
    }

    // VV- SHOOT drum shots: the second photo is her drum kit, used exactly as shown.
    if ((cfg.id === "vv-01" || cfg.id === "vv-02") && backgroundImageUrl && !cfg.textOnly) {
      prompt = `${VV_DRUM_NOTE}${prompt}`;
    }

    // STOIC book shot: the second photo is the book cover, used exactly as shown.
    if (cfg.id === "sto-01" && backgroundImageUrl && !cfg.textOnly) {
      prompt = `${STOIC_BOOK_NOTE}${prompt}`;
    }

    // OFFSHOULDER shots: the second photo is a collage of her tattoo sleeve, dog and husband.
    if (cfg.id.startsWith("osj-") && backgroundImageUrl && !cfg.textOnly) {
      prompt = `${OSJ_NOTE}${prompt}`;
    }

    // Detect actual MIME type from buffer bytes so non-JPEG uploads work correctly.
    // Skipped entirely for text-only jobs, which have no real source photo buffer.
    const formatToMime: Record<string, string> = {
      jpeg: "image/jpeg",
      png: "image/png",
      webp: "image/webp",
      gif: "image/gif",
    };
    let sourceMime = "image/jpeg";
    let base64Photo = "";
    if (!cfg.textOnly) {
      const sharpMeta = await sharp(sourcePhotoBuffer).metadata();
      sourceMime = formatToMime[sharpMeta.format ?? ""] ?? "image/jpeg";
      base64Photo = sourcePhotoBuffer.toString("base64");
    }

    // Fetch uploaded background image when "upload-own" background type is used
    let backgroundImagePart: { inlineData: { mimeType: string; data: string } } | null = null;
    if (backgroundImageUrl) {
      try {
        const bgBuf = await fetchBufFromStorageLocal(backgroundImageUrl);
        const bgMeta = await sharp(bgBuf).metadata();
        const bgMime = formatToMime[bgMeta.format ?? ""] ?? "image/jpeg";
        backgroundImagePart = { inlineData: { mimeType: bgMime, data: bgBuf.toString("base64") } };
      } catch (e) {
        logger.warn({ err: e, backgroundImageUrl }, `Failed to fetch background image — generating without it: ${e instanceof Error ? e.message : String(e)}`);
      }
    }

    // Extra photos of the same woman help the likeness. They are only sent when the caller supplies them.
    const extraRefParts: { inlineData: { mimeType: string; data: string } }[] = [];
    for (const eb of extraPhotos) {
      try {
        const em = await sharp(eb).metadata();
        extraRefParts.push({ inlineData: { mimeType: ({ jpeg: "image/jpeg", png: "image/png", webp: "image/webp" } as Record<string, string>)[em.format ?? ""] ?? "image/jpeg", data: eb.toString("base64") } });
      } catch { /* skip a photo that will not open */ }
    }

    let attempt = 0;
    let succeeded = false;

        while (attempt < MAX_GENERATION_ATTEMPTS && !succeeded) {
      try {
        const result = await genAI.models.generateContent({
          model: GEMINI_MODEL,
          contents: [
            {
              role: "user",
              parts: [
                ...(cfg.textOnly ? [] : [{ inlineData: { mimeType: sourceMime, data: base64Photo } }]),
                ...(cfg.textOnly ? [] : extraRefParts),
                ...(backgroundImagePart ? [backgroundImagePart] : []),
                { text: !cfg.textOnly && extraRefParts.length ? `${prompt}\n\nThe first image is the main reference. The ${extraRefParts.length === 1 ? "other image shows" : "other images show"} the same woman from another angle, use ${extraRefParts.length === 1 ? "it" : "them"} to keep her face, features, skin tone and hairstyle exactly accurate. It is one woman only.` : prompt },
              ],
            },
          ],
          config: { responseModalities: ["IMAGE", "TEXT"] },
        });

        const parts = result.candidates?.[0]?.content?.parts ?? [];
        const imagePart = parts.find((p: { inlineData?: { mimeType?: string; data?: string } }) => p.inlineData?.mimeType?.startsWith("image/"));

        if (!imagePart?.inlineData?.data) {
          throw new Error("Gemini returned no image in response.");
        }

        let imgBuffer = Buffer.from(imagePart.inlineData.data, "base64");

        if (cfg.promptVars?.colour?.trim()) {
          imgBuffer = await applyPhotoroomBackground(imgBuffer, cfg.promptVars.colour.trim());
        }

        const originalUrl = await uploadBuf(imgBuffer, `portrait-${cfg.id}-original.png`, "ai-portraits/original");
        const outputUrl = originalUrl;

        const storedOutfitStyle = cfg.outfitType
          ? JSON.stringify({ outfitType: cfg.outfitType, backgroundType: cfg.backgroundType, backdropColor: cfg.backdropColor, backgroundImageUrl })
          : (sameRoomStyle ?? cfg.outfitStyle);

        const [row] = await db
          .insert(aiGeneratedPortraitsTable)
          .values({
            clientName,
            sourcePhotoId,
            scenarioId: cfg.id,
            prompt,
            scrubColor: cfg.scrubColor,
            outfitStyle: storedOutfitStyle,
            aspectRatio: cfg.aspectRatio,
            originalImageUrl: originalUrl,
            outputImageUrl: outputUrl,
            hasWatermark: false,
            status: "success",
          })
          .returning();

        void geminiOk();
        await fileIntoApprovedPhotos(clientName, originalUrl);
        patchCard({ status: "success", outputImageUrl: outputUrl, originalImageUrl: originalUrl, portraitId: row.id });
        succeeded = true;
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        void geminiFailed(msg);
      const is429 = msg.includes("429") || msg.toLowerCase().includes("quota") || msg.toLowerCase().includes("rate");
        const is503 = msg.includes("503") || msg.toLowerCase().includes("unavailable") || msg.toLowerCase().includes("overloaded") || msg.toLowerCase().includes("high demand");
            const isRetryable = is429 || is503;

            if (isRetryable && attempt < MAX_GENERATION_ATTEMPTS - 1) {
                    const backoffMs = is429 ? RATE_LIMIT_BACKOFF_MS : OVERLOAD_BACKOFF_MS;
                    patchCard({ status: "rate-limited", retryAfter: Date.now() + backoffMs });
                    logger.warn({ jobId, scenarioId: cfg.id, attempt, reason: is429 ? "rate-limit" : "model-overloaded" }, "Retrying Gemini call after transient error");
                    await new Promise((r) => setTimeout(r, backoffMs));
                    patchCard({ status: "generating", retryAfter: undefined });
                    attempt++;
        } else {
          logger.error({ jobId, scenarioId: cfg.id, err: msg }, "Portrait generation failed");

          const [failedRow] = await db
            .insert(aiGeneratedPortraitsTable)
            .values({
              clientName,
              sourcePhotoId,
              scenarioId: cfg.id,
              prompt,
              scrubColor: cfg.scrubColor,
              outfitStyle: cfg.outfitType ? JSON.stringify({ outfitType: cfg.outfitType, backgroundType: cfg.backgroundType, backdropColor: cfg.backdropColor, backgroundImageUrl }) : (sameRoomStyle ?? cfg.outfitStyle),
              aspectRatio: cfg.aspectRatio,
              status: "failed",
              failureReason: msg,
            })
            .returning()
            .catch(() => [] as typeof aiGeneratedPortraitsTable.$inferSelect[]);

          patchCard({ status: "failed", failureReason: msg, portraitId: failedRow?.id });
          break;
        }
      }
    }

    if (i < scenarios.length - 1) {
      await new Promise((r) => setTimeout(r, REQUEST_GAP_MS));
    }
  }
}

export async function regenerateSingleCard(
  jobId: string,
  portraitId: number,
  sourcePhotoBuffer: Buffer,
): Promise<void> {
  const portrait = await db.query.aiGeneratedPortraitsTable.findFirst({
    where: eq(aiGeneratedPortraitsTable.id, portraitId),
  });
  if (!portrait) return;

  const job = jobs.get(jobId) ?? ({ cards: [], startedAt: Date.now() } as PortraitJob);
  if (!jobs.has(jobId)) jobs.set(jobId, job);

  let card = job.cards.find((c) => c.portraitId === portraitId || c.scenarioId === portrait.scenarioId);
  if (!card) {
    job.cards.push({ scenarioId: portrait.scenarioId, status: "idle", portraitId });
    card = job.cards[job.cards.length - 1];
  }

  await processPortraitJob(
    jobId,
    sourcePhotoBuffer,
    portrait.sourcePhotoId,
    portrait.clientName,
    [{ id: portrait.scenarioId, scrubColor: portrait.scrubColor ?? undefined, outfitStyle: portrait.outfitStyle ?? undefined, aspectRatio: portrait.aspectRatio }],
  );

  const updatedJob = jobs.get(jobId);
  const updatedCard = updatedJob?.cards.find((c) => c.scenarioId === portrait.scenarioId);

  if (updatedCard?.status === "success" && updatedCard.portraitId && updatedCard.portraitId !== portraitId) {
    const newRow = await db.query.aiGeneratedPortraitsTable.findFirst({
      where: eq(aiGeneratedPortraitsTable.id, updatedCard.portraitId),
    });
    if (newRow) {
      await db
        .update(aiGeneratedPortraitsTable)
        .set({
          status: "success",
          outputImageUrl: newRow.outputImageUrl,
          originalImageUrl: newRow.originalImageUrl,
          failureReason: null,
        })
        .where(eq(aiGeneratedPortraitsTable.id, portraitId))
        .catch(() => {});
      await db
        .delete(aiGeneratedPortraitsTable)
        .where(eq(aiGeneratedPortraitsTable.id, updatedCard.portraitId))
        .catch(() => {});
      const jobRef = jobs.get(jobId);
      if (jobRef) {
        const cardIdx = jobRef.cards.findIndex((c) => c.scenarioId === portrait.scenarioId);
        if (cardIdx !== -1) jobRef.cards[cardIdx].portraitId = portraitId;
      }
    }
  } else if (updatedCard?.status === "failed") {
    await db
      .update(aiGeneratedPortraitsTable)
      .set({ status: "failed", failureReason: updatedCard.failureReason ?? "Unknown error" })
      .where(eq(aiGeneratedPortraitsTable.id, portraitId))
      .catch(() => {});
  }
}
