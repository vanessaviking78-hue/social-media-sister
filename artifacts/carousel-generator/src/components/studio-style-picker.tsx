import { useEffect, useMemo, useState } from "react";
import { STYLE_SETS, loadStyles, styleIcon, type StyleDef } from "@/lib/studio-styles";

// The Studio style bank: every design as a mini icon. She ticks the ones she wants and each post is made in them in turn.

type Props = { picked: string[]; onChange: (ids: string[]) => void; onLoaded?: (all: StyleDef[]) => void };

export function StudioStylePicker({ picked, onChange, onLoaded }: Props) {
  const [all, setAll] = useState<StyleDef[]>([]);
  const [err, setErr] = useState("");
  const [tab, setTab] = useState("All");
  useEffect(() => { loadStyles().then((l) => { setAll(l); onLoaded?.(l); }).catch((e) => setErr(e instanceof Error ? e.message : "The style bank would not load")); }, []);
  const shown = useMemo(() => all.filter((s) => tab === "All" || s.set === tab), [all, tab]);
  const btn = "px-3 py-1.5 rounded-full text-sm border border-white/25 hover:bg-white/10 disabled:opacity-40";
  const toggle = (id: string) => onChange(picked.includes(id) ? picked.filter((x) => x !== id) : [...picked, id]);
  const allShownOn = shown.length > 0 && shown.every((s) => picked.includes(s.id));
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2 items-center">
        {["All", ...STYLE_SETS].map((t) => (
          <button key={t} type="button" onClick={() => setTab(t)} className={`px-3 py-1 rounded-full text-xs border ${tab === t ? "bg-pink-500 border-pink-500" : "border-white/20 text-white/70"}`}>{t}</button>
        ))}
        <span className="text-xs text-white/50 ml-2">{picked.length} picked</span>
        <button type="button" className={btn} onClick={() => onChange(allShownOn ? picked.filter((id) => !shown.some((s) => s.id === id)) : Array.from(new Set([...picked, ...shown.map((s) => s.id)])))}>{allShownOn ? "Clear these" : "Pick all of these"}</button>
        {picked.length > 0 && <button type="button" className={btn} onClick={() => onChange([])}>Clear all</button>}
      </div>
      {tab === "Treatment cards" && <p className="text-xs text-white/50">Wordless faded photo cards. Each one you pick makes one extra post, with a hook from your list in a floating box.</p>}
      {err && <p className="text-sm text-pink-300">{err}</p>}
      {!err && all.length === 0 && <p className="text-sm text-white/50">Loading the style bank...</p>}
      <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-8 gap-2 max-h-[28rem] overflow-y-auto pr-1">
        {shown.map((s) => {
          const at = picked.indexOf(s.id);
          return (
            <button key={s.id} type="button" onClick={() => toggle(s.id)} title={`${s.name} (${s.set})`} className={`relative rounded overflow-hidden border-2 text-left ${at >= 0 ? "border-pink-500" : "border-white/10 hover:border-white/40"}`}>
              <img src={styleIcon(s.id)} alt={s.name} loading="lazy" className="w-full aspect-[4/5] object-cover max-w-none block" />
              {at >= 0 && <span className="absolute top-1 left-1 bg-pink-500 text-xs rounded-full w-5 h-5 flex items-center justify-center">{at + 1}</span>}
              <span className="block text-[10px] leading-tight px-1 py-0.5 bg-black/70 truncate">{s.name}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
