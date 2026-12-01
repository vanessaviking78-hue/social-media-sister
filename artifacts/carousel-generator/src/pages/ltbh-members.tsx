import { useEffect, useState } from "react";
import { Camera, Check, Loader2 } from "lucide-react";
import { toast } from "sonner";

const BASE = import.meta.env.BASE_URL;
const GREEN = "#1fc22b";
const KEY = "ltbh-members-v2";

const BAND_QS = [
  "How did the band start, and what is the story behind the name?",
  "How would you describe your sound to someone who has never heard you?",
  "What three words should every post make people feel?",
  "What is the best gig you have ever played, and why?",
  "What are the running jokes, nicknames and in-house sayings the fans love?",
  "What do you call your fans?",
  "Which bands, DJs or venues do you admire and want to be seen alongside?",
  "Which social handles and hashtags do you already use?",
  "What are your brand colours, fonts or any style rules?",
  "Which gigs, residencies and dates are coming up that I should plan content around?",
  "Where do people book you or buy tickets, and what do you want them to do after seeing a post?",
  "What should I never post about, joke about or show?",
];

const MEMBER_SECTIONS: [string, string[]][] = [
  ["About you", [
    "How old are you, if you are happy for us to share it?",
    "What year would we find you in your clubbing prime?",
  ]],
  ["How you got into music", [
    "What is your earliest music memory? Where were you and who was there?",
    "What was the first tune that made you fall for house music?",
    "What was the first gig or club night you went to? What do you still remember about it?",
    "Who first got you playing or singing, and what did they teach you?",
    "What is the story behind how you joined Let There Be House!?",
  ]],
  ["Behind the scenes with the band", [
    "Which song in the set do you most look forward to playing live, and why?",
    "What is the funniest thing that has happened to you on stage?",
    "Who in the band would you trust to DJ your birthday, and what would they open with?",
    "What do you always take to a gig that has absolutely nothing to do with music?",
    "What would the rest of the band say is your most predictable habit?",
    "What would people who have only seen you on stage be surprised to learn about you?",
  ]],
  ["The old-school house questions", [
    "If you could go back to one club, one year and one night, where are we going?",
    "What is the one house tune you would play to someone who says they do not like house?",
    "Which record from your collection would you never lend to anyone?",
    "What did you wear clubbing in the 90s that you would need paying to wear now? Bonus points for photographic evidence.",
    "Which dancefloor rule would you bring back from the 90s?",
    "What is your most controversial music opinion? The one you would happily argue the toss over.",
    "You have got three tunes to get an empty dancefloor moving. What are you playing, in order?",
    "What tune would get you on the dancefloor even if you had already put your coat on?",
  ]],
];
const MEMBER_QS = MEMBER_SECTIONS.flatMap(([, q]) => q);

const JILL_SECTIONS: [string, string[]][] = [
  ["Five questions for the manager", [
    "How did you end up managing Let There Be House!, and what made you want to get involved?",
    "What is the one thing you do behind the scenes on gig night that the crowd would never guess?",
    "What is the funniest thing you have had to sort out for the band five minutes before they went on?",
    "If you could manage the band for one night at any club in the 90s, where would you book them and what tune would they open with?",
    "What is the moment with this band that has made you proudest so far?",
  ]],
];
const JILL_QS = JILL_SECTIONS.flatMap(([, q]) => q);

const MEMBERS = 10;
// Tab 0 is the shared band tab, 1 to 10 are the members, 11 is Jill the manager.
const MANAGER = MEMBERS + 1;
type Tab = { name: string; answers: Record<string, string>; photos: string[] };
const blank = (): Tab[] => Array.from({ length: MEMBERS + 2 }, (_, i) => ({ name: i === MANAGER ? "Jill" : "", answers: {}, photos: [] }));

