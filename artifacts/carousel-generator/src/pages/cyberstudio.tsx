import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { usePresets } from "@/lib/use-presets";
import { sameClientName, useApprovedImages } from "@/lib/use-approval";
import { cutoutUrl } from "@/lib/studio-depth";
import { drawBow, prepareBow } from "@/lib/bows";
import { clientPalette, renderCarouselSlide, renderStyle, SLIDE_LOOKS, styleNeedsCut, type StyleDef } from "@/lib/studio-styles";
import { flatHexOf } from "@/lib/metal-colours";
import { SUITE_FONTS } from "@/lib/suite-fonts";
import { METAL_FINISHES, metalCss } from "@/lib/metal-colours";
import { uploadPngs } from "@/lib/month-engine";
import { COVERS_3D } from "@/lib/studio-covers3d";
import { U_TREATMENTS } from "@/lib/universal-treatments";
import { POST_TIME, nthPostingSlot } from "@/lib/schedule";

const BASE = (import.meta.env.BASE_URL || "/").replace(/\/$/, "");
const fullUrl = (u: string) => (u.startsWith("http") ? u : `${BASE}${u}`);
const localUrl = (u: string) => { const i = u.indexOf("/api/content/images/"); return i >= 0 ? `${BASE}${u.slice(i)}` : fullUrl(u); };

const CATS = ["educational", "funny", "stoic", "treatment", "clinician"] as const;
type Cat = (typeof CATS)[number];
const CAT_LABEL: Record<Cat, string> = { educational: "Educational", funny: "Funny", stoic: "Stoic", treatment: "Treatment", clinician: "About the clinician" };
const DEFAULT_MIX: Record<Cat, number> = { educational: 5, funny: 4, stoic: 3, treatment: 4, clinician: 4 };

type Hook = { id: string; category: Cat; treatment: string; text: string };
type Pic = { url: string; kind: "approved" | "treatment"; treatment?: string };
type Look = { titleFont?: string; subFont?: string; box?: string; title?: string; sub?: string; hi?: string; wash?: number };
type Made = { look: Look; subs: string[]; id: string; hook: Hook; caption: string; cta: string; slides: string[]; texts: string[]; photos: string[]; coverId: string; seed: number; state: "keep" | "drop"; format: "carousel" | "static"; tId: string; sent: "" | "bank" | "scheduled" };
const SLIDE_NAMES = ["1 Cover", "2", "3", "4", "5", "6", "7 Call to action"];
const SCHEMES: [string, string][] = [["auto", "Their own colours"], ["gold", "Black and gold (metallic)"], ["silver", "Black and silver (metallic)"], ["rosegold", "Black and rose gold (metallic)"], ["champagne", "Black and champagne (metallic)"], ["bronze", "Black and bronze (metallic)"], ["copper", "Black and copper (metallic)"], ["blue", "Black and metallic blue"], ["own-metal", "Their colour, made metallic"]];
const luma = (hex: string) => { const n = parseInt(hex.replace("#", ""), 16); return 0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255); };

const localCache = new Map<string, Promise<string>>();
function resolve(url: string): Promise<string> {
  if (url.startsWith("blob:") || url.startsWith("data:")) return Promise.resolve(url);
  let p = localCache.get(url);
  if (!p) {
    p = fetch(url).then((r) => { if (!r.ok) throw new Error("A photo would not load"); return r.blob(); }).then((b) => URL.createObjectURL(b));
    p.catch(() => localCache.delete(url));
    localCache.set(url, p);
  }
  return p;
}
const jpg = (c: HTMLCanvasElement) => c.toDataURL("image/jpeg", 0.9);
const shuffle = <T,>(a: T[]) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const lsGet = <T,>(k: string, d: T): T => { try { const v = localStorage.getItem(k); return v ? (JSON.parse(v) as T) : d; } catch { return d; } };
const lsSet = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* ignore */ } };

