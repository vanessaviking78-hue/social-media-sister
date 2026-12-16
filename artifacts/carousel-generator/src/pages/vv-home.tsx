import { useState } from "react";
import { Link } from "wouter";
import { AnnualGate } from "@/components/annual-gate";

const BASE = import.meta.env.BASE_URL;
const PINK = "#ff1493";

// cybersuite.com/veryvanessa : the home of Very Vanessa (business nine), the Very Vanessa Media Group site and umbrella.
// A full screen photo of Vanessa with VERY VANESSA in white Anton over the top, high end agency look.
// The space only for now: an empty Tools tab sits underneath, ready for the pages and tools that follow.
export default function VeryVanessaHome() {
  const [tab, setTab] = useState<"tools" | "annual">("tools");
  return (
    <div className="min-h-screen bg-white text-black flex flex-col">
      <section className="relative w-full overflow-hidden bg-black" style={{ height: "100vh", minHeight: 560 }}>
        <img
          src={`${BASE}vv-hero.jpg`}
          alt="Vanessa Wormald at her desk, Very Vanessa Media Group"
          className="absolute inset-0 w-full h-full object-cover"
          style={{ objectPosition: "70% 30%" }}
        />
        <div className="absolute inset-0" style={{ background: "linear-gradient(to top, rgba(0,0,0,0.88) 0%, rgba(0,0,0,0.45) 38%, rgba(0,0,0,0) 65%)" }} />
        <div className="absolute top-0 left-0 right-0 flex items-center justify-between px-6 md:px-12 py-6">
          <Link href="/choose" className="text-[11px] font-semibold uppercase text-white/85 hover:text-white" style={{ letterSpacing: "0.32em", fontFamily: "'Poppins', sans-serif" }}>The Cyber Suite</Link>
          <span className="text-[11px] font-semibold uppercase text-white/85" style={{ letterSpacing: "0.32em", fontFamily: "'Poppins', sans-serif" }}>Business nine</span>
        </div>
        <div className="absolute left-0 right-0 bottom-0 px-6 md:px-12 pb-10 md:pb-14">
          <div className="h-[3px] w-20 mb-6" style={{ background: PINK }} />
          <h1
            className="text-white uppercase m-0"
            style={{ fontFamily: "'Anton', 'Impact', sans-serif", fontWeight: 400, fontSize: "clamp(64px, 15vw, 230px)", lineHeight: 0.88, letterSpacing: "0.01em" }}
          >
            Very<br />Vanessa
          </h1>
          <div className="mt-5 text-white/90 uppercase text-xs md:text-sm font-medium" style={{ letterSpacing: "0.5em", fontFamily: "'Poppins', sans-serif" }}>Media Group</div>
        </div>
      </section>

      <section className="max-w-5xl w-full mx-auto px-6 md:px-12 py-14 flex-1" style={{ fontFamily: "'Poppins', sans-serif" }}>
        <div className="flex gap-2">
          <button onClick={() => setTab("tools")} className={`rounded-full px-6 py-2 text-sm font-semibold uppercase border border-black ${tab === "tools" ? "bg-black text-white" : "text-black hover:bg-black hover:text-white transition-colors"}`} style={{ letterSpacing: "0.18em" }}>Tools</button>
          <button onClick={() => setTab("annual")} className={`rounded-full px-6 py-2 text-sm font-semibold uppercase border border-black ${tab === "annual" ? "bg-black text-white" : "text-black hover:bg-black hover:text-white transition-colors"}`} style={{ letterSpacing: "0.18em" }}>Annual</button>
          <Link href="/vvaudits" className="rounded-full px-6 py-2 text-sm font-semibold uppercase border border-black text-black hover:bg-black hover:text-white transition-colors" style={{ letterSpacing: "0.18em" }}>Audits</Link>
        </div>
        {tab === "annual" && <div className="text-black"><AnnualGate sector="social" /></div>}
        <p className="mt-6 text-black/55 text-sm">veryvanessamedia.co.uk</p>
      </section>

      <footer className="text-center text-xs text-black/50 py-6">© 2026 Very Vanessa Media Group Ltd. All rights reserved.</footer>
    </div>
  );
}
