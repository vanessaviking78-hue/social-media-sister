import { useEffect, useState } from "react";
import { Link } from "wouter";
import { toast } from "sonner";
import { ArrowLeft, Check, Copy } from "lucide-react";
import { VV_HOOK_SETS } from "@/lib/vv-hooks-data";

const PINK = "#ff1493";

// cybersuite.com/vvhooks : the Very Vanessa Media Group hook bank (business nine).
// Every hook is written in her own voice for VVMG. Tap a hook to copy it.
export function VvHooksBody() {
  const [open, setOpen] = useState<string>(VV_HOOK_SETS[0]?.title ?? "");
  const [copied, setCopied] = useState<string | null>(null);
  const total = VV_HOOK_SETS.reduce((n, s) => n + s.hooks.length, 0);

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
    <div style={{ fontFamily: "'Poppins', sans-serif" }}>
      <p className="text-black/60 text-sm">{total} hooks in {VV_HOOK_SETS.length} sets. Tap a hook to copy it.</p>
      <div className="mt-6 flex flex-wrap gap-2">
        {VV_HOOK_SETS.map((s) => (
          <button
            key={s.title}
            onClick={() => setOpen(s.title)}
            className={`rounded-full px-4 py-2 text-xs font-semibold uppercase border border-black transition-colors ${open === s.title ? "bg-black text-white" : "text-black hover:bg-black hover:text-white"}`}
            style={{ letterSpacing: "0.12em" }}
          >
            {s.title} ({s.hooks.length})
          </button>
        ))}
      </div>
      {VV_HOOK_SETS.filter((s) => s.title === open).map((s) => (
        <ol key={s.title} className="mt-8 space-y-3 list-none p-0">
          {s.hooks.map((h, i) => (
            <li key={h}>
              <button onClick={() => copy(h)} className="w-full text-left flex items-start gap-4 rounded-lg border border-black/15 px-5 py-4 hover:border-black transition-colors">
                <span className="text-xs font-semibold mt-1" style={{ color: PINK, minWidth: 22 }}>{i + 1}</span>
                <span className="flex-1 text-[15px] leading-snug">{h}</span>
                <span className="mt-1 text-black/40">{copied === h ? <Check size={16} /> : <Copy size={16} />}</span>
              </button>
            </li>
          ))}
        </ol>
      ))}
    </div>
  );
}

export default function VvHooksPage() {
  useEffect(() => {
    document.documentElement.classList.add("cs-hub");
    return () => document.documentElement.classList.remove("cs-hub");
  }, []);
  return (
    <div className="min-h-screen bg-white text-black flex flex-col" style={{ fontFamily: "'Poppins', sans-serif" }}>
      <div className="max-w-4xl w-full mx-auto px-6 py-10 flex-1">
        <Link href="/veryvanessa" className="inline-flex items-center gap-2 text-xs font-semibold uppercase text-black/70 hover:text-black" style={{ letterSpacing: "0.25em" }}>
          <ArrowLeft size={14} /> Very Vanessa
        </Link>
        <div className="h-[3px] w-20 my-6" style={{ background: PINK }} />
        <h1 className="uppercase m-0 mb-4" style={{ fontFamily: "'Anton', 'Impact', sans-serif", fontWeight: 400, fontSize: "clamp(44px, 8vw, 96px)", lineHeight: 0.95 }}>
          VVMG hook bank
        </h1>
        <VvHooksBody />
      </div>
      <footer className="text-center text-xs text-black/50 py-6">© 2026 Very Vanessa Media Group Ltd. All rights reserved.</footer>
    </div>
  );
}
