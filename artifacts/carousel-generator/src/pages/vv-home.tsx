import { Link } from "wouter";

const PINK = "#ff1493";

// cybersuite.com/veryvanessa : the home of Very Vanessa (business nine), the Very Vanessa Media Group site and umbrella.
// The space only for now: name and an empty Tools tab ready for the pages and tools that follow.
export default function VeryVanessaHome() {
  return (
    <div className="min-h-screen bg-white text-black flex flex-col" style={{ fontFamily: "'League Spartan', 'Arial Black', sans-serif" }}>
      <div className="max-w-3xl w-full mx-auto px-4 py-10 space-y-8 flex-1">
        <Link href="/choose" className="text-sm font-black uppercase tracking-widest" style={{ color: PINK }}>The Cyber Suite</Link>
        <div>
          <div className="text-sm font-black uppercase tracking-[0.3em]" style={{ color: PINK }}>Business nine</div>
          <h1 className="text-6xl font-black uppercase leading-[0.9] tracking-tight mt-2">Very <span style={{ color: PINK }}>Vanessa</span></h1>
          <p className="mt-3 text-black/70 font-medium">Very Vanessa Media Group. veryvanessamedia.co.uk</p>
        </div>
        <div className="flex gap-2">
          <span className="rounded-full border-2 px-5 py-2 font-black text-white" style={{ background: PINK, borderColor: PINK }}>Tools</span>
        </div>
      </div>
      <footer className="text-center text-xs text-black/50 py-6">© 2026 Very Vanessa Media Group Ltd. All rights reserved.</footer>
    </div>
  );
}
