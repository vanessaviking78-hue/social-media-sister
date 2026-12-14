import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { MONTHS, YEAR, buildCaption, monthPosts, tagsFor, type DatedPost } from "@/lib/trp-content";
import { MONTH_SHORT, uploadPhoto, withState, type BankItem, type HubState, type Sched } from "@/lib/trp-hub";
import { LAYOUT_NAMES, LH, LW, renderSet, renderCover, type LayoutInput } from "@/lib/trp-layouts";
import { canvasToBlob, loadFonts, loadImage, renderPost } from "@/lib/trp-render";
import { getLogo } from "@/lib/trp-hub";
import { generate, useStore } from "./trp-kit";
import type { BankPost } from "./trp-postbank";

const BRAND = "#59c3bd";
const ACCENT = "#1e6f69";
const YELLOW = "#f5c746";

export const SECTIONS: { id: string; name: string }[] = [
  { id: "jj", name: "Jill & Jane" },
  { id: "employers", name: "Employers" },
  { id: "employees", name: "Employees" },
  { id: "documents", name: "Documents" },
];

export type MonthHub = {
  state: HubState;
  bank: BankItem[];
  setState: (fn: (s: HubState) => HubState) => void;
  setBank?: (fn: (b: BankItem[]) => BankItem[]) => void;
};
type View = DatedPost & { sched?: Sched; photo?: string };

const SUBS: Record<string, string> = { e: "For employers", c: "For job seekers", b: "For people at work" };

export function layoutInput(p: View): LayoutInput {
  return { layout: (p.layout ?? 1) as 1 | 2 | 3 | 4, h: p.h, sub: SUBS[p.a] ?? SUBS.b, slides: p.slides ?? [], w: p.w, tone: p.tone };
}

// Renders a post's cards and Story frame, uploads them and returns their addresses.
export async function scheduleAssets(p: View): Promise<{ imgs: string[]; story: string }> {
  const { cards, story } = await renderSet(layoutInput(p), p.photo ?? "");
  const blobs = await Promise.all([...cards, story].map((c) => canvasToBlob(c)));
  const urls = await Promise.all(blobs.map((b, k) => uploadPhoto(b, `tailored-${p.id}-${k === blobs.length - 1 ? "story" : k + 1}.png`)));
  return { imgs: urls.slice(0, -1), story: urls[urls.length - 1] };
}

