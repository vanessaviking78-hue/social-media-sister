import { FabricImage, Shadow, StaticCanvas, Textbox, filters, type FabricObject } from "fabric";
import { injectSuiteFontCss } from "@/lib/suite-fonts";

// Studio posts are saved as Fabric JSON, so a post can be redrawn without the editor being open. This turns that JSON back into flat pictures:
// the whole post, the story version, and the separate layers the rising text reel needs.

export const STUDIO_W = 1080;
export const STUDIO_H = 1350;

// Instrument Serif comes from Google Fonts, added once the first time a post needs it.
export const SERIF_FAMILY = "Instrument Serif";
let serifDone = false;
export function injectInstrumentSerif() {
  if (serifDone || typeof document === "undefined") return;
  serifDone = true;
  const l = document.createElement("link");
  l.rel = "stylesheet";
  l.href = "https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&display=swap";
  document.head.appendChild(l);
}

// The starting looks a post can be given. Classic keeps the hook low on the photo, Serif puts Instrument Serif words in the middle of a full bleed photo,
// Framed floats a white bordered print on a soft blurred copy of the same photo with the hook under it.
export type StudioLook = "classic" | "serif" | "framed";
export const STUDIO_LOOKS: StudioLook[] = ["serif", "classic", "framed"];
export const LOOK_LABELS: Record<StudioLook, string> = { classic: "Classic", serif: "Serif centre", framed: "Framed print" };

export type StudioJson = Record<string, unknown>;
export type LayerKind = "flat" | "bg" | "text" | "bow" | "logo";

type Named = FabricObject & { layerName?: string };
const nameOf = (o: FabricObject) => (o as Named).layerName || "";

// Which of the four reel layers a drawn layer belongs to. Anything not text, bow or logo is part of the background.
export function kindOfLayer(name: string): "text" | "bow" | "logo" | "bg" {
  if (name.startsWith("Text")) return "text";
  if (name.startsWith("Bow")) return "bow";
  if (name.startsWith("Logo")) return "logo";
  return "bg";
}

