import { Router, type IRouter, type Request, type Response, type NextFunction } from "express";
import multer from "multer";
import { openai, toFile } from "@workspace/integrations-openai-ai-server";
import { logger } from "../lib/logger";
import { spawn } from "child_process";
import { writeFile, readFile, unlink, mkdir, rm, readdir, stat, appendFile } from "fs/promises";
import express from "express";
import { tmpdir } from "os";
import { join } from "path";
import { randomUUID } from "crypto";
import { writeCaption } from "../lib/reelsOnWheelsCaption";
import { keepSegments, buildAss, totalLength, type Range } from "../lib/reelsOnWheelsRender";
import { planGraph, fxAss, loadEmoji, LOOKS, type Effects } from "../lib/reelsOnWheelsLooks";
import { findCuts, suggestWallWords, suggestHooks, type Word } from "../lib/reelsOnWheelsAnalyse";
import { planSmart, smartAss, zoomExpr, makeSfx, fontsDir, type SmartPlan } from "../lib/reelsOnWheelsSmart";
import { existsSync } from "fs";
import { fileURLToPath } from "url";
import { db } from "@workspace/db";
import { sql } from "drizzle-orm";
import { objectStorageClient } from "../lib/objectStorage";

const router: IRouter = Router();

// Same access rule as the other private tools: the app password, sent as a header or bearer token.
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

router.use("/reels-on-wheels", requireAuth);

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 300 * 1024 * 1024 } });

// Chunked uploads: a phone sends the video in small pieces so no single request is big enough for
// Cloudflare or a patchy signal to drop. The pieces are joined on the server and used by analyse and render.
const UPLOAD_DIR = join(tmpdir(), "row-uploads");
const ID_RE = /^[0-9a-f-]{36}$/;
const MAX_UPLOAD = 1024 * 1024 * 1024;

async function sweepUploads() {
  try {
    const names = await readdir(UPLOAD_DIR);
    for (const n of names) {
      const p = join(UPLOAD_DIR, n);
      const st = await stat(p).catch(() => null);
      if (st && Date.now() - st.mtimeMs > 3 * 3600 * 1000) await rm(p, { recursive: true, force: true }).catch(() => {});
    }
  } catch { /* folder not made yet */ }
}

router.post("/reels-on-wheels/upload/start", async (_req: Request, res: Response) => {
  try {
    sweepUploads();
    const id = randomUUID();
    await mkdir(join(UPLOAD_DIR, id), { recursive: true });
    res.json({ id });
  } catch (err: any) {
    res.status(500).json({ error: err.message || "Could not start the upload" });
  }
});

router.post(
  "/reels-on-wheels/upload/:id/chunk/:n",
  express.raw({ type: () => true, limit: "12mb" }),
  async (req: Request, res: Response) => {
    try {
      const id = String(req.params.id);
      const n = Number(req.params.n);
      if (!ID_RE.test(id) || !Number.isInteger(n) || n < 0 || n > 400) {
        res.status(400).json({ error: "Bad upload piece" });
        return;
      }
      if (!Buffer.isBuffer(req.body) || !req.body.length) {
        res.status(400).json({ error: "Empty upload piece" });
        return;
      }
      await writeFile(join(UPLOAD_DIR, id, `${String(n).padStart(4, "0")}.part`), req.body);
      res.json({ ok: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message || "Could not save that piece" });
    }
  },
);

router.post("/reels-on-wheels/upload/:id/finish", async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const count = Number(req.body?.count);
    if (!ID_RE.test(id) || !Number.isInteger(count) || count < 1) {
      res.status(400).json({ error: "Bad upload" });
      return;
    }
    const dir = join(UPLOAD_DIR, id);
    const out = join(UPLOAD_DIR, `${id}.bin`);
    await writeFile(out, Buffer.alloc(0));
    let total = 0;
    for (let i = 0; i < count; i++) {
      const part = join(dir, `${String(i).padStart(4, "0")}.part`);
      const b = await readFile(part).catch(() => null);
      if (!b) {
        res.status(400).json({ error: `Piece ${i + 1} of ${count} did not arrive. Try again.` });
        return;
      }
      total += b.length;
      if (total > MAX_UPLOAD) {
        res.status(413).json({ error: "That video is over 1GB. Pick a shorter one." });
        return;
      }
      await appendFile(out, b);
    }
    await rm(dir, { recursive: true, force: true });
    res.json({ ok: true, bytes: total });
  } catch (err: any) {
    res.status(500).json({ error: err.message || "Could not finish the upload" });
  }
});

