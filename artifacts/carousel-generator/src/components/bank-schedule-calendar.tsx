import { useCallback, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Loader2 } from "lucide-react";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

type CalPost = {
  id: number;
  clientName: string;
  postType: string;
  status: string;
  scheduledAt: string;
  content: { imageUrls?: string[]; title?: string; caption?: string };
};

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const DOW = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function monthDays(year: number, month: number) {
  const first = new Date(year, month, 1);
  const startDow = (first.getDay() + 6) % 7;
  const days: { date: string; day: number; inMonth: boolean }[] = [];
  for (let i = 0; i < 42; i++) {
    const d = new Date(year, month, 1 - startDow + i);
    days.push({ date: iso(d), day: d.getDate(), inMonth: d.getMonth() === month });
  }
  return days;
}

/**
 * The Schedule, shown beside the Client Bank. Every day is a drop target: drag a parked post
 * onto a day and onDropDay is called with that day (yyyy-mm-dd). Posts already scheduled are
 * shown on their day so gaps are obvious.
 */
export function BankScheduleCalendar({ clientName, refreshKey, onDropDay, busy }: {
  clientName: string | null;
  refreshKey: number;
  onDropDay: (date: string) => void;
  busy?: boolean;
}) {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth());
  const [posts, setPosts] = useState<CalPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [over, setOver] = useState<string | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    fetch(`${BASE}/api/scheduler/posts`)
      .then((r) => r.json())
      .then((d) => setPosts(Array.isArray(d.posts) ? d.posts : []))
      .catch(() => setPosts([]))
      .finally(() => setLoading(false));
  }, []);
  useEffect(() => { load(); }, [load, refreshKey]);

  const shown = posts.filter((p) => p.status !== "draft" && p.status !== "cancelled" && (!clientName || p.clientName === clientName));
  const days = monthDays(year, month);
  const todayISO = iso(now);
  const prev = () => { if (month === 0) { setMonth(11); setYear(year - 1); } else setMonth(month - 1); };
  const next = () => { if (month === 11) { setMonth(0); setYear(year + 1); } else setMonth(month + 1); };

  return (
    <div className="rounded-xl border border-border/50 overflow-hidden bg-black/20">
      <div className="flex items-center justify-between px-3 py-2 border-b border-border/40">
        <div className="flex items-center gap-2">
          <button onClick={prev} className="p-1 rounded border border-border/50 hover:border-pink-500/60" aria-label="Previous month"><ChevronLeft className="w-4 h-4" /></button>
          <span className="text-sm font-semibold min-w-[130px] text-center">{MONTHS[month]} {year}</span>
          <button onClick={next} className="p-1 rounded border border-border/50 hover:border-pink-500/60" aria-label="Next month"><ChevronRight className="w-4 h-4" /></button>
          <button onClick={() => { setYear(now.getFullYear()); setMonth(now.getMonth()); }} className="text-xs text-muted-foreground hover:text-foreground px-2">Today</button>
        </div>
        <span className="text-[11px] text-muted-foreground flex items-center gap-1.5">
          {(loading || busy) && <Loader2 className="w-3 h-3 animate-spin" />}
          {clientName ? `${clientName}'s schedule` : "Everyone's schedule"}
        </span>
      </div>
      <div className="grid grid-cols-7">
        {DOW.map((d) => <div key={d} className="text-center text-[10px] uppercase tracking-wider text-muted-foreground py-1 border-b border-border/30">{d}</div>)}
        {days.map((day) => {
          const dayPosts = shown.filter((p) => p.scheduledAt.slice(0, 10) === day.date);
          const past = day.date < todayISO;
          return (
            <div
              key={day.date}
              onDragOver={(e) => { if (past) return; e.preventDefault(); e.dataTransfer.dropEffect = "move"; setOver(day.date); }}
              onDragLeave={() => setOver((o) => (o === day.date ? null : o))}
              onDrop={(e) => { e.preventDefault(); setOver(null); if (!past) onDropDay(day.date); }}
              className={`min-h-[92px] border-b border-r border-border/30 p-1 transition-colors ${day.inMonth ? "" : "opacity-40"} ${past ? "bg-black/30" : ""} ${over === day.date ? "bg-pink-500/15 ring-1 ring-pink-500/50 ring-inset" : ""}`}
            >
              <div className={`text-[10px] mb-1 ${day.date === todayISO ? "bg-pink-500 text-white w-4 h-4 rounded-full flex items-center justify-center" : "text-muted-foreground"}`}>{day.day}</div>
              <div className="grid grid-cols-2 gap-0.5">
                {dayPosts.slice(0, 4).map((p) => {
                  const t = p.content?.imageUrls?.[0];
                  return t
                    ? <img key={p.id} src={t} alt="" title={`${p.clientName}: ${p.content?.title || p.content?.caption?.slice(0, 50) || ""}`} className="aspect-square w-full rounded-sm object-cover bg-black/40" />
                    : <div key={p.id} title={p.clientName} className="aspect-square w-full rounded-sm bg-white/10" />;
                })}
              </div>
              {dayPosts.length > 4 && <p className="text-[9px] text-muted-foreground mt-0.5">+{dayPosts.length - 4} more</p>}
            </div>
          );
        })}
      </div>
    </div>
  );
}
