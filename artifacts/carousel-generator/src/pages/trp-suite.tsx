import { useEffect, useState } from "react";
import { Link } from "wouter";
import { WORDMARK, loadFonts } from "@/lib/trp-render";
import { useHub } from "@/lib/trp-hub";
import DesignSuite from "./trp-design";
import ContentHub from "./trp-contenthub";
import ReelMaker from "./trp-reel";
import PostBank from "./trp-postbank";
import { TABS } from "./trp-marketing-suite";
import { PAGE, TILE, TILE_LINE } from "./trp-kit";
import TrpLinks from "@/components/trp-links";

// cybersuite.com/trpsuite : the front door for Tailored Recruitment Partners (TRP).
// Front page, then Marketing Suite or Content Creation Suite, then Design Suite or Content Hub.
// Very faint turquoise page, black writing, TRP teal as the accent. Boxes are white with a hint of turquoise.
const BRAND = "#59c3bd";
const ACCENT = "#1e6f69";
const HEAD = "'Italiana', serif";

type View = "front" | "suites" | "create" | "design" | "hub" | "reel" | "bank";
const VIEWS: View[] = ["front", "suites", "create", "design", "hub", "reel", "bank"];


const TILE_CSS = `
.trp-tile{min-width:0;overflow:hidden;min-height:112px;aspect-ratio:1/1}
.trp-tile-label{flex:1;display:flex;align-items:center;min-width:0;font-family:'Poppins',sans-serif;font-weight:700;text-transform:uppercase;line-height:1.12;letter-spacing:0;font-size:14px;overflow-wrap:anywhere;hyphens:auto;word-break:normal}
@media (min-width:640px){.trp-tile-label{font-size:15px}}
@media (min-width:1024px){.trp-tile-label{font-size:13.5px}}
`;
const FOOT = "© 2026 Very Vanessa Media Group Ltd. All rights reserved.";

function readView(): View {
  const h = typeof window !== "undefined" ? window.location.hash.replace("#", "") : "";
  return (VIEWS.find((v) => v === h) ?? "front") as View;
}

