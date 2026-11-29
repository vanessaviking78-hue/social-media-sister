import { useState } from "react";
import { Link } from "wouter";
import { toast } from "sonner";
import { TIPSHACKS_HOOKS, TIPSHACKS_HOOK_GROUPS } from "@/lib/tipshacks-hooks";

// cybersuite.com/tips : the home of @socialmediatipsandhacks, her general social media tips account (not clinics, not aesthetics). Black and turquoise.
// Live today: the Tips and Hacks hook bank (tipshacks-hooks.ts), with a copy button on every hook and story question.

const TURQ = "#1de9c3";

export default function TipsHacksHome() {
  const [copied, setCopied] = useState<string | null>(null);

  const copy = async (code: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(code);
      toast.success("Copied");
      window.setTimeout(() => setCopied((c) => (c === code ? null : c)), 1500);
    } catch {
      toast.error("Could not copy, please select the text and copy it by hand");
    }
  };

  return (
    <div className="th">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=League+Spartan:wght@900&display=swap');
        .th, .th * { box-sizing: border-box; font-family: 'League Spartan', 'Impact', 'Arial Black', sans-serif; font-weight: 900; }
        .th { position: fixed; inset: 0; overflow-y: auto; background: #000; color: #fff; padding: 4vh 5vw 8vh; }
        .th .top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 4vh; gap: 12px; flex-wrap: wrap; }
        .th .top a { color: #000; background: ${TURQ}; text-decoration: none; text-transform: uppercase; letter-spacing: 0.2em; font-size: 12px; padding: 9px 16px; }
        .th .top a:hover { background: #fff; }
        .th h1 { margin: 0; text-transform: uppercase; letter-spacing: -0.03em; line-height: 0.8; font-size: min(9vw, 20vh); color: ${TURQ}; }
        .th .stripe { height: min(2vw, 2.4vh); margin: 3vh 0; background: ${TURQ}; }
        .th .tag { font-size: clamp(16px, 2.2vw, 28px); letter-spacing: 0.06em; text-transform: uppercase; max-width: 780px; line-height: 1.15; }
        .th h2 { margin: 6vh 0 2vh; font-size: clamp(20px, 2.4vw, 32px); text-transform: uppercase; letter-spacing: -0.01em; color: ${TURQ}; }
        .th .sub { font-size: 14px; letter-spacing: 0.08em; text-transform: uppercase; color: #bbb; margin: 0 0 2vh; }
        .th .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 14px; }
        .th .hook { display: flex; flex-direction: column; justify-content: space-between; gap: 14px; background: ${TURQ}; color: #000; padding: 20px; text-align: left; border: 0; cursor: pointer; font-size: 19px; line-height: 1.15; }
        .th .hook:hover { background: #fff; }
        .th .hook.q { background: #000; color: ${TURQ}; border: 3px solid ${TURQ}; }
        .th .hook.q:hover { background: ${TURQ}; color: #000; }
        .th .code { font-size: 11px; letter-spacing: 0.2em; text-transform: uppercase; opacity: 0.7; }
      `}</style>
      <div className="top">
        <Link href="/choose">Switch business</Link>
        <Link href="/hub">Social Media Sister hub</Link>
      </div>
      <h1>Tips and Hacks</h1>
      <div className="stripe" />
      <div className="tag">@socialmediatipsandhacks. Prompts, hooks and honest advice for anyone who posts for their business.</div>

      <h2>The hook bank</h2>
      <p className="sub">{TIPSHACKS_HOOKS.length} hooks and story questions. Press one to copy it.</p>

      {TIPSHACKS_HOOK_GROUPS.map(({ group, label }) => {
        const items = TIPSHACKS_HOOKS.filter((h) => h.group === group);
        if (items.length === 0) return null;
        return (
          <section key={group}>
            <h2>{group}</h2>
            <p className="sub">{label}</p>
            <div className="grid">
              {items.map((h) => (
                <button key={h.code} type="button" className={`hook${h.kind === "story question" ? " q" : ""}`} onClick={() => copy(h.code, h.text)}>
                  <span>{h.text}</span>
                  <span className="code">{copied === h.code ? "Copied" : h.code}</span>
                </button>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
