import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { usePresets } from "@/lib/use-presets";
import { sameClientName, useApprovedImages } from "@/lib/use-approval";
import { HOOKS, fillArea, fillName, fillTreatment } from "@/lib/hook-bank";
import { StudioEditor, type StudioEditorHandle } from "@/components/studio-editor";
import { LOOK_LABELS, STUDIO_LOOKS, applyLook, buildDefaultJson, makeStoryCanvas, remixJson, renderJson, thumbOf, type StudioJson, type StudioLook } from "@/lib/studio-render";
import { cutoutUrl, depthifyJson } from "@/lib/studio-depth";
import { StudioStylePicker } from "@/components/studio-style-picker";
import { buildStyleJson, clientPalette, renderStyleLayers, styleNeedsCut, swapStyleLayer, type StyleDef } from "@/lib/studio-styles";
import { uploadPngs } from "@/lib/month-engine";
import { makeParallaxReel, makeRiseReel } from "@/lib/reel";
import { fontById } from "@/lib/suite-fonts";
import { SPARKLE_STYLE_LABELS, sparkleSlides, type SparkleStyle } from "@/lib/sparkle";
import { U_TREATMENTS, postTypesFor } from "@/lib/universal-treatments";
import { POST_TIME, nthPostingSlot } from "@/lib/schedule";

// STUDIO, in bulk. She picks the client, the hooks and the approved photos, every post is set up with its photo and its hook, then she tarts each one up in the
// layer editor. After that every post gets a caption, and can go to the Client Bank, be scheduled, be shared to story, or be turned into an animated reel and scheduled.

const BASE = (import.meta.env.BASE_URL || "/").replace(/\/$/, "");
const pad = (n: number) => String(n).padStart(2, "0");
const localInput = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
const dayInput = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const nice = (iso?: string) => { try { return new Date(iso || "").toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }); } catch { return ""; } };

type Out = "" | "bank" | "scheduled";
type SPost = {
  id: string; hook: string; photo: string | null; json: StudioJson | null; thumb: string;
  caption: string; post: Out; story: Out; reel: Out; reelUrl: string; reelKind: string; when: string; reelWhen: string;
  look: StudioLook; isReel: boolean; reelMotion: Reelkind;
  styleId?: string; styleName?: string; hookDrawn?: string; // set when the post was made in one of the 150 styles
};
type Reelkind = "rise" | "parallax" | SparkleStyle;
const MOTION_LABELS: Record<string, string> = { rise: "Rising text", parallax: "Parallax (the words slide behind her)" };
type Board = { name: string; posts: number; tracked: number; avgScore: number | null; saved: number; comments: number };
// The month plan: out of every 4 posts the first is a Monday reel and the other three (Wednesday, Friday, Sunday) are different looks. The four Monday reels each get their own motion.
const REEL_MOTIONS: Reelkind[] = ["rise", "parallax", "gold", "pink"];

// Pictures from the approved library live on another address, so each one is copied once into the browser first. That keeps the canvas clean to save.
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
function imgSize(url: string): Promise<{ w: number; h: number }> {
  return new Promise((res, rej) => { const im = new Image(); im.onload = () => res({ w: im.naturalWidth, h: im.naturalHeight }); im.onerror = () => rej(new Error("A photo would not load")); im.src = url; });
}
const clean = (t: string) => t.replace(/(\d)–(\d)/g, "$1-$2").replace(/\s*[—–]\s*/g, ", ").replace(/,\s*,/g, ",").replace(/\p{Extended_Pictographic}/gu, "").replace(/[ \t]+\n/g, "\n").trim();
const fullUrl = (u: string) => (u.startsWith("http") ? u : `${BASE}${u}`);

const SEASONS = Array.from(new Set(HOOKS.map((h) => h.season).filter(Boolean)));
// The hook bank sections: hooks with no theme are "My first hooks", the rest sit under their theme (Treatment, Emotional, Nostalgia...).
const THEMES = ["Treatment", "Emotional", "Personal", "Nostalgia", "Engagement", "Audience", "Patient", "Injectors", "Seasonal"];