// Finds the video for a request: an earlier chunked upload, or a file sent directly.
async function inputFor(req: Request, fallbackPath: string): Promise<{ path: string; cleanup: boolean }> {
  const uploadId = String((req.body || {}).uploadId || "");
  if (uploadId) {
    if (!ID_RE.test(uploadId)) throw new Error("Bad upload id");
    const p = join(UPLOAD_DIR, `${uploadId}.bin`);
    await stat(p).catch(() => {
      throw new Error("That upload has expired. Pick the video again.");
    });
    return { path: p, cleanup: false };
  }
  if (!req.file) throw new Error("Send a video");
  await writeFile(fallbackPath, req.file.buffer);
  return { path: fallbackPath, cleanup: true };
}

// Step 1 of the app: a video goes in, the words and the suggested cuts come out.
// Nothing is stored. The finished edit is a later step.
router.post("/reels-on-wheels/analyse", upload.single("video"), async (req: Request, res: Response) => {
  const id = randomUUID();
  const tmpIn = join(tmpdir(), `row-an-${id}`);
  const mp3 = join(tmpdir(), `row-an-${id}.mp3`);
  try {
    const src = await inputFor(req, tmpIn).catch((e) => {
      res.status(400).json({ error: e.message });
      return null;
    });
    if (!src) return;
    // Only the sound is needed: a small mono file, well inside the 25MB limit for transcription.
    await run("ffmpeg", ["-y", "-i", src.path, "-vn", "-ac", "1", "-ar", "16000", "-c:a", "libmp3lame", "-b:a", "48k", mp3]);
    const file = await toFile(await readFile(mp3), "audio.mp3");
    const transcription: any = await openai.audio.transcriptions.create({
      file,
      model: "whisper-1",
      language: "en",
      response_format: "verbose_json",
      timestamp_granularities: ["word"],
    });
    const words: Word[] = (transcription.words || []).map((w: any) => ({ word: w.word, start: w.start, end: w.end }));
    if (!words.length) {
      res.status(422).json({ error: "I could not hear any speech in that video" });
      return;
    }
    const smart = await planSmart(words).catch(() => ({ emphasis: [], cards: [] }));
    res.json({
      smart,
      duration: transcription.duration ?? words[words.length - 1].end,
      words,
      cuts: findCuts(words),
      wallWords: suggestWallWords(words),
      hooks: suggestHooks(words),
    });
  } catch (err: any) {
    logger.error({ err }, "Reels on Wheels analyse failed");
    res.status(500).json({ error: err.message || "Could not analyse that video" });
  } finally {
    for (const p of [tmpIn, mp3]) await unlink(p).catch(() => {});
  }
});

// Caption writer: house voice, reply word, closing question and exactly five hashtags.
router.post("/reels-on-wheels/caption", async (req: Request, res: Response) => {
  try {
    const { transcript, brand, area, replyWord, businessName } = req.body || {};
    if (!transcript || typeof transcript !== "string") {
      res.status(400).json({ error: "transcript is required" });
      return;
    }
    const b = brand === "sms" ? "sms" : "clinic";
    if (b === "clinic" && !String(area || "").trim()) {
      res.status(400).json({ error: "Put your area in first so the hashtags match it" });
      return;
    }
    res.json(await writeCaption({ transcript, brand: b, area, replyWord, businessName }));
  } catch (err: any) {
    logger.error({ err }, "Reels on Wheels caption failed");
    res.status(500).json({ error: err.message || "Could not write the caption" });
  }
});