// Every font a saved post uses has to be ready before it is drawn, or the canvas quietly uses a plain one instead.
export async function loadFontsFor(json: StudioJson) {
  injectSuiteFontCss();
  injectInstrumentSerif();
  const fams = new Set<string>();
  for (const o of ((json.objects as Record<string, unknown>[]) ?? [])) {
    const f = String(o.fontFamily || "").split(",")[0].replace(/["']/g, "").trim();
    if (f) fams.add(f);
  }
  await Promise.all([...fams].map((f) => document.fonts.load(`400 40px "${f}"`).catch(() => [])));
}

export async function renderJson(json: StudioJson, kind: LayerKind = "flat"): Promise<HTMLCanvasElement> {
  const sc = new StaticCanvas(undefined, { width: STUDIO_W, height: STUDIO_H });
  try {
    await loadFontsFor(json);
    await sc.loadFromJSON(json);
    if (kind !== "flat") {
      for (const o of sc.getObjects()) {
        if (kindOfLayer(nameOf(o)) !== kind) o.set({ visible: false });
      }
      // Only the background layer keeps the post colour. The others stay transparent so they can be laid on top.
      if (kind !== "bg") sc.backgroundColor = "";
    }
    sc.renderAll();
    const out = document.createElement("canvas");
    out.width = STUDIO_W;
    out.height = STUDIO_H;
    out.getContext("2d")!.drawImage(sc.toCanvasElement(1), 0, 0);
    return out;
  } finally {
    void sc.dispose();
  }
}

export function thumbOf(c: HTMLCanvasElement, w = 180): string {
  const t = document.createElement("canvas");
  t.width = w;
  t.height = Math.round((w * c.height) / c.width);
  t.getContext("2d")!.drawImage(c, 0, 0, t.width, t.height);
  return t.toDataURL("image/jpeg", 0.8);
}

// The post as a 1080 x 1920 story: the post sits across the middle and the same picture, softly blurred, fills the rest.
export function makeStoryCanvas(flat: HTMLCanvasElement): HTMLCanvasElement {
  const SW = 1080, SH = 1920;
  const out = document.createElement("canvas");
  out.width = SW;
  out.height = SH;
  const g = out.getContext("2d")!;
  // Blur by shrinking right down and stretching back up, which works in every browser.
  const tiny = document.createElement("canvas");
  tiny.width = 36;
  tiny.height = 64;
  const cover = Math.max(tiny.width / flat.width, tiny.height / flat.height);
  tiny.getContext("2d")!.drawImage(flat, (tiny.width - flat.width * cover) / 2, (tiny.height - flat.height * cover) / 2, flat.width * cover, flat.height * cover);
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = "high";
  g.drawImage(tiny, 0, 0, SW, SH);
  g.fillStyle = "rgba(0,0,0,0.12)";
  g.fillRect(0, 0, SW, SH);
  const ph = Math.round((SW / flat.width) * flat.height);
  g.save();
  g.shadowColor = "rgba(0,0,0,0.35)";
  g.shadowBlur = 40;
  g.shadowOffsetY = 12;
  g.drawImage(flat, 0, Math.round((SH - ph) / 2), SW, ph);
  g.restore();
  return out;
}

export const KEEP_PROPS = ["layerName", "selectable", "evented"];

export function hookSize(t: string) { return t.length < 60 ? 96 : t.length < 110 ? 78 : t.length < 170 ? 64 : 52; }

async function fontsReady() {
  try { await document.fonts.load('400 40px "Playfair Display"'); } catch { /* falls back to Georgia */ }
}

// The starting point for every post: the approved photo, the hook and the client's logo top right, laid out in one of the starting looks.
export async function buildDefaultJson(photo: string | null, hook: string, logo: string | null, font?: { family: string; upper: boolean }, look: StudioLook = "classic"): Promise<StudioJson> {
  injectSuiteFontCss();
  injectInstrumentSerif();
  await fontsReady();
  if (font) await document.fonts.load(`400 40px "${font.family}"`).catch(() => []);
  if (look === "serif") await document.fonts.load(`400 40px "${SERIF_FAMILY}"`).catch(() => []);
  const serif = look === "serif";
  const words = font?.upper && !serif ? hook.toUpperCase() : hook;
  const sc = new StaticCanvas(undefined, { width: STUDIO_W, height: STUDIO_H, backgroundColor: "#f7efe9" });
  try {
    if (photo) {
      if (look === "framed") {
        const back = await FabricImage.fromURL(photo, { crossOrigin: "anonymous" });
        const bs = Math.max(STUDIO_W / (back.width || 1), STUDIO_H / (back.height || 1)) * 1.12;
        back.set({ scaleX: bs, scaleY: bs });
        back.filters = [new filters.Blur({ blur: 0.35 })];
        back.applyFilters();
        (back as Named).layerName = "Backdrop";
        sc.add(back);
        sc.centerObject(back);
        const fr = await FabricImage.fromURL(photo, { crossOrigin: "anonymous" });
        const fs = 640 / (fr.width || 1);
        fr.set({ scaleX: fs, scaleY: fs, stroke: "#ffffff", strokeWidth: 30 / fs, angle: -3, shadow: new Shadow({ color: "rgba(30,15,20,0.35)", blur: 40, offsetX: 6, offsetY: 18 }) });
        (fr as Named).layerName = "Framed photo";
        sc.add(fr);
        sc.centerObject(fr);
        fr.set({ top: (fr.top || 0) - 150 });
      } else {
        const img = await FabricImage.fromURL(photo, { crossOrigin: "anonymous" });
        const s = Math.max(STUDIO_W / (img.width || 1), STUDIO_H / (img.height || 1));
        img.set({ scaleX: s, scaleY: s });
        (img as Named).layerName = "Photo";
        sc.add(img);
        sc.centerObject(img);
      }
    }
    const size = serif ? Math.round(hookSize(hook) * 1.35) : hookSize(hook);
    const t = new Textbox(words || "Your words here", {
      width: serif ? 860 : 820, fontSize: size,
      fontFamily: serif ? `"${SERIF_FAMILY}", Georgia, serif` : font ? `${font.family}, Georgia, serif` : "Playfair Display, Georgia, serif",
      fill: photo && look !== "framed" ? "#ffffff" : "#2b1a1f", textAlign: "center", lineHeight: serif ? 1.02 : 1.08,
      shadow: new Shadow({ color: "rgba(30,15,20,0.38)", blur: serif ? 34 : 26, offsetX: 4, offsetY: serif ? 10 : 14 }),
    });
    (t as Named).layerName = "Text (hook)";
    sc.add(t);
    sc.centerObject(t); // draggable like every layer: it starts dead centre
    if (look === "framed") t.set({ top: STUDIO_H - 130 - (t.height || 0) });
    else if (photo && !serif) t.set({ top: STUDIO_H - 160 - (t.height || 0) });
    if (logo) {
      try {
        const lg = await FabricImage.fromURL(logo, { crossOrigin: "anonymous" });
        const s = Math.min(240 / (lg.width || 1), 110 / (lg.height || 1));
        lg.set({ scaleX: s, scaleY: s, left: STUDIO_W - 60 - (lg.width || 0) * s, top: 60 });
        (lg as Named).layerName = "Logo";
        sc.add(lg);
      } catch { /* a logo that will not load is simply left off */ }
    }
    sc.renderAll();
    return sc.toObject(KEEP_PROPS) as StudioJson;
  } finally {
    void sc.dispose();
  }
}

// Gives every post in a batch the look of one post: the photo layers take that post's own photo (sized to suit it) and the hook layer takes its own words.
export function applyLook(look: StudioJson, photo: { url: string; w: number; h: number } | null, hook: string): StudioJson {
  const copy = JSON.parse(JSON.stringify(look)) as { objects?: Record<string, unknown>[] };
  for (const o of copy.objects ?? []) {
    const n = String(o.layerName || "");
    if (photo && (n === "Photo" || n === "Backdrop" || n === "Framed photo")) {
      const ow = Number(o.width) || 1, oh = Number(o.height) || 1;
      const osx = Number(o.scaleX) || 1, osy = Number(o.scaleY) || 1;
      const cx = (Number(o.left) || 0) + (ow * osx) / 2, cy = (Number(o.top) || 0) + (oh * osy) / 2;
      let s: number;
      if (n === "Framed photo") { s = (ow * osx) / photo.w; o.strokeWidth = 30 / s; }
      else s = Math.max(STUDIO_W / photo.w, STUDIO_H / photo.h) * (n === "Backdrop" ? 1.12 : 1);
      o.src = photo.url; o.width = photo.w; o.height = photo.h; o.scaleX = s; o.scaleY = s;
      o.left = cx - (photo.w * s) / 2; o.top = cy - (photo.h * s) / 2;
    }
    if (n === "Text (hook)") { const was = String(o.text || ""); o.text = /[A-Z]/.test(was) && was === was.toUpperCase() ? hook.toUpperCase() : hook; o.fontSize = hookSize(hook); }
  }
  return copy as StudioJson;
}
