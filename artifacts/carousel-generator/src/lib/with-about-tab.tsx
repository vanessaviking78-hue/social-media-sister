import { lazy, Suspense, useState, type ComponentType } from "react";
import { TabBoundary } from "@/components/tab-boundary";
import { ForcedClientContext } from "@/lib/forced-client";
import { ClientScheduleLink } from "@/components/client-schedule-link";
import { AnnualGate } from "@/components/annual-gate";
import type { Sector } from "@/lib/annual-content/sector";

// Wraps a client's own page with a second tab, "About me", the two About me templates from the free tools opened on that client.
const About = lazy(() => import("@/pages/client-about"));
const Hooks = lazy(() => import("@/pages/hooks-tab"));
const Fillers = lazy(() => import("@/pages/client-extras").then((m) => ({ default: m.FillersTab })));
const Xmas = lazy(() => import("@/pages/xmas-tab"));
const NewXmas = lazy(() => import("@/pages/newxmas-tab"));
const DecemberNew = lazy(() => import("@/pages/decembernew-tab"));
const XmasFeels = lazy(() => import("@/pages/xmasfeels-tab"));
const StaticQuotes = lazy(() => import("@/pages/staticq-tab"));
const Vouchers = lazy(() => import("@/pages/vouchers-tab"));
const VStories = lazy(() => import("@/pages/vstories-tab"));
const NewCovers = lazy(() => import("@/pages/new-covers"));
const Annual = lazy(() => import("@/pages/annual"));
const NationalDays = lazy(() => import("@/pages/national-days-tab"));
const Info = lazy(() => import("@/pages/client-extras").then((m) => ({ default: m.ClientInfoByPattern })));

export function withAboutTab(Own: ComponentType, pattern: RegExp, ownLabel: string, opts?: { annual?: boolean | Exclude<Sector, "aesthetics">; start?: "own" }): ComponentType {
  return function PageWithAbout() {
    const [tab, setTab] = useState<"own" | "hooks" | "fillers" | "xmas" | "newxmas" | "decembernew" | "xmasfeels" | "staticq" | "vouchers" | "vstories" | "new" | "annual" | "national" | "about">(opts?.start ?? "new");
    const [showOld, setShowOld] = useState(false);
    return (
      <div className="min-h-screen bg-[#161616] text-white">
        <div className="sticky top-0 z-30 bg-[#161616]/95 backdrop-blur border-b border-white/10">
          <div className="max-w-6xl mx-auto px-4 py-2 flex gap-2 overflow-x-auto">
            {([["new", "NEW"], ...(opts?.annual ? ([["annual", "ANNUAL"], ["national", "NATIONAL DAYS"]] as const) : []), ["own", ownLabel], ["hooks", "My first hooks"], ...(showOld ? ([["fillers", "Fillers"], ["decembernew", "DECEMBER-NEW"], ["newxmas", "NEWXMAS"], ["xmasfeels", "XMAS FEELS"], ["staticq", "STATIC - quotes"], ["vouchers", "Vouchers"], ["vstories", "Voucher stories"], ["xmas", "Xmas"]] as const) : []), ["about", "About me"]] as const).map(([id, label]) => (
              <button key={id} onClick={() => setTab(id)} className={`shrink-0 px-3 py-1.5 rounded-full text-sm border ${tab === id ? "bg-white text-black border-white" : "border-white/20 text-white/80 hover:bg-white/10"}`}>{label}</button>
            ))}
            <button onClick={() => setShowOld((v) => !v)} className="shrink-0 px-3 py-1.5 rounded-full text-sm border border-dashed border-white/20 text-white/50 hover:bg-white/10">{showOld ? "Hide old tabs" : "Show old tabs"}</button>
            <ClientScheduleLink pattern={pattern} />
          </div>
        </div>
        <Suspense fallback={null}><Info pattern={pattern} /></Suspense>
        {tab === "own" ? <Own /> : (
          <ForcedClientContext.Provider value={{ pattern }}>
            <Suspense fallback={<div className="p-10 text-center text-white/60">Loading...</div>}><TabBoundary key={tab}>{tab === "hooks" ? <Hooks /> : tab === "fillers" ? <Fillers /> : tab === "xmas" ? <Xmas /> : tab === "newxmas" ? <NewXmas /> : tab === "decembernew" ? <DecemberNew /> : tab === "xmasfeels" ? <XmasFeels /> : tab === "staticq" ? <StaticQuotes /> : tab === "vouchers" ? <Vouchers /> : tab === "vstories" ? <VStories /> : tab === "new" ? <NewCovers /> : tab === "annual" ? (typeof opts?.annual === "string" ? <AnnualGate sector={opts.annual} /> : <Annual />) : tab === "national" ? (typeof opts?.annual === "string" ? <AnnualGate sector={opts.annual} /> : <NationalDays />) : <About />}</TabBoundary></Suspense>
          </ForcedClientContext.Provider>
        )}
      </div>
    );
  };
}
