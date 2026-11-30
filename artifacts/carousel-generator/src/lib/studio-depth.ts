import { FabricImage, StaticCanvas, type Canvas, type FabricObject, type Textbox } from "fabric";
import { toast } from "sonner";
import { KEEP_PROPS, STUDIO_H, STUDIO_W, loadFontsFor, type StudioJson } from "@/lib/studio-render";

// Depth: finds the face in a photo, keeps the words off it (or runs them behind the head), and cuts the person out of the photo so a copy of her can sit
// in front of the words. All of it happens in the browser. Any failure just leaves the post as it was.

type Named = FabricObject & { layerName?: string };
const nameOf = (o: FabricObject) => (o as Named).layerName || "";
type Canv = Canvas | StaticCanvas;
export type Box = { x: number; y: number; w: number; h: number };

// ---- face finding: the browser's own detector when it has one, otherwise a small model fetched once ----
type Detect = (c: HTMLCanvasElement) => Promise<Box | null>;
let detector: Promise<Detect | null> | null = null;
function getDetector(): Promise<Detect | null> {
  if (detector) return detector;
  detector = (async () => {
    try {
      const Native = (window as unknown as { FaceDetector?: new (o?: object) => { detect: (i: CanvasImageSource) => Promise<{ boundingBox: DOMRectReadOnly }[]> } }).FaceDetector;
      if (Native) {
        const d = new Native({ fastMode: true, maxDetectedFaces: 4 });
        return async (c: HTMLCanvasElement) => {
          const faces = await d.detect(c);
          if (!faces.length) return null;
          const b = faces.map((f) => f.boundingBox).sort((a, z) => z.width * z.height - a.width * a.height)[0];
          return { x: b.x, y: b.y, w: b.width, h: b.height };
        };
      }
      const base = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14";
      const mod = await import(/* @vite-ignore */ `${base}/vision_bundle.mjs`);
      const fileset = await mod.FilesetResolver.forVisionTasks(`${base}/wasm`);
      const det = await mod.FaceDetector.createFromOptions(fileset, {
        baseOptions: { modelAssetPath: "https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite" },
        runningMode: "IMAGE", minDetectionConfidence: 0.5,
      });
      return async (c: HTMLCanvasElement) => {
        const dets = (det.detect(c)?.detections ?? []) as { boundingBox?: { originX: number; originY: number; width: number; height: number } }[];
        const boxes = dets.map((d) => d.boundingBox).filter(Boolean) as { originX: number; originY: number; width: number; height: number }[];
        if (!boxes.length) return null;
        const b = boxes.sort((a, z) => z.width * z.height - a.width * a.height)[0];
        return { x: b.originX, y: b.originY, w: b.width, h: b.height };
      };
    } catch { return null; }
  })();
  return detector;
}

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((res, rej) => { const im = new Image(); im.crossOrigin = "anonymous"; im.onload = () => res(im); im.onerror = () => rej(new Error("photo")); im.src = url; });
}

const faceCache = new Map<string, Promise<Box | null>>();
/** The biggest face in a photo, in the photo's own pixels (or null if there isn't one or the detector is not available). */
export function findFaceBox(url: string): Promise<Box | null> {
  let p = faceCache.get(url);
  if (!p) {
    p = (async () => {
      try {
        const detect = await getDetector();
        if (!detect) return null;
        const im = await loadImage(url);
        const s = Math.min(1, 1024 / Math.max(im.naturalWidth, im.naturalHeight));
        const c = document.createElement("canvas");
        c.width = Math.round(im.naturalWidth * s); c.height = Math.round(im.naturalHeight * s);
        c.getContext("2d")!.drawImage(im, 0, 0, c.width, c.height);
        const b = await detect(c);
        return b ? { x: b.x / s, y: b.y / s, w: b.w / s, h: b.h / s } : null;
      } catch { return null; }
    })();
    faceCache.set(url, p);
  }
  return p;
}

// ---- cut-out: the person lifted out of the photo, one photo at a time, remembered ----
const cutCache = new Map<string, Promise<string | null>>();
let cutQueue: Promise<unknown> = Promise.resolve();
let cutFailedNoted = false;
async function shrink(blob: Blob, maxSide: number): Promise<Blob> {
  try {
    const bmp = await createImageBitmap(blob);
    const k = Math.min(1, maxSide / Math.max(bmp.width, bmp.height));
    if (k >= 1) { bmp.close(); return blob; }
    const c = document.createElement("canvas");
    c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
    bmp.close();
    return (await new Promise<Blob | null>((res) => c.toBlob((b) => res(b), "image/jpeg", 0.92))) ?? blob;
  } catch { return blob; }
}
/** A transparent PNG of just the person, as a picture address, or null if the cut-out is not available. */
export function cutoutUrl(url: string): Promise<string | null> {
  let p = cutCache.get(url);
  if (!p) {
    const job = cutQueue.then(async () => {
      const toastId = "studio-cutout";
      toast.loading("Cutting her out of the photo (the first time takes a little while)", { id: toastId });
      try {
        const src = await shrink(await (await fetch(url)).blob(), 1500);
        const { removeBackground } = await import("@imgly/background-removal");
        const opts = { model: "isnet" as const, output: { format: "image/png" as const, quality: 0.95 } };
        let out: Blob;
        try { out = await removeBackground(src, opts); } catch { out = await removeBackground(src, { ...opts, device: "cpu" as const }); }
        return URL.createObjectURL(out);
      } catch (e) {
        console.warn("Cutout failed", e);
        if (!cutFailedNoted) { cutFailedNoted = true; toast.message("The cut-out is not available right now, so the words stay in front", { duration: 4000 }); }
        return null;
      } finally { toast.dismiss(toastId); }
    });
    cutQueue = job.catch(() => null);
    p = job;
    cutCache.set(url, p);
  }
  return p;
}

