import { useEffect, useState } from "react";
import { Link } from "wouter";
import Annual from "@/pages/annual";
import { ForcedClientContext } from "@/lib/forced-client";
import { usePresets } from "@/lib/use-presets";

const BASE = import.meta.env.BASE_URL;
const PINK = "#ff1493";

// cybersuite.com/veryvanessa : the home of Very Vanessa (business nine), the Very Vanessa Media Group site and umbrella.
// A full screen photo of Vanessa with VERY VANESSA in white Anton over the top, high end agency look.
// The space only for now: an empty Tools tab sits underneath, ready for the pages and tools that follow.
export default function VeryVanessaHome() {
  useEffect(() => {
    document.documentElement.classList.add("cs-hub");
    return () => document.documentElement.classList.remove("cs-hub");
  }, []);
  const [tab, setTab] = useState<"tools" | "annual">("tools");
  // The Very Vanessa Media Group client page and scheduler come from the preset of that name (same as Hammered's home).
  const { presets, loading } = usePresets();
  const preset = presets.find((p) => /very\s*vanessa/i.test(p.name));
  const tileClass = "block rounded-lg border border-black p-6 text-black hover:bg-black hover:text-white transition-colors";
  return (
    <div className="min-h-screen bg-white text-black flex flex-col">
      <section className="relative w-full overflow-hidden" style={{ height: "100vh", minHeight: 560, background: "#e1e1e1" }}>
        <img
          src={`${BASE}vv-hero-drums.jpg`}
          alt="Vanessa Wormald sitting on a bass drum checking her phone, Very Vanessa Media Group"
          className="absolute right-0 top-0 w-full md:w-[58%] h-[72%] md:h-full object-contain"
          style={{
            objectPosition: "center bottom",
            WebkitMaskImage: "linear-gradient(to right, transparent 0%, #000 12%), linear-gradient(to bottom, transparent 0%, #000 10%)",
            WebkitMaskComposite: "source-in",
            maskImage: "linear-gradient(to right, transparent 0%, #000 12%), linear-gradient(to bottom, transparent 0%, #000 10%)",
            maskComposite: "intersect",
          }}
        />
        <div className="absolute top-0 left-0 right-0 flex items-center justify-between px-6 md:px-12 py-6">
          <Link href="/choose" className="text-[11px] font-semibold uppercase text-black/70 hover:text-black" style={{ letterSpacing: "0.32em", fontFamily: "'Poppins', sans-serif" }}>The Cyber Suite</Link>
          <span className="text-[11px] font-semibold uppercase text-black/70" style={{ letterSpacing: "0.32em", fontFamily: "'Poppins', sans-serif" }}>Business nine</span>
        </div>
        <div className="absolute left-0 bottom-0 px-6 md:px-12 pb-10 md:pb-14">
          <Link href="/vvhub" className="inline-block mb-10 rounded-full px-10 py-4 text-sm md:text-base font-semibold uppercase text-white hover:bg-black transition-colors" style={{ background: PINK, letterSpacing: "0.25em", fontFamily: "'Poppins', sans-serif" }}>Enter the menu</Link>
          <div className="h-[3px] w-20 mb-6" style={{ background: PINK }} />
          <h1
            className="text-black uppercase m-0"
            style={{ fontFamily: "'Anton', 'Impact', sans-serif", fontWeight: 400, fontSize: "clamp(64px, 15vw, 230px)", lineHeight: 0.88, letterSpacing: "0.01em" }}
          >
            Very<br />Vanessa
          </h1>
          <div className="mt-5 text-black/80 uppercase text-xs md:text-sm font-medium" style={{ letterSpacing: "0.5em", fontFamily: "'Poppins', sans-serif" }}>Media Group</div>
        </div>
      </section>

      <section className="max-w-5xl w-full mx-auto px-6 md:px-12 py-14 flex-1" style={{ fontFamily: "'Poppins', sans-serif" }}>
        <div className="flex flex-wrap gap-2">
          <Link href="/vvhub" className="rounded-full px-6 py-2 text-sm font-semibold uppercase border border-[#ff1493] bg-[#ff1493] text-white hover:bg-black hover:border-black transition-colors" style={{ letterSpacing: "0.18em" }}>Menu</Link>
          <button onClick={() => setTab("tools")} className={`rounded-full px-6 py-2 text-sm font-semibold uppercase border border-black ${tab === "tools" ? "bg-black text-white" : "text-black hover:bg-black hover:text-white transition-colors"}`} style={{ letterSpacing: "0.18em" }}>Tools</button>
          <button onClick={() => setTab("annual")} className={`rounded-full px-6 py-2 text-sm font-semibold uppercase border border-black ${tab === "annual" ? "bg-black text-white" : "text-black hover:bg-black hover:text-white transition-colors"}`} style={{ letterSpacing: "0.18em" }}>Annual</button>
          <Link href="/vvaudits" className="rounded-full px-6 py-2 text-sm font-semibold uppercase border border-black text-black hover:bg-black hover:text-white transition-colors" style={{ letterSpacing: "0.18em" }}>Audits</Link>
        </div>
        {tab === "annual" && (
          <div className="vv-annual text-black mt-6" style={{ fontFamily: "'Poppins', sans-serif" }}>
            <style>{`.vv-annual, .vv-annual * { color: #000 !important; -webkit-text-fill-color: #000 !important; text-shadow: none !important; } .vv-annual input::placeholder { color: #000 !important; opacity: .45; }`}</style>
            <ForcedClientContext.Provider value={{ pattern: /very\s*vanessa/i }}>
              <Annual />
            </ForcedClientContext.Provider>
          </div>
        )}
        {tab === "tools" && (
          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            {preset ? (
              <Link href={`/client/${preset.id}`} className={tileClass}>
                <div className="text-xl font-semibold uppercase" style={{ fontFamily: "'Anton', 'Impact', sans-serif", fontWeight: 400, letterSpacing: "0.04em" }}>Posts and tools</div>
                <p className="mt-2 text-sm opacity-70">The Very Vanessa Media Group client page: build posts, tick the ones you want, schedule them or add them to the Client Bank.</p>
              </Link>
            ) : (
              <div className="rounded-lg border border-dashed border-black/40 p-6 text-sm text-black/60">{loading ? "Loading Very Vanessa..." : "I cannot find a preset called Very Vanessa"}</div>
            )}
            {preset && (
              <a href={`/scheduler?client=${encodeURIComponent(preset.name)}`} className={tileClass}>
                <div className="text-xl font-semibold uppercase" style={{ fontFamily: "'Anton', 'Impact', sans-serif", fontWeight: 400, letterSpacing: "0.04em" }}>Scheduler</div>
                <p className="mt-2 text-sm opacity-70">The Client Bank and the calendar for Very Vanessa only.</p>
              </a>
            )}
            <Link href="/vvhooks" className={tileClass}>
              <div className="text-xl font-semibold uppercase" style={{ fontFamily: "'Anton', 'Impact', sans-serif", fontWeight: 400, letterSpacing: "0.04em" }}>Hook bank</div>
              <p className="mt-2 text-sm opacity-70">126 hooks in my own voice for VVMG: the jobs, why I am good at this, feral, savage and likeable. Tap to copy.</p>
            </Link>
            <Link href="/vvaudits" className={tileClass}>
              <div className="text-xl font-semibold uppercase" style={{ fontFamily: "'Anton', 'Impact', sans-serif", fontWeight: 400, letterSpacing: "0.04em" }}>Audits</div>
              <p className="mt-2 text-sm opacity-70">The free audit requests and the VVMG branded audit tool.</p>
            </Link>
          </div>
        )}
        <p className="mt-6 text-black/55 text-sm">veryvanessamedia.co.uk</p>
      </section>

      <footer className="text-center text-xs text-black/50 py-6">© 2026 Very Vanessa Media Group Ltd. All rights reserved.</footer>
    </div>
  );
}