const SWATCHES = ["#0c0c0c", "#ffffff", "#f7f1e3", "#d4a93c", "#fff1a8", "#d9a08f", "#c9ccd1", "#d6577f", "#8c2f55", "#16335f", "#3d5a3d", "#6b4a14"];
function ColourDot({ label, value, onChange, brand = [] }: { label: string; value?: string; onChange: (v?: string) => void; brand?: string[] }) {
  const [openPop, setOpenPop] = useState(false);
  const [hex, setHex] = useState("");
  const picking = useRef(false);
  const hasDropper = typeof window !== "undefined" && "EyeDropper" in window;
  const drop = async () => {
    picking.current = true;
    try { const r = await new (window as unknown as { EyeDropper: new () => { open: () => Promise<{ sRGBHex: string }> } }).EyeDropper().open(); onChange(r.sRGBHex); setHex(r.sRGBHex); } catch { /* cancelled */ }
    picking.current = false;
  };
  const typed = (v: string) => { setHex(v); const h = v.startsWith("#") ? v : `#${v}`; if (/^#[0-9a-f]{6}$/i.test(h)) onChange(h.toLowerCase()); };
  return (
    <span className="relative inline-flex items-center gap-1 text-xs">
      <span className="text-white/70">{label}</span>
      <button type="button" title={`${label} colour`} onClick={() => setOpenPop((o) => !o)} className="w-6 h-6 rounded border border-white/60" style={{ background: value ? (value.startsWith("metal:") ? metalCss(METAL_FINISHES.find((m) => m.id === value.slice(6)) ?? METAL_FINISHES[1]) : value) : "repeating-conic-gradient(#888 0 25%,#ccc 0 50%) 50%/10px 10px" }} />
      {openPop && (
        <>
          <span className="fixed inset-0 z-40" onClick={() => { if (!picking.current) setOpenPop(false); }} />
          <span className="absolute left-0 top-8 z-50 w-48 rounded-lg border border-white/25 bg-[#161616] p-2 shadow-xl">
            {brand.length > 0 && (
              <>
                <span className="block text-[10px] uppercase tracking-wide text-white/50 mb-1">Their colours</span>
                <span className="grid grid-cols-6 gap-1 mb-2">
                  {brand.map((c) => <button key={c} type="button" title={c} className="w-6 h-6 rounded border border-pink-300" style={{ background: c.startsWith("metal:") ? metalCss(METAL_FINISHES.find((m) => m.id === c.slice(6)) ?? METAL_FINISHES[1]) : c }} onClick={() => { onChange(c); setOpenPop(false); }} />)}
                </span>
              </>
            )}
            <span className="grid grid-cols-6 gap-1 mb-2">
              {SWATCHES.map((c) => <button key={c} type="button" className="w-6 h-6 rounded border border-white/40" style={{ background: c }} onClick={() => { onChange(c); setOpenPop(false); }} />)}
            </span>
            <span className="block text-[10px] uppercase tracking-wide text-white/50 mb-1">Metallic</span>
            <span className="grid grid-cols-4 gap-1 mb-2">
              {METAL_FINISHES.map((m) => <button key={m.id} type="button" title={m.name} className="h-6 rounded border border-white/40" style={{ background: metalCss(m) }} onClick={() => { onChange(`metal:${m.id}`); setOpenPop(false); }} />)}
            </span>
            <input className="w-full mb-2 bg-[#0c0c0c] border border-white/25 rounded px-2 py-1 text-xs" placeholder="Type a hex, e.g. #d4a93c" value={hex || (value && /^#/.test(value) ? value : "")} onChange={(e) => typed(e.target.value)} />
            <span className="flex flex-wrap items-center gap-2">
              <input type="color" value={value && /^#[0-9a-f]{6}$/i.test(value) ? value : "#d4a93c"} onFocus={() => { picking.current = true; }} onBlur={() => { picking.current = false; }} onChange={(e) => { onChange(e.target.value); setHex(e.target.value); }} className="w-8 h-7 bg-transparent" />
              {hasDropper && <button type="button" className="text-xs underline" onClick={() => void drop()}>Pick from screen</button>}
              <button type="button" className="text-xs underline" onClick={() => { onChange(undefined); setOpenPop(false); }}>Automatic</button>
            </span>
          </span>
        </>
      )}
    </span>
  );
}
function LookBar({ look, onChange, brand, children }: { look: Look; onChange: (l: Look) => void; brand?: string[]; children?: React.ReactNode }) {
  const sel = "bg-[#161616] border border-white/25 rounded px-2 py-1 text-sm";
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <label className="text-xs text-white/70">Title font
        <select className={`${sel} ml-1`} value={look.titleFont ?? ""} onChange={(e) => onChange({ ...look, titleFont: e.target.value || undefined })}>
          <option value="">Their own font</option>
          {SUITE_FONTS.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
        </select>
      </label>
      <label className="text-xs text-white/70">Subtitle font
        <select className={`${sel} ml-1`} value={look.subFont ?? ""} onChange={(e) => onChange({ ...look, subFont: e.target.value || undefined })}>
          <option value="">Same as title</option>
          {SUITE_FONTS.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
        </select>
      </label>
      <ColourDot label="Box" value={look.box} onChange={(v) => onChange({ ...look, box: v })} brand={brand} />
      <ColourDot label="Title" value={look.title} onChange={(v) => onChange({ ...look, title: v })} brand={brand} />
      <ColourDot label="Subtitle" value={look.sub} onChange={(v) => onChange({ ...look, sub: v })} brand={brand} />
      <ColourDot label="Highlight word" value={look.hi} onChange={(v) => onChange({ ...look, hi: v })} brand={brand} />
      <label className="text-xs text-white/70 flex items-center gap-2">Photo transparency
        <input type="range" min={0} max={95} step={5} value={look.wash ?? 62} onChange={(e) => onChange({ ...look, wash: Number(e.target.value) })} className="w-32 accent-pink-400" />
        <span className="w-8">{look.wash ?? 62}%</span>
      </label>
      {children}
    </div>
  );
}

export default function CyberStudio() {
  const { presets } = usePresets();
  const [presetId, setPresetId] = useState<number | null>(null);
  const preset = presets.find((p) => p.id === presetId) ?? null;
  const [area, setArea] = useState("");
  const [mix, setMix] = useState<Record<Cat, number>>(DEFAULT_MIX);
  const [hooks, setHooks] = useState<Hook[]>([]);
  const [ticked, setTicked] = useState<string[]>([]);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState("");
  const [used, setUsed] = useState<string[]>([]);
  const [theirIds, setTheirIds] = useState<string[]>([]);
  const [lib, setLib] = useState<{ id: number; treatmentId: string; name: string; url: string }[]>([]);
  const [pics, setPics] = useState<string[]>([]); // ticked picture urls
  const [brandText, setBrandText] = useState("");
  const [clin, setClin] = useState<string[]>([]); // approved photos marked as the clinician
  const [clientFont, setClientFont] = useState<{ id: string; upper: boolean } | null>(null);
  const [made, setMade] = useState<Made[]>([]);
  const [format, setFormat] = useState<"carousel" | "static">("carousel");
  const [open, setOpen] = useState<string | null>(null);
  const [startDay, setStartDay] = useState(() => new Date().toISOString().slice(0, 10));
  const [scheme, setScheme] = useState("auto");
  const [look, setLook] = useState<Look>({});
  const [shownName, setShownName] = useState("");
  const [redrawing, setRedrawing] = useState("");

  useEffect(() => {
    fetch(`${BASE}/api/universal/images`).then((r) => r.json()).then((d) => setLib(d.images ?? [])).catch(() => undefined);
  }, []);
  useEffect(() => {
    setHooks([]); setTicked([]); setMade([]); setPics([]); setNote(""); setTheirIds([]); setClientFont(null);
    if (!preset) return;
    setArea(preset.seoArea || "");
    setUsed(lsGet<string[]>(`cs-used-${preset.id}`, []));
    setClin(lsGet<string[]>(`cs-clin-${preset.id}`, []));
    setScheme(lsGet<string>(`cs-colour-${preset.id}`, "auto"));
    setLook(lsGet<Look>(`cs-look-${preset.id}`, {}));
    setShownName(preset.name);
    setBrandText("");
    fetch(`${BASE}/api/client-profiles/${encodeURIComponent(preset.name)}`).then((r) => r.json()).then((d: { profile?: { answers?: Record<string, string> } | null }) => {
      setBrandText(d.profile?.answers?.colours ?? "");
      const who = (d.profile?.answers?.who ?? "").trim();
      if (!preset.seoArea && who) { const bits = who.split(/,| in | from | based in /i).map((x) => x.trim()).filter(Boolean); if (bits.length > 1) setArea(bits[bits.length - 1]); }
    }).catch(() => undefined);
    fetch(`${BASE}/api/client-treatments/by-client?name=${encodeURIComponent(preset.name)}`).then((r) => r.json()).then((d: { client?: { treatments?: string[] } | null }) => setTheirIds(d.client?.treatments ?? [])).catch(() => undefined);
    fetch(`${BASE}/api/client-fonts`).then((r) => r.json()).then((d) => {
      const hit = ((d.clients ?? []) as { clientName: string; fontId: string; upper: boolean }[]).find((c) => sameClientName(c.clientName, preset.name));
      if (hit?.fontId) setClientFont({ id: hit.fontId, upper: !!hit.upper });
    }).catch(() => undefined);
  }, [preset?.id]);

  const approved = useApprovedImages(preset?.name ?? "");
  const approvedUrls = useMemo(() => !preset ? [] : (approved.data ?? []).filter((x) => x.presetId === preset.id || sameClientName(x.clientName, preset.name)).map((x) => x.imageUrl), [approved.data, preset]);
  const theirs = useMemo(() => U_TREATMENTS.filter((t) => theirIds.includes(t.id)), [theirIds]);
  const treatPics = useMemo(() => theirs.map((t) => ({ t, imgs: lib.filter((i) => i.treatmentId === t.id) })).filter((x) => x.imgs.length), [theirs, lib]);

  const isUsed = (h: Hook) => used.includes(h.text);
  const chosen = hooks.filter((h) => ticked.includes(h.id));
  const total = Object.values(mix).reduce((a, b) => a + b, 0);

  const toggle = (id: string) => setTicked((t) => (t.includes(id) ? t.filter((x) => x !== id) : [...t, id]));
  const edit = (id: string, text: string) => setHooks((hs) => hs.map((h) => (h.id === id ? { ...h, text } : h)));

  async function getHooks(more: boolean) {
    if (!preset) return;
    setBusy(more ? "Finding more hooks..." : "Writing your hook shortlist...");
    try {
      const r = await fetch(`${BASE}/api/cyberstudio/hooks`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          presetId: preset.id, clientName: preset.name, area, treatments: theirs.map((t) => t.name),
          avoid: [...used, ...hooks.map((h) => h.text)], mix: more ? { educational: 0, funny: 0, stoic: 0, treatment: 0, clinician: 0 } : mix, extra: more ? 3 : 0,
        }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "The hooks would not write");
      setHooks((hs) => [...hs, ...(d.hooks as Hook[])]);
      if (d.note) setNote(d.note);
    } catch (e) { toast.error(e instanceof Error ? e.message : "The hooks would not write"); }
    setBusy("");
  }

  const autopilot = () => {
    const pick: string[] = [];
    for (const c of CATS) pick.push(...hooks.filter((h) => h.category === c && !isUsed(h)).slice(0, mix[c]).map((h) => h.id));
    setTicked(pick);
  };

  const poolAll = useMemo<Pic[]>(() => {
    const out: Pic[] = [];
    for (const u of pics) {
      const li = lib.find((i) => i.url === u);
      if (li) out.push({ url: u, kind: "treatment", treatment: U_TREATMENTS.find((t) => t.id === li.treatmentId)?.name });
      else out.push({ url: u, kind: "approved" });
    }
    return out;
  }, [pics, lib]);
  const clinicianPhotos = useMemo(() => {
    const marked = [...clin, ...(preset?.clientPhotoUrl && !clin.length ? [preset.clientPhotoUrl] : [])];
    if (marked.length) return marked;
    // Nothing marked yet: use the ticked approved photos so the build never stops.
    const approved = poolAll.filter((p) => p.kind === "approved").map((p) => p.url);
    return approved.length ? approved : poolAll.map((p) => p.url);
  }, [clin, preset?.clientPhotoUrl, poolAll]);

  const palette = useMemo(() => {
    const pal = clientPalette(preset?.accentColor);
    if (scheme === "own-metal") return { accent: pal.accent, metal: `metal:${flatHexOf(pal.metal || pal.accent, "#8c2f55")}`, dark: false };
    if (scheme !== "auto") return { accent: "#0c0c0c", metal: `metal:${scheme}`, dark: true };
    const dark = luma(flatHexOf(pal.metal || pal.accent, "#8c2f55")) < 70;
    return { accent: pal.accent, metal: pal.metal || (dark ? "metal:gold" : ""), dark };
  }, [preset?.accentColor, scheme]);
  // Their colours: the colours saved on their preset, plus any hex codes or colour names they wrote in Getting to know you.
  const brand = useMemo(() => {
    const NAMED: [RegExp, string][] = [[/rose ?gold/i, "metal:rosegold"], [/gold/i, "metal:gold"], [/silver/i, "metal:silver"], [/champagne/i, "metal:champagne"], [/bronze/i, "metal:bronze"], [/copper/i, "metal:copper"], [/black/i, "#0c0c0c"], [/white/i, "#ffffff"], [/cream|ivory/i, "#f7f1e3"], [/navy/i, "#16335f"], [/blush/i, "#f4c6d0"], [/pink/i, "#d6577f"], [/sage|green/i, "#7d9a7a"], [/burgundy|plum/i, "#6e1f3f"], [/teal/i, "#2a7f86"], [/nude|beige/i, "#d9bfa8"], [/grey|gray/i, "#8a8d92"]];
    const out: string[] = [];
    const add = (v?: string | null) => { if (!v) return; const h = v.toLowerCase(); if ((/^#[0-9a-f]{6}$/.test(h) || h.startsWith("metal:")) && !out.includes(h)) out.push(h); };
    const p = preset as unknown as Record<string, string | null | undefined> | null;
    for (const k of ["accentColor", "pageColor", "textColor", "overlayColor", "cornerColor", "textBoxOutlineColor", "subheadingColor"]) add(p?.[k]);
    for (const m of brandText.match(/#[0-9a-f]{6}/gi) ?? []) add(m);
    for (const [re, v] of NAMED) if (re.test(brandText)) add(v);
    return out.slice(0, 12);
  }, [preset, brandText]);
  const baseInp = (lk: Look) => ({ name: shownName || preset!.name, area, fontId: lk.titleFont ?? clientFont?.id, upper: lk.titleFont ? false : clientFont?.upper, subFontId: lk.subFont, look: { box: lk.box, title: lk.title, sub: lk.sub, hi: lk.hi }, accent: palette.accent, metal: palette.metal, dark: palette.dark });
  const subLine = () => [shownName || preset?.name, area].filter(Boolean).join("  ·  ");

  async function drawSlide(idx: number, texts: string[], subs: string[], photos: string[], cover: StyleDef, seed: number, lk: Look): Promise<string> {
    const local = await resolve(localUrl(photos[idx]));
    const inp = { ...baseInp(lk), sub: subs[idx] || undefined };
    if (idx === 0) {
      const cut = styleNeedsCut(cover) ? await cutoutUrl(local) : null;
      const cv = await renderStyle(cover, { ...inp, photo: local, cut, hook: texts[0] });
      if (cover.bow) {
        const ready = await prepareBow({ on: true, ribbon: cover.bow.ribbon, color: palette.metal || palette.accent, shiny: !!palette.metal, size: cover.bow.size, dx: cover.bow.dx, dy: cover.bow.dy, all: false });
        drawBow(cv.getContext("2d")!, ready, 0);
      }
      return jpg(cv);
    }
    if (idx === 6) return jpg(await renderCarouselSlide("frame", { ...inp, photo: local, hook: texts[6] }));
    return jpg(await renderCarouselSlide("text", { ...inp, photo: local, hook: texts[idx] }, { ...SLIDE_LOOKS[(seed + idx - 1) % SLIDE_LOOKS.length], wash: lk.wash }));
  }

  async function build() {
    if (!preset) return;
    if (chosen.length === 0) { toast.error("Tick some hooks first"); return; }
    if (poolAll.length < 3) { toast.error("Tick at least 3 photos first"); return; }
    if (!clin.length && !preset.clientPhotoUrl) toast.message("No clinician photo marked, so slide 7 uses one of your ticked photos. Mark one to put the clinician on slide 7.");
    try {
      const copy = new Map<string, { slides: string[]; cta: string; caption: string }>();
      const items = chosen.map((h) => ({ id: h.id, category: h.category, hook: h.text, treatment: h.treatment }));
      for (let i = 0; i < items.length; i += 5) {
        setBusy(`Writing the words for posts ${i + 1} to ${Math.min(i + 5, items.length)} of ${items.length}...`);
        const r = await fetch(`${BASE}/api/cyberstudio/write`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ presetId: preset.id, clientName: preset.name, area, items: items.slice(i, i + 5) }) });
        const d = await r.json();
        if (!r.ok) throw new Error(d.error || "The words would not write");
        for (const p of d.posts as { id: string; slides: string[]; cta: string; caption: string }[]) copy.set(p.id, p);
      }
      const order = shuffle(poolAll);
      const coverUsed = new Set<string>();
      const out: Made[] = [];
      let cursor = 0;
      const clinStart = Math.floor(Math.random() * clinicianPhotos.length);
      for (const [k, h] of chosen.entries()) {
        const c = copy.get(h.id);
        if (!c) continue;
        // Treatment posts always use that treatment's own pictures from the Universal bank, ticked or not.
        const tId = h.category === "treatment" ? U_TREATMENTS.find((t) => t.name.toLowerCase() === h.treatment.toLowerCase())?.id : undefined;
        const tUrls = tId ? shuffle(lib.filter((i) => i.treatmentId === tId).map((i) => i.url)) : [];
        if (h.category === "treatment" && !tUrls.length) toast.message(`No Universal images yet for ${h.treatment || "this treatment"}, so that post uses your ticked photos.`);
        let cover: Pic | undefined = tUrls.find((u) => !coverUsed.has(u)) ?? tUrls[0] ? { url: tUrls.find((u) => !coverUsed.has(u)) ?? tUrls[0], kind: "treatment", treatment: h.treatment } : undefined;
        if (!cover) { for (let t = 0; t < order.length; t++) { const cand = order[(cursor + t) % order.length]; if (!coverUsed.has(cand.url) || coverUsed.size >= order.length) { cover = cand; cursor = (cursor + t + 1) % order.length; break; } } }
        cover = cover ?? order[0];
        coverUsed.add(cover.url);
        if (coverUsed.size >= order.length) coverUsed.clear();
        const inUse = new Set<string>([cover.url]);
        const inner: string[] = [];
        const tRest = tUrls.filter((u) => u !== cover!.url);
        for (let s = 0; s < 5; s++) {
          if (tRest.length) { const u = tRest.find((x) => !inUse.has(x)) ?? tRest[s % tRest.length]; inUse.add(u); inner.push(u); continue; }
          let pick = order[(k * 5 + s * 3 + 1) % order.length];
          for (let t = 0; t < order.length && inUse.has(pick.url) && inUse.size < order.length; t++) pick = order[(k * 5 + s * 3 + 1 + t) % order.length];
          inUse.add(pick.url); inner.push(pick.url);
        }
        const coverDef = COVERS_3D[(k * 7 + Math.floor(Math.random() * 3)) % COVERS_3D.length];
        const photos = [cover.url, ...inner, clinicianPhotos[(clinStart + k) % clinicianPhotos.length]];
        const texts = [h.text, ...c.slides, c.cta];
        const subs = ["", ...Array(6).fill(subLine())] as string[];
        const slides: string[] = [];
        for (let i = 0; i < 7; i++) {
          setBusy(`Post ${k + 1} of ${chosen.length}: slide ${i + 1} of 7...`);
          slides.push(await drawSlide(i, texts, subs, photos, coverDef, k, look));
        }
        out.push({ id: h.id, hook: h, caption: c.caption, cta: c.cta, slides, texts, subs, look, photos, coverId: coverDef.id, seed: k, state: "keep", format, tId: tId ?? "", sent: "" });
        setMade([...out]);
      }
      const nu = [...used, ...chosen.map((h) => h.text)];
      setUsed(nu); lsSet(`cs-used-${preset.id}`, nu);
      toast.success(`${out.length} carousels are ready to review`);
    } catch (e) { toast.error(e instanceof Error ? e.message : "That did not work"); }
    setBusy("");
  }

  const patchMade = (id: string, p: Partial<Made>) => setMade((ms) => ms.map((x) => (x.id === id ? { ...x, ...p } : x)));
  async function redraw(m: Made, idx: number, over?: { texts?: string[]; subs?: string[]; photos?: string[]; coverId?: string }) {
    const texts = over?.texts ?? m.texts, subs = over?.subs ?? m.subs, photos = over?.photos ?? m.photos, coverId = over?.coverId ?? m.coverId;
    const cover = COVERS_3D.find((c) => c.id === coverId) ?? COVERS_3D[0];
    setRedrawing(`${m.id}-${idx}`);
    try {
      const img = await drawSlide(idx, texts, subs, photos, cover, m.seed, m.look);
      setMade((ms) => ms.map((x) => (x.id === m.id ? { ...x, texts, subs, photos, coverId, slides: x.slides.map((v, i) => (i === idx ? img : v)), hook: idx === 0 ? { ...x.hook, text: texts[0] } : x.hook, cta: idx === 6 ? texts[6] : x.cta } : x)));
    } catch (e) { toast.error(e instanceof Error ? e.message : "That did not redraw"); }
    setRedrawing("");
  }
  // Redraw all 7 slides of one post with a new look.
  async function redrawPost(m: Made, lk: Look) {
    const cover = COVERS_3D.find((c) => c.id === m.coverId) ?? COVERS_3D[0];
    const slides: string[] = [];
    for (let i = 0; i < 7; i++) { setRedrawing(`${m.id}-${i}`); slides.push(await drawSlide(i, m.texts, m.subs, m.photos, cover, m.seed, lk)); }
    setRedrawing("");
    setMade((ms) => ms.map((x) => (x.id === m.id ? { ...x, look: lk, slides } : x)));
  }
  // Next photo in order. Treatment posts cycle through that treatment's own bank first.
  const otherPhoto = (m: Made, idx: number) => {
    const tList = m.tId ? lib.filter((i) => i.treatmentId === m.tId).map((i) => i.url) : [];
    const list = idx === 6 ? clinicianPhotos : tList.length ? tList : poolAll.map((p) => p.url);
    if (!list.length) return m.photos[idx];
    const at = list.indexOf(m.photos[idx]);
    for (let t = 1; t <= list.length; t++) {
      const u = list[(at + t + list.length) % list.length];
      if (!m.photos.some((x, j) => j !== idx && x === u) || t === list.length) return u;
    }
    return m.photos[idx];
  };
  const nextPhoto = (m: Made, i: number) => { if (redrawing) return; const ph = m.photos.map((u, j) => (j === i ? otherPhoto(m, i) : u)); void redraw(m, i, { photos: ph }); };
  // Redraw every slide of every post, with the look from the panel.
  async function redrawAll(lk: Look = look) {
    for (const [k, m] of made.entries()) {
      setBusy(`Redrawing post ${k + 1} of ${made.length}...`);
      try { await redrawPost(m, lk); } catch (e) { toast.error(e instanceof Error ? e.message : "That did not redraw"); break; }
    }
    setBusy("");
  }
  const changeLook = (lk: Look) => { setLook(lk); if (preset) lsSet(`cs-look-${preset.id}`, lk); };

  async function send(m: Made, iso?: string) {
    const sendSlides = m.format === "static" ? m.slides.slice(0, 1) : m.slides;
    const urls = await uploadPngs(sendSlides, sendSlides.map((_, i) => `cyberstudio-${m.id}-${i + 1}.jpg`));
    const content = { caption: m.caption, title: `${m.hook.text.slice(0, 48)} · ${preset!.name}`, platforms: ["instagram"], imageUrls: urls, sourceTool: "cyberstudio" };
    const body = iso ? { postType: m.format === "static" ? "single-image" : "carousel", content, scheduledAt: iso, isTrial: false, notes: "" } : { postType: m.format === "static" ? "single-image" : "carousel", content, status: "draft" };
    const r = await fetch(`${BASE}/api/scheduler/posts`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...body, presetId: preset!.id }) });
    if (!r.ok) { const e = await r.json().catch(() => ({ error: "Failed" })); throw new Error(e.error || "Could not send it"); }
  }
  async function finish(mode: "bank" | "schedule") {
    const list = made.filter((m) => m.state === "keep" && !m.sent);
    if (!list.length) { toast.error("Nothing is waiting"); return; }
    const start = new Date(`${startDay}T00:00:00`);
    const [hh, mm] = POST_TIME.split(":").map(Number);
    let done = 0;
    for (const [k, m] of list.entries()) {
      setBusy(`${mode === "bank" ? "Sending" : "Scheduling"} ${k + 1} of ${list.length}...`);
      try {
        const slot = nthPostingSlot(start, k); slot.setHours(hh, mm, 0, 0);
        await send(m, mode === "schedule" ? slot.toISOString() : undefined);
        setMade((ms) => ms.map((x) => (x.id === m.id ? { ...x, sent: mode === "bank" ? "bank" : "scheduled" } : x)));
        done++;
      } catch (e) { toast.error(`Stopped after ${done}: ${e instanceof Error ? e.message : "something failed"}`); break; }
    }
    setBusy("");
    if (done) toast.success(mode === "bank" ? `${done} are in the Client Bank` : `${done} scheduled on Monday, Wednesday, Friday and Sunday`);
  }

  const btn = "px-3 py-1.5 rounded-full text-sm border border-white/25 hover:bg-white/10 disabled:opacity-40";
  const primary = "px-4 py-2 rounded-full text-sm bg-pink-500 text-white hover:bg-pink-400 disabled:opacity-40";
  const input = "bg-[#161616] border border-white/25 rounded px-2 py-1.5 text-sm";
  const card = "rounded-xl border border-white/15 bg-[#101010] p-4 mb-4";
  const tickPic = (u: string) => setPics((p) => (p.includes(u) ? p.filter((x) => x !== u) : [...p, u]));
  const markClin = (u: string) => { if (!preset) return; const n = clin.includes(u) ? clin.filter((x) => x !== u) : [...clin, u]; setClin(n); lsSet(`cs-clin-${preset.id}`, n); };
  const openPost = made.find((m) => m.id === open) ?? null;
  // Changing a font, colour or the transparency slider on an open post redraws that post by itself.
  const drawnLook = useRef<Record<string, string>>({});
  const lookKey = openPost ? JSON.stringify(openPost.look) : "";
  useEffect(() => {
    if (!openPost) return;
    const seen = drawnLook.current[openPost.id];
    if (seen === undefined) { drawnLook.current[openPost.id] = lookKey; return; }
    if (seen === lookKey) return;
    const t = setTimeout(() => { drawnLook.current[openPost.id] = lookKey; void redrawPost(openPost, openPost.look); }, 800);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openPost?.id, lookKey]);

  return (
    <div className="min-h-screen bg-black text-white p-4 md:p-6 max-w-6xl mx-auto">
      <h1 className="text-2xl font-bold mb-1">CYBERSTUDIO</h1>
      <p className="text-sm text-white/60 mb-4">Pick a client, approve the hooks, tick the photos, and 20 seven slide carousels come out. Best in Chrome on a computer.</p>

      <div className={card}>
        <div className="font-semibold mb-2">1. Client</div>
        <div className="flex flex-wrap gap-2 items-center">
          <select className={input} value={presetId ?? ""} onChange={(e) => setPresetId(e.target.value ? Number(e.target.value) : null)}>
            <option value="">Choose a client</option>
            {presets.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <input className={input} placeholder="Clinic name" value={shownName} onChange={(e) => setShownName(e.target.value)} />
          <input className={input} placeholder="Area (for the hashtags and the subtitle)" value={area} onChange={(e) => setArea(e.target.value)} />
        </div>
        {preset && (
          <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
            <span>Colours</span>
            <select className={input} value={scheme} onChange={(e) => { setScheme(e.target.value); lsSet(`cs-colour-${preset.id}`, e.target.value); }}>
              {SCHEMES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
            <span className="text-white/50">Remembered for this client.</span>
          </div>
        )}
        {preset && (
          <div className="mt-3 rounded-lg border border-white/15 p-3">
            <div className="text-xs uppercase tracking-wide text-pink-300 mb-2">Fonts and colours for every post</div>
            <LookBar look={look} onChange={changeLook} brand={brand}>
              <button className={btn} disabled={!!busy || !made.length} onClick={() => void redrawAll(look)}>Apply to all {made.length || ""} posts</button>
            </LookBar>
            <p className="text-xs text-white/50 mt-2">Changes here show when you press Apply to all posts. Inside a single post they redraw by themselves a second after you pick.</p>
          </div>
        )}
        {preset && (
          <div className="mt-3 flex flex-wrap gap-3 text-sm">
            {CATS.map((c) => (
              <label key={c} className="flex items-center gap-1">{CAT_LABEL[c]}
                <input type="number" min={0} max={20} className={`${input} w-14`} value={mix[c]} onChange={(e) => setMix({ ...mix, [c]: Math.max(0, Number(e.target.value) || 0) })} />
              </label>
            ))}
            <span className="text-white/60 self-center">{total} posts</span>
          </div>
        )}
      </div>

      {preset && (
        <div className={card}>
          <div className="font-semibold mb-2">2. Hooks (you approve these before anything is built)</div>
          <div className="flex flex-wrap gap-2 mb-3">
            <button className={primary} disabled={!!busy} onClick={() => void getHooks(false)}>{hooks.length ? "Write a fresh shortlist" : "Write my hook shortlist"}</button>
            <button className={btn} disabled={!!busy || !hooks.length} onClick={() => void getHooks(true)}>Give me more</button>
            <button className={btn} disabled={!hooks.length} onClick={autopilot}>Autopilot pick {total}</button>
            <button className={btn} disabled={!ticked.length} onClick={() => setTicked([])}>Clear</button>
            <span className="text-sm self-center text-white/70">{chosen.length} ticked</span>
          </div>
          {note && <p className="text-xs text-white/50 mb-2">{note}</p>}
          {CATS.map((c) => {
            const list = hooks.filter((h) => h.category === c);
            if (!list.length) return null;
            return (
              <div key={c} className="mb-3">
                <div className="text-xs uppercase tracking-wide text-pink-300 mb-1">{CAT_LABEL[c]}</div>
                {list.map((h) => (
                  <label key={h.id} className="flex items-start gap-2 py-1">
                    <input type="checkbox" className="mt-2" checked={ticked.includes(h.id)} onChange={() => toggle(h.id)} />
                    <input className={`${input} flex-1 ${isUsed(h) ? "line-through opacity-50" : ""}`} value={h.text} onChange={(e) => edit(h.id, e.target.value)} />
                    {h.treatment && <span className="text-xs text-white/50 mt-2">{h.treatment}</span>}
                  </label>
                ))}
              </div>
            );
          })}
          {!hooks.length && <p className="text-sm text-white/50">Hooks already used for this client are crossed out and left unticked.</p>}
        </div>
      )}

      {preset && (
        <div className={card}>
          <div className="font-semibold mb-1">3. Photos ({pics.length} ticked)</div>
          <p className="text-xs text-white/50 mb-2">Tick whichever you like. Slide 1 never repeats a photo until they are all used. Tap CLINICIAN on any approved photo of her, so slide 7 has her in the frame.</p>
          <div className="text-xs uppercase tracking-wide text-pink-300 mb-1">Approved images</div>
          <div className="flex gap-2 mb-2">
            <button className={btn} onClick={() => setPics((p) => Array.from(new Set([...p, ...approvedUrls])))}>Tick all</button>
            <button className={btn} onClick={() => setPics((p) => p.filter((u) => !approvedUrls.includes(u)))}>Clear</button>
          </div>
          <div className="flex flex-wrap gap-2 mb-4">
            {approvedUrls.map((u) => (
              <div key={u} className={`relative w-20 ${pics.includes(u) ? "ring-2 ring-pink-400" : ""} rounded`}>
                <img src={fullUrl(u)} alt="" className="w-20 h-24 object-cover rounded cursor-pointer" onClick={() => tickPic(u)} />
                <button className={`absolute bottom-0 inset-x-0 text-[10px] ${clin.includes(u) ? "bg-pink-500" : "bg-black/70"}`} onClick={() => markClin(u)}>CLINICIAN</button>
              </div>
            ))}
            {!approvedUrls.length && <span className="text-sm text-white/50">No approved images for this client yet.</span>}
          </div>
          <div className="text-xs uppercase tracking-wide text-pink-300 mb-1">Treatment images (from Universal)</div>
          {treatPics.map(({ t, imgs }) => (
            <div key={t.id} className="mb-2">
              <div className="text-sm mb-1">{t.name}</div>
              <div className="flex flex-wrap gap-2">
                {imgs.map((i) => (
                  <img key={i.id} src={localUrl(i.url)} alt="" className={`w-16 h-20 object-cover rounded cursor-pointer ${pics.includes(i.url) ? "ring-2 ring-pink-400" : ""}`} onClick={() => tickPic(i.url)} />
                ))}
              </div>
            </div>
          ))}
          {!treatPics.length && <span className="text-sm text-white/50">No Universal images yet for the treatments this client offers.</span>}
        </div>
      )}

      {preset && (
        <div className={card}>
          <div className="font-semibold mb-2">4. Make them</div>
          <div className="flex items-center gap-2 mb-3 text-sm">
            <span className="text-white/60">Posts are carousels. Make them:</span>
            <button className={format === "carousel" ? primary : btn} onClick={() => setFormat("carousel")}>Carousels</button>
            <button className={format === "static" ? primary : btn} onClick={() => setFormat("static")}>Static (cover only)</button>
          </div>
          <button className={primary} disabled={!!busy} onClick={() => void build()}>Make {chosen.length || total} carousels</button>
          {busy && <span className="ml-3 text-sm text-pink-200">{busy}</span>}
        </div>
      )}

      {made.length > 0 && (
        <div className={card}>
          <div className="font-semibold mb-2">5. Review ({made.filter((m) => m.state === "keep").length} kept)</div>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-5 mb-4">
            {made.map((m) => (
              <div key={m.id} className={m.state === "drop" ? "opacity-30" : ""}>
                <img src={m.slides[0]} alt="" className="w-full rounded cursor-pointer" onClick={() => setOpen(m.id)} />
                <div className="flex justify-between items-center mt-1 text-xs">
                  <span>{m.sent === "bank" ? "In the bank" : m.sent === "scheduled" ? "Scheduled" : ""}</span>
                  <button className="underline" onClick={() => patchMade(m.id, { format: m.format === "static" ? "carousel" : "static" })}>{m.format === "static" ? "Static" : "Carousel"}</button>
                  <button className="underline" onClick={() => setMade((ms) => ms.map((x) => (x.id === m.id ? { ...x, state: x.state === "keep" ? "drop" : "keep" } : x)))}>{m.state === "keep" ? "Drop" : "Keep"}</button>
                </div>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label className="text-sm">Start from <input type="date" className={input} value={startDay} onChange={(e) => setStartDay(e.target.value)} /></label>
            <button className={primary} disabled={!!busy} onClick={() => void finish("schedule")}>Schedule on Mon, Wed, Fri, Sun</button>
            <button className={btn} disabled={!!busy} onClick={() => void finish("bank")}>Send to the Client Bank</button>
            <button className={btn} disabled={!!busy} onClick={() => void redrawAll(look)}>Redraw everything with the fonts and colours above</button>
          </div>
        </div>
      )}

      {openPost && (
        <div className="fixed inset-0 bg-black/90 z-50 overflow-auto p-4" onClick={() => setOpen(null)}>
          <div className="max-w-[1500px] mx-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex gap-2 mb-3 items-center">
              <button className={btn} onClick={() => setOpen(null)}>Close</button>
              <span className="text-sm text-white/60">Click any slide to change to the next photo. Change any words or pick another cover, then Redraw that slide.</span>
            </div>
            <div className="rounded-lg border border-white/15 p-3 mb-4">
              <div className="text-xs uppercase tracking-wide text-pink-300 mb-2">Fonts and colours for this post</div>
              <LookBar look={openPost.look} onChange={(lk) => patchMade(openPost.id, { look: lk })} brand={brand}>
                <button className={btn} disabled={!!redrawing} onClick={() => void redrawPost(openPost, openPost.look)}>Redraw this post</button>
              </LookBar>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5 mb-4">
              {openPost.slides.map((img, i) => (
                <div key={i} className="rounded-lg border border-white/15 p-2">
                  <div className="text-xs text-pink-300 mb-1">Slide {SLIDE_NAMES[i]}</div>
                  <img src={img} alt="" title="Click for the next photo" onClick={() => nextPhoto(openPost, i)} className={`w-full rounded mb-2 cursor-pointer ${redrawing === `${openPost.id}-${i}` ? "opacity-40" : ""}`} />
                  <textarea className={`${input} w-full h-32 text-base`} value={openPost.texts[i]} onChange={(e) => patchMade(openPost.id, { texts: openPost.texts.map((t, j) => (j === i ? e.target.value : t)) })} />
                  <input className={`${input} w-full mt-1`} placeholder="Subtitle (small line)" value={openPost.subs[i]} onChange={(e) => patchMade(openPost.id, { subs: openPost.subs.map((t, j) => (j === i ? e.target.value : t)) })} />
                  {i === 0 && (
                    <select className={`${input} w-full mt-1`} value={openPost.coverId} onChange={(e) => void redraw(openPost, 0, { coverId: e.target.value })}>
                      {COVERS_3D.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                  )}
                  <div className="flex gap-1 mt-1">
                    <button className={btn} disabled={!!redrawing} onClick={() => void redraw(openPost, i)}>Redraw</button>
                    <button className={btn} disabled={!!redrawing} onClick={() => nextPhoto(openPost, i)}>Next photo</button>
                  </div>
                </div>
              ))}
            </div>
            <div className="text-xs text-pink-300 mb-1">Caption</div>
            <textarea className={`${input} w-full h-40`} value={openPost.caption} onChange={(e) => patchMade(openPost.id, { caption: e.target.value })} />
          </div>
        </div>
      )}
    </div>
  );
}
