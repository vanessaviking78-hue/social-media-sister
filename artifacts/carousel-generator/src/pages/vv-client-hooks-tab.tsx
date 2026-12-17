import { useState } from "react";
import { toast } from "sonner";
import { Check, Copy } from "lucide-react";
import { vvClientHooksFor } from "@/lib/vv-client-hooks";

// The Hooks tab on a VVMG client's page (a client who is not an aesthetics clinic): their own hooks, pre loaded. Tap one to copy it.
export default function VvClientHooksTab({ name }: { name: string }) {
  const set = vvClientHooksFor(name);
  const [copied, setCopied] = useState<string | null>(null);
  if (!set) return <div className="p-10 text-center text-white/60">No hooks are loaded for this client yet.</div>;
  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(text);
      toast.success("Hook copied");
      setTimeout(() => setCopied((c) => (c === text ? null : c)), 1500);
    } catch {
      toast.error("Could not copy that one");
    }
  }
  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <h2 className="text-xl font-semibold">{set.label}: {set.hooks.length} hooks</h2>
      <p className="text-white/60 text-sm mt-1">Written for this client. Tap a hook to copy it.</p>
      <ol className="mt-6 space-y-3 list-none p-0">
        {set.hooks.map((h, i) => (
          <li key={h}>
            <button onClick={() => copy(h)} className="w-full text-left flex items-start gap-4 rounded-lg border border-white/15 px-5 py-4 hover:border-white/50 transition-colors">
              <span className="text-xs font-semibold mt-1 text-pink-400" style={{ minWidth: 22 }}>{i + 1}</span>
              <span className="flex-1 text-[15px] leading-snug">{h}</span>
              <span className="mt-1 text-white/40">{copied === h ? <Check size={16} /> : <Copy size={16} />}</span>
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}
