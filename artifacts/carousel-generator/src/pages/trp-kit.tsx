import { useEffect, useRef, useState } from "react";

// Shared pieces for the Tailored Recruitment Partners marketing tools.
export const BASE = import.meta.env.BASE_URL;
// White boxes with a hint of turquoise on a very faint turquoise page. BRAND and YELLOW are fills, ACCENT is the deeper teal for text.
export const BRAND = "#59c3bd";
export const ACCENT = "#1e6f69";
export const YELLOW = "#f5c746";
export const INK = "#000000";
export const PAGE = "#f3fbfa";
export const TILE = "linear-gradient(160deg,#ffffff 55%,#e9f7f6 100%)";
export const TILE_LINE = "#bfe6e3";

export type Section = { title: string; text: string };

export function Field(p: { label: string; value: string; onChange: (v: string) => void; area?: boolean; placeholder?: string }) {
  return (
    <label className="field">
      <span>{p.label}</span>
      {p.area ? (
        <textarea value={p.value} placeholder={p.placeholder} onChange={(e) => p.onChange(e.target.value)} />
      ) : (
        <input type="text" value={p.value} placeholder={p.placeholder} onChange={(e) => p.onChange(e.target.value)} />
      )}
    </label>
  );
}

export function CopyBtn({ text, label = "Copy" }: { text: string; label?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      className="btn ghost"
      style={{ padding: "4px 12px", fontSize: 14 }}
      onClick={async () => {
        try { await navigator.clipboard.writeText(text); } catch { /* clipboard blocked */ }
        setDone(true);
        setTimeout(() => setDone(false), 1400);
      }}
    >
      {done ? "Copied" : label}
    </button>
  );
}

export function Results({ sections }: { sections: Section[] }) {
  return (
    <div>
      {sections.map((s, i) => (
        <div className="out" key={i}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "center" }}>
            <h3 style={{ fontSize: 20 }}>{s.title}</h3>
            <CopyBtn text={s.text} />
          </div>
          <pre>{s.text}</pre>
        </div>
      ))}
    </div>
  );
}

export function useWriter(tool: string) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [sections, setSections] = useState<Section[]>([]);
  async function run(fields: Record<string, string>) {
    setBusy(true); setErr("");
    try {
      const r = await fetch(`${BASE}api/trp-suite/generate`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ tool, fields }) });
      const d = (await r.json()) as { sections?: Section[]; error?: string };
      if (!r.ok || !d.sections) throw new Error(d.error || "Could not write that");
      setSections(d.sections);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Could not write that");
    } finally {
      setBusy(false);
    }
  }
  return { busy, err, sections, run };
}

/* ---------- graphics ---------- */

export function wrap(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxW: number, lh: number, maxLines = 30): number {
  const words = text.split(/\s+/);
  let line = "";
  let lines = 0;
  for (const w of words) {
    const test = line ? line + " " + w : w;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, y); y += lh; lines++; line = w;
      if (lines >= maxLines) return y;
    } else line = test;
  }
  if (line) { ctx.fillText(line, x, y); y += lh; }
  return y;
}

export function loadImg(src: string): Promise<HTMLImageElement | null> {
  return new Promise((res) => {
    const im = new Image();
    im.crossOrigin = "anonymous";
    im.onload = () => res(im);
    im.onerror = () => res(null);
    im.src = src;
  });
}

export async function frame(canvas: HTMLCanvasElement, kicker: string) {
  try { await document.fonts.load("900 40px 'League Spartan'"); await document.fonts.load("700 40px 'League Spartan'"); } catch { /* font stays fallback */ }
  const ctx = canvas.getContext("2d")!;
  canvas.width = 1080; canvas.height = 1350;
  ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, 1080, 1350);
  ctx.fillStyle = BRAND; ctx.fillRect(0, 0, 756, 26);
  ctx.fillStyle = YELLOW; ctx.fillRect(756, 0, 324, 26);
  ctx.fillStyle = INK; ctx.textBaseline = "alphabetic";
  ctx.font = "900 30px 'League Spartan', sans-serif";
  ctx.fillStyle = ACCENT;
  ctx.fillText(kicker.toUpperCase(), 72, 110);
  const logo = await loadImg(`${BASE}trp-logo.png`);
  if (logo) {
    const h = 110; const w = (logo.width / logo.height) * h;
    ctx.drawImage(logo, 1080 - 72 - w, 1350 - 72 - h, w, h);
  }
  ctx.fillStyle = INK;
  ctx.font = "800 26px 'League Spartan', sans-serif";
  ctx.fillText("Tailored Recruitment Partners", 72, 1350 - 100);
  ctx.fillStyle = BRAND; ctx.fillRect(72, 1350 - 80, 220, 10);
  ctx.fillStyle = YELLOW; ctx.fillRect(292, 1350 - 80, 70, 10);
  return ctx;
}

