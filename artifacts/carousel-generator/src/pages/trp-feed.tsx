// cybersuite.com/trpfeed: a shareable, Instagram style preview of a month of TRP posts.
import { useEffect, useMemo, useState } from "react";
import { MONTHS, YEAR, buildCaption, monthPosts } from "@/lib/trp-content";
import { MONTH_SHORT, renderToBlob, withState, type HubState } from "@/lib/trp-hub";
import TrpLinks from "@/components/trp-links";

const BASE = import.meta.env.BASE_URL;
const GREEN = "#2a7f77";
const EMPTY: HubState = { edits: {}, sched: {}, photos: {} };
const cache = new Map<string, Promise<string>>();

function Tile({ p, onOpen }: { p: ReturnType<typeof withState>; onOpen: () => void }) {
  const key = `${p.id}|${p.h}|${p.photo ?? ""}|${p.date}`;
  const [url, setUrl] = useState("");
  useEffect(() => {
    let live = true;
    let pr = cache.get(key);
    if (!pr) { pr = renderToBlob(p).then((b) => URL.createObjectURL(b)); cache.set(key, pr); }
    pr.then((u) => { if (live) setUrl(u); }).catch(() => undefined);
    return () => { live = false; };
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <button onClick={onOpen} className="block w-full" style={{ aspectRatio: "4 / 5", background: "#e9f7f6" }}>
      {url && <img src={url} alt={p.h} className="w-full h-full object-cover block" />}
    </button>
  );
}

export default function TrpFeed() {
  const initial = Math.min(11, Math.max(0, Number(new URLSearchParams(window.location.search).get("m") ?? "1") - 1 || 0));
  const [mi, setMi] = useState(initial);
  const [state, setState] = useState<HubState>(EMPTY);
  const [openId, setOpenId] = useState("");

  useEffect(() => {
    document.title = "Tailored Recruitment Partners: your content feed";
    fetch(`${BASE}api/trp-suite/hub`).then((r) => r.json()).then((d: { state?: HubState }) => setState({ ...EMPTY, ...(d.state ?? {}) })).catch(() => undefined);
  }, []);

  const month = MONTHS[mi];
  const posts = useMemo(
    () => monthPosts(month).map((p) => withState(p, state)).sort((a, b) => (a.date < b.date ? 1 : -1)),
    [mi, state], // eslint-disable-line react-hooks/exhaustive-deps
  );
  const open = posts.find((p) => p.id === openId);

  return (
    <div className="min-h-screen" style={{ background: "#f3fbfa", fontFamily: "'Poppins', sans-serif", color: "#0b1f20" }}>
      <div className="mx-auto" style={{ maxWidth: 520 }}>
        <div className="flex items-center gap-4 px-4 pt-6 pb-4">
          <img src={`${BASE}trp-logo.png`} alt="Tailored Recruitment Partners" className="rounded-full" style={{ width: 76, height: 76 }} />
          <div>
            <div className="text-xl font-bold leading-tight">Tailored Recruitment Partners</div>
            <div className="text-sm" style={{ color: GREEN }}>Your content feed, {month.name} {YEAR}</div>
          </div>
        </div>
        <div className="flex gap-2 overflow-x-auto px-4 pb-3">
          {MONTHS.map((m, k) => (
            <button key={m.n} onClick={() => setMi(k)} className="rounded-full px-4 py-1.5 text-sm font-medium shrink-0"
              style={mi === k ? { background: GREEN, color: "#fff", border: `2px solid ${GREEN}` } : { background: "#fff", border: "2px solid #bfe6e3" }}>
              {MONTH_SHORT[k]}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-3 gap-[2px]">
          {posts.map((p) => <Tile key={p.id} p={p} onOpen={() => setOpenId(p.id)} />)}
        </div>
        <TrpLinks />
        <p className="text-center text-xs py-8 px-4" style={{ color: "#3f4a49" }}>© 2026 Very Vanessa Media Group Ltd. All rights reserved.</p>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 overflow-y-auto" style={{ background: "rgba(11,31,32,0.86)" }} onClick={() => setOpenId("")}>
          <div className="mx-auto my-6 bg-white rounded-xl overflow-hidden" style={{ maxWidth: 440 }} onClick={(e) => e.stopPropagation()}>
            <BigImage p={open} />
            <div className="p-4">
              <div className="text-xs font-medium uppercase tracking-widest mb-2" style={{ color: GREEN }}>
                {new Date(`${open.date}T12:00:00`).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}
              </div>
              <div className="text-sm whitespace-pre-line leading-relaxed">{buildCaption(open)}</div>
              <button className="mt-4 rounded-full px-5 py-2 text-sm font-medium text-white" style={{ background: GREEN }} onClick={() => setOpenId("")}>Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function BigImage({ p }: { p: ReturnType<typeof withState> }) {
  const key = `${p.id}|${p.h}|${p.photo ?? ""}|${p.date}`;
  const [url, setUrl] = useState("");
  useEffect(() => {
    let live = true;
    let pr = cache.get(key);
    if (!pr) { pr = renderToBlob(p).then((b) => URL.createObjectURL(b)); cache.set(key, pr); }
    pr.then((u) => { if (live) setUrl(u); });
    return () => { live = false; };
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  return url ? <img src={url} alt={p.h} className="w-full block" /> : <div style={{ aspectRatio: "4 / 5", background: "#e9f7f6" }} />;
}
