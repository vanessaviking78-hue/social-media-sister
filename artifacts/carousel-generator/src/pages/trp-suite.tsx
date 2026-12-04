import { useEffect, useState } from "react";
import { Link } from "wouter";
import { WORDMARK, loadFonts } from "@/lib/trp-render";
import { useHub } from "@/lib/trp-hub";
import DesignSuite from "./trp-design";
import ContentHub from "./trp-contenthub";
import { TABS } from "./trp-marketing-suite";
import { PAGE, TILE, TILE_LINE } from "./trp-kit";

// cybersuite.com/trpsuite : the front door for Tailored Recruitment Partners (TRC).
// Front page, then Marketing Suite or Content Creation Suite, then Design Suite or Content Hub.
// Very faint turquoise page, black writing, TRC teal and yellow as accents. Boxes are white with a hint of turquoise.
const BRAND = "#59c3bd";
const ACCENT = "#1e6f69";
const HEAD = "'League Spartan', sans-serif";

type View = "front" | "suites" | "create" | "design" | "hub";
const VIEWS: View[] = ["front", "suites", "create", "design", "hub"];


const FOOT = "© 2026 Very Vanessa Media Group Ltd. All rights reserved.";

function readView(): View {
  const h = typeof window !== "undefined" ? window.location.hash.replace("#", "") : "";
  return (VIEWS.find((v) => v === h) ?? "front") as View;
}

