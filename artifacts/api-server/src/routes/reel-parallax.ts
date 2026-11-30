import { Router, type IRouter } from "express";
import multer from "multer";
import { mkdtemp, writeFile, readFile, rm } from "fs/promises";
import { tmpdir } from "os";
import { join } from "path";
import { v4 as uuidv4 } from "uuid";
import { objectStorageClient } from "../lib/objectStorage";
import { logger } from "../lib/logger";
import { runFfmpeg } from "./reel-rise";

// Parallax reel: the page sends the separate layers of one post (the background with the person in it, the text on its own, an optional cut-out of the person, the bow and the logo).
// The background and the cut-out drift together a few pixels one way while the text and the bow drift the other way, so the words slide behind her head and the post feels 3D.
// The motion is one smooth sideways sweep that loops, as a silent 8 second 1080 x 1920 MP4.
const router: IRouter = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 25 * 1024 * 1024, files: 5 } });

const RW = 1080, RH = 1920, SECONDS = 8;
const ZOOM = 1.06; // the post is a little bigger than the frame so its edges never show while it drifts
const PAD = 40; // extra blurred fill either side of the background, for the same reason

export async function makeParallaxReel(bg: Buffer, text: Buffer, front: Buffer | null, bow: Buffer | null, logo: Buffer | null, w: number, h: number): Promise<Buffer> {
  const dir = await mkdtemp(join(tmpdir(), "para-"));
  try {
    const f = (n: string) => join(dir, n);
    await writeFile(f("bg.png"), bg); await writeFile(f("tx.png"), text);
    if (front) await writeFile(f("fr.png"), front);
    if (bow) await writeFile(f("bw.png"), bow);
    if (logo) await writeFile(f("lg.png"), logo);
    const ph = Math.round((RW / w) * h / 2) * 2; // the post at the width of the reel (the logo sits here, still)
    const top = Math.round((RH - ph) / 2 / 2) * 2;
    const zw = Math.round((RW * ZOOM) / 2) * 2; // the drifting layers
    const zh = Math.round(((RW * ZOOM) / w) * h / 2) * 2;
    const x0 = Math.round((RW - zw) / 2), y0 = Math.round((RH - zh) / 2);
    // Pass 1: one wide still, the blurred fill with the post across the middle.
    await runFfmpeg([
      "-i", f("bg.png"), "-filter_complex",
      `[0:v]split[a][b];[a]scale=${RW + PAD * 2}:${RH}:force_original_aspect_ratio=increase,crop=${RW + PAD * 2}:${RH},boxblur=40:6[fill];[b]scale=${zw}:${zh},setsar=1[post];[fill][post]overlay=(W-w)/2:(H-h)/2`,
      "-frames:v", "1", "-y", f("base.png"),
    ]);
    const C = `cos(2*PI*t/${SECONDS})`, S = `sin(2*PI*t/${SECONDS})`;
    // Input order: black canvas, wide still, text, then the cut-out, bow and logo when there are any.
    let n = 2;
    const txI = n++, frI = front ? n++ : -1, bwI = bow ? n++ : -1, lgI = logo ? n++ : -1;
    const lay = (i: number, tag: string) => `[${i}:v]scale=${zw}:${zh},format=rgba[${tag}]`;
    let chain =
      `[1:v]format=rgba[bs];[0:v][bs]overlay=x='${-PAD}+16*${C}':y=0:format=auto[c1];` +
      `${lay(txI, "tx")};[c1][tx]overlay=x='${x0}-70*${C}':y='${y0}+22*${S}':format=auto[c2]`;
    let last = "c2";
    if (front) { chain += `;${lay(frI, "fr")};[${last}][fr]overlay=x='${x0}+16*${C}':y=${y0}:format=auto[c3]`; last = "c3"; }
    if (bow) { chain += `;${lay(bwI, "bw")};[${last}][bw]overlay=x='${x0}-30*${C}':y=${y0}:format=auto[c4]`; last = "c4"; }
    if (logo) { chain += `;[${lgI}:v]scale=${RW}:${ph},format=rgba[lg];[${last}][lg]overlay=0:${top}:format=auto[v]`; } else chain += `;[${last}]null[v]`;
    const loop = ["-loop", "1", "-framerate", "30", "-t", String(SECONDS), "-i"];
    await runFfmpeg([
      "-f", "lavfi", "-t", String(SECONDS), "-i", `color=c=black:s=${RW}x${RH}:r=30`,
      ...loop, f("base.png"), ...loop, f("tx.png"),
      ...(front ? [...loop, f("fr.png")] : []), ...(bow ? [...loop, f("bw.png")] : []), ...(logo ? [...loop, f("lg.png")] : []),
      "-filter_complex", chain, "-map", "[v]", "-an", "-t", String(SECONDS),
      "-c:v", "libx264", "-profile:v", "high", "-level", "4.1", "-preset", "ultrafast", "-crf", "21", "-pix_fmt", "yuv420p", "-r", "30", "-movflags", "+faststart", "-y", f("out.mp4"),
    ]);
    return await readFile(f("out.mp4"));
  } finally {
    await rm(dir, { recursive: true, force: true }).catch(() => {});
  }
}

type Job = { state: "working" | "done" | "failed"; url?: string; error?: string; at: number };
const jobs = new Map<string, Job>();
const sweep = () => { const cut = Date.now() - 30 * 60 * 1000; for (const [k, v] of jobs) if (v.at < cut) jobs.delete(k); };

router.post("/reel-parallax", upload.fields([{ name: "bg", maxCount: 1 }, { name: "text", maxCount: 1 }, { name: "front", maxCount: 1 }, { name: "bow", maxCount: 1 }, { name: "logo", maxCount: 1 }]), async (req, res) => {
  const f = (req.files as Record<string, Express.Multer.File[]> | undefined) ?? {};
  const bg = f.bg?.[0], text = f.text?.[0];
  if (!bg || !text) { res.status(400).json({ error: "The background and the text are both needed" }); return; }
  const bucketId = process.env.DEFAULT_OBJECT_STORAGE_BUCKET_ID;
  if (!bucketId) { res.status(500).json({ error: "Object storage not configured" }); return; }
  const w = Math.max(100, Math.min(4000, Number(req.body?.w) || 1080));
  const h = Math.max(100, Math.min(4000, Number(req.body?.h) || 1350));
  sweep();
  const id = uuidv4();
  jobs.set(id, { state: "working", at: Date.now() });
  res.json({ jobId: id });
  try {
    const buf = await makeParallaxReel(bg.buffer, text.buffer, f.front?.[0]?.buffer ?? null, f.bow?.[0]?.buffer ?? null, f.logo?.[0]?.buffer ?? null, w, h);
    const objectPath = `reels/${uuidv4()}.mp4`;
    await objectStorageClient.bucket(bucketId).file(objectPath).save(buf, { contentType: "video/mp4", metadata: { cacheControl: "public, max-age=31536000" } });
    jobs.set(id, { state: "done", url: `/api/media/${objectPath}`, at: Date.now() });
  } catch (err) {
    logger.error({ err }, "parallax reel failed");
    jobs.set(id, { state: "failed", error: "Could not make the reel", at: Date.now() });
  }
});

router.get("/reel-parallax/:id", (req, res) => {
  const j = jobs.get(req.params.id);
  if (!j) { res.status(404).json({ error: "That reel is no longer there, try again" }); return; }
  res.json({ state: j.state, videoUrl: j.url, error: j.error, seconds: SECONDS });
});

export default router;
