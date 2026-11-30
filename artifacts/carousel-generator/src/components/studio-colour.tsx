import { METAL_FINISHES, fromMetal, isHexColour, isMetalValue, metalCss, metalOfValue, toMetal } from "@/lib/metal-colours";

// One colour control used all over the Studio editor: the client's brand colours, the eight metals, any other colour from the picker, and a Shiny switch
// that turns whatever colour is picked into its metallic version (and back). A value is a hex, "metal:gold" or "metal:#rrggbb".

type Props = { label: string; value: string; onChange: (v: string) => void; brand: string[] };

const swatch = (v: string): React.CSSProperties => {
  const m = metalOfValue(v);
  return { background: m ? metalCss(m) : isHexColour(v) ? v : "transparent" };
};

export function StudioColour({ label, value, onChange, brand }: Props) {
  const brandHex = brand.filter((b, i) => isHexColour(b) && brand.findIndex((x) => x.toLowerCase() === b.toLowerCase()) === i);
  const metal = isMetalValue(value);
  const plain = fromMetal(value);
  const dot = (v: string, title: string) => (
    <button key={v} type="button" title={title} aria-label={`${label}: ${title}`} onClick={() => onChange(v)}
      className={`h-6 w-6 rounded-full border-2 ${value.toLowerCase() === v.toLowerCase() ? "border-white" : "border-white/20"}`} style={swatch(v)} />
  );
  return (
    <div className="flex flex-wrap items-center gap-1.5 text-sm">
      <span className="text-white/60 mr-1">{label}</span>
      {brandHex.map((b) => dot(b, `Brand ${b}`))}
      <input type="color" value={isHexColour(plain) ? plain : "#ff2d95"} onChange={(e) => onChange(metal ? toMetal(e.target.value) : e.target.value)} className="h-7 w-9 bg-transparent" title="Any other colour" />
      <label className="flex items-center gap-1 text-xs text-white/70 px-2 py-0.5 rounded-full border border-white/20">
        <input type="checkbox" className="accent-pink-500" checked={metal} onChange={(e) => {
          if (e.target.checked) onChange(isHexColour(plain) ? toMetal(plain) : "metal:gold");
          else onChange(isHexColour(plain) ? plain : metalOfValue(value)?.stops[1] ?? "#d4a93c");
        }} />
        Shiny
      </label>
      <span className="text-white/30 text-xs">or</span>
      {METAL_FINISHES.map((m) => dot(`metal:${m.id}`, m.name))}
    </div>
  );
}
