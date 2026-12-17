import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Check, Copy, Download } from "lucide-react";
import { vvClientHooksFor } from "@/lib/vv-client-hooks";
import { getUsedHooks, syncUsedHooks, setHookUsed } from "@/lib/hook-used";

// The Hooks tab on a VVMG client's page (a client who is not an aesthetics clinic): their own hooks, pre loaded. Tap one to copy it.
export default function VvClientHooksTab({ name }: { name: string }) {
  const set = vvClientHooksFor(name);
  const [copied, setCopied] = useState<string | null>(null);
  const client = set?.label ?? name;
  const [used, setUsed] = useState<string[]>(() => getUsedHooks(client));
  useEffect(() => {
    let live = true;
    setUsed(getUsedHooks(client));
    void syncUsedHooks(client).then((l) => { if (live) setUsed(l); });
    return () => { live = false; };
  }, [client]);
  if (!set) return <div className="p-10 text-center text-white/60">No hooks are loaded for this client yet.</div>;
  async function copy(text: string) {
    if (used.includes(text)) { toast.message("That one is crossed out as already posted. Put it back first if you want it."); return; }
    try {
      await navigator.clipboard.writeText(text);
      setCopied(text);
      toast.success("Hook copied");
      setTimeout(() => setCopied((c) => (c === text ? null : c)), 1500);
    } catch {
      toast.error("Could not copy that one");
    }
  }
  function download() {
    const body = set!.hooks.map((h, i) => `${i + 1}. ${used.includes(h) ? "[posted] " : ""}${h}`).join("\n\n");
    const blob = new Blob([`${set!.label}: ${set!.hooks.length} hooks\n\n${body}\n`], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `${set!.label} Hooks.txt`; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <h2 className="text-xl font-semibold">{set.label}: {set.hooks.length} hooks, {used.length} used</h2>
        <button onClick={download} className="inline-flex items-center gap-2 rounded-full border border-pink-400 text-pink-400 px-4 py-2 text-sm font-semibold hover:bg-pink-400/10"><Download size={16} /> Download hooks</button>
      </div>
      <p className="text-white/60 text-sm mt-1">Written for this client. Tap a hook to copy it. Once a hook is posted it is crossed out so it cannot be used twice.</p>
      <ol className="mt-6 space-y-3 list-none p-0">
        {set.hooks.map((h, i) => (
          <li key={h} className="flex items-stretch gap-2">
            <button onClick={() => copy(h)} className={`flex-1 text-left flex items-start gap-4 rounded-lg border border-white/15 px-5 py-4 transition-colors ${used.includes(h) ? "opacity-50" : "hover:border-white/50"}`}>
              <span className="text-xs font-semibold mt-1 text-pink-400" style={{ minWidth: 22 }}>{i + 1}</span>
              <span className={`flex-1 text-[15px] leading-snug ${used.includes(h) ? "line-through decoration-2" : ""}`}>{h}</span>
              <span className="mt-1 text-white/40">{copied === h ? <Check size={16} /> : <Copy size={16} />}</span>
            </button>
            <button onClick={() => setUsed(setHookUsed(client, h, !used.includes(h)))} title={used.includes(h) ? "Put this hook back" : "Cross this hook out as posted"} className="shrink-0 rounded-lg border border-white/15 px-3 text-xs text-white/70 hover:border-white/50">{used.includes(h) ? "Put back" : "Posted"}</button>
          </li>
        ))}
      </ol>
    </div>
  );
}
