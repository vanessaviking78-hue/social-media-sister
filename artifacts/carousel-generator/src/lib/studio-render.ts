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
export type LayerKind = "flat" | "bg" | "text" | "bow" | "logo" | "front";

type Named = FabricObject & { layerName?: string };
const nameOf = (o: FabricObject) => (o as Named).layerName || "";

// Which of the four reel layers a drawn layer belongs to. Anything not text, bow or logo is part of the background.
export function kindOfLayer(name: string): "text" | "bow" | "logo" | "bg" | "front" {
  if (name.startsWith("Text")) return "text";
  if (name.startsWith("Cutout")) return "front"; // the person cut out of the photo, so words can run behind her head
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

// The client's logo is always the very top layer, so nothing ever covers it.
export function keepLogoFront(sc: { getObjects(): FabricObject[]; bringObjectToFront(o: FabricObject): unknown }) {
  for (const o of sc.getObjects().filter((x) => nameOf(x).startsWith("Logo"))) sc.bringObjectToFront(o);
}

export async function renderJson(json: StudioJson, kind: LayerKind = "flat"): Promise<HTMLCanvasElement> {
  const sc = new StaticCanvas(undefined, { width: STUDIO_W, height: STUDIO_H });
  try {
    await loadFontsFor(json);
    await sc.loadFromJSON(json);
    keepLogoFront(sc);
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
  // A cut-out belongs to the one photo it was made from, so it is not copied onto the other posts.
  if (copy.objects) copy.objects = copy.objects.filter((o) => String(o.layerName || "") !== "Cutout");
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

// Remix: reshuffles how a post is arranged and leaves what is on it alone. The framed print, the words and the stickers each land somewhere new and turn a little,
// so a batch of posts from the same photos never ends up looking the same. The photo, the cut-out, the finishes and the logo stay put, and locked layers are never touched.
export function remixJson(json: StudioJson, rnd: () => number = Math.random): StudioJson {
  const copy = JSON.parse(JSON.stringify(json)) as { objects?: Record<string, unknown>[] };
  const R = (a: number, b: number) => a + rnd() * (b - a);
  const pick = <T,>(l: T[]) => l[Math.floor(rnd() * l.length)];
  for (const o of copy.objects ?? []) {
    if (o.selectable === false) continue;
    const n = String(o.layerName || "");
    const ow = (Number(o.width) || 0) * (Number(o.scaleX) || 1), oh = (Number(o.height) || 0) * (Number(o.scaleY) || 1);
    const offx = o.originX === "center" ? ow / 2 : o.originX === "right" ? ow : 0;
    const offy = o.originY === "center" ? oh / 2 : o.originY === "bottom" ? oh : 0;
    const place = (cx: number, cy: number) => { o.left = cx - ow / 2 + offx; o.top = cy - oh / 2 + offy; };
    const cxNow = (Number(o.left) || 0) - offx + ow / 2, cyNow = (Number(o.top) || 0) - offy + oh / 2;
    const clampX = (cx: number) => Math.min(STUDIO_W - Math.min(ow, STUDIO_W) / 2 - 40, Math.max(Math.min(ow, STUDIO_W) / 2 + 40, cx));
    const clampY = (cy: number) => Math.min(STUDIO_H - Math.min(oh, STUDIO_H) / 2 - 60, Math.max(Math.min(oh, STUDIO_H) / 2 + 60, cy));
    if (n === "Framed photo") {
      o.angle = R(-7, 7);
      place(clampX(STUDIO_W / 2 + R(-130, 130)), clampY(STUDIO_H * 0.42 + R(-110, 110)));
    } else if (n.startsWith("Text")) {
      const where = pick(["left", "center", "right"] as const);
      o.textAlign = where;
      const cx = where === "left" ? 80 + ow / 2 : where === "right" ? STUDIO_W - 80 - ow / 2 : STUDIO_W / 2;
      place(cx, clampY(STUDIO_H * pick([0.2, 0.5, 0.78]) + R(-30, 30)));
    } else if (n.startsWith("Bow")) {
      o.angle = (Number(o.angle) || 0) + R(-4, 4);
      place(cxNow, clampY(cyNow + R(-140, 140)));
    } else if (/^(Star|Arrow|Pin|Tape|Highlighter|Paper card)/.test(n)) {
      o.angle = R(-35, 35);
      place(clampX(R(0.15, 0.85) * STUDIO_W), clampY(R(0.15, 0.85) * STUDIO_H));
    }
  }
  return copy as StudioJson;
}