function TrpSuiteInner() {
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
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium uppercase tracking-widest" style={{ color: ACCENT }}>
      <button onClick={() => go("front")}>Tailored Recruitment Partners</button>
      <span className="text-black/30">/</span>
      <button onClick={() => go("suites")}>Suites</button>
      {(view === "design" || view === "hub" || view === "reel" || view === "bank") && (<><span className="text-black/30">/</span><button onClick={() => go("create")}>Content Creation Suite</button></>)}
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
          <span className="mt-10 rounded-full px-10 py-3 font-medium text-lg text-black" style={{ background: BRAND, fontFamily: HEAD }}>Enter</span>
        </button>
        <TrpLinks />
        <footer className="text-center text-xs text-black/50 py-6">{FOOT}</footer>
      </div>
    );
  }

  if (view === "suites") {
    return (
      <div className="min-h-screen text-black flex flex-col" style={{ fontFamily: "'Poppins', sans-serif", background: PAGE }}>
        <style>{TILE_CSS}</style>
        <div className="px-5 py-4">{crumb}</div>
        <div className="flex-1 grid md:grid-cols-2">
          <div className="p-8 md:p-14 flex flex-col justify-center border-t-[6px] md:border-r-[6px] border-black" style={{ minHeight: "60vh" }}>
            <h2 style={{ fontFamily: HEAD, fontWeight: 400, fontSize: "clamp(44px, 7vw, 104px)", lineHeight: 0.95 }}>Marketing<br />Suite</h2>
            <div className="mt-8 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 max-w-2xl">
              {TABS.map((t) => (
                <Link key={t.id} href={`/trpmarketingsuite#${t.id}`} className="trp-tile rounded-2xl p-3 flex flex-col justify-between text-black hover:-translate-y-0.5 transition-transform" style={{ background: TILE, border: `1.5px solid ${TILE_LINE}`, boxShadow: "0 6px 14px -10px rgba(30,111,105,.4)" }}>
                  <span className="block h-1 w-5 rounded" style={{ background: BRAND }} />
                  <span className="trp-tile-label">{t.label}</span>
                </Link>
              ))}
            </div>
            <Link href="/trpmarketingsuite" className="mt-10 self-start rounded-full border-[3px] border-black px-8 py-3 font-medium text-lg hover:bg-black hover:text-white" style={{ fontFamily: HEAD }}>Open Marketing Suite</Link>
          </div>
          <div className="p-8 md:p-14 flex flex-col justify-center border-t-[6px] border-black" style={{ background: BRAND, minHeight: "60vh" }}>
            <h2 style={{ fontFamily: HEAD, fontWeight: 400, fontSize: "clamp(44px, 7vw, 104px)", lineHeight: 0.95 }}>Content<br />Creation<br />Suite</h2>
            <p className="mt-8 text-lg font-medium max-w-md">A year of ready made posts, a design studio for new ones and a calendar that schedules them.</p>
            <button onClick={() => go("create")} className="mt-10 self-start rounded-full border-[3px] border-black bg-white px-8 py-3 font-medium text-lg hover:bg-black hover:text-white" style={{ fontFamily: HEAD }}>Open Content Creation Suite</button>
          </div>
        </div>
        <TrpLinks />
        <footer className="text-center text-xs text-black/50 py-5">{FOOT}</footer>
      </div>
    );
  }

  if (view === "create") {
    const quad: { v: View; h: string; p: string; bg: string; btn: string }[] = [
      { v: "design", h: "DESIGN<br/>SUITE", p: "Posts from scratch and the approved photo bank in four sections, plus the shoot list.", bg: "transparent", btn: "Open Design Suite" },
      { v: "hub", h: "Content<br/>Hub", p: "The year by month: pick layouts and photos, write every caption, press Schedule.", bg: BRAND, btn: "Open Content Hub" },
      { v: "reel", h: "Reel<br/>Maker", p: "A silent 1080 x 1920 reel where the text box rises slowly up the picture.", bg: "#ffffff", btn: "Open Reel Maker" },
      { v: "bank", h: "Post<br/>Bank", p: "A waiting room for finished posts. Tick them and place them on Mon, Wed, Fri and Sun.", bg: "#e9f7f6", btn: "Open Post Bank" },
    ];
    return (
      <div className="min-h-screen text-black flex flex-col" style={{ fontFamily: "'Poppins', sans-serif", background: PAGE }}>
        <div className="px-5 py-4">{crumb}</div>
        <div className="flex-1 grid md:grid-cols-2 border-t border-black/10">
          {quad.map((q) => (
            <button key={q.v} onClick={() => go(q.v)} className="p-8 md:p-12 flex flex-col justify-center text-left border-b border-r border-black/10 hover:brightness-95" style={{ background: q.bg, minHeight: "38vh" }}>
              <h2 style={{ fontFamily: HEAD, fontWeight: 400, fontSize: "clamp(40px, 6vw, 84px)", lineHeight: 0.98 }} dangerouslySetInnerHTML={{ __html: q.h }} />
              <p className="mt-5 text-base max-w-md text-black/80">{q.p}</p>
              <span className="mt-7 self-start rounded-full border border-black px-7 py-2.5 text-sm tracking-widest uppercase">{q.btn}</span>
            </button>
          ))}
        </div>
        <TrpLinks />
        <footer className="text-center text-xs text-black/50 py-5">{FOOT}</footer>
      </div>
    );
  }

  const isDesign = view === "design";
  const title = view === "design" ? "Design Suite" : view === "hub" ? "Content Hub" : view === "reel" ? "Reel Maker" : "Post Bank";
  return (
    <div className="min-h-screen text-black flex flex-col" style={{ fontFamily: "'Poppins', sans-serif", background: PAGE }}>
      <div className="max-w-6xl w-full mx-auto px-4 py-6 space-y-5 flex-1">
        <div className="flex flex-wrap items-center gap-3">
          {crumb}
          <span className="ml-auto text-xs font-bold text-black/50">{hub.ready ? hub.saveMsg : "Loading"}</span>
        </div>
        <h1 style={{ fontFamily: HEAD, fontWeight: 400, fontSize: "clamp(34px, 5vw, 56px)", lineHeight: 1 }}>{title}</h1>
        {!hub.ready ? (
          <p className="text-black/70">Loading the year...</p>
        ) : isDesign ? (
          <DesignSuite hub={hub} startId={designStart} />
        ) : view === "reel" ? (
          <ReelMaker bank={hub.bank} />
        ) : view === "bank" ? (
          <PostBank />
        ) : (
          <ContentHub hub={hub} onOpenDesign={(id) => { setDesignStart(id); go("design"); }} />
        )}
      </div>
      <TrpLinks />
        <footer className="text-center text-xs text-black/50 py-6">{FOOT}</footer>
    </div>
  );
}

