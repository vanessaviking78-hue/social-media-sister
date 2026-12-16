import { useState } from "react";
import { Link } from "wouter";
import TrpLinks from "@/components/trp-links";
import { AnnualGate } from "@/components/annual-gate";

const BASE = import.meta.env.BASE_URL;
// BRAND is the logo teal (fills, borders). ACCENT is a deeper shade of it so text reads on white.
const ACCENT = "#2a7f77";
const BRAND = "#71b8b0";

// cybersuite.com/tailored : the home of Tailored Recruitment Partners (business eight).
// The space only for now: logo, name and an empty Tools tab ready for the forms and tools that follow.
export default function TailoredHome() {
  const [logoOk, setLogoOk] = useState(true);
  const [tab, setTab] = useState<"tools" | "annual">("tools");
  return (
    <div className="min-h-screen text-black flex flex-col" style={{ fontFamily: "'Poppins', sans-serif", background: "#f3fbfa" }}>
      <div className="max-w-3xl w-full mx-auto px-4 py-10 space-y-8 flex-1">
        <Link href="/choose" className="text-sm font-bold uppercase tracking-widest" style={{ color: ACCENT }}>The Cyber Suite</Link>
        <div className="flex items-center gap-4">
          {logoOk ? (
            <img src={`${BASE}trp-logo.png`} alt="Tailored Recruitment Partners" className="w-24 h-24 rounded-xl object-contain border-2 border-black bg-white" onError={() => setLogoOk(false)} />
          ) : (
            <div className="w-24 h-24 rounded-xl border-2 border-black flex items-center justify-center text-3xl font-medium" style={{ color: ACCENT }}>TRP</div>
          )}
          <h1 className="text-4xl font-medium leading-tight">Tailored <span style={{ color: ACCENT }}>Recruitment</span> Partners</h1>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setTab("tools")} className="rounded-full border-2 px-5 py-2 font-medium" style={tab === "tools" ? { background: BRAND, borderColor: BRAND, color: "#fff" } : { borderColor: BRAND, color: ACCENT }}>Tools</button>
          <button onClick={() => setTab("annual")} className="rounded-full border-2 px-5 py-2 font-medium" style={tab === "annual" ? { background: BRAND, borderColor: BRAND, color: "#fff" } : { borderColor: BRAND, color: ACCENT }}>Annual</button>
        </div>
        {tab === "annual" && <div className="text-black"><AnnualGate sector="recruitment" /></div>}
        {tab === "tools" && <>
        <Link href="/trpsuite" className="block rounded-xl border-[3px] border-black p-5 hover:bg-neutral-50">
          <div className="text-2xl font-medium" style={{ color: ACCENT }}>Marketing Suite and Content Creation Suite</div>
          <p className="mt-2 text-black/70">The front door: the marketing tools, the Design Suite and the Content Hub with a year of posts: /trpsuite</p>
        </Link>
        <Link href="/trpmarketingsuite" className="block rounded-xl border-[3px] border-black p-5 hover:bg-neutral-50">
          <div className="text-2xl font-medium" style={{ color: ACCENT }}>Marketing Suite</div>
          <p className="mt-2 text-black/70">Job advert to post, testimonials, tips, podcast planner, employer leads and reports: /trpmarketingsuite</p>
        </Link>
        <Link href="/tailoredform" className="block rounded-xl border-[3px] border-black p-5 hover:bg-neutral-50">
          <div className="text-2xl font-medium" style={{ color: ACCENT }}>Getting to know you</div>
          <p className="mt-2 text-black/70">The questions and photo upload for Tailored Recruitment Partners. Send her this link: /tailoredform</p>
        </Link>
        </>}
      </div>
      <TrpLinks />
      <footer className="text-center text-xs text-black/50 py-6">© 2026 Very Vanessa Media Group Ltd. All rights reserved.</footer>
    </div>
  );
}