export function Graphic({ draw, name }: { draw: (c: HTMLCanvasElement) => Promise<void>; name: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [ver, setVer] = useState(0);
  useEffect(() => { if (ref.current) void draw(ref.current); /* eslint-disable-next-line */ }, [ver, draw]);
  return (
    <div>
      <canvas ref={ref} style={{ width: "100%", maxWidth: 420, border: `3px solid ${INK}`, borderRadius: 12, display: "block" }} />
      <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
        <button className="btn" onClick={() => setVer((v) => v + 1)}>Refresh</button>
        <button className="btn ghost" onClick={() => ref.current?.toBlob((b) => { if (!b) return; const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = `${name}.png`; a.click(); }, "image/png")}>Download PNG</button>
      </div>
    </div>
  );
}


/* ---------- saved data (server first, this device as a fallback) ---------- */

export function useStore<T>(key: string, init: T): { value: T; set: (v: T) => void; ready: boolean; note: string } {
  const [value, setValue] = useState<T>(init);
  const [ready, setReady] = useState(false);
  const [note, setNote] = useState("");
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => {
    let live = true;
    fetch(`${BASE}api/trp-suite/store/${key}`)
      .then((r) => { if (!r.ok) throw new Error("no"); return r.json(); })
      .then((d: { value?: T | null }) => { if (live && d.value != null) setValue(d.value); })
      .catch(() => {
        try { const raw = localStorage.getItem(`trp-store-${key}`); if (raw && live) setValue(JSON.parse(raw) as T); } catch { /* nothing saved */ }
        if (live) setNote("Saving on this device only for now.");
      })
      .finally(() => { if (live) setReady(true); });
    return () => { live = false; };
  }, [key]);
  const set = (v: T) => {
    setValue(v);
    try { localStorage.setItem(`trp-store-${key}`, JSON.stringify(v)); } catch { /* storage blocked */ }
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      fetch(`${BASE}api/trp-suite/store/${key}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ value: v }) }).catch(() => setNote("Saving on this device only for now."));
    }, 600);
  };
  return { value, set, ready, note };
}

export function Pills<T extends string>({ items, value, onChange }: { items: { id: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", margin: "10px 0 16px" }}>
      {items.map((i) => (<button key={i.id} className={`pill ${value === i.id ? "on" : ""}`} onClick={() => onChange(i.id)}>{i.label}</button>))}
    </div>
  );
}

export function PrintBtn({ label = "Print or save as PDF" }: { label?: string }) {
  return <button className="btn ghost noprint" onClick={() => window.print()}>{label}</button>;
}

export function Select({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: string[] }) {
  return (
    <label className="field"><span>{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)}>{options.map((o) => (<option key={o}>{o}</option>))}</select>
    </label>
  );
}

export function downloadText(name: string, text: string, type = "text/html") {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name;
  a.click();
}

export const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export async function generate(tool: string, fields: Record<string, string>): Promise<Section[]> {
  const r = await fetch(`${BASE}api/trp-suite/generate`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ tool, fields }) });
  const d = (await r.json()) as { sections?: Section[]; error?: string };
  if (!r.ok || !d.sections) throw new Error(d.error || "Could not write that");
  return d.sections;
}

export function WriteBtn({ busy, disabled, onClick, idle, working = "Writing" }: { busy: boolean; disabled?: boolean; onClick: () => void; idle: string; working?: string }) {
  return <button className="btn" disabled={busy || disabled} onClick={onClick}>{busy ? working : idle}</button>;
}

export function star(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, fill: string) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rad = i % 2 === 0 ? r : r * 0.45;
    const x = cx + Math.cos(a) * rad, y = cy + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
}
