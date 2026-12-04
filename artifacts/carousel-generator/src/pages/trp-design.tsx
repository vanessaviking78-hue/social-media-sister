import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { MONTHS, WHO_NAMES, buildCaption, monthPosts, type DatedPost, type PostType } from "@/lib/trp-content";
import { H, THEME_NAMES, W, canvasToBlob, loadFonts, loadImage, renderPost } from "@/lib/trp-render";
import { SECTIONS } from "./trp-month";
import { MONTH_SHORT, TYPE_LABELS, downloadBlob, getLogo, uploadPhoto, withState, type BankItem, type HubState } from "@/lib/trp-hub";

const BRAND = "#59c3bd";
const ACCENT = "#1e6f69";
const YELLOW = "#f5c746";

type Hub = {
  state: HubState;
  bank: BankItem[];
  setState: (fn: (s: HubState) => HubState) => void;
  setBank: (fn: (b: BankItem[]) => BankItem[]) => void;
};

type Draft = {
  id: string;
  t: PostType;
  h: string;
  i: string;
  s: string;
  who: "jill" | "jane" | "both";
  theme: number;
  date: string;
  c: string;
  q: string;
  w: string;
  a: "e" | "c" | "b";
  month: number;
  idx: number;
  photo: string;
};

const TYPES = Object.keys(TYPE_LABELS) as PostType[];
const LINE_HELP: Partial<Record<PostType, string>> = {
  receipt: "One line per item: item|note",
  boarding: "Four lines: from, to, passenger, gate",
  sticky: "One line per note (up to 4)",
  text: "One line per message: me: or them: or status:",
  split: "One line per row: advert says|what it means",
  list: "One line per item (up to 6)",
  weather: "One line per row: label|forecast",
};

function blank(): Draft {
  return { id: "", t: "type", h: "", i: "", s: "", who: "jill", theme: -1, date: "", c: "", q: "", w: "", a: "b", month: 1, idx: 0, photo: "" };
}

function toDraft(p: DatedPost & { photo?: string }): Draft {
  return { id: p.id, t: p.t, h: p.h, i: (p.i ?? []).join("\n"), s: p.s ?? "", who: p.who ?? "jill", theme: typeof p.theme === "number" ? p.theme : -1, date: p.date, c: p.c, q: p.q, w: p.w, a: p.a, month: p.month, idx: p.idx, photo: p.photo ?? "" };
}

