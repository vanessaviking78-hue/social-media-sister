import { VvHooksBody } from "@/pages/vv-hooks";
import type { Sector } from "@/lib/annual-content/sector";

// The ANNUAL tab for a business that is not an aesthetics clinic. The year of posts is aesthetics, so nothing from it appears here until that sector's own year has been written.
const WORDS: Record<Exclude<Sector, "aesthetics">, { title: string; body: string }> = {
  dental: {
    title: "Your year of dentistry posts is being written",
    body: "The Annual year is written for aesthetics clinics, so I am keeping it off a dental page. The dentistry version, in a dentist's own voice, will appear in this tab when it is ready.",
  },
  academy: {
    title: "Your academy year of posts is being written",
    body: "The Annual year is written for aesthetics clinics. The academy version, for courses, training days and the people who book them, will appear in this tab when it is ready.",
  },
  recruitment: {
    title: "Your recruitment year of posts is being written",
    body: "The Annual year is written for aesthetics clinics. The recruitment version, for employers, candidates and the hiring calendar, will appear in this tab when it is ready.",
  },
  social: {
    title: "The social media year of hooks comes later",
    body: "The hooks for this business are written in a very different voice to the clinic year, so the tab is here and held back until that set is ready.",
  },
};

export function AnnualGate({ sector }: { sector: Exclude<Sector, "aesthetics"> }) {
  if (sector === "social") {
    return (
      <div className="max-w-4xl mx-auto px-6 py-10">
        <div className="text-xs uppercase tracking-widest opacity-50">Annual</div>
        <h2 className="text-2xl font-semibold mt-1 mb-4">The social media year of hooks</h2>
        <VvHooksBody />
      </div>
    );
  }
  const w = WORDS[sector];
  return (
    <div className="max-w-2xl mx-auto px-6 py-16 text-center space-y-3">
      <div className="text-xs uppercase tracking-widest opacity-50">Annual</div>
      <h2 className="text-2xl font-semibold">{w.title}</h2>
      <p className="opacity-70 leading-relaxed">{w.body}</p>
    </div>
  );
}
