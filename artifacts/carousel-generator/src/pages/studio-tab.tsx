import { useCallback, useEffect, useRef, useState } from "react";
import { Canvas, FabricImage, Rect, Shadow, Textbox, type FabricObject } from "fabric";
import { DEFAULT_BOW, RIBBON_IDS, RIBBON_LABELS, prepareBow, type RibbonId } from "@/lib/bows";
import { SPARKLE_AMOUNT_LABELS, SPARKLE_STYLE_LABELS, sparkleSlides, type SparkleAmount, type SparkleStyle } from "@/lib/sparkle";

// STUDIO: the layer editor. Every post is a stack of layers (photo, text, bow, tape, highlighter, framed photo) that can be dragged, resized,
// rotated, duplicated, locked, hidden and reordered. Everything sits on the post with a soft shadow, so the finished picture has depth.
// The bows are the same satin ribbons used everywhere else, and the finished post can go through the same Sparkle as the other tools.

const W = 1080, H = 1350;
const SHOW_W = 480; // how wide the post is on screen. The post itself stays 1080 x 1350.

type Named = FabricObject & { layerName?: string };
const nameOf = (o: FabricObject) => (o as Named).layerName || "Layer";

function liftShadow(lift: number) {
  // lift 0 = sitting flat, 1 = a little off the post, 2 = well off the post
  if (lift <= 0) return null;
  const k = lift;
  return new Shadow({ color: "rgba(30,15,20,0.38)", blur: 14 + k * 20, offsetX: 3 + k * 4, offsetY: 8 + k * 12 });
}

