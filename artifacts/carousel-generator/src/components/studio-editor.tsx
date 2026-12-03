import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from "react";
import { Canvas, Ellipse, FabricImage, Group, Path, Polygon, Rect, Shadow, Textbox, filters, type FabricObject } from "fabric";
import { DEFAULT_BOW, RIBBON_IDS, RIBBON_LABELS, prepareBow, type RibbonId } from "@/lib/bows";
import { SUITE_FONTS, injectSuiteFontCss } from "@/lib/suite-fonts";
import { U_TREATMENTS } from "@/lib/universal-treatments";
import { KEEP_PROPS, SERIF_FAMILY, injectInstrumentSerif, keepLogoFront, loadFontsFor, remixJson, STUDIO_H as H, STUDIO_W as W, hookSize, type StudioJson } from "@/lib/studio-render";
import { darkOf, fillOf } from "@/lib/studio-fill";
import { FINISH_LABELS, makeFinish, type FinishId } from "@/lib/studio-finish";
import { addCutout, placeText } from "@/lib/studio-depth";
import { isMetalValue, metalOfValue } from "@/lib/metal-colours";
import { StudioColour } from "@/components/studio-colour";
import { LEOPARDS, leopardInColour, leopardUrl, type LeopardLook } from "@/lib/studio-leopard";
import { toast } from "sonner";

// The layer editor for one post. Every post is a stack of layers (photo, framed photo, text, bow, tape, highlighter, logo) that can be dragged,
// resized, turned, copied, locked, hidden and reordered. Everything sits on the post with a soft shadow, so the finished picture has depth.

const BASE = (import.meta.env.BASE_URL || "/").replace(/\/$/, "");
let universalAll: Promise<{ treatmentId: string; url: string }[]> | null = null;
const loadUniversal = () => (universalAll ??= fetch(`${BASE}/api/universal/images`).then((r) => r.json()).then((d) => (d.images ?? []) as { treatmentId: string; url: string }[]).catch(() => { universalAll = null; return []; }));

const SHOW_W = 440; // how wide the post is on screen. The post itself stays 1080 x 1350.

type Named = FabricObject & { layerName?: string };
const nameOf = (o: FabricObject) => (o as Named).layerName || "Layer";

function liftShadow(lift: number) {
  // lift 0 = sitting flat, 1 = a little off the post, 2 = well off the post
  if (lift <= 0) return null;
  return new Shadow({ color: "rgba(30,15,20,0.38)", blur: 14 + lift * 20, offsetX: 3 + lift * 4, offsetY: 8 + lift * 12 });
}

export type StudioEditorHandle = {
  snapshot: () => StudioJson | null;
  setHook: (text: string) => void;
};

type Props = {
  initial: StudioJson;
  tray: string[]; // the approved photos she picked, to drop in as full bleed or in a frame
  logo: string | null;
  clientFontId: string | null; // the font this client picked on the Font Lab form
  brand: string[]; // the client's brand colours, used for the stars, arrow and pin
  resolve: (url: string) => Promise<string>; // gives back a copy of a picture that is safe to draw on the canvas
  onChange: () => void;
};

