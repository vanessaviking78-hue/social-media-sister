import { useEffect, useState } from "react";
import { Link } from "wouter";

const BASE = import.meta.env.BASE_URL;
const RED = "#e10600";

// cybersuite.com/ltbh : the home of Let There Be House. White with black and red, their logo as the thumbnail.
// Two tabs: Tools (the forms) and Members (one page per person, filled as they send their answers on /bandmembers).
const TILES = [
  { href: "/LTBHFORM", name: "Details Form", description: "Questions for the manager: goals, access, rights, photography, money and dates." },
  { href: "/bandmembers", name: "Band Members", description: "The one link to send everyone: a tab for the band, ten members and Jill." },
];

type Person = { slug: string; name: string; role: string; photo: string; updatedAt: string; unseen?: boolean };
type Reply = { id: number; answers: { section: string; question: string; answer: string }[]; createdAt: string; unseen: boolean };

const Badge = ({ n }: { n: number }) => n > 0 ? <span className="ml-2 inline-flex items-center justify-center min-w-[1.4rem] h-[1.4rem] px-1 rounded-full text-xs font-black text-white align-middle" style={{ background: "#c40000", border: "2px solid #fff", boxShadow: "0 0 0 1px #000" }}>{n}</span> : null;

export default function LtbhHome() {
  const [tab, setTab] = useState<"tools" | "members" | "replies">("tools");
  const [replies, setReplies] = useState<Reply[]>([]);
  const [formUnseen, setFormUnseen] = useState(0);
  const [people, setPeople] = useState<Person[]>([]);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    fetch(`${BASE}api/bandmembers`)
      .then((r) => r.json())
      .then((d) => setPeople((d as { people?: Person[] }).people ?? []))
      .catch(() => undefined)
      .finally(() => setLoaded(true));
    fetch(`${BASE}api/ltbhform/responses`)
      .then((r) => r.json())
      .then((d) => { const list = (d as { responses?: Reply[] }).responses ?? []; setReplies(list); setFormUnseen(list.filter((x) => x.unseen).length); })
      .catch(() => undefined);
  }, []);
  const openReplies = () => {
    setTab("replies");
    if (formUnseen > 0) fetch(`${BASE}api/ltbhform/seen`, { method: "POST" }).then(() => setFormUnseen(0)).catch(() => undefined);
  };
  const membersUnseen = people.filter((p) => p.unseen).length;
  const tabBtn = (id: "tools" | "members" | "replies", label: string, n = 0) => (
    <button type="button" onClick={() => (id === "replies" ? openReplies() : setTab(id))} className="rounded-full border-2 border-black px-5 py-2 font-black" style={tab === id ? { background: RED, borderColor: RED, color: "#fff" } : { background: "#fff" }}>{label}<Badge n={n} /></button>
  );
  return (
    <div className="min-h-screen bg-white text-black" style={{ fontFamily: "'League Spartan', sans-serif" }}>
      <div className="max-w-3xl mx-auto px-4 py-10 space-y-8">
        <Link href="/choose" className="text-sm font-bold uppercase tracking-widest" style={{ color: RED }}>The Cyber Suite</Link>
        <div className="flex items-center gap-4">
          <img src={`${BASE}ltbh-logo.png`} alt="Let There Be House" className="w-24 h-24 rounded-xl object-cover border-2 border-black" />
          <h1 className="text-4xl font-black leading-tight">Let There Be <span style={{ color: RED }}>House</span></h1>
        </div>
        <div className="flex gap-2">{tabBtn("tools", "Tools")}{tabBtn("members", `Members${people.length ? ` (${people.length})` : ""}`, membersUnseen)}{tabBtn("replies", "Form replies", formUnseen)}</div>
        {tab === "tools" && (
          <div className="grid sm:grid-cols-2 gap-4">
            {TILES.map((t) => (
              <Link key={t.href} href={t.href} className="block rounded-xl border-[3px] border-black p-5 hover:bg-neutral-50">
                <div className="text-2xl font-black" style={{ color: RED }}>{t.name}</div>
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
                  {p.photo ? <img src={`${BASE}${p.photo.replace(/^\//, "")}`} alt="" className="w-16 h-16 rounded-full object-cover border-2 border-black" /> : <div className="w-16 h-16 rounded-full border-2 border-black flex items-center justify-center text-xl font-black" style={{ color: RED }}>{p.name.slice(0, 1)}</div>}
                  <div>
                    <div className="text-xl font-black">{p.name}{p.role === "manager" ? <span style={{ color: RED }}> (manager)</span> : null}{p.unseen ? <span className="ml-2 text-xs rounded-full px-2 py-0.5 align-middle text-white" style={{ background: "#c40000" }}>NEW</span> : null}</div>
                    <div className="text-sm text-black/60">/ltbh_{p.slug}</div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
        {tab === "replies" && (
          <div className="space-y-6">
            {replies.length === 0 && <p className="text-black/70">No replies to the details form yet.</p>}
            {replies.map((r) => (
              <div key={r.id} className="rounded-xl border-[3px] border-black p-5 space-y-3">
                <div className="text-sm font-bold uppercase tracking-widest" style={{ color: RED }}>{new Date(r.createdAt).toLocaleString("en-GB")}</div>
                {r.answers.filter((a) => a.answer.trim()).map((a, i) => (
                  <div key={i}><div className="font-black">{a.question}</div><p className="whitespace-pre-wrap text-black/80">{a.answer}</p></div>
                ))}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