export default function StudioTab() {
  const elRef = useRef<HTMLCanvasElement | null>(null);
  const fabricRef = useRef<Canvas | null>(null);
  const photoInput = useRef<HTMLInputElement | null>(null);
  const framedInput = useRef<HTMLInputElement | null>(null);
  const [, setTick] = useState(0);
  const [selected, setSelected] = useState<FabricObject | null>(null);
  const [bg, setBg] = useState("#f7efe9");
  const [lift, setLift] = useState(1);
  const [ribbon, setRibbon] = useState<RibbonId>("horizontal");
  const [ribbonColour, setRibbonColour] = useState("#c1121f");
  const [textColour, setTextColour] = useState("#2b1a1f");
  const [sparkleStyle, setSparkleStyle] = useState<SparkleStyle>("gold");
  const [sparkleAmount, setSparkleAmount] = useState<SparkleAmount>("medium");
  const [sparkleUrl, setSparkleUrl] = useState("");
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState("");

  const refresh = useCallback(() => setTick((n) => n + 1), []);

  useEffect(() => {
    if (!elRef.current) return;
    const c = new Canvas(elRef.current, { width: W, height: H, backgroundColor: "#f7efe9", preserveObjectStacking: true, selection: true });
    c.setDimensions({ width: SHOW_W, height: Math.round((SHOW_W * H) / W) }, { cssOnly: true });
    fabricRef.current = c;
    const sync = () => { setSelected(c.getActiveObject() ?? null); refresh(); };
    c.on("object:added", refresh);
    c.on("object:removed", refresh);
    c.on("object:modified", refresh);
    c.on("selection:created", sync);
    c.on("selection:updated", sync);
    c.on("selection:cleared", sync);
    return () => { fabricRef.current = null; void c.dispose(); };
  }, [refresh]);

  useEffect(() => {
    const c = fabricRef.current;
    if (!c) return;
    c.backgroundColor = bg;
    c.requestRenderAll();
  }, [bg]);

  function add(o: FabricObject, name: string, opts: { lift?: number; keepCentre?: boolean } = {}) {
    const c = fabricRef.current;
    if (!c) return;
    (o as Named).layerName = name;
    const l = opts.lift ?? lift;
    o.set({ shadow: liftShadow(l) });
    if (!opts.keepCentre) c.centerObject(o);
    c.add(o);
    c.setActiveObject(o);
    c.requestRenderAll();
  }

  async function readFile(f: File): Promise<string> {
    return await new Promise((res, rej) => {
      const r = new FileReader();
      r.onload = () => res(String(r.result));
      r.onerror = () => rej(new Error("That picture could not be read"));
      r.readAsDataURL(f);
    });
  }

  async function addPhoto(f: File) {
    const c = fabricRef.current;
    if (!c) return;
    const img = await FabricImage.fromURL(await readFile(f));
    const s = Math.max(W / (img.width || 1), H / (img.height || 1)); // fills the whole post
    img.set({ scaleX: s, scaleY: s });
    (img as Named).layerName = "Photo";
    c.add(img);
    c.centerObject(img);
    c.sendObjectToBack(img);
    c.setActiveObject(img);
    c.requestRenderAll();
  }

  async function addFramed(f: File) {
    const img = await FabricImage.fromURL(await readFile(f));
    const s = 560 / (img.width || 1);
    img.set({ scaleX: s, scaleY: s, stroke: "#ffffff", strokeWidth: 30 / s, angle: -3 });
    add(img, "Framed photo", { lift: Math.max(lift, 1.2) });
  }

  function addText() {
    const t = new Textbox("Your words here", {
      width: 760, fontSize: 96, fontFamily: "Playfair Display, Georgia, serif", fill: textColour, textAlign: "center", lineHeight: 1.05,
    });
    add(t, "Text", { lift: 0.4 });
  }

  function addTape() {
    const r = new Rect({ width: 300, height: 80, fill: "rgba(255,210,226,0.78)", angle: -8, rx: 2, ry: 2 });
    add(r, "Tape", { lift: 0.4 });
  }

  function addCard() {
    const r = new Rect({ width: 760, height: 760, fill: "#fcf8f3", angle: 2, rx: 6, ry: 6 });
    add(r, "Paper card", { lift: 1.2 });
  }

  function addHighlighter() {
    const r = new Rect({ width: 520, height: 56, fill: "rgba(255,45,149,0.45)", rx: 10, ry: 10, angle: -2 });
    r.set({ globalCompositeOperation: "multiply" });
    add(r, "Highlighter", { lift: 0 });
  }

  async function addBow() {
    const c = fabricRef.current;
    if (!c) return;
    const ready = await prepareBow({ ...DEFAULT_BOW, on: true, ribbon, color: ribbonColour });
    if (!ready) return;
    const img = new FabricImage(ready.img);
    const s = (W * 0.95) / (img.width || 1);
    img.set({ scaleX: s, scaleY: s });
    add(img, `Bow (${RIBBON_LABELS[ribbon]})`, { lift: 1 });
  }

  function recolourBow() {
    const o = selected;
    if (!o || !nameOf(o).startsWith("Bow")) return;
    void (async () => {
      const ready = await prepareBow({ ...DEFAULT_BOW, on: true, ribbon, color: ribbonColour });
      if (!ready) return;
      (o as FabricImage).setElement(ready.img);
      fabricRef.current?.requestRenderAll();
    })();
  }

  function applyLift(v: number) {
    setLift(v);
    const o = selected;
    if (!o) return;
    o.set({ shadow: liftShadow(v) });
    fabricRef.current?.requestRenderAll();
  }

  function layers(): FabricObject[] { return [...(fabricRef.current?.getObjects() ?? [])].reverse(); }
  function pick(o: FabricObject) { const c = fabricRef.current; if (!c || !o.selectable) return; c.setActiveObject(o); c.requestRenderAll(); setSelected(o); }
  function up(o: FabricObject) { fabricRef.current?.bringObjectForward(o); fabricRef.current?.requestRenderAll(); refresh(); }
  function down(o: FabricObject) { fabricRef.current?.sendObjectBackwards(o); fabricRef.current?.requestRenderAll(); refresh(); }
  function hide(o: FabricObject) { o.set({ visible: !o.visible }); fabricRef.current?.discardActiveObject(); fabricRef.current?.requestRenderAll(); refresh(); }
  function lock(o: FabricObject) { const on = !o.selectable; o.set({ selectable: on, evented: on }); fabricRef.current?.discardActiveObject(); fabricRef.current?.requestRenderAll(); refresh(); }
  function remove(o: FabricObject) { fabricRef.current?.remove(o); setSelected(null); fabricRef.current?.requestRenderAll(); }
  async function duplicate(o: FabricObject) {
    const c = fabricRef.current;
    if (!c) return;
    const copy = await o.clone();
    (copy as Named).layerName = `${nameOf(o)} copy`;
    copy.set({ left: (o.left ?? 0) + 40, top: (o.top ?? 0) + 40 });
    c.add(copy);
    c.setActiveObject(copy);
    c.requestRenderAll();
  }

  function flatCanvas(): HTMLCanvasElement | null {
    const c = fabricRef.current;
    if (!c) return null;
    c.discardActiveObject();
    c.requestRenderAll();
    return c.toCanvasElement(1);
  }

  function download() {
    const flat = flatCanvas();
    if (!flat) return;
    const a = document.createElement("a");
    a.href = flat.toDataURL("image/png");
    a.download = "studio-post.png";
    a.click();
  }

  async function makeSparkle() {
    const flat = flatCanvas();
    if (!flat) return;
    setBusy("Adding the sparkle..."); setMsg(""); setSparkleUrl("");
    try {
      const urls = await sparkleSlides([flat], sparkleStyle, sparkleAmount);
      const base = (import.meta.env.BASE_URL || "/").replace(/\/$/, "");
      setSparkleUrl(urls[0].startsWith("http") ? urls[0] : `${base}${urls[0]}`);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Could not add the sparkle");
    } finally { setBusy(""); }
  }

  const btn = "px-3 py-1.5 rounded-full text-sm border border-white/25 hover:bg-white/10";
  const small = "px-2 py-0.5 rounded text-xs border border-white/20 hover:bg-white/10";
  const all = layers();

  return (
    <div className="min-h-screen bg-[#161616] text-white"><div className="max-w-6xl mx-auto px-4 py-6 space-y-4">
      <div>
        <h1 className="text-2xl font-semibold">Studio</h1>
        <p className="text-white/60 text-sm">Build a post in layers. Drag, resize and turn anything, and keep the lift up so it sits off the post.</p>
      </div>
      <div className="flex flex-col lg:flex-row gap-6">
        <div className="shrink-0 space-y-3">
          <div className="rounded-lg overflow-hidden border border-white/15 inline-block shadow-2xl" style={{ lineHeight: 0 }}>
            <canvas ref={elRef} />
          </div>
          <div className="flex flex-wrap gap-2">
            <button className={btn} onClick={download}>Download PNG</button>
          </div>
        </div>

        <div className="flex-1 space-y-5 min-w-0">
          <section className="space-y-2">
            <h2 className="text-sm font-semibold text-white/80">Add to the post</h2>
            <div className="flex flex-wrap gap-2">
              <button className={btn} onClick={() => photoInput.current?.click()}>Photo</button>
              <button className={btn} onClick={() => framedInput.current?.click()}>Framed photo</button>
              <button className={btn} onClick={addText}>Text</button>
              <button className={btn} onClick={addCard}>Paper card</button>
              <button className={btn} onClick={addTape}>Tape</button>
              <button className={btn} onClick={addHighlighter}>Highlighter</button>
            </div>
            <input ref={photoInput} type="file" accept="image/*" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) void addPhoto(f); e.target.value = ""; }} />
            <input ref={framedInput} type="file" accept="image/*" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) void addFramed(f); e.target.value = ""; }} />
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span className="text-white/60">Bow</span>
              <select value={ribbon} onChange={(e) => setRibbon(e.target.value as RibbonId)} className="bg-[#161616] border border-white/25 rounded px-2 py-1">
                {RIBBON_IDS.map((r) => <option key={r} value={r}>{RIBBON_LABELS[r]}</option>)}
              </select>
              <input type="color" value={ribbonColour} onChange={(e) => setRibbonColour(e.target.value)} className="h-8 w-10 bg-transparent" />
              <button className={btn} onClick={() => void addBow()}>Add bow</button>
              {selected && nameOf(selected).startsWith("Bow") && <button className={btn} onClick={recolourBow}>Apply to selected bow</button>}
            </div>
            <div className="flex flex-wrap items-center gap-3 text-sm">
              <label className="flex items-center gap-2"><span className="text-white/60">Post colour</span><input type="color" value={bg} onChange={(e) => setBg(e.target.value)} className="h-8 w-10 bg-transparent" /></label>
              <label className="flex items-center gap-2"><span className="text-white/60">Text colour</span><input type="color" value={textColour} onChange={(e) => setTextColour(e.target.value)} className="h-8 w-10 bg-transparent" /></label>
              <label className="flex items-center gap-2"><span className="text-white/60">Lift</span><input type="range" min={0} max={2} step={0.1} value={lift} onChange={(e) => applyLift(Number(e.target.value))} /></label>
            </div>
          </section>

          <section className="space-y-2">
            <h2 className="text-sm font-semibold text-white/80">Layers (top first)</h2>
            {all.length === 0 && <p className="text-white/50 text-sm">Nothing here yet. Start with a photo.</p>}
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

          <section className="space-y-2">
            <h2 className="text-sm font-semibold text-white/80">Sparkle</h2>
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <select value={sparkleStyle} onChange={(e) => setSparkleStyle(e.target.value as SparkleStyle)} className="bg-[#161616] border border-white/25 rounded px-2 py-1">
                {(Object.keys(SPARKLE_STYLE_LABELS) as SparkleStyle[]).map((s) => <option key={s} value={s}>{SPARKLE_STYLE_LABELS[s]}</option>)}
              </select>
              <select value={sparkleAmount} onChange={(e) => setSparkleAmount(e.target.value as SparkleAmount)} className="bg-[#161616] border border-white/25 rounded px-2 py-1">
                {(Object.keys(SPARKLE_AMOUNT_LABELS) as SparkleAmount[]).map((s) => <option key={s} value={s}>{SPARKLE_AMOUNT_LABELS[s]}</option>)}
              </select>
              <button className={btn} disabled={!!busy} onClick={() => void makeSparkle()}>{busy || "Make sparkle video"}</button>
            </div>
            {msg && <p className="text-pink-300 text-sm">{msg}</p>}
            {sparkleUrl && (
              <div className="space-y-2">
                <video src={sparkleUrl} controls loop autoPlay muted playsInline className="w-56 rounded border border-white/15" />
                <div><a className={btn} href={sparkleUrl} download="studio-sparkle.mp4">Download video</a></div>
              </div>
            )}
          </section>
        </div>
      </div>
    </div></div>
  );
}
