import { useState } from "react";
import { toast } from "sonner";
import { useStore } from "./trp-kit";

const BRAND = "#59c3bd";
const ACCENT = "#1e6f69";
const YELLOW = "#f5c746";
const line = { border: "1.5px solid #bfe6e3" } as const;

export type BankPost = {
  id: string; title: string; imgs: string[]; story: string; caption: string;
  date: string; time: string; status: "parked" | "scheduled"; at: string;
  reel?: { head: string; sub: string; box: "white" | "teal" | "dark"; photo: string; platforms: string[] };
};

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

function iso(d: Date) { return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; }
function nextOn(from: Date, days: number[]): Date {
  const d = new Date(from);
  for (let k = 0; k < 8; k++) { if (days.includes(d.getDay())) return d; d.setDate(d.getDate() + 1); }
  return d;
}
function pretty(s: string) { return new Date(`${s}T12:00:00`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" }); }

export default function PostBank() {
  const store = useStore<BankPost[]>("postbank", []);
  const items = store.value;
  const [ticked, setTicked] = useState<string[]>([]);
  const [start, setStart] = useState("");
  const [dow, setDow] = useState("1");

  const toggle = (id: string) => setTicked((t) => (t.includes(id) ? t.filter((x) => x !== id) : [...t, id]));
  const chosen = items.filter((x) => ticked.includes(x.id));

  const place = (days: number[]) => {
    if (chosen.length === 0) { toast.error("Tick the posts you want to schedule"); return; }
    const first = start ? new Date(`${start}T12:00:00`) : new Date();
    if (!start) first.setDate(first.getDate() + 1);
    let cur = nextOn(first, days);
    const dates = new Map<string, string>();
    for (const c of chosen) { dates.set(c.id, iso(cur)); const n = new Date(cur); n.setDate(n.getDate() + 1); cur = nextOn(n, days); }
    store.set(items.map((x) => (dates.has(x.id) ? { ...x, date: dates.get(x.id)!, status: "scheduled" as const } : x)));
    setTicked([]);
    toast.success(`${chosen.length} post${chosen.length === 1 ? "" : "s"} scheduled`);
  };

  const field = "rounded-lg px-3 py-2 bg-white text-sm";
  const sorted = [...items].sort((a, b) => (a.status === b.status ? (a.date || "9").localeCompare(b.date || "9") : a.status === "parked" ? -1 : 1));

  return (
    <div className="space-y-5">
      <div className="rounded-xl p-4 space-y-3" style={{ background: "#fff", ...line }}>
        <div className="text-sm text-black/70">Posts wait here until you place them. Tick the ones you want, then pick a start date and let them fall on Monday, Wednesday, Friday and Sunday, or choose one weekday.</div>
        <div className="flex flex-wrap items-end gap-3">
          <label className="text-xs uppercase tracking-widest">First post date
            <input type="date" className={`${field} block mt-1`} style={line} value={start} onChange={(e) => setStart(e.target.value)} />
          </label>
          <button className="rounded-full px-5 py-2 text-sm font-medium" style={{ background: YELLOW }} onClick={() => place([1, 3, 5, 0])}>Schedule ticked, Mon Wed Fri Sun</button>
          <label className="text-xs uppercase tracking-widest">Or one day
            <select className={`${field} block mt-1`} style={line} value={dow} onChange={(e) => setDow(e.target.value)}>
              {DAYS.map((d, k) => <option key={d} value={k}>{d}s</option>)}
            </select>
          </label>
          <button className="rounded-full px-5 py-2 text-sm font-medium" style={{ background: BRAND }} onClick={() => place([Number(dow)])}>Schedule ticked on that day</button>
          <button className="text-sm underline ml-auto" onClick={() => setTicked(ticked.length === items.length ? [] : items.map((x) => x.id))}>{ticked.length === items.length && items.length > 0 ? "Untick all" : "Tick all"}</button>
        </div>
        <div className="text-xs text-black/50">Scheduled here means locked to its day with its pictures and Story stored. Posting itself starts once the Facebook and Instagram accounts are connected. {store.note}</div>
      </div>

      {items.length === 0 && <p className="text-black/60">Nothing parked yet. In the Content Hub, open Month workflow and press Add to Post Bank on any post.</p>}

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {sorted.map((x) => (
          <div key={x.id} className="rounded-xl overflow-hidden bg-white" style={ticked.includes(x.id) ? { border: `2px solid ${ACCENT}` } : line}>
            <label className="block cursor-pointer relative">
              <img src={x.imgs[0]} alt="" className="w-full h-auto" />
              <input type="checkbox" className="absolute top-3 left-3 w-5 h-5" checked={ticked.includes(x.id)} onChange={() => toggle(x.id)} />
              <span className="absolute top-3 right-3 rounded-full px-3 py-0.5 text-xs font-medium" style={{ background: x.status === "scheduled" ? BRAND : "#fff", ...line }}>{x.status === "scheduled" ? pretty(x.date) : "Waiting"}</span>
            </label>
            <div className="p-3 space-y-2">
              <div className="text-sm font-medium leading-tight">{x.title}</div>
              <div className="text-xs text-black/60">{x.imgs.length} slides and a Story frame</div>
              <div className="flex flex-wrap gap-3 text-sm">
                <button className="underline" style={{ color: ACCENT }} onClick={() => { void navigator.clipboard.writeText(x.caption); toast.success("Caption copied"); }}>Copy caption</button>
                {x.status === "scheduled" && <button className="underline text-black/60" onClick={() => store.set(items.map((y) => (y.id === x.id ? { ...y, status: "parked" as const, date: "" } : y)))}>Back to waiting</button>}
                <button className="underline text-red-700 ml-auto" onClick={() => { if (window.confirm("Remove this post from the bank?")) store.set(items.filter((y) => y.id !== x.id)); }}>Remove</button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
