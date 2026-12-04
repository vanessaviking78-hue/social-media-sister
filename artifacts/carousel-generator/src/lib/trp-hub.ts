import { useCallback, useEffect, useRef, useState } from "react";
import { allPosts, buildCaption, type DatedPost, type Post } from "./trp-content";
import { canvasToBlob, loadFonts, loadImage, renderPost } from "./trp-render";

const BASE = import.meta.env.BASE_URL;
const LS = "trp-hub-v1";

export type Sched = { date: string; time: string; platforms: string[]; status: "planned" | "scheduled"; img: string; imgs?: string[]; story?: string; at: string };
export type HubState = { edits: Record<string, Partial<Post>>; sched: Record<string, Sched>; photos: Record<string, string> };
export type BankItem = { id: string; url: string; who: string; month: number; note: string; src: string; section?: string };

const EMPTY: HubState = { edits: {}, sched: {}, photos: {} };

export const PLATFORM_LABELS: Record<string, string> = { facebook: "Facebook", instagram: "Instagram", linkedin: "LinkedIn" };

// Whole year of posts, with Vanessa's edits and moved dates applied.
export function withState(base: DatedPost, st: HubState): DatedPost & { sched?: Sched; photo?: string } {
  const e = st.edits[base.id] ?? {};
  const s = st.sched[base.id];
  return { ...base, ...e, date: s?.date ?? base.date, sched: s, photo: st.photos[base.id] } as DatedPost & { sched?: Sched; photo?: string };
}

export function useHub() {
  const [state, setStateRaw] = useState<HubState>(EMPTY);
  const [bank, setBankRaw] = useState<BankItem[]>([]);
  const [ready, setReady] = useState(false);
  const [saveMsg, setSaveMsg] = useState("");
  const latest = useRef<{ state: HubState; bank: BankItem[] }>({ state: EMPTY, bank: [] });
  const dirty = useRef({ state: false, bank: false });
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const r = await fetch(`${BASE}api/trp-suite/hub`);
        if (!r.ok) throw new Error("load");
        const d = (await r.json()) as { state?: HubState; bank?: BankItem[] };
        if (cancelled) return;
        latest.current = { state: { ...EMPTY, ...(d.state ?? {}) }, bank: d.bank ?? [] };
      } catch {
        try {
          const raw = localStorage.getItem(LS);
          if (raw) { const d = JSON.parse(raw) as { state?: HubState; bank?: BankItem[] }; latest.current = { state: { ...EMPTY, ...(d.state ?? {}) }, bank: d.bank ?? [] }; }
        } catch { /* nothing saved yet */ }
      }
      if (cancelled) return;
      setStateRaw(latest.current.state);
      setBankRaw(latest.current.bank);
      setReady(true);
    })();
    return () => { cancelled = true; };
  }, []);

  const flush = useCallback(async () => {
    const body: { state?: HubState; bank?: BankItem[] } = {};
    if (dirty.current.state) body.state = latest.current.state;
    if (dirty.current.bank) body.bank = latest.current.bank;
    dirty.current = { state: false, bank: false };
    if (!body.state && !body.bank) return;
    try { localStorage.setItem(LS, JSON.stringify(latest.current)); } catch { /* storage full */ }
    try {
      setSaveMsg("Saving");
      const r = await fetch(`${BASE}api/trp-suite/hub`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      if (!r.ok) throw new Error("save");
      setSaveMsg("Saved");
    } catch {
      setSaveMsg("Saved on this device only");
    }
  }, []);

  const queue = useCallback(() => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => { void flush(); }, 700);
  }, [flush]);

  const setState = useCallback((fn: (s: HubState) => HubState) => {
    const n = fn(latest.current.state);
    latest.current.state = n; dirty.current.state = true;
    setStateRaw(n); queue();
  }, [queue]);

  const setBank = useCallback((fn: (b: BankItem[]) => BankItem[]) => {
    const n = fn(latest.current.bank);
    latest.current.bank = n; dirty.current.bank = true;
    setBankRaw(n); queue();
  }, [queue]);

  return { state, bank, ready, saveMsg, setState, setBank, flush };
}

export async function uploadPhoto(file: Blob, name = "image.png"): Promise<string> {
  const fd = new FormData();
  fd.append("image", file, name);
  const r = await fetch(`${BASE}api/trp/photo`, { method: "POST", body: fd });
  const d = (await r.json().catch(() => ({}))) as { url?: string; error?: string };
  if (!r.ok || !d.url) throw new Error(d.error || "Could not upload");
  return d.url;
}

let logoCache: HTMLImageElement | null | undefined;
export async function getLogo(): Promise<HTMLImageElement | null> {
  if (logoCache !== undefined) return logoCache;
  logoCache = await loadImage(`${BASE}trp-logo.png`);
  return logoCache;
}

// Draws one post to a PNG blob, using its chosen bank photo if it has one.
export async function renderToBlob(p: DatedPost & { photo?: string }): Promise<Blob> {
  await loadFonts();
  const [logo, photo] = await Promise.all([getLogo(), loadImage(p.photo ?? "")]);
  return canvasToBlob(renderPost({ ...p }, photo, logo));
}

export function captionFor(p: Post): string { return buildCaption(p); }

export function everyPost(): DatedPost[] { return allPosts(); }

export function downloadBlob(blob: Blob, name: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

export const MONTH_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const TYPE_LABELS: Record<string, string> = {
  face: "Face post", type: "Bold type", receipt: "Receipt", boarding: "Boarding pass", sticky: "Sticky notes",
  text: "Text thread", split: "Advert translator", list: "List", weather: "Weather report", calendar: "Calendar page", photo: "Photo post",
};