// Lifts the speaker off the background: a black and white video, white where she is. If the matte
// tools are not on this machine the render carries on without the cutout.
async function makeMatte(src: string, out: string): Promise<boolean> {
  const here = fileURLToPath(new URL(".", import.meta.url));
  const roots = [here, join(here, ".."), join(here, "../.."), join(process.cwd(), "artifacts/api-server")];
  const script = roots.map((r) => join(r, "scripts/person_matte.py")).find((f) => existsSync(f));
  const model = roots.map((r) => join(r, "assets/selfie_segmentation.tflite")).find((f) => existsSync(f));
  if (!script || !model) return false;
  try {
    await run("python3", [script, src, model, out]);
    return existsSync(out);
  } catch (err) {
    logger.warn({ err }, "Reels on Wheels matte unavailable, carrying on without the cutout");
    return false;
  }
}

function run(cmd: string, args: string[]): Promise<string> {
  return new Promise((resolve, reject) => {
    const p = spawn(cmd, args);
    let out = "";
    let err = "";
    p.stdout.on("data", (d) => (out += d.toString()));
    p.stderr.on("data", (d) => (err += d.toString()));
    p.on("error", reject);
    p.on("close", (code) => (code === 0 ? resolve(out) : reject(new Error(`${cmd} failed (${code}): ${err.slice(-600)}`))));
  });
}

async function probe(path: string) {
  const j = JSON.parse(
    await run("ffprobe", ["-v", "error", "-print_format", "json", "-show_streams", "-show_format", path]),
  );
  const v = (j.streams || []).find((s: any) => s.codec_type === "video");
  if (!v) throw new Error("No video found in that file");
  const hasAudio = (j.streams || []).some((s: any) => s.codec_type === "audio");
  let rot = Number(v.tags?.rotate || 0);
  for (const sd of v.side_data_list || []) if (sd.rotation !== undefined) rot = Number(sd.rotation);
  const swap = Math.abs(rot) === 90 || Math.abs(rot) === 270;
  const w = swap ? v.height : v.width;
  const h = swap ? v.width : v.height;
  return { w: Number(w), h: Number(h), duration: Number(j.format?.duration || v.duration || 0), hasAudio };
}

// Renders take a while, and Cloudflare gives up on a request after about 100 seconds. So the render
// runs in the background: the request returns a job id at once and the page checks on it.
type Job = { status: "working" | "done" | "error"; error?: string; path?: string; seconds?: number; at: number };
const jobs = new Map<string, Job>();

router.get("/reels-on-wheels/render/:id/status", (req: Request, res: Response) => {
  const j = jobs.get(String(req.params.id));
  if (!j) {
    res.status(404).json({ error: "I lost track of that reel. Please make it again." });
    return;
  }
  res.json({ status: j.status, error: j.error, seconds: j.seconds });
});

// Saves a finished reel to permanent storage and attaches it to a Reel Planner plan, so Schedule has its video.
router.post("/reels-on-wheels/render/:id/save-to-plan", async (req: Request, res: Response) => {
  try {
    const j = jobs.get(String(req.params.id));
    const planId = Number((req.body || {}).planId);
    if (!Number.isInteger(planId) || planId < 1) { res.status(400).json({ error: "Which plan is this reel for?" }); return; }
    if (!j || j.status !== "done" || !j.path) { res.status(404).json({ error: "That reel is not ready or has expired. Please make it again." }); return; }
    const bucketId = process.env.DEFAULT_OBJECT_STORAGE_BUCKET_ID;
    if (!bucketId) { res.status(500).json({ error: "Video storage is not set up yet." }); return; }
    const exists = await db.execute(sql`SELECT id FROM reel_plans WHERE id = ${planId}`);
    if (!(exists as unknown as { rows?: unknown[] }).rows?.length) { res.status(404).json({ error: "That plan no longer exists." }); return; }
    const buf = await readFile(j.path);
    const key = `reel-planner/finished-${randomUUID()}.mp4`;
    await objectStorageClient.bucket(bucketId).file(key).save(buf, { contentType: "video/mp4", metadata: { cacheControl: "public, max-age=31536000" } });
    const url = `/api/media/${key}`;
    await db.execute(sql`UPDATE reel_plans SET video_url = ${url}, updated_at = NOW() WHERE id = ${planId}`);
    res.json({ ok: true, url });
  } catch (err: any) {
    logger.error({ err }, "reels-on-wheels: save to plan failed");
    res.status(500).json({ error: err.message || "Could not save that reel to the plan." });
  }
});