const PASS_HASH = "3b3eed71cfa3a4cbd4d08f81d6fa977ff5abeaf97ca7ae8ba3fa68280e496e4f";
const PASS_KEY = "trp-suite-unlocked";
async function sha256(t: string) {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t));
  return Array.from(new Uint8Array(b)).map((x) => x.toString(16).padStart(2, "0")).join("");
}

export default function TrpSuite() {
  const [ok, setOk] = useState(() => { try { return localStorage.getItem(PASS_KEY) === PASS_HASH; } catch { return false; } });
  const [pw, setPw] = useState("");
  const [bad, setBad] = useState(false);
  useEffect(() => { void loadFonts(); }, []);
  if (ok) return <TrpSuiteInner />;
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if ((await sha256(pw.trim())) === PASS_HASH) {
      try { localStorage.setItem(PASS_KEY, PASS_HASH); } catch { /* ignore */ }
      setOk(true);
    } else { setBad(true); }
  };
  return (
    <div style={{ minHeight: "100vh", background: PAGE, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: 24, fontFamily: "'Poppins', sans-serif" }}>
      <div style={{ width: "min(88vw,560px)", height: 6, background: BRAND, borderRadius: 3 }} />
      <h1 style={{ fontFamily: HEAD, fontWeight: 400, fontSize: "clamp(64px,16vw,150px)", lineHeight: 0.95, margin: "22px 0 4px", color: "#000" }}>Tailored</h1>
      <div style={{ letterSpacing: "0.42em", paddingLeft: "0.42em", fontWeight: 500, textTransform: "uppercase", color: ACCENT, fontSize: "clamp(12px,2.4vw,22px)", marginBottom: 22 }}>Recruitment Partners</div>
      <form onSubmit={submit} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
        <label htmlFor="trp-pw" style={{ fontSize: 13, letterSpacing: "0.2em", textTransform: "uppercase", color: ACCENT }}>Password</label>
        <input id="trp-pw" type="password" value={pw} autoFocus autoComplete="current-password" onChange={(e) => { setPw(e.target.value); setBad(false); }}
          style={{ width: 260, padding: "12px 16px", border: "2px solid #000", background: "#fff", fontSize: 24, letterSpacing: "0.15em", textAlign: "center", color: "#12b347", caretColor: "#12b347", fontWeight: 700 }} />
        {bad && <div role="alert" style={{ color: "#a33", fontSize: 14 }}>That password is not right. Try again.</div>}
        <button type="submit" style={{ background: BRAND, border: "2px solid #000", borderRadius: 999, padding: "10px 34px", fontFamily: HEAD, fontSize: 18, cursor: "pointer" }}>Enter</button>
      </form>
      <div style={{ marginTop: 40, fontSize: 12, color: "#555" }}>{FOOT}</div>
    </div>
  );
}
