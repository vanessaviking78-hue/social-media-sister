import { useEffect, useState } from "react";
import { Link } from "wouter";

const BASE = import.meta.env.BASE_URL;
const GREEN = "#1fc22b";

// cybersuite.com/ltbh : the home of Let There Be House. White with black and green, their logo as the thumbnail.
// Two tabs: Tools (the forms) and Members (one page per person, filled as they send their answers on /bandmembers).
const TILES = [
  { href: "/LTBHFORM", name: "Details Form", description: "Questions for the manager: goals, access, rights, photography, money and dates." },
  { href: "/bandmembers", name: "Band Members", description: "The one link to send everyone: a tab for the band, ten members and Jill." },
];

type Person = { slug: string; name: string; role: string; photo: string; updatedAt: string };

export default function LtbhHome() {
  const [tab, setTab] = useState<"tools" | "members">("tools");
  const [people, setPeople] = useState<Person[]>([]);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    fetch(`${BASE}api/bandmembers`)
      .then((r) => r.json())
      .then((d) => setPeople((d as { people?: Person[] }).people ?? []))
      .catch(() => undefined)
      .finally(() => setLoaded(true));
  }, []);
  const tabBtn = (id: "tools" | "members", label: string) => (
    <button type="button" onClick={() => setTab(id)} className="rounded-full border-2 border-black px-5 py-2 font-black" style={tab === id ? { background: GREEN, borderColor: GREEN } : { background: "#fff" }}>{label}</button>
  );
  return (
    <div className="min-h-screen bg-white text-black" style={{ fontFamily: "'League Spartan', sans-serif" }}>
      <div className="max-w-3xl mx-auto px-4 py-10 space-y-8">
        <Link href="/choose" className="text-sm font-bold uppercase tracking-widest" style={{ color: GREEN }}>The Cyber Suite</Link>
        <div className="flex items-center gap-4">
          <img src={`${BASE}ltbh-logo.jpg`} alt="Let There Be House" className="w-24 h-24 rounded-xl object-cover border-2 border-black" />
          <h1 className="text-4xl font-black leading-tight">Let There Be <span style={{ color: GREEN }}>House</span></h1>
        </div>
        <div className="flex gap-2">{tabBtn("tools", "Tools")}{tabBtn("members", `Members${people.length ? ` (${people.length})` : ""}`)}</div>
        {tab === "tools" && (
          <div className="grid sm:grid-cols-2 gap-4">
            {TILES.map((t) => (
              <Link key={t.href} href={t.href} className="block rounded-xl border-[3px] border-black p-5 hover:bg-neutral-50">
                <div className="text-2xl font-black" style={{ color: GREEN }}>{t.name}</div>
                <p className="mt-2 text-black/70">{t.description}</p>
              </Link>
            ))}
          </div>
        )}
        {tab === "members" && (
          <div className="space-y-3">
            {loaded && people.length === 0 && <p className="text-black/70">Nobody has sent their answers yet. Each person gets a page here as soon as they do.</p>}
            <div className="grid sm:grid-cols-2 gap-4">
              {people.map((p) => (
                <Link key={p.slug} href={`/ltbh_${p.slug}`} className="flex items-center gap-4 rounded-xl border-[3px] border-black p-4 hover:bg-neutral-50">
                  {p.photo ? <img src={`${BASE}${p.photo.replace(/^\//, "")}`} alt="" className="w-16 h-16 rounded-full object-cover border-2 border-black" /> : <div className="w-16 h-16 rounded-full border-2 border-black flex items-center justify-center text-xl font-black" style={{ color: GREEN }}>{p.name.slice(0, 1)}</div>}
                  <div>
                    <div className="text-xl font-black">{p.name}{p.role === "manager" ? <span style={{ color: GREEN }}> (manager)</span> : null}</div>
                    <div className="text-sm text-black/60">/ltbh_{p.slug}</div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