export default function StudioTab() {
  const { presets } = usePresets();
  const [step, setStep] = useState<"pick" | "studio" | "finish">("pick");
  const [presetId, setPresetId] = useState<number | null>(null);
  const preset = presets.find((p) => p.id === presetId) ?? null;
  const [area, setArea] = useState("");
  const [treatment, setTreatment] = useState("");
  const [first, setFirst] = useState("");
  const [replyWord, setReplyWord] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const [own, setOwn] = useState("");
  const [search, setSearch] = useState("");
  const [season, setSeason] = useState("");
  const [theme, setTheme] = useState("All");
  const raw = useRef<Record<string, string>>({}); // each picked hook as written, so [treatment] and [area] are filled when the posts are made
  const [photos, setPhotos] = useState<string[]>([]);
  const [uploaded, setUploaded] = useState<string[]>([]);
  const [pickedStyles, setPickedStyles] = useState<string[]>([]);
  const [styleDefs, setStyleDefs] = useState<StyleDef[]>([]);

  const [posts, setPosts] = useState<SPost[]>([]);
  const [i, setI] = useState(0);
  const [busy, setBusy] = useState("");
  const editorRef = useRef<StudioEditorHandle | null>(null);
  const cur = posts[i];

  // Schedule all
  const [startDay, setStartDay] = useState(() => { const d = new Date(); d.setDate(d.getDate() + 1); return dayInput(d); });
  const [slotTime, setSlotTime] = useState(POST_TIME);
  const [alsoStory, setAlsoStory] = useState(true);
  const [plan, setPlan] = useState(true);
  const [faceAware, setFaceAware] = useState(true);
  const [behind, setBehind] = useState(true);
  const [favour, setFavour] = useState(true);
  const [rev, setRev] = useState(0); // goes up when every post is remixed, so the open editor reloads
  const [board, setBoard] = useState<{ looks: Board[]; motions: Board[] } | null>(null);
  useEffect(() => {
    setBoard(null);
    if (!presetId) return;
    fetch(`${BASE}/api/studio/scoreboard?presetId=${presetId}`).then((r) => r.json()).then((d) => setBoard({ looks: d.looks ?? [], motions: d.motions ?? [] })).catch(() => setBoard({ looks: [], motions: [] }));
  }, [presetId]);
  // The look this client's followers like best so far (needs a few tracked posts), so the plan can lean towards it.
  const bestLook = useMemo(() => {
    const hit = (board?.looks ?? []).find((l) => l.tracked >= 2 && l.avgScore != null && (STUDIO_LOOKS as string[]).includes(l.name));
    return (hit?.name as StudioLook | undefined) ?? null;
  }, [board]);
  const [big, setBig] = useState("");
  // The font this client chose on the Font Lab form, so the hooks start in it.
  const [clientFont, setClientFont] = useState<{ id: string; upper: boolean } | null>(null);
  useEffect(() => {
    setClientFont(null);
    if (!preset) return;
    fetch(`${BASE}/api/client-fonts`).then((r) => r.json()).then((d) => {
      const hit = ((d.clients ?? []) as { clientName: string; fontId: string; upper: boolean }[]).find((c) => sameClientName(c.clientName, preset.name));
      if (hit?.fontId) setClientFont({ id: hit.fontId, upper: !!hit.upper });
    }).catch(() => {});
  }, [preset?.id]);

  useEffect(() => {
    if (!preset) return;
    setArea(preset.seoArea || "");
    setPhotos([]);
    setSlotTime(preset.defaultPostTime && /^\d\d:\d\d$/.test(preset.defaultPostTime) ? preset.defaultPostTime : POST_TIME);
  }, [preset?.id]);

  const approved = useApprovedImages(preset?.name ?? "");
  const library = useMemo(() => {
    if (!preset) return [] as string[];
    return (approved.data ?? []).filter((x) => x.presetId === preset.id || sameClientName(x.clientName, preset.name)).map((x) => x.imageUrl);
  }, [approved.data, preset]);
  const allPhotos = [...library, ...uploaded];

  const hookList = useMemo(() => {
    const q = search.trim().toLowerCase();
    const fill = (t: string) => fillName(fillArea(fillTreatment(t, treatment), area), first);
    const tObj = U_TREATMENTS.find((t) => t.name.toLowerCase() === treatment.trim().toLowerCase());
    // With a treatment named, its own post titles from Universal come first, ready to pick.
    const titles = tObj && (theme === "All" || theme === "Treatment")
      ? postTypesFor(tObj).map((p) => ({ code: `u:${p.key}`, season: "", raw: p.headline, text: p.headline, title: true }))
      : [];
    const bank = HOOKS
      .filter((h) => theme === "All" || (theme === "My first hooks" ? !h.theme : h.theme === theme))
      .filter((h) => !season || h.season === season)
      .map((h) => ({ code: h.code, season: h.season, raw: h.text, text: fill(h.text), title: false }));
    return [...titles, ...bank].filter((h) => !q || h.text.toLowerCase().includes(q));
  }, [search, season, theme, treatment, area, first]);

  const ownLines = own.split("\n").map((l) => l.trim()).filter(Boolean);
  const fixedPicked = pickedStyles.map((id) => styleDefs.find((d) => d.id === id)).filter((d): d is StyleDef => !!d && d.mode === "fixed");
  const hookStyles = pickedStyles.map((id) => styleDefs.find((d) => d.id === id)).filter((d): d is StyleDef => !!d && d.mode !== "fixed");
  const total = picked.length + ownLines.length + fixedPicked.length;
  const foot = (preset?.captionFootnote || "").trim();

  const patch = (id: string, c: Partial<SPost>) => setPosts((l) => l.map((p) => (p.id === id ? { ...p, ...c } : p)));
  const refreshThumb = async (id: string, json: StudioJson) => {
    try { patch(id, { thumb: thumbOf(await renderJson(json)) }); } catch { /* the old thumbnail stays */ }
  };

  // ---- Step 1 to 2: every post starts with its photo and its hook ----
  async function start() {
    if (!preset) { toast.error("Choose the client first"); return; }
    if (!total) { toast.error("Pick at least one hook or one treatment card"); return; }
    const texts = [
      ...picked.map((c) => fillName(fillArea(fillTreatment(raw.current[c] ?? HOOKS.find((h) => h.code === c)?.text ?? "", treatment), area), first)),
      ...ownLines,
    ];
    if (texts.some((t) => /\[(treatment|name)\]/i.test(t))) { toast.error("Some hooks need a treatment or the clinician's first name. Fill those in at the top first."); return; }
    const made: SPost[] = [];
    const pal = clientPalette(preset.accentColor);
    const drawStyle = async (def: StyleDef, hook: string, local: string | null) => {
      const cut = local && styleNeedsCut(def) ? await cutoutUrl(local) : null;
      return renderStyleLayers(def, { photo: local, cut, hook, name: preset.name, area, fontId: clientFont?.id, upper: clientFont?.upper, accent: pal.accent, metal: pal.metal });
    };
    const styleMotion = (m: Reelkind): Reelkind => (m === "rise" || m === "parallax" ? "gold" : m);
    try {
      const logo = preset.logoUrl ? await resolve(preset.logoUrl).catch(() => null) : null;
      for (const [k, hook] of texts.entries()) {
        setBusy(`Setting up post ${k + 1} of ${texts.length}...`);
        const photo = photos.length ? photos[k % photos.length] : null;
        const local = photo ? await resolve(photo) : null;
        // With the plan on, every 4th post (1st, 5th, 9th, 13th) is a Monday reel. The rest rotate through the looks so a month never looks samey.
        const isReel = plan && k % 4 === 0;
        // The looks rotate through Wednesday, Friday and Sunday. With the scoreboard on and a winner known, the winning look takes every other slot.
        const n = k - Math.floor(k / 4) - 1; // how many posts have been Wed, Fri or Sun before this one
        const others = STUDIO_LOOKS.filter((l) => l !== bestLook);
        const rotation: StudioLook[] = favour && bestLook ? [bestLook, others[0], bestLook, others[1]] : STUDIO_LOOKS;
        const look: StudioLook = !plan ? "classic" : isReel ? "serif" : rotation[n % rotation.length];
        if (hookStyles.length) {
          const def = hookStyles[k % hookStyles.length];
          const drawn = await drawStyle(def, hook, local);
          const sj = await buildStyleJson(drawn.base, def.name, drawn.box);
          made.push({ id: `s${Date.now()}-${k}`, hook, photo, json: sj, thumb: thumbOf(drawn.flat), caption: "", post: "", story: "", reel: "", reelUrl: "", reelKind: "", when: "", reelWhen: "", look: "classic", isReel, reelMotion: styleMotion(REEL_MOTIONS[Math.floor(k / 4) % REEL_MOTIONS.length]), styleId: def.id, styleName: def.name, hookDrawn: hook });
          continue;
        }
        let json = await buildDefaultJson(local, hook, logo, clientFont ? { family: fontById(clientFont.id).family, upper: clientFont.upper } : undefined, look);
        // Keep the words off her face, and on the Instrument Serif posts cut her out so the words run behind her head.
        if (local) json = await depthifyJson(json, { faceAware, behind: behind && look === "serif" });
        made.push({ id: `s${Date.now()}-${k}`, hook, photo, json, thumb: thumbOf(await renderJson(json)), caption: "", post: "", story: "", reel: "", reelUrl: "", reelKind: "", when: "", reelWhen: "", look, isReel, reelMotion: REEL_MOTIONS[Math.floor(k / 4) % REEL_MOTIONS.length] });
      }
      // Ready made treatment cards: each one picked is one more post, in its own wording.
      for (const [j, def] of fixedPicked.entries()) {
        setBusy(`Making treatment card ${j + 1} of ${fixedPicked.length}...`);
        const photo = photos.length ? photos[(texts.length + j) % photos.length] : null;
        const local = photo ? await resolve(photo) : null;
        const fixedHook = texts[j % texts.length] ?? def.name;
        const drawn = await drawStyle(def, fixedHook, local);
        made.push({ id: `s${Date.now()}-t${j}`, hook: fixedHook, photo, json: await buildStyleJson(drawn.base, def.name, drawn.box), thumb: thumbOf(drawn.flat), caption: "", post: "", story: "", reel: "", reelUrl: "", reelKind: "", when: "", reelWhen: "", look: "classic", isReel: false, reelMotion: "gold", styleId: def.id, styleName: def.name, hookDrawn: fixedHook });
      }
      setPosts(made);
      setI(0);
      setStep("studio");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "I could not set the posts up");
    }
    setBusy("");
  }

  // ---- Step 2: the layer editor, one post at a time ----
  function snapshotInto(list: SPost[]): SPost[] {
    const snap = editorRef.current?.snapshot();
    if (!snap || !cur) return list;
    void refreshThumb(cur.id, snap);
    return list.map((p) => (p.id === cur.id ? { ...p, json: snap } : p));
  }
  function goTo(n: number) {
    if (n < 0 || n >= posts.length) return;
    setPosts(snapshotInto(posts));
    setI(n);
  }
  async function applyToAll() {
    const look = editorRef.current?.snapshot();
    if (!look || !cur) return;
    setBusy("Copying this look onto every post...");
    try {
      const next: SPost[] = [];
      for (const p of posts) {
        if (p.id === cur.id) { next.push({ ...p, json: look }); continue; }
        let photo: { url: string; w: number; h: number } | null = null;
        if (p.photo) { const url = await resolve(p.photo); photo = { url, ...(await imgSize(url)) }; }
        next.push({ ...p, json: applyLook(look, photo, p.hook) });
      }
      setPosts(next);
      for (const p of next) if (p.json) await refreshThumb(p.id, p.json);
      toast.success("Every post has this look now. Click through them to fine tune.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not copy the look");
    }
    setBusy("");
  }
  // Redraws the open post in its style (or a different style) with the words now in the box. Anything she added on top stays.
  const redrawStyle = (newId?: string) => cur && run("Redrawing the style...", async () => {
    const def = styleDefs.find((d) => d.id === (newId || cur.styleId));
    if (!def || !preset) return;
    const pal = clientPalette(preset.accentColor);
    const local = cur.photo ? await resolve(cur.photo) : null;
    const cut = local && styleNeedsCut(def) ? await cutoutUrl(local) : null;
    const drawn = await renderStyleLayers(def, { photo: local, cut, hook: cur.hook, name: preset.name, area, fontId: clientFont?.id, upper: clientFont?.upper, accent: pal.accent, metal: pal.metal });
    const fresh = await buildStyleJson(drawn.base, def.name, drawn.box);
    const next = swapStyleLayer(editorRef.current?.snapshot() ?? cur.json!, fresh);
    patch(cur.id, { json: next, hookDrawn: cur.hook, styleId: def.id, styleName: def.name });
    setRev((n) => n + 1);
    await refreshThumb(cur.id, next);
  });
  // Remix every post: each one is laid out a new way, so the whole batch stops looking alike.
  async function remixAll() {
    const next = snapshotInto(posts).map((p) => (p.json ? { ...p, json: remixJson(p.json) } : p));
    setPosts(next);
    setRev((n) => n + 1);
    for (const p of next) if (p.json) await refreshThumb(p.id, p.json);
    toast.success("Every post is laid out a new way. Press it again for another go.");
  }
  function toFinish() {
    const next = snapshotInto(posts);
    setPosts(next);
    setI(0);
    setStep("finish");
  }

  // ---- Step 3: captions, scheduling, story and reel ----
  useEffect(() => {
    if (step !== "finish" || !cur?.json) { setBig(""); return; }
    let live = true;
    renderJson(cur.json).then((c) => { if (live) setBig(thumbOf(c, 420)); }).catch(() => {});
    return () => { live = false; };
  }, [step, cur?.id, cur?.json]);

  async function captionFor(p: SPost): Promise<string> {
    if (!preset) throw new Error("No client");
    const word = replyWord.trim();
    const res = await fetch(`${BASE}/api/caption-generator/generate`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        tone: "1", clinicName: preset.name, location: area,
        context:
          `An Instagram single image post. The words on the picture say: "${p.hook}"\n` +
          `Write the caption in the clinic's own first person voice, as the clinician speaking directly to the reader. Professional, warm and funny where it fits, with real personality. Add something the picture does not already say. ` +
          `Make no medical claims and no promises about results. Never mention a website, and never mention Botox, anti-wrinkle or prescription treatments. ` +
          `Use UK spelling, no emojis, and never use em dashes or en dashes. ` +
          (word ? `Ask the reader to comment the word ${word.toUpperCase()}. ` : `Ask the reader to comment one short capital letter reply word that suits the post, in the form Comment WORD. `) +
          `Finish the caption with one question that relates to the post, then the hashtags.`,
      }),
    });
    const d = await res.json().catch(() => ({}));
    if (!res.ok || !d.caption) throw new Error(d.error || "The caption would not write");
    return clean(String(d.caption));
  }
  async function writeOne(p: SPost) {
    setBusy("Writing the caption...");
    try { patch(p.id, { caption: await captionFor(p) }); } catch (e) { toast.error(e instanceof Error ? e.message : "The caption would not write"); }
    setBusy("");
  }
  async function writeAll() {
    const todo = posts.filter((p) => !p.caption.trim());
    if (!todo.length) { toast.success("Every post already has a caption"); return; }
    let failed = 0;
    for (const [k, p] of todo.entries()) {
      setBusy(`Writing caption ${k + 1} of ${todo.length}...`);
      try { patch(p.id, { caption: await captionFor(p) }); } catch { failed++; }
    }
    setBusy("");
    if (failed) toast.error(`${failed} would not write. Press Write caption on those ones.`);
  }

  const fullCaption = (p: SPost) => [p.caption.trim(), foot].filter(Boolean).join("\n\n");
  const title = (p: SPost) => `${p.hook.slice(0, 48)} · ${preset?.name ?? ""}`;
  async function postApi(body: Record<string, unknown>) {
    const r = await fetch(`${BASE}/api/scheduler/posts`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...body, presetId: preset!.id }) });
    if (!r.ok) { const e = await r.json().catch(() => ({ error: "Failed" })); throw new Error(e.error || "Could not send it"); }
  }
  const flatUrl = async (p: SPost) => (await uploadPngs([(await renderJson(p.json!)).toDataURL("image/jpeg", 0.93)], [`studio-${p.id}.jpg`]))[0];
  async function sendPost(p: SPost, iso?: string) {
    const url = await flatUrl(p);
    const content = { caption: fullCaption(p), title: title(p), platforms: ["instagram"], imageUrls: [url], sourceTool: "studio", studioLook: p.styleId ?? p.look };
    await postApi(iso ? { postType: "single-image", content, scheduledAt: iso, isTrial: false, notes: "" } : { postType: "single-image", content, status: "draft" });
  }
  async function sendStory(p: SPost, iso?: string) {
    const flat = await renderJson(p.json!);
    const [url] = await uploadPngs([makeStoryCanvas(flat).toDataURL("image/jpeg", 0.92)], [`studio-story-${p.id}.jpg`]);
    const content = { caption: "", title: `${title(p)} (story)`, platforms: ["instagram"], imageUrls: [url], sourceTool: "studio-story" };
    await postApi(iso ? { postType: "story", content, scheduledAt: iso, isTrial: false, notes: "" } : { postType: "story", content, status: "draft" });
  }
  async function sendReel(p: SPost, iso?: string) {
    const content = { caption: fullCaption(p), title: `${title(p)} (reel)`, platforms: ["instagram"], videoUrl: p.reelUrl, sourceTool: "studio-reel", studioLook: p.styleId ?? p.look, studioMotion: p.reelMotion };
    await postApi(iso ? { postType: "reel", content, scheduledAt: iso, isTrial: false, notes: "" } : { postType: "reel", content, status: "draft" });
  }

  async function run(label: string, fn: () => Promise<void>) {
    setBusy(label);
    try { await fn(); } catch (e) { toast.error(e instanceof Error ? e.message : "That did not work"); }
    setBusy("");
  }
  const toIso = (v: string) => new Date(v).toISOString();

  const doPost = (mode: "bank" | "schedule") => cur && run(mode === "bank" ? "Sending to the Client Bank..." : "Scheduling...", async () => {
    if (mode === "schedule" && !cur.when) throw new Error("Pick a date and time first");
    await sendPost(cur, mode === "schedule" ? toIso(cur.when) : undefined);
    patch(cur.id, { post: mode === "bank" ? "bank" : "scheduled" });
    toast.success(mode === "bank" ? "In the Client Bank" : "Scheduled");
  });
  const doStory = () => cur && run("Sharing to story...", async () => {
    // A story goes out five minutes before its post. With no date picked it waits in the Client Bank.
    const iso = cur.when ? new Date(new Date(cur.when).getTime() - 5 * 60000).toISOString() : undefined;
    await sendStory(cur, iso);
    patch(cur.id, { story: iso ? "scheduled" : "bank" });
    toast.success(iso ? "Story scheduled" : "Story is in the Client Bank");
  });
  async function reelFor(p: SPost): Promise<string> {
    let url: string;
    const motion: Reelkind = p.styleId && (p.reelMotion === "rise" || p.reelMotion === "parallax") ? "gold" : p.reelMotion;
    if (motion === "rise" || motion === "parallax") {
      const [bg, text, bow, logo, front] = await Promise.all((["bg", "text", "bow", "logo", "front"] as const).map((k) => renderJson(p.json!, k)));
      url = motion === "rise" ? await makeRiseReel({ bg, text, bow, logo, front }) : await makeParallaxReel({ bg, text, bow, logo, front });
    } else {
      url = (await sparkleSlides([await renderJson(p.json!)], motion, "medium"))[0];
    }
    patch(p.id, { reelUrl: url, reelKind: MOTION_LABELS[motion] ?? SPARKLE_STYLE_LABELS[motion as SparkleStyle], reel: "" });
    return url;
  }
  const makeReel = () => cur?.json && run("Making the reel (this can take a minute)...", async () => { await reelFor(cur); });
  // Makes the reel for each Monday post that does not have one yet.
  const makeMondayReels = () => run("Making the Monday reels...", async () => {
    const todo = posts.filter((p) => p.isReel && p.json && !p.reelUrl);
    for (const [k, p] of todo.entries()) { setBusy(`Making Monday reel ${k + 1} of ${todo.length} (this can take a minute each)...`); await reelFor(p); }
    toast.success(todo.length ? "The Monday reels are ready" : "Every Monday reel is already made");
  });
  const doReel = (mode: "bank" | "schedule") => cur && run(mode === "bank" ? "Sending the reel to the Client Bank..." : "Scheduling the reel...", async () => {
    if (mode === "schedule" && !cur.reelWhen) throw new Error("Pick a date and time for the reel first");
    await sendReel(cur, mode === "schedule" ? toIso(cur.reelWhen) : undefined);
    patch(cur.id, { reel: mode === "bank" ? "bank" : "scheduled" });
    toast.success(mode === "bank" ? "Reel is in the Client Bank" : "Reel scheduled");
  });
  const waiting = (p: SPost) => (p.isReel ? p.reel === "" : p.post === "");
  const scheduleAll = () => run("Scheduling everything waiting...", async () => {
    const list = posts.map((p, idx) => ({ p, idx })).filter(({ p }) => p.json && waiting(p));
    if (!list.length) throw new Error("Nothing is waiting");
    // With the plan on, the slots start on a Monday so the 1st, 5th, 9th and 13th posts (the reels) land on Mondays.
    const start = new Date(`${startDay}T00:00:00`);
    if (plan) while (start.getDay() !== 1) start.setDate(start.getDate() + 1);
    const [hh, mm] = slotTime.split(":").map(Number);
    let done = 0;
    for (const [k, { p, idx }] of list.entries()) {
      const slot = nthPostingSlot(start, plan ? idx : k);
      slot.setHours(hh || 19, mm || 0, 0, 0);
      try {
        if (p.isReel) {
          const url = p.reelUrl || (setBusy(`Making the reel for post ${idx + 1}...`), await reelFor(p));
          await sendReel({ ...p, reelUrl: url }, slot.toISOString());
          patch(p.id, { reel: "scheduled", reelWhen: localInput(slot), when: localInput(slot) });
        } else {
          await sendPost(p, slot.toISOString());
          patch(p.id, { post: "scheduled", when: localInput(slot) });
          if (alsoStory && p.story === "") { await sendStory(p, new Date(slot.getTime() - 5 * 60000).toISOString()); patch(p.id, { story: "scheduled" }); }
        }
        done++;
      } catch (e) { toast.error(`Stopped after ${done}: ${e instanceof Error ? e.message : "something failed"}`); break; }
    }
    if (done) toast.success(plan ? `${done} scheduled: reels on Monday, posts on Wednesday, Friday and Sunday` : `${done} scheduled on Monday, Wednesday, Friday and Sunday`);
  });
  const downloadPng = () => cur?.json && run("Saving...", async () => {
    const a = document.createElement("a");
    a.href = (await renderJson(cur.json!)).toDataURL("image/png");
    a.download = `studio-${i + 1}.png`;
    a.click();
  });

  const btn = "px-3 py-1.5 rounded-full text-sm border border-white/25 hover:bg-white/10 disabled:opacity-40";
  const primary = "px-4 py-2 rounded-full text-sm bg-pink-500 text-white hover:bg-pink-400 disabled:opacity-40";
  const input = "bg-[#161616] border border-white/25 rounded px-2 py-1.5 text-sm";
  const badge = (o: Out) => (o === "bank" ? "In Client Bank" : o === "scheduled" ? "Scheduled" : "Waiting");

  return (
    <div className="min-h-screen bg-[#161616] text-white">
      <div className="max-w-6xl mx-auto px-4 py-6 space-y-5">
        <div className="flex items-end justify-between gap-3 flex-wrap">
          <div>
            <h1 className="text-2xl font-semibold">Studio</h1>
            <p className="text-white/60 text-sm">Pick the hooks, the approved photos and the styles, and the posts are made. Tart each one up, then caption, schedule, share to story or turn it into a reel.</p>
          </div>
          <div className="flex gap-2 text-xs">
            {(["pick", "studio", "finish"] as const).map((s, n) => (
              <span key={s} className={`px-3 py-1 rounded-full border ${step === s ? "bg-pink-500 border-pink-500" : "border-white/20 text-white/50"}`}>{n + 1}. {s === "pick" ? "Pick" : s === "studio" ? "Tart up" : "Finish"}</span>
            ))}
          </div>
        </div>

        {busy && <div className="rounded border border-pink-500 px-3 py-2 text-sm">{busy}</div>}

        {step === "pick" && (
          <div className="space-y-6">
            <section className="space-y-2">
              <h2 className="text-sm font-semibold text-white/80">1. Who is it for?</h2>
              <div className="flex flex-wrap gap-3 items-end">
                <select value={presetId ?? ""} onChange={(e) => setPresetId(e.target.value ? Number(e.target.value) : null)} className={input}>
                  <option value="">Choose a client</option>
                  {presets.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
                <label className="space-y-1"><span className="block text-xs text-white/50">Area, for the hashtags</span><input value={area} onChange={(e) => setArea(e.target.value)} className={input} placeholder="e.g. Bolton" /></label>
                <label className="space-y-1"><span className="block text-xs text-white/50">Treatment (fills [treatment] and shows its post titles)</span><input list="studio-treatments" value={treatment} onChange={(e) => setTreatment(e.target.value)} className={input} placeholder="Pick or type" /><datalist id="studio-treatments">{U_TREATMENTS.map((t) => <option key={t.id} value={t.name} />)}</datalist></label>
                <label className="space-y-1"><span className="block text-xs text-white/50">Clinician first name (for [NAME] hooks)</span><input value={first} onChange={(e) => setFirst(e.target.value)} className={input} /></label>
                <label className="space-y-1"><span className="block text-xs text-white/50">Reply word (blank, and I choose one per post)</span><input value={replyWord} onChange={(e) => setReplyWord(e.target.value)} className={input} /></label>
              </div>
            </section>

            <section className="space-y-2">
              <h2 className="text-sm font-semibold text-white/80">2. Hooks <span className="text-white/40 font-normal">({total} picked, one post each)</span></h2>
              <div className="flex gap-2 flex-wrap">
                <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search the hook bank" className={`${input} w-64`} />
                <select value={theme} onChange={(e) => setTheme(e.target.value)} className={input}>
                  <option value="All">All hooks</option>
                  <option value="My first hooks">My first hooks</option>
                  {THEMES.map((t) => <option key={t} value={t}>{t === "Treatment" ? "Treatment hooks" : `${t} hooks`}</option>)}
                </select>
                <select value={season} onChange={(e) => setSeason(e.target.value)} className={input}>
                  <option value="">All seasons</option>
                  {SEASONS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
                {picked.length > 0 && <button className={btn} onClick={() => setPicked([])}>Clear picked hooks</button>}
              </div>
              <div className="max-h-80 overflow-y-auto rounded border border-white/15 divide-y divide-white/10">
                {hookList.slice(0, 150).map((h) => {
                  const on = picked.includes(h.code);
                  return (
                    <label key={h.code} className={`flex gap-2 items-start px-3 py-2 text-sm cursor-pointer ${on ? "bg-pink-500/15" : "hover:bg-white/5"}`}>
                      <input type="checkbox" checked={on} onChange={() => { raw.current[h.code] = h.raw; setPicked((l) => (on ? l.filter((c) => c !== h.code) : [...l, h.code])); }} className="mt-1 accent-pink-500" />
                      <span>{h.text}{h.title ? <span className="text-pink-300"> · {treatment} post title</span> : null}{h.season ? <span className="text-white/40"> · {h.season}</span> : null}</span>
                    </label>
                  );
                })}
                {hookList.length > 150 && <div className="px-3 py-2 text-xs text-white/50">Showing 150 of {hookList.length}. Search to narrow them down.</div>}
                {hookList.length === 0 && <div className="px-3 py-2 text-sm text-white/50">No hooks match.</div>}
              </div>
              <label className="space-y-1 block"><span className="block text-xs text-white/50">Or type your own hooks, one per line</span>
                <textarea value={own} onChange={(e) => setOwn(e.target.value)} rows={3} className={`${input} w-full`} /></label>
            </section>

            <section className="space-y-2">
              <h2 className="text-sm font-semibold text-white/80">3. Approved photos {preset ? `for ${preset.name}` : ""} <span className="text-white/40 font-normal">({photos.length} picked, they go to the posts in order)</span></h2>
              {!preset && <p className="text-sm text-white/50">Choose a client to see their approved photos.</p>}
              {preset && approved.isLoading && <p className="text-sm text-white/50">Loading approved photos...</p>}
              {preset && !approved.isLoading && allPhotos.length === 0 && <p className="text-sm text-white/50">No approved photos for this client yet. You can still upload some, or carry on without photos.</p>}
              <div className="flex flex-wrap gap-2">
                {allPhotos.map((u) => {
                  const at = photos.indexOf(u);
                  return (
                    <button key={u} type="button" onClick={() => setPhotos((l) => (l.includes(u) ? l.filter((x) => x !== u) : [...l, u]))} className={`relative rounded overflow-hidden border-2 ${at >= 0 ? "border-pink-500" : "border-transparent"}`}>
                      <img src={u} alt="" className="w-20 h-24 object-cover max-w-none" />
                      {at >= 0 && <span className="absolute top-1 left-1 bg-pink-500 text-xs rounded-full w-5 h-5 flex items-center justify-center">{at + 1}</span>}
                    </button>
                  );
                })}
              </div>
              <div className="flex gap-2 flex-wrap items-center">
                {allPhotos.length > 0 && <button className={btn} onClick={() => setPhotos(photos.length === allPhotos.length ? [] : allPhotos)}>{photos.length === allPhotos.length ? "Clear photos" : "Pick all photos"}</button>}
                <label className={`${btn} cursor-pointer`}>Upload from this device
                  <input type="file" accept="image/*" multiple hidden onChange={(e) => { const urls = Array.from(e.target.files ?? []).map((f) => URL.createObjectURL(f)); setUploaded((l) => [...l, ...urls]); setPhotos((l) => [...l, ...urls]); e.target.value = ""; }} />
                </label>
              </div>
            </section>

            <section className="space-y-2">
              <h2 className="text-sm font-semibold text-white/80">4. Styles <span className="text-white/40 font-normal">({hookStyles.length ? `${hookStyles.length} picked, the posts take them in turn` : "none picked, so the posts use the three classic looks"}{fixedPicked.length ? `, ${fixedPicked.length} treatment ${fixedPicked.length === 1 ? "card" : "cards"}` : ""})</span></h2>
              <StudioStylePicker picked={pickedStyles} onChange={setPickedStyles} onLoaded={setStyleDefs} />
            </section>

            {preset && board && (
              <section className="space-y-2 rounded border border-white/15 p-3">
                <h2 className="text-sm font-semibold text-white/80">Look scoreboard for {preset.name}</h2>
                {board.looks.length === 0 && board.motions.length === 0 && <p className="text-xs text-white/50">No numbers yet. Once Studio posts for this client have been published and the performance numbers have synced, this shows which look their followers save and comment on most.</p>}
                {board.looks.length > 0 && (
                  <table className="text-xs w-full max-w-xl">
                    <thead><tr className="text-white/50 text-left"><th className="py-1">Look</th><th>Posts</th><th>Average score</th><th>Saves</th><th>Comments</th></tr></thead>
                    <tbody>
                      {board.looks.map((l, n) => (
                        <tr key={l.name} className={n === 0 && l.avgScore != null ? "text-pink-300" : ""}>
                          <td className="py-0.5">{LOOK_LABELS[l.name as StudioLook] ?? l.name}</td><td>{l.posts}</td><td>{l.avgScore ?? "waiting for numbers"}</td><td>{l.saved}</td><td>{l.comments}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
                {board.motions.length > 0 && <p className="text-xs text-white/60">Reels: {board.motions.map((m) => `${MOTION_LABELS[m.name] ?? SPARKLE_STYLE_LABELS[m.name as SparkleStyle] ?? m.name} ${m.avgScore ?? "waiting"}`).join(", ")}</p>}
                <label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={favour} onChange={(e) => setFavour(e.target.checked)} className="mt-1 accent-pink-500" /><span>Lean towards the winning look{bestLook ? ` (${LOOK_LABELS[bestLook]} takes every other Wednesday, Friday and Sunday slot)` : " once there are a few tracked posts to go on"}.</span></label>
              </section>
            )}
            <label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={faceAware} onChange={(e) => setFaceAware(e.target.checked)} className="mt-1 accent-pink-500" /><span>Keep the words off her face. It finds the face in each photo and moves the words into clear space if they land on it.</span></label>
            <label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={behind} onChange={(e) => setBehind(e.target.checked)} className="mt-1 accent-pink-500" /><span>Text behind her head on the Instrument Serif posts. It cuts her out of the photo and lays her over the words. The first photo takes a little while, then each one a few seconds.</span></label>
            <label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={plan} onChange={(e) => setPlan(e.target.checked)} className="mt-1 accent-pink-500" /><span>Plan it as a month. Out of every 4 posts, 1 is a Monday reel (each with its own motion) and the other 3 are for Wednesday, Friday and Sunday in different looks: Instrument Serif centred on a full bleed photo, the classic lower hook, and a framed print on a blurred backdrop.</span></label>
            <button className={primary} disabled={!!busy || !preset || !total} onClick={() => void start()}>Make {total || ""} {total === 1 ? "post" : "posts"}</button>
          </div>
        )}

        {step === "studio" && cur && (
          <div className="space-y-4">
            <div className="flex gap-2 overflow-x-auto pb-1">
              {posts.map((p, n) => (
                <button key={p.id} type="button" onClick={() => goTo(n)} className={`shrink-0 relative rounded overflow-hidden border-2 ${n === i ? "border-pink-500" : "border-white/15"}`}>
                  <img src={p.thumb} alt={`Post ${n + 1}`} className="w-16 h-20 object-cover max-w-none block" />
                  {p.isReel && <span className="absolute top-0 inset-x-0 bg-pink-500 text-[10px] text-center">Mon reel</span>}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-end gap-3">
              <label className="flex-1 min-w-[16rem] space-y-1"><span className="block text-xs text-white/50">Post {i + 1} of {posts.length}{cur.isReel ? " (Monday reel)" : ""} · {cur.styleName ? cur.styleName : LOOK_LABELS[cur.look]}: the hook on this post</span>
                <textarea value={cur.hook} rows={2} onChange={(e) => { patch(cur.id, { hook: e.target.value }); if (!cur.styleId) editorRef.current?.setHook(e.target.value); }} className={`${input} w-full`} /></label>
              <button className={btn} disabled={i === 0} onClick={() => goTo(i - 1)}>Previous</button>
              <button className={btn} disabled={i >= posts.length - 1} onClick={() => goTo(i + 1)}>Next post</button>
            </div>
            {cur.styleId && (
              <div className="flex flex-wrap items-end gap-3 rounded border border-white/15 p-2">
                <label className="space-y-1"><span className="block text-xs text-white/50">Style</span>
                  <select value={cur.styleId} onChange={(e) => void redrawStyle(e.target.value)} className={input}>
                    {styleDefs.filter((d) => d.mode !== "fixed").map((d) => <option key={d.id} value={d.id}>{d.set}: {d.name}</option>)}
                    {styleDefs.filter((d) => d.mode === "fixed").map((d) => <option key={d.id} value={d.id}>Treatment card: {d.name}</option>)}
                  </select></label>
                <button className={btn} disabled={!!busy || cur.hook === cur.hookDrawn} onClick={() => void redrawStyle()}>Redraw with these words</button>
                <span className="text-xs text-white/50">The words sit in their own box that you can drag about. Change them here and press Redraw and the box stays where you put it. Anything you add on top stays too.</span>
              </div>
            )}
            {cur.json && <StudioEditor key={`${cur.id}-${rev}`} ref={editorRef} initial={cur.json} tray={allPhotos.filter((u) => photos.includes(u))} logo={preset?.logoUrl ?? null} clientFontId={clientFont?.id ?? null} brand={[preset?.accentColor ?? "", preset?.overlayColor ?? "", preset?.pageColor ?? "", preset?.textColor ?? ""]} resolve={resolve} onChange={() => {}} />}
            <div className="flex flex-wrap gap-2 pt-2 border-t border-white/10">
              <button className={btn} disabled={!!busy || !!cur.styleId} title={cur.styleId ? "Styles are drawn per post. Pick a style for each one above." : ""} onClick={() => void applyToAll()}>Use this look on every post</button>
              <button className={btn} disabled={!!busy} onClick={() => void remixAll()}>Remix every post</button>
              <button className={btn} onClick={() => { setPosts(snapshotInto(posts)); setStep("pick"); }}>Back to picking</button>
              <button className={primary} disabled={!!busy} onClick={toFinish}>Done tarting up: captions and scheduling</button>
            </div>
          </div>
        )}

        {step === "finish" && cur && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <button className={btn} disabled={!!busy} onClick={() => void writeAll()}>Write every caption</button>
              <button className={btn} onClick={() => setStep("studio")}>Back to tarting up</button>
            </div>
            <div className="flex gap-2 overflow-x-auto pb-1">
              {posts.map((p, n) => (
                <button key={p.id} type="button" onClick={() => setI(n)} className={`shrink-0 relative rounded overflow-hidden border-2 ${n === i ? "border-pink-500" : p.post === "scheduled" ? "border-pink-300/70" : p.post === "bank" ? "border-white/60" : "border-white/15"}`}>
                  <img src={p.thumb} alt={`Post ${n + 1}`} className="w-16 h-20 object-cover max-w-none block" />
                  <span className="absolute bottom-0 inset-x-0 bg-black/70 text-[10px] text-center">{n + 1} {p.isReel ? "reel" : ""} {(p.isReel ? p.reel : p.post) ? ((p.isReel ? p.reel : p.post) === "bank" ? "bank" : "sched") : ""}</span>
                </button>
              ))}
            </div>

            <div className="flex flex-col lg:flex-row gap-6">
              <div className="shrink-0 space-y-2">
                {big ? <img src={big} alt="" className="w-[420px] max-w-full rounded-lg border border-white/15" /> : <div className="w-[420px] max-w-full aspect-[4/5] rounded-lg border border-white/15" />}
                <button className={btn} disabled={!!busy} onClick={() => void downloadPng()}>Download PNG</button>
              </div>

              <div className="flex-1 min-w-0 space-y-5">
                <section className="space-y-2">
                  <h2 className="text-sm font-semibold text-white/80">Caption <span className="text-white/40 font-normal">· post {i + 1} of {posts.length}</span></h2>
                  <textarea value={cur.caption} onChange={(e) => patch(cur.id, { caption: e.target.value })} rows={9} className={`${input} w-full`} placeholder="Press Write caption, or type your own." />
                  <div className="flex gap-2 flex-wrap items-center">
                    <button className={btn} disabled={!!busy} onClick={() => void writeOne(cur)}>{cur.caption ? "Write it again" : "Write caption"}</button>
                    <span className="text-xs text-white/50">{foot ? `${preset?.name}'s footnote is added when it goes out.` : "This client has no caption footnote set."}</span>
                  </div>
                </section>

                <section className="space-y-2">
                  <h2 className="text-sm font-semibold text-white/80">The post <span className="text-white/40 font-normal">· {badge(cur.post)}{cur.when && cur.post === "scheduled" ? ` · ${nice(cur.when)}` : ""}</span></h2>
                  <div className="flex gap-2 flex-wrap items-end">
                    <button className={btn} disabled={!!busy || cur.post !== ""} onClick={() => void doPost("bank")}>Send to Client Bank</button>
                    <label className="space-y-1"><span className="block text-xs text-white/50">Or pick a date and time</span><input type="datetime-local" value={cur.when} onChange={(e) => patch(cur.id, { when: e.target.value })} className={input} /></label>
                    <button className={btn} disabled={!!busy || cur.post === "scheduled"} onClick={() => void doPost("schedule")}>Schedule</button>
                  </div>
                </section>

                <section className="space-y-2">
                  <h2 className="text-sm font-semibold text-white/80">Share to story <span className="text-white/40 font-normal">· {badge(cur.story)}</span></h2>
                  <div className="flex gap-2 flex-wrap items-center">
                    <button className={btn} disabled={!!busy || cur.story !== ""} onClick={() => void doStory()}>Share this post to story</button>
                    <span className="text-xs text-white/50">Made at 1080 x 1920 with the post across the middle. It goes out 5 minutes before the post's time above, or waits in the Client Bank if no time is picked.</span>
                  </div>
                </section>

                <section className="space-y-2">
                  <h2 className="text-sm font-semibold text-white/80">Animate it as a reel <span className="text-white/40 font-normal">· {badge(cur.reel)}</span></h2>
                  <div className="flex gap-2 flex-wrap items-center">
                    <select value={cur.reelMotion} onChange={(e) => patch(cur.id, { reelMotion: e.target.value as Reelkind })} className={input}>
                      {!cur.styleId && <option value="rise">Text rises up the screen</option>}
                      {!cur.styleId && <option value="parallax">Parallax: the words slide behind her</option>}
                      {(Object.keys(SPARKLE_STYLE_LABELS) as SparkleStyle[]).map((s) => <option key={s} value={s}>{SPARKLE_STYLE_LABELS[s]}</option>)}
                    </select>
                    <button className={btn} disabled={!!busy} onClick={() => void makeReel()}>{cur.reelUrl ? "Make it again" : "Make the reel"}</button>
                  </div>
                  <p className="text-xs text-white/50">Rising text lifts every Text layer up from the bottom while the photo, bow and logo stay still. The sparkle choices lay glitter, snow or stars over the finished post.</p>
                  {cur.reelUrl && (
                    <div className="space-y-2">
                      <video src={fullUrl(cur.reelUrl)} controls loop autoPlay muted playsInline className="w-44 rounded border border-white/15" />
                      <div className="text-xs text-white/50">{cur.reelKind}</div>
                      <div className="flex gap-2 flex-wrap items-end">
                        <button className={btn} disabled={!!busy || cur.reel !== ""} onClick={() => void doReel("bank")}>Send reel to Client Bank</button>
                        <label className="space-y-1"><span className="block text-xs text-white/50">Reel date and time</span><input type="datetime-local" value={cur.reelWhen} onChange={(e) => patch(cur.id, { reelWhen: e.target.value })} className={input} /></label>
                        {cur.when && <button className={btn} onClick={() => { const d = new Date(cur.when); d.setDate(d.getDate() + 1); patch(cur.id, { reelWhen: localInput(d) }); }}>Day after the post</button>}
                        <button className={btn} disabled={!!busy || cur.reel === "scheduled"} onClick={() => void doReel("schedule")}>Schedule reel</button>
                      </div>
                    </div>
                  )}
                </section>
              </div>
            </div>

            <section className="rounded border-2 border-pink-500 p-3 space-y-2">
              <h2 className="font-semibold">Schedule all</h2>
              <p className="text-sm text-white/70">{plan ? "Every Monday is a reel, then the posts go out Wednesday, Friday and Sunday, starting from the first Monday on or after the day below." : "Every waiting post goes out on Monday, Wednesday, Friday and Sunday in order, starting from the day below."} It does not look at what is already booked, so start after your last booked day.</p>
              <div className="flex gap-3 flex-wrap items-end">
                <label className="space-y-1"><span className="block text-xs text-white/50">Start from</span><input type="date" value={startDay} onChange={(e) => setStartDay(e.target.value)} className={input} /></label>
                <label className="space-y-1"><span className="block text-xs text-white/50">Time</span><input type="time" value={slotTime} onChange={(e) => setSlotTime(e.target.value)} className={input} /></label>
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={alsoStory} onChange={(e) => setAlsoStory(e.target.checked)} className="accent-pink-500" />Share each one to story too</label>
                {plan && posts.some((p) => p.isReel) && <button className={btn} disabled={!!busy} onClick={() => void makeMondayReels()}>Make the Monday reels first</button>}
                <button className={primary} disabled={!!busy || !posts.some(waiting)} onClick={() => void scheduleAll()}>Schedule all {posts.filter(waiting).length} waiting</button>
              </div>
              {posts.some((p) => waiting(p) && !p.caption.trim()) && <p className="text-xs text-pink-300">Some posts have no caption yet. Press Write every caption first.</p>}
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
