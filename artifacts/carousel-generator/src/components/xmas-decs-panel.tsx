import { useMemo, useRef, useState, useEffect } from "react";
import { Check, Loader2, Download } from "lucide-react";
import { toast } from "sonner";
import { usePresets } from "@/lib/use-presets";

const BASE = import.meta.env.BASE_URL;

export const XMASDECS_PRESETS: { id: string; name: string }[] = [
  "Baubles Cluster", "Single Bauble", "Santa Hat", "Champagne Glasses", "Champagne Bottle", "Wreath",
  "Present Stack", "Single Present", "Candy Canes", "Christmas Stocking", "Christmas Crackers", "Fairy Lights",
  "Holly And Berries", "Fir Sprig And Pine Cones", "Big Bow", "Reindeer Antlers", "Gingerbread Men", "Snowflakes",
  "Mini Christmas Tree", "Candles", "Star Tree Topper", "Poinsettia", "Snow Globe", "Mistletoe",
].map((name, i) => ({ id: `xd-${String(i + 1).padStart(2, "0")}`, name }));

interface Card { id: string; status: string; url?: string; reason?: string }

// XMAS DECS: items on their own, in the client's colour, on a clear white or black backdrop. Each one is filed straight
// into that client's approved photos by the server, so they turn up in Studio as full bleed backgrounds or framed photos.
export function XmasDecsPanel({ clientName }: { clientName: string }) {
  const { presets } = usePresets();
  const client = presets.find((p) => p.name === clientName);
  const swatches = useMemo(() => {
    const raw = [client?.pageColor, client?.overlayColor, client?.textColor, client?.cornerColor];
    return Array.from(new Set(raw.filter((c): c is string => !!c && /^#[0-9a-f]{3,8}$/i.test(c))));
  }, [client]);

  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [colour, setColour] = useState("");
  const [backdrop, setBackdrop] = useState<"white" | "black">("white");
  const [aspect, setAspect] = useState("3:4");
  const [busy, setBusy] = useState(false);
  const [cards, setCards] = useState<Card[]>([]);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  useEffect(() => () => { if (timer.current) clearInterval(timer.current); }, []);

  const toggle = (id: string) => setPicked((p) => { const n = new Set(p); n.has(id) ? n.delete(id) : n.add(id); return n; });

  const go = async () => {
    if (!clientName) { toast.error("Choose the clinician first, they are the client these go to"); return; }
    if (!colour.trim()) { toast.error("Pick or type the client colour"); return; }
    const ids = XMASDECS_PRESETS.filter((p) => picked.has(p.id)).map((p) => p.id);
    if (!ids.length) { toast.error("Tick at least one item"); return; }
    setBusy(true);
    setCards(ids.map((id) => ({ id, status: "idle" })));
    try {
      const scenarios = ids.map((id) => ({ id, aspectRatio: aspect, textOnly: true, promptVars: { xmasColour: colour.trim(), customText: backdrop } }));
      const r = await fetch(`${BASE}api/ai-portrait/generate`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ clientName, scenarios }),
      });
      const data = await r.json() as { jobId?: string; error?: string };
      if (!r.ok || !data.jobId) throw new Error(data.error || "Could not start");
      toast.success(`Making ${ids.length} item${ids.length > 1 ? "s" : ""} for ${clientName}. They land in their approved photos.`);
      timer.current = setInterval(async () => {
        try {
          const sr = await fetch(`${BASE}api/ai-portrait/jobs/${data.jobId}/status`);
          if (!sr.ok) return;
          const job = await sr.json() as { cards: Array<{ scenarioId: string; status: string; outputImageUrl?: string; failureReason?: string }> };
          setCards(job.cards.map((c) => ({ id: c.scenarioId, status: c.status, url: c.outputImageUrl, reason: c.failureReason })));
          if (job.cards.every((c) => c.status === "success" || c.status === "failed")) {
            if (timer.current) clearInterval(timer.current);
            setBusy(false);
            const ok = job.cards.filter((c) => c.status === "success").length;
            toast.success(`${ok} of ${job.cards.length} done and filed under ${clientName}`);
          }
        } catch { /* ignore a blip */ }
      }, 3000);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed");
      setBusy(false);
    }
  };

  const nameOf = (id: string) => XMASDECS_PRESETS.find((p) => p.id === id)?.name ?? id;

  return (
    <>
      <p className="text-[10px] uppercase tracking-widest text-muted-foreground/50 font-medium mb-2">XMAS DECS</p>
      <p className="text-xs text-muted-foreground mb-3">
        Christmas items on their own, no people and no reference photo needed. Choose the clinician on the left, pick the colour and a white or black backdrop, tick what you want.
        Each one is filed into {clientName || "that client"}'s approved photos, ready for full bleed backgrounds or framed photos in Studio.
      </p>

      <div className="rounded-lg border border-border/30 p-3 mb-4 space-y-3" onClick={(e) => e.stopPropagation()}>
        <div>
          <p className="text-xs font-medium mb-1.5">Client colour</p>
          <div className="flex flex-wrap items-center gap-2">
            {swatches.map((c) => (
              <button key={c} type="button" title={c} onClick={() => setColour(c)}
                className={`w-7 h-7 rounded-full border ${colour === c ? "ring-2 ring-violet-400" : "border-border/60"}`} style={{ background: c }} />
            ))}
            <input type="color" value={/^#[0-9a-f]{6}$/i.test(colour) ? colour : "#c8102e"} onChange={(e) => setColour(e.target.value)} className="w-8 h-7 rounded border border-border/40 bg-transparent p-0" />
            <input type="text" value={colour} onChange={(e) => setColour(e.target.value)} placeholder="or type it, e.g. forest green, rose gold"
              className="h-7 w-64 rounded border border-border/40 bg-background px-2 text-xs" />
          </div>
        </div>
        <div className="flex flex-wrap gap-6">
          <div>
            <p className="text-xs font-medium mb-1.5">Backdrop</p>
            <div className="flex gap-1.5">
              {(["white", "black"] as const).map((b) => (
                <button key={b} type="button" onClick={() => setBackdrop(b)}
                  className={`h-7 px-3 rounded border text-xs capitalize ${backdrop === b ? "border-violet-500/70 bg-violet-500/10" : "border-border/40"}`}>{b}</button>
              ))}
            </div>
          </div>
          <div>
            <p className="text-xs font-medium mb-1.5">Shape</p>
            <div className="flex gap-1.5">
              {[["3:4", "Portrait"], ["9:16", "Tall"], ["1:1", "Square"]].map(([v, l]) => (
                <button key={v} type="button" onClick={() => setAspect(v)}
                  className={`h-7 px-3 rounded border text-xs ${aspect === v ? "border-violet-500/70 bg-violet-500/10" : "border-border/40"}`}>{l}</button>
              ))}
            </div>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" className="text-[11px] underline text-muted-foreground" onClick={() => setPicked(new Set(XMASDECS_PRESETS.map((p) => p.id)))}>Select all {XMASDECS_PRESETS.length}</button>
          <button type="button" className="text-[11px] underline text-muted-foreground" onClick={() => setPicked(new Set())}>Clear</button>
          <button type="button" disabled={busy} onClick={go}
            className="h-8 px-4 rounded-md bg-violet-600 text-white text-xs font-medium disabled:opacity-60 inline-flex items-center gap-2">
            {busy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            Make {picked.size || ""} for {clientName || "client"}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-2">
        {XMASDECS_PRESETS.map((p) => {
          const on = picked.has(p.id);
          return (
            <div key={p.id} onClick={() => toggle(p.id)}
              className={`rounded-lg border p-3 cursor-pointer select-none transition-all ${on ? "border-violet-500/70 bg-violet-500/10" : "border-border/30 hover:border-border/60 hover:bg-muted/20"}`}>
              <div className="flex items-start gap-2.5">
                <div className={`mt-0.5 w-4 h-4 rounded border flex-shrink-0 flex items-center justify-center ${on ? "bg-violet-500 border-violet-500" : "border-border/50"}`}>
                  {on && <Check className="w-3 h-3 text-white" strokeWidth={3} />}
                </div>
                <p className="text-sm font-medium leading-snug">{p.name}</p>
              </div>
            </div>
          );
        })}
      </div>

      {cards.length > 0 && (
        <div className="mt-6">
          <p className="text-xs font-medium mb-2">Results, already filed under {clientName}</p>
          <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3">
            {cards.map((c) => (
              <div key={c.id} className="rounded-lg border border-border/30 overflow-hidden">
                <div className="aspect-[3/4] bg-muted/30 flex items-center justify-center">
                  {c.url ? <img src={c.url} alt={nameOf(c.id)} className="w-full h-full object-contain" />
                    : c.status === "failed" ? <p className="text-xs text-red-400 px-2 text-center">{c.reason || "Failed"}</p>
                    : <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />}
                </div>
                <div className="p-2 flex items-center justify-between gap-2">
                  <span className="text-xs truncate">{nameOf(c.id)}</span>
                  {c.url && <a href={c.url} download target="_blank" rel="noreferrer" className="text-muted-foreground"><Download className="w-3.5 h-3.5" /></a>}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