const photoLayer = (c: Canv) => c.getObjects().find((o) => nameOf(o) === "Photo") as FabricImage | undefined;

/** Puts a cut-out of the person exactly over the photo, just above the words, so the words run behind her. */
export async function addCutout(c: Canv): Promise<boolean> {
  const photo = photoLayer(c);
  if (!photo) return false;
  for (const o of c.getObjects().filter((x) => nameOf(x) === "Cutout")) c.remove(o);
  const cut = await cutoutUrl(photo.getSrc());
  if (!cut) return false;
  const img = await FabricImage.fromURL(cut, { crossOrigin: "anonymous" });
  const k = (photo.width || 1) / (img.width || 1);
  img.set({ left: photo.left, top: photo.top, originX: photo.originX, originY: photo.originY, angle: photo.angle, flipX: photo.flipX, flipY: photo.flipY, scaleX: (photo.scaleX || 1) * k, scaleY: (photo.scaleY || 1) * k });
  (img as Named).layerName = "Cutout";
  const objs = c.getObjects();
  let at = objs.length;
  for (let i = objs.length - 1; i >= 0; i--) if (nameOf(objs[i]).startsWith("Text")) { at = i + 1; break; }
  c.insertAt(at, img);
  c.requestRenderAll?.();
  return true;
}

/** The face as a rectangle on the post (the post's own pixels), or null. */
async function faceOnPost(c: Canv): Promise<Box | null> {
  const photo = photoLayer(c);
  if (!photo) return null;
  const f = await findFaceBox(photo.getSrc());
  if (!f) return null;
  const r = photo.getBoundingRect();
  const iw = photo.width || 1, ih = photo.height || 1;
  return { x: r.left + (f.x / iw) * r.width, y: r.top + (f.y / ih) * r.height, w: (f.w / iw) * r.width, h: (f.h / ih) * r.height };
}

/**
 * avoid: if the hook sits over the face, move it into the larger clear space above or below her (shrinking it a little if it has to).
 * behind: sit the hook across her forehead so the cut-out in front covers the middle of it.
 */
export async function placeText(c: Canv, mode: "avoid" | "behind"): Promise<boolean> {
  const face = await faceOnPost(c);
  if (!face) return false;
  const texts = c.getObjects().filter((o) => nameOf(o) === "Text (hook)") as Textbox[];
  if (!texts.length) return false;
  for (const t of texts) {
    let th = t.getScaledHeight();
    const tw = t.getScaledWidth();
    if (mode === "behind") {
      const cy = face.y + face.h * 0.12;
      t.set({ top: Math.max(70, Math.min(STUDIO_H - 70 - th, cy - th / 2)), left: Math.max(40, Math.min(STUDIO_W - 40 - tw, face.x + face.w / 2 - tw / 2)) });
    } else {
      const pad = 36;
      const above = face.y - pad - 70, below = STUDIO_H - 70 - (face.y + face.h + pad);
      const top0 = t.top || 0;
      const overlaps = top0 < face.y + face.h + pad && top0 + th > face.y - pad && (t.left || 0) < face.x + face.w + pad && (t.left || 0) + tw > face.x - pad;
      if (!overlaps) continue;
      const room = Math.max(above, below);
      let guard = 0;
      while (th > room && (t.fontSize || 0) > 40 && guard++ < 12) { t.set({ fontSize: Math.round((t.fontSize || 60) * 0.88) }); th = t.getScaledHeight(); }
      if (th > room) continue;
      t.set({ top: below >= above ? STUDIO_H - 70 - below + (below - th) / 2 : 70 + (above - th) / 2 });
    }
    t.setCoords();
  }
  c.requestRenderAll?.();
  return true;
}

/** Bulk version for a saved post: face aware text and/or a cut-out, done without the editor being open. */
export async function depthifyJson(json: StudioJson, opts: { faceAware: boolean; behind: boolean }): Promise<StudioJson> {
  if (!opts.faceAware && !opts.behind) return json;
  const sc = new StaticCanvas(undefined, { width: STUDIO_W, height: STUDIO_H });
  try {
    await loadFontsFor(json);
    await sc.loadFromJSON(json);
    let cut = false;
    if (opts.behind) cut = await addCutout(sc);
    await placeText(sc, opts.behind && cut ? "behind" : "avoid");
    sc.renderAll();
    return sc.toObject(KEEP_PROPS) as StudioJson;
  } catch (e) {
    console.warn("Depth step skipped", e);
    return json;
  } finally {
    void sc.dispose();
  }
}