export function PostCanvas({ post, photo, className }: { post: { t: PostType; h: string; i?: string[]; s?: string; who?: string; date?: string; idx: number; month: number; theme?: number }; photo: string; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const key = JSON.stringify([post, photo]);
  useEffect(() => {
    let on = true;
    const t = window.setTimeout(async () => {
      await loadFonts();
      const [logo, im] = await Promise.all([getLogo(), loadImage(photo)]);
      if (!on || !ref.current) return;
      const cv = renderPost({ ...post }, im, logo);
      ref.current.width = W; ref.current.height = H;
      ref.current.getContext("2d")!.drawImage(cv, 0, 0);
    }, 120);
    return () => { on = false; window.clearTimeout(t); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return <canvas ref={ref} width={W} height={H} className={className ?? "w-full h-auto rounded-xl border-2 border-black bg-white"} />;
}

export function shootList(hub: Hub): { id: string; label: string; brief: string; who: string }[] {
  const out: { id: string; label: string; brief: string; who: string }[] = [];
  for (const m of MONTHS) {
    for (const p of monthPosts(m)) {
      const x = withState(p, hub.state);
      if ((x.t === "face" || x.t === "photo") && x.p && !x.photo) {
        out.push({ id: x.id, label: `${MONTH_SHORT[m.n - 1]} ${x.idx + 1}`, brief: x.p, who: x.t === "face" ? (WHO_NAMES[x.who ?? "jill"] ?? "Jill") : "Place or object" });
      }
    }
  }
  return out;
}

export default function DesignSuite({ hub, startId }: { hub: Hub; startId?: string }) {
  const [tab, setTab] = useState<"create" | "bank" | "shoot">("create");
  const [d, setD] = useState<Draft>(blank());
  const [uploading, setUploading] = useState(false);
  const [filter, setFilter] = useState("all");
  const lastStart = useRef("");

  const setField = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((x) => ({ ...x, [k]: v }));

  const loadPost = (id: string) => {
    const base = MONTHS.flatMap((m) => monthPosts(m)).find((p) => p.id === id);
    if (!base) return;
    setD(toDraft(withState(base, hub.state)));
  };

  useEffect(() => {
    if (startId && startId !== lastStart.current) { lastStart.current = startId; loadPost(startId); setTab("create"); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [startId]);

  const items = d.i.split("\n").map((x) => x.trim()).filter(Boolean);
  const render = { t: d.t, h: d.h || "Your headline goes here", i: items, s: d.s, who: d.who, date: d.date || undefined, idx: d.idx, month: d.month, theme: d.theme >= 0 ? d.theme : undefined };
  const usesPhoto = d.t === "face" || d.t === "photo";
  const caption = useMemo(() => (d.c || d.q || d.w ? buildCaption({ c: d.c, q: d.q, w: d.w || "WORD", a: d.a }) : ""), [d.c, d.q, d.w, d.a]);

  const saveToPost = () => {
    if (!d.id) { toast.error("Pick a post from the year first, or download this one."); return; }
    hub.setState((s) => ({
      ...s,
      edits: { ...s.edits, [d.id]: { t: d.t, h: d.h, i: items, s: d.s, who: d.who, c: d.c, q: d.q, w: d.w, a: d.a, ...(d.theme >= 0 ? { theme: d.theme } : {}) } },
      photos: d.photo ? { ...s.photos, [d.id]: d.photo } : (() => { const n = { ...s.photos }; delete n[d.id]; return n; })(),
    }));
    toast.success("Saved to that post in the Content Hub");
  };

  const download = async () => {
    await loadFonts();
    const [logo, im] = await Promise.all([getLogo(), loadImage(d.photo)]);
    const blob = await canvasToBlob(renderPost({ ...render }, im, logo));
    downloadBlob(blob, `tailored-${d.id || "post"}.png`);
  };

  const addFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploading(true);
    try {
      const added: BankItem[] = [];
      for (const f of Array.from(files).slice(0, 30)) {
        const url = await uploadPhoto(f, f.name);
        added.push({ id: Math.random().toString(36).slice(2, 10), url, who: "other", month: 0, note: "", src: "shoot", section: filter !== "all" && SECTIONS.some((x) => x.id === filter) ? filter : "jj" });
      }
      hub.setBank((b) => [...added, ...b]);
      toast.success(`${added.length} photo${added.length === 1 ? "" : "s"} added to the bank`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not upload");
    } finally { setUploading(false); }
  };

  const updateBank = (id: string, patch: Partial<BankItem>) => hub.setBank((b) => b.map((x) => (x.id === id ? { ...x, ...patch } : x)));

  const shoot = useMemo(() => shootList(hub), [hub.state, hub.bank]); // eslint-disable-line react-hooks/exhaustive-deps
  const shownBank = hub.bank.filter((b) => filter === "all" || (b.section ?? "jj") === filter);

  const inp = "w-full rounded-lg border-2 border-black px-3 py-2 bg-white text-black";
  const label = "block text-xs font-medium uppercase tracking-widest mb-1";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {([["create", "Post creator"], ["bank", `Photo bank (${hub.bank.length})`], ["shoot", `Shoot list (${shoot.length})`]] as const).map(([id, name]) => (
          <button key={id} onClick={() => setTab(id)} className="rounded-full border-2 px-5 py-2 font-medium" style={tab === id ? { background: BRAND, borderColor: BRAND, color: "#000" } : { borderColor: "#000", background: "#fff", color: "#000" }}>{name}</button>
        ))}
      </div>

      {tab === "create" && (
        <div className="grid lg:grid-cols-[1fr_420px] gap-8">
          <div className="space-y-4">
            <div className="rounded-xl border-[3px] border-black p-4 space-y-3">
              <div className="font-medium text-lg" style={{ color: ACCENT }}>Start from the year</div>
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className={label}>Month</label>
                  <select className={inp} value={d.id ? d.month : ""} onChange={(e) => { const m = MONTHS[Number(e.target.value) - 1]; if (m) loadPost(monthPosts(m)[0].id); }}>
                    <option value="">Choose a month</option>
                    {MONTHS.map((m) => <option key={m.n} value={m.n}>{m.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className={label}>Post</label>
                  <select className={inp} value={d.id} onChange={(e) => loadPost(e.target.value)} disabled={!d.id && true}>
                    {!d.id && <option value="">Choose a month first</option>}
                    {d.id && monthPosts(MONTHS[d.month - 1]).map((p) => <option key={p.id} value={p.id}>{p.idx + 1}. {withState(p, hub.state).h.slice(0, 48)}</option>)}
                  </select>
                </div>
              </div>
              <button className="text-sm font-bold underline" onClick={() => setD(blank())}>Start a blank post</button>
            </div>

            <div className="rounded-xl border-[3px] border-black p-4 space-y-3">
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className={label}>Design</label>
                  <select className={inp} value={d.t} onChange={(e) => setField("t", e.target.value as PostType)}>
                    {TYPES.map((t) => <option key={t} value={t}>{TYPE_LABELS[t]}</option>)}
                  </select>
                </div>
                <div>
                  <label className={label}>Colour</label>
                  <select className={inp} value={d.theme} onChange={(e) => setField("theme", Number(e.target.value))}>
                    <option value={-1}>Automatic</option>
                    {THEME_NAMES.map((n, k) => <option key={n} value={k}>{n}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className={label}>Headline on the graphic</label>
                <textarea className={inp} rows={3} value={d.h} onChange={(e) => setField("h", e.target.value)} />
              </div>
              {LINE_HELP[d.t] && (
                <div>
                  <label className={label}>Lines ({LINE_HELP[d.t]})</label>
                  <textarea className={inp} rows={6} value={d.i} onChange={(e) => setField("i", e.target.value)} />
                </div>
              )}
              {d.t === "receipt" && (
                <div>
                  <label className={label}>Total line</label>
                  <input className={inp} value={d.s} onChange={(e) => setField("s", e.target.value)} />
                </div>
              )}
              {d.t === "face" && (
                <div>
                  <label className={label}>Who is on it</label>
                  <select className={inp} value={d.who} onChange={(e) => setField("who", e.target.value as Draft["who"])}>
                    <option value="jill">Jill</option><option value="jane">Jane</option><option value="both">Jill and Jane</option>
                  </select>
                </div>
              )}
              {d.t === "calendar" && (
                <div>
                  <label className={label}>Date shown</label>
                  <input type="date" className={inp} value={d.date} onChange={(e) => setField("date", e.target.value)} />
                </div>
              )}
              {usesPhoto && (
                <div>
                  <label className={label}>Photo</label>
                  {d.photo ? (
                    <div className="flex items-center gap-3">
                      <img src={d.photo} alt="" className="w-20 h-20 object-cover rounded-lg border-2 border-black" />
                      <button className="font-bold underline text-sm" onClick={() => setField("photo", "")}>Remove photo</button>
                    </div>
                  ) : (
                    <p className="text-sm text-black/70">Pick one from the Image bank tab. Without a photo this post uses the bold type version.</p>
                  )}
                  <div className="mt-2 flex gap-2 flex-wrap max-h-48 overflow-auto">
                    {hub.bank.filter((b) => (d.t === "face" ? ["jill", "jane", "both", "other"].includes(b.who) : ["place", "object", "other"].includes(b.who))).slice(0, 60).map((b) => (
                      <button key={b.id} onClick={() => setField("photo", b.url)} className="rounded-lg overflow-hidden border-2" style={{ borderColor: d.photo === b.url ? ACCENT : "#000" }}>
                        <img src={b.url} alt={b.note} className="w-16 h-16 object-cover" />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="rounded-xl border-[3px] border-black p-4 space-y-3">
              <div className="font-medium text-lg" style={{ color: ACCENT }}>Caption</div>
              <div>
                <label className={label}>Caption body</label>
                <textarea className={inp} rows={4} value={d.c} onChange={(e) => setField("c", e.target.value)} />
              </div>
              <div className="grid sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className={label}>Closing question</label>
                  <input className={inp} value={d.q} onChange={(e) => setField("q", e.target.value)} />
                </div>
                <div>
                  <label className={label}>Reply word</label>
                  <input className={inp} value={d.w} onChange={(e) => setField("w", e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))} />
                </div>
              </div>
              <div>
                <label className={label}>Hashtags for</label>
                <select className={inp} value={d.a} onChange={(e) => setField("a", e.target.value as Draft["a"])}>
                  <option value="e">Employers</option><option value="c">Candidates</option><option value="b">Both</option>
                </select>
              </div>
              {caption && <pre className="whitespace-pre-wrap text-sm bg-neutral-50 rounded-lg border-2 border-black p-3 font-sans">{caption}</pre>}
            </div>
          </div>

          <div className="space-y-3 lg:sticky lg:top-4 self-start">
            <PostCanvas post={render} photo={d.photo} />
            <div className="flex flex-wrap gap-2">
              <button onClick={() => void download()} className="rounded-full text-black font-medium px-6 py-2" style={{ background: BRAND }}>Download PNG</button>
              <button onClick={() => { if (caption) { void navigator.clipboard.writeText(caption); toast.success("Caption copied"); } }} className="rounded-full border-2 border-black font-medium px-6 py-2 bg-white text-black">Copy caption</button>
              <button onClick={saveToPost} className="rounded-full font-medium px-6 py-2 text-black" style={{ background: YELLOW }}>Save to this post</button>
            </div>
            <p className="text-xs text-black/60">Saving updates the post in the Content Hub. Scheduled posts need scheduling again after a change.</p>
          </div>
        </div>
      )}

      {tab === "bank" && (
        <div className="space-y-4">
          <div className="rounded-xl border-[3px] border-black p-4 flex flex-wrap items-center gap-3">
            <label className="rounded-full text-black font-medium px-6 py-2 cursor-pointer" style={{ background: BRAND }}>
              {uploading ? "Uploading..." : "Add photos"}
              <input type="file" multiple accept="image/jpeg,image/png,image/webp" className="hidden" disabled={uploading} onChange={(e) => { void addFiles(e.target.files); e.target.value = ""; }} />
            </label>
            <span className="text-sm text-black/70">Your approved photos. New photos land in the section chosen in the box on the right (All sections adds to Jill & Jane). JPG, PNG or WebP, up to 12MB each.</span>
            <select className="rounded-lg border-2 border-black px-3 py-2 bg-white text-black ml-auto" value={filter} onChange={(e) => setFilter(e.target.value)}>
              <option value="all">All sections</option>{SECTIONS.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
            </select>
          </div>
          {shownBank.length === 0 && <p className="text-black/70">The bank is empty. Add the first photos and tag who or what is in them.</p>}
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {shownBank.map((b) => (
              <div key={b.id} className="rounded-xl border-[3px] border-black overflow-hidden bg-white">
                <img src={b.url} alt={b.note} className="w-full h-56 object-cover" />
                <div className="p-3 space-y-2">
                  <select className="w-full rounded-lg border-2 border-black px-2 py-1 bg-white text-black" value={b.section ?? "jj"} onChange={(e) => updateBank(b.id, { section: e.target.value })}>
                    {SECTIONS.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
                  </select>
                  <select className="w-full rounded-lg border-2 border-black px-2 py-1 bg-white text-black" value={b.who} onChange={(e) => updateBank(b.id, { who: e.target.value })}>
                    <option value="other">Not tagged</option><option value="jill">Jill</option><option value="jane">Jane</option><option value="both">Jill and Jane</option><option value="place">Place</option><option value="object">Object</option>
                  </select>
                  <select className="w-full rounded-lg border-2 border-black px-2 py-1 bg-white text-black" value={b.src} onChange={(e) => updateBank(b.id, { src: e.target.value })}>
                    <option value="shoot">Content day shoot</option><option value="tcs">Made in The Cyber Suite</option><option value="stock">Stock (licence checked)</option><option value="client">Supplied by TRC</option>
                  </select>
                  <input className="w-full rounded-lg border-2 border-black px-2 py-1 bg-white text-black" placeholder="Note, for example arms folded, teal backdrop" value={b.note} onChange={(e) => updateBank(b.id, { note: e.target.value })} />
                  <div className="flex gap-3 text-sm font-bold">
                    {d.id && usesPhoto && <button className="underline" style={{ color: ACCENT }} onClick={() => { setField("photo", b.url); setTab("create"); }}>Use in this post</button>}
                    <button className="underline text-red-700 ml-auto" onClick={() => { if (window.confirm("Remove this photo from the bank?")) hub.setBank((x) => x.filter((y) => y.id !== b.id)); }}>Remove</button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "shoot" && (
        <div className="space-y-4">
          <div className="rounded-xl border-[3px] border-black p-4 flex flex-wrap items-center gap-3">
            <div className="font-medium text-xl" style={{ color: ACCENT }}>{shoot.length} photos still needed across the year</div>
            <button className="rounded-full text-black font-medium px-6 py-2 ml-auto" style={{ background: YELLOW }} onClick={() => { void navigator.clipboard.writeText(shoot.map((s) => `${s.label} | ${s.who} | ${s.brief}`).join("\n")); toast.success("Shoot list copied"); }}>Copy shoot list</button>
          </div>
          <p className="text-black/70">Every post with a photo slot appears here until a photo is picked for it. Use this as the plan for the four content days.</p>
          {MONTHS.map((m) => {
            const rows = shoot.filter((s) => s.label.startsWith(MONTH_SHORT[m.n - 1] + " "));
            if (rows.length === 0) return null;
            return (
              <div key={m.n} className="rounded-xl border-[3px] border-black p-4">
                <div className="font-medium text-lg mb-2">{m.name}</div>
                <ul className="space-y-1">
                  {rows.map((r) => (<li key={r.id} className="text-black"><span className="font-medium" style={{ color: ACCENT }}>{r.label}</span> <span className="font-bold">{r.who}</span> <span className="text-black/80">{r.brief}</span></li>))}
                </ul>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
