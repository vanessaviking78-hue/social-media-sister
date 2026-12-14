import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { MONTHS, YEAR, buildCaption, monthPosts, type DatedPost } from "@/lib/trp-content";
import { MONTH_SHORT, PLATFORM_LABELS, TYPE_LABELS, downloadBlob, renderToBlob, uploadPhoto, withState, type BankItem, type HubState, type Sched } from "@/lib/trp-hub";
import { PostCanvas } from "./trp-design";
import { BASE } from "./trp-kit";
import type { BankPost } from "./trp-postbank";
import { renderStory } from "@/lib/trp-layouts";
import { canvasToBlob, loadFonts, renderPost } from "@/lib/trp-render";
import { getLogo } from "@/lib/trp-hub";
import MonthWorkflow, { BankPicker, scheduleAssets } from "./trp-month";

const BRAND = "#59c3bd";
const ACCENT = "#1e6f69";
const YELLOW = "#f5c746";

type Hub = {
  state: HubState;
  bank: BankItem[];
  setState: (fn: (s: HubState) => HubState) => void;
  setBank: (fn: (b: BankItem[]) => BankItem[]) => void;
};
type View = DatedPost & { sched?: Sched; photo?: string };

const WEEK = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const pad = (n: number) => String(n).padStart(2, "0");