export default function TrpSuite() {
  const [view, setView] = useState<View>(readView());
  const [designStart, setDesignStart] = useState("");
  const hub = useHub();

  useEffect(() => {
    void loadFonts();
    const on = () => setView(readView());
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);

  const go = (v: View) => {
    window.location.hash = v === "front" ? "" : v;
    setView(v);
    window.scrollTo({ top: 0 });
  };

  const crumb = (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-black uppercase tracking-widest" style={{ color: ACCENT }}>
      <button onClick={() => go("front")}>Tailored Recruitment Partners</button>
      <span className="text-black/30">/</span>
      <button onClick={() => go("suites")}>Suites</button>
      {(view === "design" || view === "hub") && (<><span className="text-black/30">/</span><button onClick={() => go("create")}>Content Creation Suite</button></>)}
    </div>
  );

  if (view === "front") {
    return (
      <div className="min-h-screen text-black flex flex-col" style={{ fontFamily: "'Poppins', sans-serif", background: PAGE }}>
        <button onClick={() => go("suites")} className="flex-1 flex flex-col items-center justify-center px-6 text-center cursor-pointer" aria-label="Enter">
          <div style={{ width: "min(88vw, 900px)", height: 6, background: BRAND, borderRadius: 3 }} />
          <h1 style={{ fontFamily: WORDMARK, fontWeight: 400, fontSize: "clamp(76px, 19vw, 280px)", lineHeight: 0.95, letterSpacing: "-0.01em", margin: "28px 0 6px" }}>Tailored</h1>
          <div style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 500, letterSpacing: "0.42em", fontSize: "clamp(13px, 2.8vw, 36px)", color: ACCENT, textTransform: "uppercase", paddingLeft: "0.42em" }}>Recruitment Partners</div>
          <div style={{ width: "min(88vw, 900px)", height: 6, background: BRAND, borderRadius: 3, marginTop: 34 }} />
          <span className="mt-10 rounded-full px-10 py-3 font-black text-lg text-black" style={{ background: BRAND, fontFamily: HEAD }}>Enter</span>
        </button>
        <footer className="text-center text-xs text-black/50 py-6">{FOOT}</footer>
      </div>
    );
  }

  if (view === "suites") {
    return (
      <div className="min-h-screen text-black flex flex-col" style={{ fontFamily: "'Poppins', sans-serif", background: PAGE }}>
        <div className="px-5 py-4">{crumb}</div>
        <div className="flex-1 grid md:grid-cols-2">
          <div className="p-8 md:p-14 flex flex-col justify-center border-t-[6px] md:border-r-[6px] border-black" style={{ minHeight: "60vh" }}>
            <h2 style={{ fontFamily: HEAD, fontWeight: 900, fontSize: "clamp(44px, 7vw, 104px)", lineHeight: 0.95 }}>Marketing<br />Suite</h2>
            <div className="mt-8 grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-5 gap-2.5 max-w-2xl">
              {TABS.map((t) => (
                <Link key={t.id} href={`/trpmarketingsuite#${t.id}`} className="aspect-square rounded-2xl p-2.5 flex flex-col justify-between text-black hover:-translate-y-0.5 transition-transform" style={{ background: TILE, border: `1.5px solid ${TILE_LINE}`, boxShadow: "0 6px 14px -10px rgba(30,111,105,.4)" }}>
                  <span className="block h-1 w-5 rounded" style={{ background: BRAND }} />
                  <span className="font-extrabold leading-tight" style={{ fontFamily: HEAD, fontSize: "clamp(11px, 1.15vw, 14px)" }}>{t.label}</span>
                </Link>
              ))}
            </div>
            <Link href="/trpmarketingsuite" className="mt-10 self-start rounded-full border-[3px] border-black px-8 py-3 font-black text-lg hover:bg-black hover:text-white" style={{ fontFamily: HEAD }}>Open Marketing Suite</Link>
          </div>
          <div className="p-8 md:p-14 flex flex-col justify-center border-t-[6px] border-black" style={{ background: BRAND, minHeight: "60vh" }}>
            <h2 style={{ fontFamily: HEAD, fontWeight: 900, fontSize: "clamp(44px, 7vw, 104px)", lineHeight: 0.95 }}>Content<br />Creation<br />Suite</h2>
            <p className="mt-8 text-lg font-medium max-w-md">A year of ready made posts, a design studio for new ones and a calendar that schedules them.</p>
            <button onClick={() => go("create")} className="mt-10 self-start rounded-full border-[3px] border-black bg-white px-8 py-3 font-black text-lg hover:bg-black hover:text-white" style={{ fontFamily: HEAD }}>Open Content Creation Suite</button>
          </div>
        </div>
        <footer className="text-center text-xs text-black/50 py-5">{FOOT}</footer>
      </div>
    );
  }

  if (view === "create") {
    return (
      <div className="min-h-screen text-black flex flex-col" style={{ fontFamily: "'Poppins', sans-serif", background: PAGE }}>
        <div className="px-5 py-4">{crumb}</div>
        <div className="flex-1 grid md:grid-cols-2">
          <button onClick={() => go("design")} className="p-8 md:p-14 flex flex-col justify-center text-left border-t-[6px] md:border-r-[6px] border-black hover:bg-white/60" style={{ minHeight: "60vh" }}>
            <h2 style={{ fontFamily: HEAD, fontWeight: 900, fontSize: "clamp(44px, 7vw, 104px)", lineHeight: 0.95 }}>DESIGN<br />SUITE</h2>
            <p className="mt-8 text-lg font-medium max-w-md">Make a post from scratch or tweak one from the year. Eleven designs, the image bank and the shoot list for the content days.</p>
            <span className="mt-10 self-start rounded-full border-[3px] border-black px-8 py-3 font-black text-lg" style={{ fontFamily: HEAD }}>Open Design Suite</span>
          </button>
          <button onClick={() => go("hub")} className="p-8 md:p-14 flex flex-col justify-center text-left border-t-[6px] border-black" style={{ background: BRAND, minHeight: "60vh" }}>
            <h2 style={{ fontFamily: HEAD, fontWeight: 900, fontSize: "clamp(44px, 7vw, 104px)", lineHeight: 0.95 }}>Content<br />Hub</h2>
            <p className="mt-8 text-lg font-medium max-w-md">The whole year on a calendar, sixteen posts a month, ready made. Press schedule and a post is set for its day.</p>
            <span className="mt-10 self-start rounded-full border-[3px] border-black bg-white px-8 py-3 font-black text-lg" style={{ fontFamily: HEAD }}>Open Content Hub</span>
          </button>
        </div>
        <footer className="text-center text-xs text-black/50 py-5">{FOOT}</footer>
      </div>
    );
  }

  const isDesign = view === "design";
  return (
    <div className="min-h-screen text-black flex flex-col" style={{ fontFamily: "'Poppins', sans-serif", background: PAGE }}>
      <div className="max-w-6xl w-full mx-auto px-4 py-6 space-y-5 flex-1">
        <div className="flex flex-wrap items-center gap-3">
          {crumb}
          <span className="ml-auto text-xs font-bold text-black/50">{hub.ready ? hub.saveMsg : "Loading"}</span>
        </div>
        <h1 style={{ fontFamily: HEAD, fontWeight: 900, fontSize: "clamp(34px, 5vw, 56px)", lineHeight: 1 }}>{isDesign ? "Design Suite" : "Content Hub"}</h1>
        {!hub.ready ? (
          <p className="text-black/70">Loading the year...</p>
        ) : isDesign ? (
          <DesignSuite hub={hub} startId={designStart} />
        ) : (
          <ContentHub hub={hub} onOpenDesign={(id) => { setDesignStart(id); go("design"); }} />
        )}
      </div>
      <footer className="text-center text-xs text-black/50 py-6">{FOOT}</footer>
    </div>
  );
}