router.get("/reels-on-wheels/render/:id/file", async (req: Request, res: Response) => {
  const j = jobs.get(String(req.params.id));
  if (!j || j.status !== "done" || !j.path) {
    res.status(404).json({ error: "That reel is not ready." });
    return;
  }
  try {
    const buf = await readFile(j.path);
    res.setHeader("Content-Type", "video/mp4");
    res.setHeader("Content-Disposition", 'attachment; filename="reel.mp4"');
    res.setHeader("X-Reel-Seconds", String(j.seconds ?? 0));
    res.send(buf);
  } catch {
    res.status(404).json({ error: "That reel has expired. Please make it again." });
  }
});

// Applies the cuts you kept, burns the chosen caption style and sparkles, makes a finished MP4.
router.post("/reels-on-wheels/render", upload.single("video"), async (req: Request, res: Response) => {
  const id = randomUUID();
  const inPath = join(tmpdir(), `row-in-${id}`);
  const assPath = join(tmpdir(), `row-${id}.ass`);
  const outPath = join(UPLOAD_DIR, `out-${id}.mp4`);
  let started = false;
  let ok = false;
  try {
    await mkdir(UPLOAD_DIR, { recursive: true });
    const body = req.body || {};
    const src = await inputFor(req, inPath).catch((e) => {
      res.status(400).json({ error: e.message });
      return null;
    });
    if (!src) return;
    const cuts: Range[] = JSON.parse(body.cuts || "[]");
    const words: Word[] = JSON.parse(body.words || "[]");
    const info = await probe(src.path);
    const segs = keepSegments(info.duration, cuts);
    if (!segs.length) {
      res.status(400).json({ error: "Everything was cut. Keep at least some of the video." });
      return;
    }
    const total = totalLength(segs);
    jobs.set(id, { status: "working", at: Date.now() });
    started = true;
    res.json({ jobId: id });
    const sparkle = ["twinkle", "glitter"].includes(body.sparkle) ? body.sparkle : "none";
    const accent = /^#[0-9a-fA-F]{6}$/.test(body.accent || "") ? body.accent : "#FF2E93";
    let fx: Effects = {};
    try { fx = JSON.parse(body.effects || "{}") || {}; } catch { fx = {}; }
    const clean = (t: unknown, n: number) => String(t ?? "").replace(/[^\p{L}\p{N} '!?&.,-]/gu, "").slice(0, n);
    const plan = {
      look: Number.isFinite(Number(body.look)) ? Number(body.look) : -1,
      filter: Number(body.filter ?? 0) || 0,
      effects: fx,
      wallWord: clean(body.wallWord, 14) || "HELLO",
      hook: clean(body.hook, 60),
      replyWord: clean(body.replyWord, 20),
      accent,
    };

    const smart = body.smart === "1";
    let smartPlan: SmartPlan = { emphasis: [], cards: [] };
    if (smart) {
      try { smartPlan = JSON.parse(body.smartPlan || "{}"); } catch { /* use an empty plan */ }
      if (!Array.isArray(smartPlan.emphasis)) smartPlan.emphasis = [];
      if (!Array.isArray(smartPlan.cards)) smartPlan.cards = [];
      plan.look = -1;
      plan.filter = 0;
      fx = {};
      plan.hook = "";
      plan.replyWord = "";
    }
    const FONTS = ["League Spartan", "Poppins", "Anton"];
    const smartFont = FONTS.includes(body.font) ? body.font : "League Spartan";
    const fontsFolder = fontsDir().split("|").find((d) => existsSync(d)) || "";

    const lookDef = plan.look >= 0 ? LOOKS[plan.look] : null;
    const wantCut = body.cutout === "1" && !smart && !!lookDef?.inset && !lookDef.inset.border && !lookDef.band && lookDef.bg !== "blur";
    const mattePath = join(UPLOAD_DIR, `matte-${id}.mp4`);
    const haveMatte = wantCut ? await makeMatte(src.path, mattePath) : false;

    const emoji = fx.emoji?.length ? await loadEmoji(fx.emoji) : [];

    const parts: string[] = [];
    segs.forEach((s, i) => {
      parts.push(`[0:v]trim=start=${s.start.toFixed(3)}:end=${s.end.toFixed(3)},setpts=PTS-STARTPTS[v${i}]`);
      if (info.hasAudio) parts.push(`[0:a]atrim=start=${s.start.toFixed(3)}:end=${s.end.toFixed(3)},asetpts=PTS-STARTPTS[a${i}]`);
    });
    const inputs = segs.map((_, i) => `[v${i}]${info.hasAudio ? `[a${i}]` : ""}`).join("");
    parts.push(`${inputs}concat=n=${segs.length}:v=1:a=${info.hasAudio ? 1 : 0}[${smart ? "cv0" : "cv"}]${info.hasAudio ? "[ca]" : ""}`);
    let smartOut: { ass: string; times: { cards: number[]; ticks: number[]; zooms: number[] } } | null = null;
    if (smart) {
      const ew = Math.floor(info.w / 2) * 2;
      const eh = Math.floor(info.h / 2) * 2;
      smartOut = smartAss(words, segs, smartPlan, 1080, 1920, accent, smartFont);
      const z = zoomExpr(smartOut.times.zooms);
      if (z) parts.push(`[cv0]scale=w='trunc(${ew}*${z}/2)*2':h='trunc(${eh}*${z}/2)*2':eval=frame,crop=${ew}:${eh}[cv]`);
      else parts.push(`[cv0]null[cv]`);
    }

    if (haveMatte) {
      segs.forEach((sg, i) => parts.push(`[1:v]trim=start=${sg.start.toFixed(3)}:end=${sg.end.toFixed(3)},setpts=PTS-STARTPTS[m${i}]`));
      parts.push(`${segs.map((_, i) => `[m${i}]`).join("")}concat=n=${segs.length}:v=1:a=0[mt]`);
    }
    const g = planGraph({ ...plan, cutout: haveMatte, matte: haveMatte ? "[mt]" : undefined, lavfiBase: haveMatte ? 2 : 1 }, segs, total, { w: info.w, h: info.h });
    const extraFiles: string[] = [];
    const esc = (f: string) => f.replace(/\\/g, "/").replace(/:/g, "\\:");
    for (const part of g.parts) {
      if (part.includes("__WALL__")) {
        const wp = join(tmpdir(), `row-${id}-wall.ass`);
        await writeFile(wp, g.wallAss || "");
        extraFiles.push(wp);
        parts.push(part.replace("__WALL__", esc(wp)).replace("__FONTS__", esc(fontsFolder)));
      } else parts.push(part);
    }

    const cap = { style: Number(body.capStyle ?? 0), pos: Number(body.capPos ?? 2), size: Number(body.capSize ?? 1), accent, sparkle } as any;
    await writeFile(assPath, smartOut ? smartOut.ass : buildAss(words, segs, cap, g.w, g.h));
    let cur = g.out;
    const fd = fontsFolder ? `:fontsdir='${esc(fontsFolder)}'` : "";
    parts.push(`${cur}subtitles='${esc(assPath)}'${fd}[cap]`);
    cur = "[cap]";

    const fxPath = join(tmpdir(), `row-${id}-fx.ass`);
    const hasFx = !!plan.hook || Object.entries(fx).some(([k, v]) => k !== "emoji" && v) || !!g.look?.band;
    if (hasFx) {
      await writeFile(fxPath, fxAss({ total, accent, look: g.look, hook: plan.hook, replyWord: plan.replyWord, effects: fx, segs }));
      extraFiles.push(fxPath);
      parts.push(`${cur}subtitles='${esc(fxPath)}'${fd}[fxv]`);
      cur = "[fxv]";
    }

    const args = ["-y", "-i", src.path];
    if (haveMatte) args.push("-i", mattePath);
    for (const l of g.lavfiInputs) args.push("-f", "lavfi", "-i", l);
    const emojiFiles: string[] = [];
    for (const e of emoji) {
      const ep = join(tmpdir(), `row-${id}-${e.code}.png`);
      await writeFile(ep, e.png);
      emojiFiles.push(ep);
      args.push("-loop", "1", "-framerate", "30", "-t", total.toFixed(2), "-i", ep);
    }
    const base = 1 + (haveMatte ? 1 : 0) + g.lavfiInputs.length;
    emoji.forEach((_, k) => {
      const x = Math.round(80 + (k * (g.w - 330)) / Math.max(1, emoji.length - 1 || 1));
      const y = `${Math.round(g.h * 0.72)}-abs(sin(t*3.2+${k * 1.3}))*${220 + k * 40}`;
      parts.push(`${cur}[${base + k}:v]overlay=x=${emoji.length === 1 ? 800 : x}:y='${y}':shortest=1[em${k}]`);
      cur = `[em${k}]`;
    });
    parts.push(`${cur}format=yuv420p[outv]`);

    // sound effects: a whoosh as each card arrives and a pop for each tick and punch-in
    let audioLabel = "[ca]";
    if (smartOut && info.hasAudio) {
      const sfx = await makeSfx(UPLOAD_DIR, run);
      const events: { file: string; t: number; v: number }[] = [
        ...smartOut.times.cards.map((t) => ({ file: sfx.whoosh, t, v: 0.5 })),
        ...smartOut.times.ticks.map((t) => ({ file: sfx.pop, t, v: 0.55 })),
        ...smartOut.times.zooms.filter((t) => !smartOut!.times.cards.some((c) => Math.abs(c - t) < 0.3)).map((t) => ({ file: sfx.pop, t, v: 0.35 })),
      ].slice(0, 24);
      if (events.length) {
        const sb = base + emoji.length;
        events.forEach((e, i) => {
          args.push("-i", e.file);
          const ms = Math.max(0, Math.round((e.t - 0.04) * 1000));
          parts.push(`[${sb + i}:a]adelay=${ms}|${ms},volume=${e.v}[sx${i}]`);
        });
        parts.push(`[ca]${events.map((_, i) => `[sx${i}]`).join("")}amix=inputs=${events.length + 1}:duration=first:normalize=0[ao]`);
        audioLabel = "[ao]";
      }
    }

    args.push("-filter_complex", parts.join(";"), "-map", "[outv]");
    if (info.hasAudio) args.push("-map", audioLabel, "-c:a", "aac", "-b:a", "160k");
    args.push("-c:v", "libx264", "-preset", "fast", "-crf", fx.grain ? "23" : "18", "-pix_fmt", "yuv420p", "-movflags", "+faststart", "-t", total.toFixed(2), outPath);
    try {
      await run("ffmpeg", args);
    } finally {
      for (const f of [...extraFiles, ...emojiFiles, mattePath]) await unlink(f).catch(() => {});
    }

    jobs.set(id, { status: "done", path: outPath, seconds: Number(total.toFixed(1)), at: Date.now() });
    ok = true;
  } catch (err: any) {
    logger.error({ err }, "Reels on Wheels render failed");
    if (started) jobs.set(id, { status: "error", error: err.message || "Could not make the reel", at: Date.now() });
    else if (!res.headersSent) res.status(500).json({ error: err.message || "Could not make the reel" });
  } finally {
    for (const p of [inPath, assPath]) await unlink(p).catch(() => {});
    if (!ok) await unlink(outPath).catch(() => {});
    for (const [k, v] of jobs) if (Date.now() - v.at > 3 * 3600 * 1000) jobs.delete(k);
  }
});

export default router;