function Preview({ post }: { post: View }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const key = JSON.stringify([post.layout, post.h, post.a, post.photo]);
  useEffect(() => {
    let on = true;
    const t = window.setTimeout(async () => {
      await loadFonts();
      const [logo, im] = await Promise.all([getLogo(), loadImage(post.photo ?? "")]);
      if (!on || !ref.current) return;
      const cv = renderCover(layoutInput(post), im, logo);
      ref.current.width = LW; ref.current.height = LH;
      ref.current.getContext("2d")!.drawImage(cv, 0, 0);
    }, 150);
    return () => { on = false; window.clearTimeout(t); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return <canvas ref={ref} width={LW} height={LH} className="w-full h-auto rounded-lg" style={{ border: "1.5px solid #bfe6e3" }} />;
}

export function BankPicker({ bank, current, onPick, onClose, onUpload }: { bank: BankItem[]; current: string; onPick: (url: string) => void; onClose: () => void; onUpload?: (files: File[], section: string) => Promise<void> }) {
  const [sec, setSec] = useState("jj");
  const [up, setUp] = useState(false);
  const shown = bank.filter((b) => (b.section ?? "jj") === sec);
  return (
    <div className="fixed inset-0 z-50 bg-black/50 overflow-auto" onClick={onClose}>
      <div className="max-w-4xl mx-auto my-6 bg-white rounded-2xl p-5" style={{ border: "1.5px solid #bfe6e3" }} onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-2 flex-wrap mb-4">
          {SECTIONS.map((s) => (
            <button key={s.id} onClick={() => setSec(s.id)} className="rounded-full px-4 py-1.5 text-sm font-medium" style={sec === s.id ? { background: BRAND, border: `1.5px solid ${BRAND}` } : { background: "#fff", border: "1.5px solid #bfe6e3" }}>
              {s.name} ({bank.filter((b) => (b.section ?? "jj") === s.id).length})
            </button>
          ))}
          {onUpload && (
            <label className="ml-auto text-sm underline cursor-pointer" style={{ color: ACCENT }}>
              {up ? "Uploading" : "Upload photos here"}
              <input type="file" accept="image/*" multiple className="hidden" disabled={up} onChange={async (e) => { const fl = Array.from(e.target.files ?? []); e.target.value = ""; if (!fl.length) return; setUp(true); try { await onUpload(fl, sec); } finally { setUp(false); } }} />
            </label>
          )}
          <button className={onUpload ? "text-sm underline" : "ml-auto text-sm underline"} onClick={onClose}>Close</button>
        </div>
        {shown.length === 0 && <p className="text-black/60 text-sm">Nothing in this section yet. Add photos in the Design Suite image bank.</p>}
        <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">
          {shown.map((b) => (
            <button key={b.id} onClick={() => { onPick(b.url); onClose(); }} className="rounded-lg overflow-hidden" style={{ border: current === b.url ? `3px solid ${ACCENT}` : "1.5px solid #bfe6e3" }}>
              <img src={b.url} alt={b.note} className="w-full h-28 object-cover" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function MonthWorkflow({ hub }: { hub: MonthHub }) {
  const [mi, setMi] = useState(0);
  const [pick, setPick] = useState("");
  const [busy, setBusy] = useState("");
  const month = MONTHS[mi];
  const posts: View[] = useMemo(() => monthPosts(month).map((p) => withState(p, hub.state)), [mi, hub.state]); // eslint-disable-line react-hooks/exhaustive-deps
  const done = posts.filter((p) => p.sched?.status === "scheduled").length;
  const written = posts.filter((p) => p.slides && p.slides.length >= 5).length;
  const needImg = posts.filter((p) => (p.layout ?? 1) > 1 && !p.photo).length;

  const patch = (id: string, e: Partial<DatedPost>, photo?: string | null) => {
    hub.setState((s) => {
      const next: HubState = { ...s, edits: { ...s.edits, [id]: { ...(s.edits[id] ?? {}), ...e } } };
      if (photo !== undefined) { const ph = { ...s.photos }; if (photo) ph[id] = photo; else delete ph[id]; next.photos = ph; }
      const sc = s.sched[id];
      if (sc && sc.status === "scheduled") next.sched = { ...s.sched, [id]: { ...sc, status: "planned", img: "", imgs: [], story: "" } };
      return next;
    });
  };

  // A new photo on a scheduled post rebuilds its slides and Story and keeps it scheduled on the same day.
  const refreshScheduled = async (p: View) => {
    if (!p.slides || p.slides.length < 5) return;
    try {
      setBusy("Updating the scheduled post");
      const a = await scheduleAssets(p);
      hub.setState((st) => {
        const cur = st.sched[p.id] ?? ({} as Sched);
        return { ...st, sched: { ...st.sched, [p.id]: { ...cur, date: p.date, status: "scheduled", img: a.imgs[0], imgs: a.imgs, story: a.story, at: new Date().toISOString() } } };
      });
      toast.success("Photo changed. The scheduled post is updated.");
    } catch (e) { toast.error(e instanceof Error ? e.message : "Could not update the scheduled post"); } finally { setBusy(""); }
  };

  const autoImages = () => {
    const used = new Set(posts.map((p) => p.photo).filter(Boolean));
    const free = hub.bank.filter((b) => !used.has(b.url));
    if (free.length === 0) { toast.error("The bank has no unused photos left"); return; }
    let k = 0;
    hub.setState((s) => {
      const ph = { ...s.photos };
      for (const p of posts) {
        if ((p.layout ?? 1) > 1 && !p.photo && k < free.length) {
          const pref = free.filter((b) => (p.a === "e" ? b.section === "employers" : p.a === "c" ? b.section === "employees" : true));
          const pool = pref.length ? pref : free;
          ph[p.id] = pool[k % pool.length].url; k++;
        }
      }
      return { ...s, photos: ph };
    });
    toast.success("Photos suggested. Change any you do not like.");
  };

  const writeAll = async () => {
    try {
      const chunks = [posts.slice(0, 4), posts.slice(4, 8), posts.slice(8, 12), posts.slice(12, 16)];
      for (let c = 0; c < chunks.length; c++) {
        setBusy(`Writing captions ${c + 1} of 4`);
        const list = chunks[c].map((p) => ({ n: p.idx + 1, hook: p.h, audience: p.a, word: p.w }));
        const rows = await generate("trpmonth", { theme: month.theme, posts: JSON.stringify(list) });
        hub.setState((s) => {
          const edits = { ...s.edits };
          const sched = { ...s.sched };
          for (const sec of rows) {
            const n = Number(sec.title);
            const p = chunks[c].find((x) => x.idx + 1 === n);
            const parts = sec.text.split("§").map((x) => x.trim());
            if (!p || parts.length < 7) continue;
            edits[p.id] = { ...(edits[p.id] ?? {}), c: parts[0], q: parts[1], slides: parts.slice(2, 7), tags: tagsFor(p.a, month.n * 16 + p.idx) };
            const sc = sched[p.id];
            if (sc && sc.status === "scheduled") sched[p.id] = { ...sc, status: "planned", img: "", imgs: [], story: "" };
          }
          return { ...s, edits, sched };
        });
      }
      toast.success(`${month.name} captions written`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not write the captions. Try again.");
    } finally { setBusy(""); }
  };

  const scheduleMonth = async () => {
    const todo = posts.filter((p) => p.sched?.status !== "scheduled");
    if (todo.some((p) => !p.slides || p.slides.length < 5)) { toast.error("Write the captions first"); return; }
    if (needImg > 0 && !window.confirm(`${needImg} post${needImg === 1 ? " has" : "s have"} no photo and will show a plain colour. Schedule anyway?`)) return;
    try {
      for (let k = 0; k < todo.length; k++) {
        setBusy(`Scheduling ${k + 1} of ${todo.length}`);
        const p = todo[k];
        const a = await scheduleAssets(p);
        hub.setState((s) => {
          const cur = s.sched[p.id] ?? { date: p.date, time: "08:30", platforms: ["facebook", "instagram", "linkedin"], status: "planned" as const, img: "", at: "" };
          return { ...s, sched: { ...s.sched, [p.id]: { ...cur, date: p.date, status: "scheduled", img: a.imgs[0], imgs: a.imgs, story: a.story, at: new Date().toISOString() } } };
        });
      }
      toast.success(`${month.name} scheduled, with a Story for every post`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Something stopped the scheduling. Try again.");
    } finally { setBusy(""); }
  };

  const textOnlyYear = async () => {
    if (!window.confirm("Make every post that is ready for the whole year (text only posts, plus photo posts that have their image; Jill and Jane posts stay blank)? This takes a while. Keep this page open.")) return;
    try {
      for (const m of MONTHS) {
        const all: View[] = monthPosts(m).map((p) => withState(p, hub.state));
        // Jill and Jane posts stay blank until her photos arrive; photo posts wait for their image.
        const mine = all.filter((p) => new Date(`${p.date}T12:00:00`).getDay() !== 5 && p.t !== "face" && ((p.layout ?? 1) === 1 || !!p.photo) && !(p.sched?.status === "scheduled" && (p.sched.imgs?.length ?? 0) >= 6));
        let work = mine;
        const need = work.filter((p) => !p.slides || p.slides.length < 5);
        for (let c = 0; c < need.length; c += 4) {
          const chunk = need.slice(c, c + 4);
          setBusy(`${m.name}: writing captions ${Math.floor(c / 4) + 1} of ${Math.ceil(need.length / 4)}`);
          const list = chunk.map((p) => ({ n: p.idx + 1, hook: p.h, audience: p.a, word: p.w }));
          const rows = await generate("trpmonth", { theme: m.theme, posts: JSON.stringify(list) });
          for (const sec of rows) {
            const n = Number(sec.title);
            const parts = sec.text.split("§").map((x) => x.trim());
            const t = work.find((x) => x.idx + 1 === n);
            if (!t || parts.length < 7) continue;
            Object.assign(t, { c: parts[0], q: parts[1], slides: parts.slice(2, 7), tags: tagsFor(t.a, m.n * 16 + t.idx) });
          }
        }
        work = work.filter((p) => p.slides && p.slides.length >= 5);
        for (let k = 0; k < work.length; k++) {
          setBusy(`${m.name}: saving ${k + 1} of ${work.length}`);
          const p = work[k];
          const a = await scheduleAssets(p);
          hub.setState((st) => {
            const cur = st.sched[p.id] ?? { date: p.date, time: "08:30", platforms: ["facebook", "instagram", "linkedin"], status: "planned" as const, img: "", at: "" };
            return {
              ...st,
              edits: { ...st.edits, [p.id]: { ...(st.edits[p.id] ?? {}), c: p.c, q: p.q, slides: p.slides, tags: p.tags } },
              sched: { ...st.sched, [p.id]: { ...cur, date: p.date, status: "scheduled", img: a.imgs[0], imgs: a.imgs, story: a.story, at: new Date().toISOString() } },
            };
          });
        }
      }
      toast.success("Every text only post for the year is saved");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Something stopped it. Press the button again to carry on.");
    } finally { setBusy(""); }
  };

  const parked = useStore<BankPost[]>("postbank", []);
  const park = async (p: View) => {
    if (!p.slides || p.slides.length < 5) { toast.error("Write the captions first"); return; }
    try {
      setBusy("Adding to the Post Bank");
      const a = await scheduleAssets(p);
      parked.set([{ id: `${p.id}-${Date.now().toString(36)}`, title: p.h, imgs: a.imgs, story: a.story, caption: buildCaption(p), date: "", time: "08:30", status: "parked", at: new Date().toISOString() }, ...parked.value]);
      toast.success("Added to the Post Bank");
    } catch (e) { toast.error(e instanceof Error ? e.message : "Could not add it"); } finally { setBusy(""); }
  };

  const noveltyToBank = async () => {
    if (!window.confirm("Put every receipt, boarding pass, sticky note, weather, calendar and list post into the Post Bank in its original design? Keep this page open.")) return;
    try {
      await loadFonts();
      const logo = await getLogo();
      const NOV = ["receipt", "boarding", "sticky", "weather", "calendar", "list"];
      const items: BankPost[] = [];
      const list = MONTHS.flatMap((m) => monthPosts(m)).filter((p) => NOV.includes(p.t));
      for (let k = 0; k < list.length; k++) {
        setBusy(`Post Bank: ${k + 1} of ${list.length}`);
        const p = withState(list[k], hub.state);
        const cv = renderPost(p, null, logo);
        const url = await uploadPhoto(await canvasToBlob(cv), `tailored-bank-${p.id}.png`);
        items.push({ id: `${p.id}-bank`, title: p.h, imgs: [url], story: "", caption: buildCaption(p), date: "", time: "08:30", status: "parked", at: new Date().toISOString() });
      }
      const have = new Set(items.map((i) => i.id));
      parked.set([...items, ...parked.value.filter((x) => !have.has(x.id))]);
      toast.success(`${items.length} novelty posts are in the Post Bank`);
    } catch (e) { toast.error(e instanceof Error ? e.message : "Could not fill the Post Bank"); } finally { setBusy(""); }
  };

  const inp = "w-full rounded-lg px-3 py-2 bg-white text-black text-sm";
  const line = { border: "1.5px solid #bfe6e3" } as const;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">
        {MONTHS.map((m, k) => (
          <button key={m.n} onClick={() => setMi(k)} className="rounded-full px-4 py-1.5 text-sm font-medium" style={mi === k ? { background: BRAND, border: `1.5px solid ${BRAND}` } : { background: "#fff", ...line }}>{MONTH_SHORT[k]}</button>
        ))}
      </div>

      <div className="rounded-xl p-4 flex flex-wrap items-center gap-3" style={{ background: "#fff", ...line }}>
        <div>
          <div style={{ fontFamily: "'Italiana', serif", fontSize: 38, lineHeight: 1 }}>{month.name} {YEAR}</div>
          <div className="text-sm" style={{ color: ACCENT }}>{month.theme}</div>
        </div>
        <div className="text-sm text-black/70 sm:ml-4">
          <div>{written} of 16 captions written</div>
          <div>{done} of 16 scheduled</div>
          {needImg > 0 && <div style={{ color: ACCENT }}>{needImg} still need a photo</div>}
        </div>
        <div className="flex flex-wrap gap-2 sm:ml-auto">
          <button disabled={!!busy} onClick={autoImages} className="rounded-full px-5 py-2 text-sm font-medium bg-white disabled:opacity-40" style={line}>Suggest photos</button>
          <button disabled={!!busy} onClick={() => void writeAll()} className="rounded-full px-5 py-2 text-sm font-medium disabled:opacity-40" style={{ background: BRAND }}>Write all captions</button>
          <button disabled={!!busy} onClick={() => void textOnlyYear()} className="rounded-full px-5 py-2 text-sm font-medium bg-white disabled:opacity-40" style={line}>Text only: whole year</button>
          <button disabled={!!busy} onClick={() => void noveltyToBank()} className="rounded-full px-5 py-2 text-sm font-medium bg-white disabled:opacity-40" style={line}>Novelty posts to Post Bank</button>
          <button disabled={!!busy} onClick={() => void scheduleMonth()} className="rounded-full px-6 py-2 text-sm font-medium disabled:opacity-40" style={{ background: YELLOW }}>Schedule {month.name}</button>
        </div>
        {busy && <div className="w-full text-sm" style={{ color: ACCENT }}>{busy}. Keep this page open.</div>}
      </div>

      <p className="text-sm text-black/60">Pick a layout and a photo for each hook, press Write all captions, check them, then Schedule. Every post is a 7 slide carousel (the photo fades a little more on each slide, the last slide is text only with the reply word), and every scheduled post also gets a Story frame (1080 x 1920) ready for Facebook and Instagram.</p>

      <div className="space-y-4">
        {posts.map((p) => {
          const lay = p.layout ?? 1;
          return (
            <div key={p.id} className="rounded-xl p-4 grid md:grid-cols-[180px_1fr] gap-5" style={{ background: "#fff", ...line }}>
              <div className="space-y-2">
                <Preview post={p} />
                <div className="text-xs text-black/60 text-center">{p.sched?.status === "scheduled" ? "Scheduled" : `Day ${p.date.slice(8)} ${MONTH_SHORT[p.month - 1]}`}</div>
              </div>
              <div className="space-y-3">
                <div className="flex gap-3 items-start">
                  <span className="text-xs uppercase tracking-widest pt-2" style={{ color: ACCENT }}>{p.idx + 1}</span>
                  <textarea className={inp} style={line} rows={2} value={p.h} onChange={(e) => patch(p.id, { h: e.target.value })} />
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {([1, 2, 3, 4] as const).map((n) => (
                    <button key={n} onClick={() => patch(p.id, { layout: n })} className="rounded-full px-3 py-1 text-xs font-medium" style={lay === n ? { background: BRAND, border: `1.5px solid ${BRAND}` } : { background: "#fff", ...line }}>{n}. {LAYOUT_NAMES[n]}</button>
                  ))}
                  <select className="rounded-lg px-2 py-1 text-xs bg-white" style={line} value={p.a} onChange={(e) => patch(p.id, { a: e.target.value as "e" | "c" | "b" })}>
                    <option value="e">Employers</option><option value="c">Job seekers</option><option value="b">Everyone</option>
                  </select>
                </div>
                <div className="flex items-center gap-3">
                  {p.photo ? <img src={p.photo} alt="" className="w-14 h-14 object-cover rounded-lg" style={line} /> : <div className="w-14 h-14 rounded-lg grid place-items-center text-[10px] text-black/40" style={{ ...line, background: "#f3fbfa" }}>{lay === 1 ? "none" : "needs"}</div>}
                  <button className="text-sm underline" style={{ color: ACCENT }} onClick={() => setPick(p.id)}>{p.photo ? "Change photo" : "Choose photo"}</button>
                  {p.photo && <button className="text-sm underline text-black/60" onClick={() => patch(p.id, {}, null)}>Remove</button>}
                  <button className="text-sm underline text-black/60 ml-auto" disabled={!!busy} onClick={() => void park(p)}>Add to Post Bank</button>
                </div>
                {p.slides && p.slides.length >= 5 ? (
                  <details>
                    <summary className="text-sm cursor-pointer" style={{ color: ACCENT }}>Caption and slides</summary>
                    <div className="space-y-2 mt-2">
                      <textarea className={inp} style={line} rows={4} value={p.c} onChange={(e) => patch(p.id, { c: e.target.value })} />
                      <input className={inp} style={line} value={p.q} onChange={(e) => patch(p.id, { q: e.target.value })} />
                      <div className="grid sm:grid-cols-3 gap-2">
                        {[0, 1, 2, 3, 4].map((k) => (
                          <textarea key={k} className={inp} style={line} rows={5} value={p.slides?.[k] ?? ""} onChange={(e) => { const s2 = [...(p.slides ?? ["", "", "", "", ""])]; s2[k] = e.target.value; patch(p.id, { slides: s2 }); }} />
                        ))}
                      </div>
                      <input className={inp} style={line} value={p.tags ?? ""} onChange={(e) => patch(p.id, { tags: e.target.value })} />
                      <pre className="whitespace-pre-wrap text-xs bg-[#f3fbfa] rounded-lg p-3 font-sans" style={line}>{buildCaption(p)}</pre>
                    </div>
                  </details>
                ) : <p className="text-xs text-black/50">Caption not written yet.</p>}
              </div>
            </div>
          );
        })}
      </div>

      {pick && (
        <BankPicker bank={hub.bank} current={posts.find((x) => x.id === pick)?.photo ?? ""} onClose={() => setPick("")}
          onUpload={hub.setBank ? async (files, section) => {
            const added: BankItem[] = [];
            for (const f of files) {
              const url = await uploadPhoto(f, f.name);
              added.push({ id: `up-${Date.now().toString(36)}-${added.length}`, url, who: "", month: 0, note: f.name, src: "upload", section });
            }
            hub.setBank!((b) => [...b, ...added]);
            toast.success(`${added.length} photo${added.length === 1 ? "" : "s"} added`);
          } : undefined}
          onPick={(url) => {
            const id = pick;
            const p = posts.find((x) => x.id === id);
            const wasScheduled = p?.sched?.status === "scheduled";
            patch(id, p && (p.layout ?? 1) === 1 ? { layout: 4 } : {}, url);
            if (p && wasScheduled) void refreshScheduled({ ...p, photo: url, layout: (p.layout ?? 1) === 1 ? 4 : p.layout });
          }} />
      )}
    </div>
  );
}
