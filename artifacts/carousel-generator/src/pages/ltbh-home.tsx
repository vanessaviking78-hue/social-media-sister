import { Link } from "wouter";

const BASE = import.meta.env.BASE_URL;
const GREEN = "#1fc22b";

// cybersuite.com/ltbh : the home of Let There Be House. White with black and green, their logo as the thumbnail.
const TILES = [
  { href: "/LTBHFORM", name: "Details Form", description: "Questions for the manager: goals, access, rights, photography, money and dates." },
  { href: "/bandmembers", name: "Band Members", description: "A tab for the band and one for each member to tell me about themselves." },
];

export default function LtbhHome() {
  return (
    <div className="min-h-screen bg-white text-black" style={{ fontFamily: "'League Spartan', sans-serif" }}>
      <div className="max-w-3xl mx-auto px-4 py-10 space-y-8">
        <Link href="/choose" className="text-sm font-bold uppercase tracking-widest" style={{ color: GREEN }}>The Cyber Suite</Link>
        <div className="flex items-center gap-4">
          <img src={`${BASE}ltbh-logo.jpg`} alt="Let There Be House" className="w-24 h-24 rounded-xl object-cover border-2 border-black" />
          <h1 className="text-4xl font-black leading-tight">Let There Be <span style={{ color: GREEN }}>House</span></h1>
        </div>
        <div className="grid sm:grid-cols-2 gap-4">
          {TILES.map((t) => (
            <Link key={t.href} href={t.href} className="block rounded-xl border-[3px] border-black p-5 hover:bg-neutral-50">
              <div className="text-2xl font-black" style={{ color: GREEN }}>{t.name}</div>
              <p className="mt-2 text-black/70">{t.description}</p>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