const thumbCache = new Map<string, Promise<string>>();
function PostThumb({ p }: { p: View }) {
  const key = `${p.id}|${p.h}|${p.photo ?? ""}|${JSON.stringify(p)}`.slice(0, 4000);
  const [url, setUrl] = useState("");
  useEffect(() => {
    let live = true;
    let pr = thumbCache.get(key);
    if (!pr) { pr = renderToBlob(p).then((b) => URL.createObjectURL(b)); thumbCache.set(key, pr); }
    pr.then((u) => { if (live) setUrl(u); }).catch(() => undefined);
    return () => { live = false; };
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  return url
    ? <img src={url} alt="" draggable={false} className="block w-full rounded-md mb-1" style={{ aspectRatio: "4 / 5", objectFit: "cover", border: "1px solid #bfe6e3" }} />
    : <div className="w-full rounded-md mb-1" style={{ aspectRatio: "4 / 5", background: "#e9f7f6" }} />;
}

function prettyDate(iso: string) {
  const d = new Date(`${iso}T12:00:00`);
  return d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
}

export default function ContentHub({ hub, onOpenDesign }: { hub: Hub; onOpenDesign: (id: string) => void }) {
  const [mi, setMi] = useState(0);
  const [openId, setOpenId] = useState("");
  const [busy, setBusy] = useState("");
  const [dragId, setDragId] = useState("");
  const [overDate, setOverDate] = useState("");
  const [mode, setMode] = useState<"month" | "calendar">("month");

  const month = MONTHS[mi];
  const everyPost: View[] = useMemo(() => MONTHS.flatMap((m) => monthPosts(m)).map((p) => withState(p, hub.state)), [hub.state]);
  // Posts shown in a month are the ones whose date falls in it, so a post dragged into another month follows its date.
  const posts: View[] = useMemo(() => everyPost.filter((p) => p.date.slice(0, 7) === `${YEAR}-${pad(month.n)}`), [everyPost, mi]); // eslint-disable-line react-hooks/exhaustive-deps
  const allCount = 12 * 16;
  const scheduledTotal = Object.values(hub.state.sched).filter((s) => s.status === "scheduled").length;
  const scheduledMonth = posts.filter((p) => p.sched?.status === "scheduled").length;
  const needPhoto = posts.filter((p) => (p.t === "face" || p.t === "photo") && !p.photo).length;
  const open = posts.find((p) => p.id === openId);

  const days = new Date(YEAR, month.n, 0).getDate();
  const firstDow = (new Date(YEAR, month.n - 1, 1).getDay() + 6) % 7;
  const cells: (string | null)[] = [];
  for (let k = 0; k < firstDow; k++) cells.push(null);
  for (let d = 1; d <= days; d++) cells.push(`${YEAR}-${pad(month.n)}-${pad(d)}`);
  while (cells.length % 7 !== 0) cells.push(null);

  const byDate = new Map<string, View[]>();
  for (const p of posts) byDate.set(p.date, [...(byDate.get(p.date) ?? []), p]);

  const defaults = (p: View): Sched => p.sched ?? { date: p.date, time: "08:30", platforms: ["facebook", "instagram", "linkedin"], status: "planned", img: "", at: "" };

  const patchSched = (id: string, base: View, patch: Partial<Sched>) => {
    hub.setState((s) => {
      const cur = s.sched[id] ?? { date: base.date, time: "08:30", platforms: ["facebook", "instagram", "linkedin"], status: "planned" as const, img: "", at: "" };
      return { ...s, sched: { ...s.sched, [id]: { ...cur, ...patch } } };
    });
  };

  const editPost = (p: View, patch: Partial<DatedPost>) => {
    hub.setState((s) => {
      const next = { ...s, edits: { ...s.edits, [p.id]: { ...(s.edits[p.id] ?? {}), ...patch } } };
      const sc = s.sched[p.id];
      if (sc && sc.status === "scheduled") next.sched = { ...s.sched, [p.id]: { ...sc, status: "planned", img: "" } };
      return next;
    });
  };

  const moveTo = (id: string, date: string) => {
    const p = everyPost.find((x) => x.id === id);
    if (!p || p.date === date) return;
    const cur = defaults(p);
    const keep = cur.status === "scheduled" && p.t !== "calendar";
    patchSched(id, p, { date, status: keep ? "scheduled" : "planned", img: keep ? cur.img : "" });
    toast.success(`Moved to ${prettyDate(date)}${cur.status === "scheduled" && !keep ? ". Schedule it again to refresh the date on the graphic." : ""}`);
  };

  const [pickId, setPickId] = useState("");
  const changePhoto = async (id: string, url: string) => {
    const p = everyPost.find((x) => x.id === id);
    if (!p) return;
    const lay = (p.layout ?? 1) === 1 && p.t === "face" ? 4 : p.layout;
    hub.setState((st) => ({ ...st, edits: { ...st.edits, [id]: { ...(st.edits[id] ?? {}), ...(lay !== p.layout ? { layout: lay } : {}) } }, photos: { ...st.photos, [id]: url } }));
    if (p.sched?.status === "scheduled" && p.slides && p.slides.length >= 5) {
      try {
        setBusy("Updating the scheduled post");
        const a = await scheduleAssets({ ...p, photo: url, layout: lay });
        hub.setState((st) => ({ ...st, sched: { ...st.sched, [id]: { ...(st.sched[id] ?? p.sched!), date: p.date, status: "scheduled", img: a.imgs[0], imgs: a.imgs, story: a.story, at: new Date().toISOString() } } }));
        toast.success("Photo changed and the scheduled post updated");
      } catch (e) { toast.error(e instanceof Error ? e.message : "Could not update the post"); } finally { setBusy(""); }
    } else toast.success("Photo changed");
  };

  const scheduleOne = async (p: View, quiet = false) => {
    const cur = defaults(p);
    if (p.layout && p.slides && p.slides.length >= 5) {
      const a = await scheduleAssets(p);
      patchSched(p.id, p, { date: p.date, time: cur.time, platforms: cur.platforms, status: "scheduled", img: a.imgs[0], imgs: a.imgs, story: a.story, at: new Date().toISOString() });
    } else {
      const blob = await renderToBlob(p);
      const url = await uploadPhoto(blob, `tailored-${p.id}.png`);
      patchSched(p.id, p, { date: p.date, time: cur.time, platforms: cur.platforms, status: "scheduled", img: url, at: new Date().toISOString() });
    }
    if (!quiet) toast.success(`Scheduled for ${prettyDate(p.date)} at ${cur.time}`);
  };

  const scheduleMany = async (list: View[], name: string) => {
    const todo = list.filter((p) => p.sched?.status !== "scheduled");
    if (todo.length === 0) { toast.message("Everything there is already scheduled"); return; }
    try {
      for (let k = 0; k < todo.length; k++) {
        setBusy(`Scheduling ${name}: ${k + 1} of ${todo.length}`);
        await scheduleOne(todo[k], true);
      }
      toast.success(`${todo.length} post${todo.length === 1 ? "" : "s"} scheduled`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Something stopped the scheduling. Try again.");
    } finally { setBusy(""); }
  };

  const scheduleTextOnly = async () => {
    const all = MONTHS.flatMap((m) => monthPosts(m)).map((p) => withState(p, hub.state)).filter((p) => p.t === "type");
    await scheduleMany(all, "the text only posts");
  };

  // Novelty designs (receipt, boarding pass, sticky notes, text thread, advert translator, list, weather, calendar page) go to the Post Bank
  // as finished single image posts with their written caption and a Story frame, waiting to be placed on a day.
  const NOVELTY = ["receipt", "boarding", "sticky", "text", "split", "list", "weather", "calendar"];
  const noveltyToBank = async (list: View[], name: string) => {
    const novelty = list.filter((p) => NOVELTY.includes(p.t));
    try {
      setBusy(`Adding ${name} novelty posts to the Post Bank`);
      const r = await fetch(`${BASE}api/trp-suite/store/postbank`);
      const d = r.ok ? ((await r.json()) as { value?: BankPost[] | null }) : {};
      let bank: BankPost[] = Array.isArray(d.value) ? d.value : [];
      const todo = novelty.filter((p) => !bank.some((b) => b.id === `${p.id}-novelty`));
      if (todo.length === 0) { toast.message("They are all in the Post Bank already"); return; }
      await loadFonts();
      const logo = await getLogo();
      for (let k = 0; k < todo.length; k++) {
        const p = todo[k];
        setBusy(`Adding ${name} novelty posts to the Post Bank: ${k + 1} of ${todo.length}`);
        const cv = renderPost({ ...p }, null, logo);
        const [img, story] = await Promise.all([
          uploadPhoto(await canvasToBlob(cv), `tailored-${p.id}.png`),
          uploadPhoto(await canvasToBlob(renderStory(cv)), `tailored-${p.id}-story.png`),
        ]);
        bank = [{ id: `${p.id}-novelty`, title: p.h, imgs: [img], story, caption: buildCaption(p), date: "", time: "08:30", status: "parked", at: new Date().toISOString() }, ...bank];
        const w = await fetch(`${BASE}api/trp-suite/store/postbank`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ value: bank }) });
        if (!w.ok) throw new Error("Could not save to the Post Bank");
      }
      toast.success(`${todo.length} novelty post${todo.length === 1 ? "" : "s"} added to the Post Bank`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Something stopped it. Press the button again to carry on.");
    } finally { setBusy(""); }
  };

  const noveltyYear = async () => {
    if (!window.confirm("Add every novelty post for the whole year to the Post Bank (about 96 posts)? This takes a while. Keep this page open.")) return;
    await noveltyToBank(everyPost, "the year's");
  };

  const scheduleYear = async () => {
    if (!window.confirm("Schedule all 192 posts for the year? This takes a few minutes.")) return;
    const all = MONTHS.flatMap((m) => monthPosts(m)).map((p) => withState(p, hub.state));
    await scheduleMany(all, "the year");
  };

  const caption = (p: View) => buildCaption(p);

  const inp = "w-full rounded-lg border-2 border-black px-3 py-2 bg-white text-black";
  const lab = "block text-xs font-medium uppercase tracking-widest mb-1";

  const card = (p: View) => {
    const sch = p.sched?.status === "scheduled";
    const needs = (p.t === "face" || p.t === "photo") && !p.photo;
    return (
      <div
        key={p.id}
        role="button"
        tabIndex={0}
        draggable
        onDragStart={(e) => { e.dataTransfer.setData("text/plain", p.id); e.dataTransfer.effectAllowed = "move"; setDragId(p.id); }}
        onDragEnd={() => { setDragId(""); setOverDate(""); }}
        onClick={() => setOpenId(p.id)}
        onKeyDown={(e) => { if (e.key === "Enter") setOpenId(p.id); }}
        className="w-full text-left rounded-lg px-2 py-1.5 text-[11px] leading-tight font-bold mb-1 cursor-grab active:cursor-grabbing select-none"
        style={sch ? { background: BRAND, border: `2px solid ${BRAND}`, color: "#000" } : { background: "#fff", border: "2px dashed #000", color: "#000" }}
      >
        <PostThumb p={p} />
        <span className="block uppercase tracking-wider text-[9px] opacity-70">{sch ? "Scheduled" : TYPE_LABELS[p.t]}{needs ? " . needs photo" : ""}</span>
        {p.h.slice(0, 52)}{p.h.length > 52 ? "..." : ""}
      </div>
    );
  };

  if (mode === "month") {
    return (
      <div className="space-y-5">
        <div className="flex gap-2">
          <button className="rounded-full px-5 py-2 text-sm font-medium" style={{ background: BRAND }}>Month workflow</button>
          <button className="rounded-full px-5 py-2 text-sm font-medium bg-white" style={{ border: "1.5px solid #bfe6e3" }} onClick={() => setMode("calendar")}>Calendar</button>
        </div>
        <MonthWorkflow hub={hub} />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex gap-2">
        <button className="rounded-full px-5 py-2 text-sm font-medium bg-white" style={{ border: "1.5px solid #bfe6e3" }} onClick={() => setMode("month")}>Month workflow</button>
        <button className="rounded-full px-5 py-2 text-sm font-medium" style={{ background: BRAND }}>Calendar</button>
      </div>
      <div className="flex flex-wrap gap-2">
        {MONTHS.map((m, k) => {
          return (
            <button
              key={m.n}
              onClick={() => setMi(k)}
              onDragOver={(e) => { if (dragId) { e.preventDefault(); setMi(k); } }}
              className="rounded-full border-2 px-4 py-1.5 font-medium text-sm" style={mi === k ? { background: BRAND, borderColor: BRAND, color: "#000" } : { background: "#fff", borderColor: "#000", color: "#000" }}>
              {MONTH_SHORT[k]}
            </button>
          );
        })}
      </div>

      <div className="rounded-xl border-[3px] border-black p-4 flex flex-wrap items-center gap-3">
        <div>
          <div className="text-3xl font-medium">{month.name} {YEAR}</div>
          <div className="font-bold" style={{ color: ACCENT }}>{month.theme}</div>
        </div>
        <div className="text-sm text-black/80 sm:ml-6">
          <div><span className="font-medium">{scheduledMonth}</span> of 16 scheduled this month</div>
          <div><span className="font-medium">{scheduledTotal}</span> of {allCount} across the year</div>
          {needPhoto > 0 && <div style={{ color: ACCENT }} className="font-bold">{needPhoto} photo slot{needPhoto === 1 ? "" : "s"} still empty</div>}
        </div>
        <div className="flex flex-wrap gap-2 sm:ml-auto">
          <button disabled={!!busy} onClick={() => void scheduleMany(posts, month.name)} className="rounded-full text-black font-medium px-6 py-2 disabled:opacity-40" style={{ background: BRAND }}>Schedule {month.name}</button>
          <button disabled={!!busy} onClick={() => void scheduleTextOnly()} className="rounded-full border-2 border-black font-medium px-6 py-2 bg-white text-black disabled:opacity-40">Schedule text only posts</button>
          <button disabled={!!busy} onClick={() => void noveltyToBank(posts, month.name)} className="rounded-full border-2 border-black font-medium px-6 py-2 bg-white text-black disabled:opacity-40">Novelty to Post Bank</button>
          <button disabled={!!busy} onClick={() => void noveltyYear()} className="rounded-full border-2 border-black font-medium px-6 py-2 bg-white text-black disabled:opacity-40">Novelty, whole year</button>
          <button disabled={!!busy} onClick={() => void scheduleYear()} className="rounded-full border-2 border-black font-medium px-6 py-2 bg-white text-black disabled:opacity-40">Schedule the year</button>
        </div>
        {busy && <div className="w-full font-bold" style={{ color: ACCENT }}>{busy}. Keep this page open.</div>}
      </div>

      <p className="text-sm text-black/70">Drag a post to a different day to move it (hover over another month at the top to carry it there), or click it to edit and schedule it. Default days are Monday, Wednesday, Friday and Sunday, with Sunday evening aimed at people planning their week.</p>

      <div className="hidden md:grid grid-cols-7 gap-1">
        {WEEK.map((w) => <div key={w} className="text-center text-xs font-medium uppercase tracking-widest py-1">{w}</div>)}
        {cells.map((date, k) => (
          <div
            key={k}
            onDragOver={(e) => { if (date) { e.preventDefault(); e.dataTransfer.dropEffect = "move"; if (overDate !== date) setOverDate(date); } }}
            onDragLeave={() => setOverDate((o) => (o === date ? "" : o))}
            onDrop={(e) => { e.preventDefault(); const id = dragId || e.dataTransfer.getData("text/plain"); if (date && id) moveTo(id, date); setDragId(""); setOverDate(""); }}
            className="min-h-[112px] rounded-lg p-1.5"
            style={{ background: date ? (overDate === date ? "#bfe6e3" : "#fff") : "#f6f6f6", border: date ? "2px solid #000" : "2px solid transparent" }}
          >
            {date && <div className="text-xs font-medium mb-1" style={{ color: ACCENT }}>{Number(date.slice(8))}</div>}
            {date && (byDate.get(date) ?? []).map(card)}
          </div>
        ))}
      </div>

      <div className="md:hidden space-y-2">
        {[...posts].sort((a, b) => a.date.localeCompare(b.date)).map((p) => (
          <div key={p.id} className="flex gap-3 items-start">
            <div className="w-20 shrink-0 text-xs font-medium pt-2" style={{ color: ACCENT }}>{prettyDate(p.date)}</div>
            <div className="flex-1">{card(p)}</div>
          </div>
        ))}
      </div>

      {pickId && (
        <div className="relative z-[60]"><BankPicker bank={hub.bank} current={everyPost.find((x) => x.id === pickId)?.photo ?? ""} onClose={() => setPickId("")} onPick={(url) => void changePhoto(pickId, url)} onUpload={async (files, section) => {
          const added: BankItem[] = [];
          for (const f of files) { const u = await uploadPhoto(f, f.name); added.push({ id: `up-${Date.now().toString(36)}-${added.length}`, url: u, who: "", month: 0, note: f.name, src: "upload", section }); }
          hub.setBank((b) => [...b, ...added]);
          toast.success(`${added.length} photo${added.length === 1 ? "" : "s"} added`);
        }} /></div>
      )}
      {open && (
        <div className="fixed inset-0 z-50 bg-black/60 overflow-auto" onClick={() => setOpenId("")}>
          <div className="max-w-5xl mx-auto my-6 bg-white text-black rounded-2xl border-[3px] border-black p-5" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-4 mb-4">
              <div>
                <div className="text-xs font-medium uppercase tracking-widest" style={{ color: ACCENT }}>{month.name} . post {open.idx + 1} of 16 . {TYPE_LABELS[open.t]}</div>
                <div className="text-2xl font-medium">{prettyDate(open.date)}</div>
              </div>
              <button className="font-medium text-2xl leading-none" onClick={() => setOpenId("")} aria-label="Close">x</button>
            </div>
            <div className="grid md:grid-cols-[360px_1fr] gap-6">
              <div className="space-y-3">
                {open.sched?.status === "scheduled" && (open.sched.imgs?.length ?? 0) > 0 ? (
                  <div className="flex gap-2 overflow-x-auto pb-1" style={{ scrollSnapType: "x mandatory" }}>
                    {open.sched.imgs!.map((u, k) => <img key={u} src={u} alt={`Slide ${k + 1}`} className="w-full rounded-lg shrink-0" style={{ scrollSnapAlign: "start", border: "1.5px solid #bfe6e3" }} />)}
                  </div>
                ) : (
                  <PostCanvas post={{ t: open.t, h: open.h, i: open.i, s: open.s, who: open.who, date: open.date, idx: open.idx, month: open.month, theme: open.theme }} photo={open.photo ?? ""} />
                )}
                <button className="rounded-full border-2 border-black font-medium px-4 py-1.5 bg-white text-black text-sm" onClick={() => setPickId(open.id)}>{open.photo ? "Change photo" : "Choose photo"}</button>
                <div className="flex flex-wrap gap-2">
                  <button className="rounded-full border-2 border-black font-medium px-4 py-1.5 bg-white text-black text-sm" onClick={async () => downloadBlob(await renderToBlob(open), `tailored-${open.id}.png`)}>Download PNG</button>
                  <button className="rounded-full border-2 border-black font-medium px-4 py-1.5 bg-white text-black text-sm" onClick={() => { void navigator.clipboard.writeText(caption(open)); toast.success("Caption copied"); }}>Copy caption</button>
                  <button className="rounded-full border-2 border-black font-medium px-4 py-1.5 bg-white text-black text-sm" onClick={() => { setOpenId(""); onOpenDesign(open.id); }}>Open in Design Suite</button>
                </div>
                {open.p && <p className="text-sm text-black/70"><span className="font-medium">Photo brief:</span> {open.p}{!open.photo ? ". Add the photo in the Design Suite." : ""}</p>}
              </div>
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className={lab}>Day</label>
                    <input type="date" className={inp} value={open.date} min={`${YEAR}-01-01`} max={`${YEAR}-12-31`} onChange={(e) => { if (e.target.value) moveTo(open.id, e.target.value); }} />
                  </div>
                  <div>
                    <label className={lab}>Time</label>
                    <input type="time" className={inp} value={defaults(open).time} onChange={(e) => patchSched(open.id, open, { time: e.target.value || "08:30", status: "planned", img: "" })} />
                  </div>
                </div>
                <div>
                  <label className={lab}>Post to</label>
                  <div className="flex gap-4 flex-wrap">
                    {Object.entries(PLATFORM_LABELS).map(([k, name]) => {
                      const on = defaults(open).platforms.includes(k);
                      return (
                        <label key={k} className="flex items-center gap-2 font-bold">
                          <input type="checkbox" checked={on} onChange={() => {
                            const cur = defaults(open).platforms;
                            const next = on ? cur.filter((x) => x !== k) : [...cur, k];
                            patchSched(open.id, open, { platforms: next.length ? next : cur });
                          }} /> {name}
                        </label>
                      );
                    })}
                  </div>
                </div>
                <div>
                  <label className={lab}>Headline on the graphic</label>
                  <textarea className={inp} rows={2} value={open.h} onChange={(e) => editPost(open, { h: e.target.value })} />
                </div>
                <div>
                  <label className={lab}>Caption</label>
                  <textarea className={inp} rows={5} value={open.c} onChange={(e) => editPost(open, { c: e.target.value })} />
                </div>
                <div className="grid grid-cols-[1fr_140px] gap-3">
                  <div>
                    <label className={lab}>Closing question</label>
                    <input className={inp} value={open.q} onChange={(e) => editPost(open, { q: e.target.value })} />
                  </div>
                  <div>
                    <label className={lab}>Reply word</label>
                    <input className={inp} value={open.w} onChange={(e) => editPost(open, { w: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "") })} />
                  </div>
                </div>
                <pre className="whitespace-pre-wrap text-xs bg-neutral-50 rounded-lg border-2 border-black p-3 font-sans max-h-40 overflow-auto">{caption(open)}</pre>
                <div className="flex flex-wrap items-center gap-3">
                  {open.sched?.status === "scheduled" ? (
                    <>
                      <span className="rounded-full px-4 py-2 font-medium text-black" style={{ background: BRAND }}>Scheduled for {prettyDate(open.date)} at {open.sched.time}</span>
                      <button className="font-bold underline" onClick={() => patchSched(open.id, open, { status: "planned", img: "" })}>Unschedule</button>
                    </>
                  ) : (
                    <button disabled={!!busy} className="rounded-full text-black font-medium px-8 py-2.5 text-lg disabled:opacity-40" style={{ background: YELLOW }} onClick={async () => { try { setBusy("Scheduling"); await scheduleOne(open); } catch (e) { toast.error(e instanceof Error ? e.message : "Could not schedule"); } finally { setBusy(""); } }}>
                      {busy ? "Scheduling..." : "Schedule"}
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