// LET THERE BE HOUSE BAND MEMBERS at /bandmembers. One link for everyone: a tab for the band, ten for the members and one for Jill.
// Each tab is saved under that person's own name and gets its own page at /ltbh_<name>.
export default function LtbhMembers() {
  const [tabs, setTabs] = useState<Tab[]>(blank);
  const [tab, setTab] = useState(0);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [sent, setSent] = useState<Record<number, boolean>>({});

  useEffect(() => {
    document.title = "Let There Be House Band Members";
    try {
      const s = JSON.parse(localStorage.getItem(KEY) || "null") as Tab[] | null;
      if (Array.isArray(s) && s.length === MEMBERS + 2) setTabs(s);
    } catch { /* start empty */ }
  }, []);

  const update = (fn: (t: Tab[]) => Tab[]) => {
    setTabs((t) => {
      const n = fn(t);
      try { localStorage.setItem(KEY, JSON.stringify(n)); } catch { /* ignore */ }
      return n;
    });
  };
  const patch = (p: Partial<Tab>) => update((t) => t.map((x, i) => (i === tab ? { ...x, ...p } : x)));

  const qs = tab === 0 ? BAND_QS : tab === MANAGER ? JILL_QS : MEMBER_QS;
  const cur = tabs[tab];
  const setAnswer = (q: string, v: string) => patch({ answers: { ...cur.answers, [q]: v } });

  const addPhoto = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("image", file);
      const r = await fetch(`${BASE}api/bandmembers/photo`, { method: "POST", body: fd });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error((d as { error?: string }).error || "Could not upload");
      patch({ photos: [...cur.photos, (d as { url: string }).url].slice(0, 3) });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not upload, please try again");
    } finally {
      setUploading(false);
    }
  };

  const send = async () => {
    setSaving(true);
    try {
      const kind = tab === 0 ? "band" : tab === MANAGER ? "manager" : "member";
      const answers = qs.map((question) => ({ question, answer: cur.answers[question] || "" }));
      const r = await fetch(`${BASE}api/bandmembers`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind, name: cur.name, answers, photos: cur.photos }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error((d as { error?: string }).error || "Could not save");
      setSent((x) => ({ ...x, [tab]: true }));
      toast.success("Saved, thank you");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not save, please try again");
    } finally {
      setSaving(false);
    }
  };

  const label = (i: number) => (i === 0 ? "The band" : i === MANAGER ? `${tabs[i].name.trim() || "Jill"} (manager)` : tabs[i].name.trim() || `Member ${i}`);

  return (
    <div className="min-h-screen bg-white text-black" style={{ fontFamily: "'League Spartan', sans-serif" }}>
      <div className="max-w-3xl mx-auto px-4 py-8 pb-32 space-y-6">
        <div className="flex items-center gap-4">
          <img src={`${BASE}ltbh-logo.jpg`} alt="Let There Be House" className="w-28 h-28 sm:w-32 sm:h-32 rounded-xl object-cover border-2 border-black" />
          <h1 className="text-3xl sm:text-4xl font-black leading-tight">Let There Be House <span style={{ color: GREEN }}>Band Members</span></h1>
        </div>
        <p className="text-black/70">Tap a free tab, tell me your name, then tell me about yourself. Add three photos at the bottom and press send. Your answers are saved under your own name.</p>
        <div className="flex flex-wrap gap-2">
          {tabs.map((_, i) => (
            <button key={i} type="button" onClick={() => setTab(i)} className="rounded-full border-2 border-black px-4 py-2 font-bold flex items-center gap-1" style={tab === i ? { background: GREEN, borderColor: GREEN, color: "#000" } : { background: "#fff" }}>
              {sent[i] && <Check className="w-4 h-4" />}{label(i)}
            </button>
          ))}
        </div>
        {tab > 0 && (
          <div className="space-y-2">
            <label htmlFor={`name${tab}`} className="block font-bold">What is your name?</label>
            <input id={`name${tab}`} value={cur.name} onChange={(e) => patch({ name: e.target.value })} placeholder="First name and surname" className="w-full rounded-lg border-2 border-black p-3 text-lg font-bold" />
          </div>
        )}
        {(tab === 0 ? [["", BAND_QS] as [string, string[]]] : tab === MANAGER ? JILL_SECTIONS : MEMBER_SECTIONS).map(([title, list], si, all) => {
          const offset = all.slice(0, si).reduce((n, [, l]) => n + l.length, 0);
          return (
            <section key={tab + "-" + si} className="space-y-5">
              {title && <h2 className="text-lg font-black uppercase tracking-widest pb-1 border-b-[3px] border-black" style={{ color: GREEN }}>{title}</h2>}
              {list.map((q, i) => (
                <div key={q} className="space-y-2">
                  <label htmlFor={`m${tab}-${offset + i}`} className="block font-bold">{tab > 0 ? `${offset + i + 1}. ` : ""}{q}</label>
                  <textarea id={`m${tab}-${offset + i}`} value={cur.answers[q] || ""} onChange={(e) => setAnswer(q, e.target.value)} className="w-full min-h-[150px] rounded-lg border-2 border-black bg-neutral-100 p-3 focus:outline-none focus:bg-white" style={{ resize: "vertical" }} onFocus={(e) => (e.currentTarget.style.borderColor = GREEN)} onBlur={(e) => (e.currentTarget.style.borderColor = "#000")} />
                </div>
              ))}
            </section>
          );
        })}
        {tab > 0 && (
          <div className="space-y-3">
            <div className="font-bold">Add 3 photos of yourself here, on stage or off.</div>
            <div className="grid grid-cols-3 gap-3">
              {[0, 1, 2].map((i) => (
                <label key={i} className="aspect-square rounded-xl border-2 border-dashed border-black flex items-center justify-center overflow-hidden cursor-pointer bg-neutral-100">
                  {cur.photos[i] ? <img src={`${BASE}${cur.photos[i].replace(/^\//, "")}`} alt={`Photo ${i + 1}`} className="w-full h-full object-cover" /> : <Camera className="w-8 h-8" style={{ color: GREEN }} />}
                  <input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" disabled={uploading || i > cur.photos.length} onChange={(e) => { void addPhoto(e.target.files?.[0]); e.target.value = ""; }} />
                </label>
              ))}
            </div>
            {cur.photos.length > 0 && <button type="button" className="text-sm underline" onClick={() => patch({ photos: cur.photos.slice(0, -1) })}>Remove the last photo</button>}
            {uploading && <div className="text-sm flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> Uploading</div>}
          </div>
        )}
      </div>
      <div className="fixed bottom-0 inset-x-0 bg-white border-t-[3px] border-black p-3 flex justify-center">
        <button disabled={saving || uploading} onClick={() => void send()} className="rounded-full text-white font-black px-10 py-3 text-lg disabled:opacity-40 flex items-center gap-2" style={{ background: "#16a34a" }}>
          {saving && <Loader2 className="w-5 h-5 animate-spin" />} {tab === 0 ? "Send the band answers" : "Send my answers"}
        </button>
      </div>
    </div>
  );
}