export const StudioEditor = forwardRef<StudioEditorHandle, Props>(function StudioEditor({ initial, tray, logo, clientFontId, brand, resolve, onChange }, ref) {
  const elRef = useRef<HTMLCanvasElement | null>(null);
  const fabricRef = useRef<Canvas | null>(null);
  const readyRef = useRef(false);
  const [, setTick] = useState(0);
  const [selected, setSelected] = useState<FabricObject | null>(null);
  const [bg, setBg] = useState("#f7efe9");
  const [lift, setLift] = useState(1);
  const [ribbon, setRibbon] = useState<RibbonId>("horizontal");
  const swatches = brand.filter((b) => /^#[0-9a-f]{6}$/i.test(b));
  const [ribbonColour, setRibbonColour] = useState(swatches[0] || "#c1121f"); // bows start in the client's brand colour
  const [textColour, setTextColour] = useState("#ffffff");
  const [frameOpen, setFrameOpen] = useState(false);
  const [frameSrc, setFrameSrc] = useState<"approved" | "treatment">(tray.length ? "approved" : "treatment");
  const [treatId, setTreatId] = useState("");
  const [bank, setBank] = useState<string[]>([]);
  const [bankBusy, setBankBusy] = useState(false);
  const [fontId, setFontId] = useState(clientFontId || "");
  const [shapeColour, setShapeColour] = useState(swatches[0] || "#ff2d95");

  const refresh = useCallback(() => setTick((n) => n + 1), []);
  const changed = useRef(onChange);
  changed.current = onChange;

  function add(o: FabricObject, name: string, opts: { lift?: number; keepCentre?: boolean } = {}) {
    const c = fabricRef.current;
    if (!c) return;
    (o as Named).layerName = name;
    o.set({ shadow: liftShadow(opts.lift ?? lift) });
    if (!opts.keepCentre) c.centerObject(o);
    c.add(o);
    c.setActiveObject(o);
    c.requestRenderAll();
  }

  function removeNamed(...names: string[]) {
    const c = fabricRef.current;
    if (!c) return;
    for (const o of [...c.getObjects()]) if (names.includes(nameOf(o))) c.remove(o);
  }

  async function addPhoto(url: string, mode: "bleed" | "frame" | "backdrop") {
    const c = fabricRef.current;
    if (!c) return;
    const img = await FabricImage.fromURL(await resolve(url), { crossOrigin: "anonymous" });
    if (mode === "frame") {
      const s = 600 / (img.width || 1);
      img.set({ scaleX: s, scaleY: s, stroke: "#ffffff", strokeWidth: 30 / s, angle: -3 });
      add(img, "Framed photo", { lift: Math.max(lift, 1.2) });
      return;
    }
    const s = Math.max(W / (img.width || 1), H / (img.height || 1)) * (mode === "backdrop" ? 1.12 : 1); // fills the whole post
    img.set({ scaleX: s, scaleY: s });
    if (mode === "backdrop") {
      img.filters = [new filters.Blur({ blur: 0.35 })];
      img.applyFilters();
    }
    removeNamed("Photo", "Backdrop");
    (img as Named).layerName = mode === "bleed" ? "Photo" : "Backdrop";
    c.add(img);
    c.centerObject(img);
    c.sendObjectToBack(img);
    c.setActiveObject(img);
    c.requestRenderAll();
  }

  function addText() {
    add(new Textbox("Your words here", { width: 760, fontSize: 80, fontFamily: "Playfair Display, Georgia, serif", fill: textColour, textAlign: "center", lineHeight: 1.05 }), "Text", { lift: 0.5 });
  }

  async function addLogo(url: string) {
    const img = await FabricImage.fromURL(await resolve(url), { crossOrigin: "anonymous" });
    const s = Math.min(240 / (img.width || 1), 110 / (img.height || 1));
    img.set({ scaleX: s, scaleY: s, left: W - 60 - (img.width || 0) * s, top: 60 });
    add(img, "Logo", { lift: 0, keepCentre: true });
    fabricRef.current?.discardActiveObject();
    fabricRef.current?.requestRenderAll();
  }

  function starPoints(r: number, inner: number) {
    return Array.from({ length: 10 }, (_, k) => { const a = (Math.PI / 5) * k - Math.PI / 2; const d = k % 2 ? inner : r; return { x: Math.cos(a) * d, y: Math.sin(a) * d }; });
  }
  function addStar(big: boolean) {
    const r = big ? 150 : 80;
    add(new Polygon(starPoints(r, r * 0.45), { fill: fillOf(shapeColour), stroke: "#ffffff", strokeWidth: 6, strokeLineJoin: "round", angle: big ? 8 : -12 }), big ? "Star (big)" : "Star", { lift: 0.9 });
  }
  function addStars() {
    // A little cluster: one big star with two small ones tucked beside it.
    addStar(true);
    for (const [dx, dy, sc] of [[190, -120, 0.55], [-170, 140, 0.4]] as const) {
      const st = new Polygon(starPoints(80, 36), { fill: fillOf(shapeColour), stroke: "#ffffff", strokeWidth: 5, strokeLineJoin: "round", scaleX: sc * 1.4, scaleY: sc * 1.4, angle: dx > 0 ? 14 : -20 });
      (st as Named).layerName = "Star";
      st.set({ shadow: liftShadow(0.9), left: W / 2 + dx, top: H / 2 + dy });
      fabricRef.current?.add(st);
    }
    fabricRef.current?.requestRenderAll();
  }
  function addArrow() {
    // A fat, rounded arrow pointing right. Turn it to point anywhere.
    const d = "M -190 -55 L 40 -55 L 40 -130 L 200 0 L 40 130 L 40 55 L -190 55 Z";
    add(new Path(d, { fill: fillOf(shapeColour), stroke: "#ffffff", strokeWidth: 8, strokeLineJoin: "round", angle: -10 }), "Arrow", { lift: 1 });
  }
  // A pin takes its colour on the dome, with the disc and neck a shade darker. Works for plain and metallic colours.
  function paintPin(g: Group, v: string) {
    const [, disc, neck, dome] = g.getObjects();
    disc.set({ fill: darkOf(v, 0.3) });
    neck.set({ fill: darkOf(v, 0.12) });
    dome.set({ fill: fillOf(v) });
    g.set({ dirty: true });
  }
  function addPin() {
    // A round pushpin like the emoji: glossy dome, a short neck, a flat disc and a needle, tipped so the head leans up and to the right.
    const needle = new Path("M -5 84 L 5 84 L 0 205 Z", { fill: "#c9c9c9", stroke: "#7d7d7d", strokeWidth: 2 });
    const disc = new Ellipse({ rx: 66, ry: 15, left: -66, top: 62, fill: "#888888", stroke: "rgba(0,0,0,0.25)", strokeWidth: 2 });
    const neck = new Path("M -30 -12 L 30 -12 L 46 72 L -46 72 Z", { fill: "#aaaaaa", stroke: "rgba(0,0,0,0.18)", strokeWidth: 2 });
    const dome = new Path("M -50 -8 Q -50 -122 0 -122 Q 50 -122 50 -8 Z", { fill: "#cccccc", stroke: "rgba(0,0,0,0.22)", strokeWidth: 3 });
    const shade = new Path("M 24 -8 Q 44 -90 6 -118 Q 50 -108 50 -8 Z", { fill: "rgba(0,0,0,0.18)" });
    const shine = new Ellipse({ rx: 9, ry: 30, left: -34, top: -104, fill: "rgba(255,255,255,0.6)", angle: 12 });
    const pin = new Group([needle, disc, neck, dome, shade, shine], { angle: 40 });
    paintPin(pin, shapeColour);
    add(pin, "Pin", { lift: 1.2 });
  }

  // Paints whichever layer is picked, whatever it is: words, star, arrow, pin, tape, card, highlighter, the border of a framed photo, a foil edge or a bow.
  async function paintLayer(o: FabricObject, v: string) {
    const n = nameOf(o);
    if (n.startsWith("Bow")) { await recolourBow(v, o); return; }
    if (o instanceof Group) paintPin(o, v);
    else if ("text" in o) o.set({ fill: fillOf(v) });
    else if (n === "Framed photo") o.set({ stroke: fillOf(v, { w: o.width || 1, h: o.height || 1 }) as never });
    else if (n.startsWith("Finish")) { if (n === "Finish (foil edge)") o.set({ stroke: fillOf(v, { w: W, h: H }) as never }); else return; }
    else o.set({ fill: fillOf(v), opacity: n === "Tape" ? 0.85 : n === "Highlighter" ? 0.55 : 1 });
    o.set({ dirty: true });
    fabricRef.current?.requestRenderAll();
    changed.current();
  }
  function setLayerColour(v: string) {
    setShapeColour(v);
    if (selected) void paintLayer(selected, v);
  }

  // A leopard print laid right at the back of the post as its own layer, so it can be dragged, resized, hidden or deleted like anything else.
  const leopardSeed = useRef(7);
  const lastLeopard = useRef<LeopardLook>(LEOPARDS[0]);
  async function addLeopard(look: LeopardLook, reshuffle = false) {
    const c = fabricRef.current;
    if (!c) return;
    lastLeopard.current = look;
    if (reshuffle) leopardSeed.current = Math.floor(Math.random() * 100000) + 1;
    const img = await FabricImage.fromURL(leopardUrl(look, W, H, leopardSeed.current));
    removeNamed("Leopard background");
    (img as Named).layerName = "Leopard background";
    img.set({ left: 0, top: 0, scaleX: W / (img.width || W), scaleY: H / (img.height || H) });
    c.add(img);
    c.sendObjectToBack(img);
    c.setActiveObject(img);
    c.requestRenderAll();
    setSelected(img);
    const covered = c.getObjects().find((o) => o.visible !== false && (nameOf(o) === "Photo" || nameOf(o).startsWith("Style (")));
    if (covered) toast.message(`The ${nameOf(covered) === "Photo" ? "full bleed photo" : "style"} covers the whole post, so the print sits behind it. Hide that layer in the list, or Frame the photo instead, to see the leopard print.`);
  }
  function addTape() { add(new Rect({ width: 300, height: 80, fill: "rgba(255,210,226,0.78)", angle: -8, rx: 2, ry: 2 }), "Tape", { lift: 0.4 }); }
  function addCard() { add(new Rect({ width: 760, height: 760, fill: "#fcf8f3", angle: 2, rx: 6, ry: 6 }), "Paper card", { lift: 1.2 }); }
  function addHighlighter() {
    const r = new Rect({ width: 520, height: 56, fill: "rgba(255,45,149,0.45)", rx: 10, ry: 10, angle: -2 });
    r.set({ globalCompositeOperation: "multiply" });
    add(r, "Highlighter", { lift: 0 });
  }

  async function addBow() {
    const ready = await prepareBow({ ...DEFAULT_BOW, on: true, ribbon, color: ribbonColour, shiny: true });
    if (!ready) return;
    const img = new FabricImage(ready.img);
    const s = (W * 0.95) / (img.width || 1);
    img.set({ scaleX: s, scaleY: s });
    add(img, `Bow (${RIBBON_LABELS[ribbon]})`, { lift: 1 });
  }

  // Changing the bow colour changes the picked bow straight away, and sets the colour for the next bow added.
  async function recolourBow(hex: string, target?: FabricObject) {
    setRibbonColour(hex);
    const o = target ?? selected;
    if (!o || !nameOf(o).startsWith("Bow")) return;
    // Keep the bow's own shape (Across, Down...) and change only its colour.
    const own = RIBBON_IDS.find((r) => nameOf(o) === `Bow (${RIBBON_LABELS[r]})`) ?? ribbon;
    const ready = await prepareBow({ ...DEFAULT_BOW, on: true, ribbon: own, color: hex, shiny: true });
    if (!ready) return;
    const img = o as FabricImage;
    img.setElement(ready.img);
    img.set({ dirty: true });
    fabricRef.current?.requestRenderAll();
    changed.current();
  }

  async function pickTreatment(id: string) {
    setTreatId(id);
    setBank([]);
    if (!id) return;
    setBankBusy(true);
    const all = await loadUniversal();
    setBank(all.filter((x) => x.treatmentId === id).map((x) => x.url));
    setBankBusy(false);
  }

  // Font Lab fonts. With a text layer picked it changes that one, with nothing picked it changes every text layer on the post.
  async function applyFont(id: string) {
    setFontId(id);
    const c = fabricRef.current;
    const f = SUITE_FONTS.find((x) => x.id === id);
    if (!c || !f) return;
    injectSuiteFontCss();
    await document.fonts.load(`400 40px "${f.family}"`).catch(() => []);
    const targets = selected && "text" in selected ? [selected] : c.getObjects().filter((o) => "text" in o);
    for (const o of targets) o.set({ fontFamily: `${f.family}, Georgia, serif` });
    c.requestRenderAll();
    changed.current();
  }
  async function applySerif() {
    const c = fabricRef.current;
    if (!c) return;
    injectInstrumentSerif();
    await document.fonts.load(`400 40px "${SERIF_FAMILY}"`).catch(() => []);
    const targets = selected && "text" in selected ? [selected] : c.getObjects().filter((o) => "text" in o);
    for (const o of targets) o.set({ fontFamily: `"${SERIF_FAMILY}", Georgia, serif` });
    c.requestRenderAll();
    changed.current();
  }
  // Left, centre or right: the words line up that way inside their box, and the box moves to that side of the post.
  function alignText(where: "left" | "center" | "right") {
    const c = fabricRef.current;
    if (!c) return;
    const targets = (selected && "text" in selected ? [selected] : c.getObjects().filter((o) => "text" in o)) as Textbox[];
    for (const t of targets) {
      const w = t.getScaledWidth();
      t.set({ textAlign: where, left: where === "left" ? 80 : where === "right" ? W - 80 - w : (W - w) / 2 });
      t.setCoords();
    }
    c.requestRenderAll();
    changed.current();
  }
  function toggleCaps() {
    const c = fabricRef.current;
    if (!c) return;
    const targets = (selected && "text" in selected ? [selected] : c.getObjects().filter((o) => "text" in o)) as Textbox[];
    for (const t of targets) { const x = t.text || ""; t.set({ text: x === x.toUpperCase() ? x.toLowerCase() : x.toUpperCase() }); }
    c.requestRenderAll();
    changed.current();
  }

  // Remix: the same post laid out a new way (print, words and stickers land somewhere else and turn a little).
  async function remix() {
    const c = fabricRef.current;
    if (!c || !readyRef.current) return;
    c.discardActiveObject();
    const next = remixJson(c.toObject(KEEP_PROPS) as StudioJson);
    readyRef.current = false;
    await c.loadFromJSON(next);
    keepLogoFront(c);
    readyRef.current = true;
    setSelected(null);
    c.requestRenderAll();
    refresh();
    changed.current();
  }

  // Depth: the person cut out and laid over the words so the words run behind her head, and words that keep off her face.
  async function behindHead() {
    const c = fabricRef.current;
    if (!c) return;
    const ok = await addCutout(c);
    if (!ok) { toast.message("I need a full bleed photo on the post for this. Add one with Bleed first."); return; }
    if (!(await placeText(c, "behind"))) toast.message("I could not find a face, so the words stay where they are. Drag them behind her yourself.");
    keepLogoFront(c);
    c.requestRenderAll();
    refresh();
    changed.current();
  }
  async function offFace() {
    const c = fabricRef.current;
    if (!c) return;
    if (!(await placeText(c, "avoid"))) toast.message("I could not find a face in that photo.");
    changed.current();
  }
  function removeCutout() {
    const c = fabricRef.current;
    if (!c) return;
    for (const o of c.getObjects().filter((x) => nameOf(x) === "Cutout")) c.remove(o);
    c.requestRenderAll();
  }

  // Finishes sit just above the photo and under the words. One of each kind per post.
  function addFinish(id: FinishId) {
    const c = fabricRef.current;
    if (!c) return;
    const name = `Finish (${FINISH_LABELS[id].toLowerCase()})`;
    for (const o of c.getObjects().filter((x) => nameOf(x) === name)) c.remove(o);
    const o = makeFinish(id, isMetalValue(shapeColour) ? shapeColour : "metal:gold");
    (o as Named).layerName = name;
    let at = 0;
    c.getObjects().forEach((x, i) => { if (nameOf(x) === "Photo" || nameOf(x) === "Backdrop") at = i + 1; });
    c.insertAt(at, o);
    c.setActiveObject(o);
    c.requestRenderAll();
    setSelected(o);
  }
  function setStrength(v: number) {
    if (!selected) return;
    selected.set({ opacity: v });
    fabricRef.current?.requestRenderAll();
    changed.current();
  }

  function applyLift(v: number) {
    setLift(v);
    if (!selected) return;
    selected.set({ shadow: liftShadow(v) });
    fabricRef.current?.requestRenderAll();
    changed.current();
  }

  function applyTextColour(v: string) {
    setTextColour(v);
    if (selected && "text" in selected) { selected.set({ fill: fillOf(v) }); fabricRef.current?.requestRenderAll(); changed.current(); }
  }

  useEffect(() => {
    if (!elRef.current) return;
    const c = new Canvas(elRef.current, { width: W, height: H, backgroundColor: "#f7efe9", preserveObjectStacking: true, selection: true });
    c.setDimensions({ width: SHOW_W, height: Math.round((SHOW_W * H) / W) }, { cssOnly: true });
    fabricRef.current = c;
    let dead = false;
    const sync = () => { setSelected(c.getActiveObject() ?? null); refresh(); };
    const edited = () => { keepLogoFront(c); refresh(); if (readyRef.current) changed.current(); };
    c.on("object:added", edited);
    c.on("object:removed", edited);
    c.on("object:modified", edited);
    c.on("selection:created", sync);
    c.on("selection:updated", sync);
    c.on("selection:cleared", sync);
    (async () => {
      try { await document.fonts.load('400 40px "Playfair Display"'); } catch { /* falls back to Georgia */ }
      if (dead) return;
      await loadFontsFor(initial);
      if (dead) return;
      await c.loadFromJSON(initial);
      if (typeof c.backgroundColor === "string" && c.backgroundColor) setBg(c.backgroundColor);
      if (dead) return;
      c.requestRenderAll();
      readyRef.current = true;
      refresh();
    })();
    return () => { dead = true; readyRef.current = false; fabricRef.current = null; void c.dispose(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const c = fabricRef.current;
    if (!c) return;
    c.backgroundColor = metalOfValue(bg) ? fillOf(bg, { w: W, h: H }) : bg;
    c.requestRenderAll();
  }, [bg]);

  useImperativeHandle(ref, () => ({
    snapshot() {
      const c = fabricRef.current;
      if (!c || !readyRef.current) return null;
      c.discardActiveObject();
      return c.toObject(KEEP_PROPS) as StudioJson;
    },
    setHook(text: string) {
      const c = fabricRef.current;
      if (!c) return;
      const t = c.getObjects().find((o) => nameOf(o) === "Text (hook)") as Textbox | undefined;
      if (!t) return;
      const was = t.text || "";
      t.set({ text: /[A-Z]/.test(was) && was === was.toUpperCase() ? text.toUpperCase() : text, fontSize: hookSize(text) });
      c.requestRenderAll();
      if (readyRef.current) changed.current();
    },
  }));

  function layers(): FabricObject[] { return [...(fabricRef.current?.getObjects() ?? [])].reverse(); }
  function pick(o: FabricObject) { const c = fabricRef.current; if (!c || !o.selectable) return; c.setActiveObject(o); c.requestRenderAll(); setSelected(o); }
  function up(o: FabricObject) { fabricRef.current?.bringObjectForward(o); fabricRef.current?.requestRenderAll(); refresh(); changed.current(); }
  function down(o: FabricObject) { fabricRef.current?.sendObjectBackwards(o); fabricRef.current?.requestRenderAll(); refresh(); changed.current(); }
  function hide(o: FabricObject) { o.set({ visible: !o.visible }); fabricRef.current?.discardActiveObject(); fabricRef.current?.requestRenderAll(); refresh(); changed.current(); }
  function lock(o: FabricObject) { const on = !o.selectable; o.set({ selectable: on, evented: on }); fabricRef.current?.discardActiveObject(); fabricRef.current?.requestRenderAll(); refresh(); changed.current(); }
  function remove(o: FabricObject) { fabricRef.current?.remove(o); setSelected(null); fabricRef.current?.requestRenderAll(); }
  async function duplicate(o: FabricObject) {
    const c = fabricRef.current;
    if (!c) return;
    const copy = await o.clone();
    (copy as Named).layerName = nameOf(o).startsWith("Text (hook)") ? "Text copy" : `${nameOf(o)} copy`;
    copy.set({ left: (o.left ?? 0) + 40, top: (o.top ?? 0) + 40 });
    c.add(copy);
    c.setActiveObject(copy);
    c.requestRenderAll();
  }

  const btn = "px-3 py-1.5 rounded-full text-sm border border-white/25 hover:bg-white/10";
  const small = "px-2 py-0.5 rounded text-xs border border-white/20 hover:bg-white/10";
  const all = layers();

  return (
    <div className="flex flex-col lg:flex-row gap-6">
      <div className="shrink-0">
        <div className="rounded-lg overflow-hidden border border-white/15 inline-block shadow-2xl" style={{ lineHeight: 0 }}>
          <canvas ref={elRef} />
        </div>
      </div>

      <div className="flex-1 space-y-5 min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <button className="px-4 py-2 rounded-full text-sm bg-pink-500 text-white hover:bg-pink-400" onClick={() => void remix()} title="Lay this post out a new way">Remix this post</button>
          <span className="text-xs text-white/50">Moves the print, the words and the stickers somewhere new. Press it again for another go.</span>
        </div>
        {tray.length > 0 && (
          <section className="space-y-2">
            <h3 className="text-sm font-semibold text-white/80">Your approved photos</h3>
            <div className="flex gap-2 overflow-x-auto pb-1">
              {tray.map((u) => (
                <div key={u} className="shrink-0 w-20 space-y-1">
                  <img src={u} alt="" className="w-20 h-24 object-cover rounded border border-white/15" />
                  <div className="flex gap-1">
                    <button className={small} onClick={() => void addPhoto(u, "bleed")} title="Fill the whole post">Bleed</button>
                    <button className={small} onClick={() => void addPhoto(u, "frame")} title="A framed print on the post">Frame</button>
                  </div>
                  <button className={`${small} w-full`} onClick={() => void addPhoto(u, "backdrop")} title="Soft blurred photo behind everything">Blur back</button>
                </div>
              ))}
            </div>
            <p className="text-xs text-white/50">Bleed fills the whole post. Frame adds a white-bordered print you can drag, turn and resize. Blur back puts a soft blurred copy behind, so a frame floats on it.</p>
          </section>
        )}

        <section className="space-y-2">
          <h3 className="text-sm font-semibold text-white/80">Add image from the treatment bank</h3>
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <select value={treatId} onChange={(e) => void pickTreatment(e.target.value)} className="bg-[#161616] border border-white/25 rounded px-2 py-1">
              <option value="">Which treatment?</option>
              {U_TREATMENTS.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
            {bankBusy && <span className="text-white/50">Loading the images...</span>}
            {treatId && !bankBusy && bank.length === 0 && <span className="text-white/50">No images in the bank for that treatment yet.</span>}
          </div>
          {bank.length > 0 && (
            <div className="flex gap-2 overflow-x-auto pb-1">
              {bank.map((u) => (
                <div key={u} className="shrink-0 w-20 space-y-1">
                  <img src={u} alt="" className="w-20 h-24 object-cover rounded border border-white/15" />
                  <div className="flex gap-1">
                    <button className={small} onClick={() => void addPhoto(u, "bleed")}>Bleed</button>
                    <button className={small} onClick={() => void addPhoto(u, "frame")}>Frame</button>
                  </div>
                  <button className={`${small} w-full`} onClick={() => void addPhoto(u, "backdrop")}>Blur back</button>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="space-y-2">
          <h3 className="text-sm font-semibold text-white/80">Add to the post</h3>
          <div className="flex flex-wrap gap-2">
            <button className={btn} onClick={() => setFrameOpen((v) => !v)}>Framed photo</button>
            <button className={btn} onClick={addText}>Text</button>
            <button className={btn} onClick={addCard}>Paper card</button>
            <button className={btn} onClick={addTape}>Tape</button>
            <button className={btn} onClick={addHighlighter}>Highlighter</button>
            <button className={btn} onClick={addStars}>Stars</button>
            <button className={btn} onClick={addArrow}>Chunky arrow</button>
            <button className={btn} onClick={addPin}>Pin</button>
            {logo && <button className={btn} onClick={() => void addLogo(logo)}>Logo</button>}
          </div>
          {frameOpen && (
            <div className="rounded border border-white/20 p-2 space-y-2">
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <span className="text-white/60">Framed photo from</span>
                <button className={`${small} ${frameSrc === "approved" ? "bg-white/15" : ""}`} onClick={() => setFrameSrc("approved")}>Approved photos</button>
                <button className={`${small} ${frameSrc === "treatment" ? "bg-white/15" : ""}`} onClick={() => setFrameSrc("treatment")}>Treatment bank</button>
                {frameSrc === "treatment" && (
                  <select value={treatId} onChange={(e) => void pickTreatment(e.target.value)} className="bg-[#161616] border border-white/25 rounded px-2 py-1">
                    <option value="">Which treatment?</option>
                    {U_TREATMENTS.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                  </select>
                )}
                <button className={small} onClick={() => setFrameOpen(false)}>Close</button>
              </div>
              {frameSrc === "approved" && tray.length === 0 && <p className="text-xs text-white/50">No approved photos were picked for this client. Use the treatment bank instead.</p>}
              {frameSrc === "treatment" && bankBusy && <p className="text-xs text-white/50">Loading the images...</p>}
              <div className="flex gap-2 overflow-x-auto pb-1">
                {(frameSrc === "approved" ? tray : bank).map((u) => (
                  <button key={u} type="button" onClick={() => void addPhoto(u, "frame")} className="shrink-0" title="Add as a framed photo">
                    <img src={u} alt="" className="w-20 h-24 object-cover rounded border border-white/15 hover:border-pink-400" />
                  </button>
                ))}
              </div>
            </div>
          )}
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span className="text-white/60">Bow</span>
            <select value={ribbon} onChange={(e) => setRibbon(e.target.value as RibbonId)} className="bg-[#161616] border border-white/25 rounded px-2 py-1">
              {RIBBON_IDS.map((r) => <option key={r} value={r}>{RIBBON_LABELS[r]}</option>)}
            </select>
            <button className={btn} onClick={() => void addBow()}>Add bow</button>
          </div>
          <StudioColour label="Bow colour" value={ribbonColour} onChange={(v) => void recolourBow(v)} brand={swatches} />
          <StudioColour label="Picked layer colour (also used for new stars, arrow and pin)" value={shapeColour} onChange={setLayerColour} brand={swatches} />
          <StudioColour label="Post colour" value={bg} onChange={setBg} brand={swatches} />
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span className="text-white/60">Leopard print background</span>
            {LEOPARDS.map((l) => <button key={l.id} className={small} onClick={() => void addLeopard(l)}>{l.name}</button>)}
            {swatches[0] && <button className={small} onClick={() => void addLeopard(leopardInColour(swatches[0]))}>Brand colour</button>}
            {all.some((o) => nameOf(o) === "Leopard background") && (
              <>
                <button className={small} onClick={() => void addLeopard(lastLeopard.current, true)}>Shuffle the spots</button>
                <button className={small} onClick={() => { removeNamed("Leopard background"); fabricRef.current?.requestRenderAll(); refresh(); changed.current(); }}>Remove</button>
              </>
            )}
          </div>
          <StudioColour label="Text colour" value={textColour} onChange={applyTextColour} brand={swatches} />
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <label className="flex items-center gap-2"><span className="text-white/60">Lift</span><input type="range" min={0} max={2} step={0.1} value={lift} onChange={(e) => applyLift(Number(e.target.value))} /></label>
            {selected && nameOf(selected).startsWith("Finish") && <label className="flex items-center gap-2"><span className="text-white/60">Finish strength</span><input type="range" min={0.05} max={1} step={0.05} value={selected.opacity ?? 1} onChange={(e) => setStrength(Number(e.target.value))} /></label>}
          </div>
          <p className="text-xs text-white/50">Pick a layer, then its colour row changes it straight away, and Lift changes how far it floats off the post. Tick Shiny on any colour for a metallic version, or choose a metal.</p>
        </section>

        <section className="space-y-2">
          <h3 className="text-sm font-semibold text-white/80">Depth and finishes</h3>
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <button className={btn} onClick={() => void behindHead()}>Text behind her head</button>
            <button className={btn} onClick={() => void offFace()}>Keep text off her face</button>
            <button className={btn} onClick={removeCutout}>Remove cut-out</button>
            <span className="text-white/60 ml-2">Finish</span>
            {(Object.keys(FINISH_LABELS) as FinishId[]).map((f) => <button key={f} className={btn} onClick={() => addFinish(f)}>{FINISH_LABELS[f]}</button>)}
          </div>
          <p className="text-xs text-white/50">Text behind her head cuts her out of the full bleed photo and lays her over the words (the first cut takes a few seconds). Foil takes the picked colour if it is metallic, gold if not. Pick a finish layer to change its strength.</p>
        </section>

        <section className="space-y-2">
          <h3 className="text-sm font-semibold text-white/80">Font Lab fonts and text position</h3>
          <div className="flex flex-wrap items-center gap-2 text-sm">
            {clientFontId && <button className={btn} onClick={() => void applyFont(clientFontId)}>Use their Font Lab pick</button>}
            <select value={fontId} onChange={(e) => void applyFont(e.target.value)} className="bg-[#161616] border border-white/25 rounded px-2 py-1">
              <option value="">Choose a font</option>
              {SUITE_FONTS.map((f) => <option key={f.id} value={f.id}>{f.name}{f.id === clientFontId ? " (their pick)" : ""}</option>)}
            </select>
            <button className={btn} onClick={() => void applySerif()}>Instrument Serif</button>
            <button className={btn} onClick={toggleCaps}>Capitals on / off</button>
            <span className="text-white/60">Text</span>
            <button className={btn} onClick={() => alignText("left")}>Left</button>
            <button className={btn} onClick={() => alignText("center")}>Centre</button>
            <button className={btn} onClick={() => alignText("right")}>Right</button>
          </div>
          <p className="text-xs text-white/50">Pick a text layer first to change just that one. With nothing picked it changes all the text on the post.</p>
        </section>

        <section className="space-y-2">
          <h3 className="text-sm font-semibold text-white/80">Layers (top first)</h3>
          <ul className="space-y-1">
            {all.map((o, i) => (
              <li key={i} className={`flex items-center gap-2 rounded border px-2 py-1 text-sm ${selected === o ? "border-pink-400 bg-white/10" : "border-white/15"}`}>
                <button className="flex-1 text-left truncate" onClick={() => pick(o)}>{nameOf(o)}</button>
                <button className={small} onClick={() => up(o)} title="Bring forward">Up</button>
                <button className={small} onClick={() => down(o)} title="Send back">Down</button>
                <button className={small} onClick={() => void duplicate(o)}>Copy</button>
                <button className={small} onClick={() => hide(o)}>{o.visible === false ? "Show" : "Hide"}</button>
                <button className={small} onClick={() => lock(o)}>{o.selectable === false ? "Unlock" : "Lock"}</button>
                <button className={small} onClick={() => remove(o)}>Delete</button>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
});
