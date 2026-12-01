import { useEffect, useState } from "react";
import { Link } from "wouter";

const BASE = import.meta.env.BASE_URL;
const RED = "#e10600";

type Person = { name: string; role: string; answers: { question: string; answer: string }[]; photos: string[]; updatedAt: string };

// cybersuite.com/ltbh_<name> : one page per person, filled from what they sent on /bandmembers (for example /ltbh_jill).
export default function LtbhPerson({ slug }: { slug: string }) {
  const [p, setP] = useState<Person | null>(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    setP(null); setErr("");
    fetch(`${BASE}api/bandmembers/${encodeURIComponent(slug)}`)
      .then(async (r) => { const d = await r.json(); if (!r.ok) throw new Error(d.error || "Nothing here yet"); setP(d as Person); fetch(`${BASE}api/bandmembers/${encodeURIComponent(slug)}/seen`, { method: "POST" }).catch(() => undefined); })
      .catch((e) => setErr(e instanceof Error ? e.message : "Nothing here yet"));
  }, [slug]);
  return (
    <div className="min-h-screen bg-white text-black" style={{ fontFamily: "'League Spartan', sans-serif" }}>
      <div className="max-w-3xl mx-auto px-4 py-10 space-y-6">
        <Link href="/ltbh" className="text-sm font-bold uppercase tracking-widest" style={{ color: RED }}>Let There Be House</Link>
        {err && <p>{err}. They have not sent their answers yet.</p>}
        {p && (
          <>
            <div className="flex items-center gap-4">
              <img src={`${BASE}ltbh-logo.png`} alt="Let There Be House" className="w-16 h-16 rounded-xl object-cover border-2 border-black" />
              <h1 className="text-4xl font-black leading-tight">{p.name}{p.role === "manager" ? <span style={{ color: RED }}> (manager)</span> : null}</h1>
            </div>
            {p.photos.length > 0 && (
              <div className="grid grid-cols-3 gap-3">
                {p.photos.map((u) => <a key={u} href={`${BASE}${u.replace(/^\//, "")}`} target="_blank" rel="noreferrer"><img src={`${BASE}${u.replace(/^\//, "")}`} alt="" className="w-full aspect-square object-cover rounded-xl border-2 border-black" /></a>)}
              </div>
            )}
            {p.answers.filter((a) => a.answer.trim()).map((a) => (
              <div key={a.question} className="space-y-1">
                <div className="font-black" style={{ color: RED }}>{a.question}</div>
                <p className="whitespace-pre-wrap">{a.answer}</p>
              </div>
            ))}
          </>
        )}
      </div>
    </div>
  );
}
