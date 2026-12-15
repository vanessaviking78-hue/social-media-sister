import { Router, type IRouter, type Request, type Response, type NextFunction } from "express";
import multer from "multer";
import { openai, toFile } from "@workspace/integrations-openai-ai-server";
import { convertToWav } from "@workspace/integrations-openai-ai-server/audio";
import { logger } from "../lib/logger";
import { spawn } from "child_process";
import { writeFile, readFile, unlink } from "fs/promises";
import { tmpdir } from "os";
import { join } from "path";
import { randomUUID } from "crypto";
import { writeCaption } from "../lib/reelsOnWheelsCaption";
import { keepSegments, buildAss, totalLength, type Range } from "../lib/reelsOnWheelsRender";
import { planGraph, fxAss, loadEmoji, type Effects } from "../lib/reelsOnWheelsLooks";
import { findCuts, suggestWallWords, suggestHooks, type Word } from "../lib/reelsOnWheelsAnalyse";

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

// Step 1 of the app: a video goes in, the words and the suggested cuts come out.
// Nothing is stored. The finished edit is a later step.
router.post("/reels-on-wheels/analyse", upload.single("video"), async (req: Request, res: Response) => {
  try {
    if (!req.file) {
      res.status(400).json({ error: "Send a video in the 'video' field" });
      return;
    }
    const wav = await convertToWav(req.file.buffer);
    const file = await toFile(wav, "audio.wav");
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
    res.json({
      duration: transcription.duration ?? words[words.length - 1].end,
      words,
      cuts: findCuts(words),
      wallWords: suggestWallWords(words),
      hooks: suggestHooks(words),
    });
  } catch (err: any) {
    logger.error({ err }, "Reels on Wheels analyse failed");
    res.status(500).json({ error: err.message || "Could not analyse that video" });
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

// Applies the cuts you kept, burns the chosen caption style and sparkles, returns a finished MP4.
router.post("/reels-on-wheels/render", upload.single("video"), async (req: Request, res: Response) => {
  const id = randomUUID();
  const inPath = join(tmpdir(), `row-in-${id}`);
  const assPath = join(tmpdir(), `row-${id}.ass`);
  const outPath = join(tmpdir(), `row-out-${id}.mp4`);
  try {
    if (!req.file) {
      res.status(400).json({ error: "Send a video in the 'video' field" });
      return;
    }
    const body = req.body || {};
    const cuts: Range[] = JSON.parse(body.cuts || "[]");
    const words: Word[] = JSON.parse(body.words || "[]");
    await writeFile(inPath, req.file.buffer);
    const info = await probe(inPath);
    const segs = keepSegments(info.duration, cuts);
    if (!segs.length) {
      res.status(400).json({ error: "Everything was cut. Keep at least some of the video." });
      return;
    }
    const total = totalLength(segs);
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

    const emoji = fx.emoji?.length ? await loadEmoji(fx.emoji) : [];

    const parts: string[] = [];
    segs.forEach((s, i) => {
      parts.push(`[0:v]trim=start=${s.start.toFixed(3)}:end=${s.end.toFixed(3)},setpts=PTS-STARTPTS[v${i}]`);
      if (info.hasAudio) parts.push(`[0:a]atrim=start=${s.start.toFixed(3)}:end=${s.end.toFixed(3)},asetpts=PTS-STARTPTS[a${i}]`);
    });
    const inputs = segs.map((_, i) => `[v${i}]${info.hasAudio ? `[a${i}]` : ""}`).join("");
    parts.push(`${inputs}concat=n=${segs.length}:v=1:a=${info.hasAudio ? 1 : 0}[cv]${info.hasAudio ? "[ca]" : ""}`);

    const g = planGraph(plan, segs, total, { w: info.w, h: info.h });
    const extraFiles: string[] = [];
    const esc = (f: string) => f.replace(/\\/g, "/").replace(/:/g, "\\:");
    for (const part of g.parts) {
      if (part.includes("__WALL__")) {
        const wp = join(tmpdir(), `row-${id}-wall.ass`);
        await writeFile(wp, g.wallAss || "");
        extraFiles.push(wp);
        parts.push(part.replace("__WALL__", esc(wp)));
      } else parts.push(part);
    }

    const cap = { style: Number(body.capStyle ?? 0), pos: Number(body.capPos ?? 2), size: Number(body.capSize ?? 1), accent, sparkle } as any;
    await writeFile(assPath, buildAss(words, segs, cap, g.w, g.h));
    let cur = g.out;
    parts.push(`${cur}subtitles='${esc(assPath)}'[cap]`);
    cur = "[cap]";

    const fxPath = join(tmpdir(), `row-${id}-fx.ass`);
    const hasFx = !!plan.hook || Object.entries(fx).some(([k, v]) => k !== "emoji" && v) || !!g.look?.band;
    if (hasFx) {
      await writeFile(fxPath, fxAss({ total, accent, look: g.look, hook: plan.hook, replyWord: plan.replyWord, effects: fx, segs }));
      extraFiles.push(fxPath);
      parts.push(`${cur}subtitles='${esc(fxPath)}'[fxv]`);
      cur = "[fxv]";
    }

    const args = ["-y", "-i", inPath];
    for (const l of g.lavfiInputs) args.push("-f", "lavfi", "-i", l);
    const emojiFiles: string[] = [];
    for (const e of emoji) {
      const ep = join(tmpdir(), `row-${id}-${e.code}.png`);
      await writeFile(ep, e.png);
      emojiFiles.push(ep);
      args.push("-loop", "1", "-framerate", "30", "-t", total.toFixed(2), "-i", ep);
    }
    const base = 1 + g.lavfiInputs.length;
    emoji.forEach((_, k) => {
      const x = Math.round(80 + (k * (g.w - 330)) / Math.max(1, emoji.length - 1 || 1));
      const y = `${Math.round(g.h * 0.72)}-abs(sin(t*3.2+${k * 1.3}))*${220 + k * 40}`;
      parts.push(`${cur}[${base + k}:v]overlay=x=${emoji.length === 1 ? 800 : x}:y='${y}':shortest=1[em${k}]`);
      cur = `[em${k}]`;
    });
    parts.push(`${cur}format=yuv420p[outv]`);

    args.push("-filter_complex", parts.join(";"), "-map", "[outv]");
    if (info.hasAudio) args.push("-map", "[ca]", "-c:a", "aac", "-b:a", "160k");
    args.push("-c:v", "libx264", "-preset", "veryfast", "-crf", fx.grain ? "27" : "22", "-pix_fmt", "yuv420p", "-movflags", "+faststart", "-t", total.toFixed(2), outPath);
    try {
      await run("ffmpeg", args);
    } finally {
      for (const f of [...extraFiles, ...emojiFiles]) await unlink(f).catch(() => {});
    }

    const buf = await readFile(outPath);
    res.setHeader("Content-Type", "video/mp4");
    res.setHeader("Content-Disposition", 'attachment; filename="reel.mp4"');
    res.setHeader("X-Reel-Seconds", totalLength(segs).toFixed(1));
    res.send(buf);
  } catch (err: any) {
    logger.error({ err }, "Reels on Wheels render failed");
    res.status(500).json({ error: err.message || "Could not make the reel" });
  } finally {
    for (const p of [inPath, assPath, outPath]) await unlink(p).catch(() => {});
  }
});

export default router;
