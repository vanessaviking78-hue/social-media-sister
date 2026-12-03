import { useState } from "react";
import { Link } from "wouter";

const BASE = import.meta.env.BASE_URL;
// Accent colour: placeholder until the logo is dropped in. Change this one line to match it.
const ACCENT = "#0f766e";

// cybersuite.com/tailored : the home of Tailored Recruitment Partners (business eight).
// The space only for now: logo, name and an empty Tools tab ready for the forms and tools that follow.
// Logo file goes at public/trp-logo.png
export default function TailoredHome() {
  const [logoOk, setLogoOk] = useState(true);
  return (
    <div className="min-h-screen bg-white text-black flex flex-col" style={{ fontFamily: "'League Spartan', sans-serif" }}>
      <div className="max-w-3xl w-full mx-auto px-4 py-10 space-y-8 flex-1">
        <Link href="/choose" className="text-sm font-bold uppercase tracking-widest" style={{ color: ACCENT }}>The Cyber Suite</Link>
        <div className="flex items-center gap-4">
          {logoOk ? (
            <img src={`${BASE}trp-logo.png`} alt="Tailored Recruitment Partners" className="w-24 h-24 rounded-xl object-contain border-2 border-black bg-white" onError={() => setLogoOk(false)} />
          ) : (
            <div className="w-24 h-24 rounded-xl border-2 border-black flex items-center justify-center text-3xl font-black" style={{ color: ACCENT }}>TRP</div>
          )}
          <h1 className="text-4xl font-black leading-tight">Tailored <span style={{ color: ACCENT }}>Recruitment</span> Partners</h1>
        </div>
        <div className="flex gap-2">
          <span className="rounded-full border-2 px-5 py-2 font-black text-white" style={{ background: ACCENT, borderColor: ACCENT }}>Tools</span>
        </div>
        <div className="rounded-xl border-[3px] border-dashed border-black/30 p-8 text-black/60">
          Nothing in here yet. The forms and tools for Tailored Recruitment Partners will appear on this page as they are built.
        </div>
      </div>
      <footer className="text-center text-xs text-black/50 py-6">© 2026 Very Vanessa Media Group Ltd. All rights reserved.</footer>
    </div>
  );
}
