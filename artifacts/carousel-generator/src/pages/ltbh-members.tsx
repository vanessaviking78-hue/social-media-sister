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

const MEMBER_QS = [
  "What do you play or do in the band, and how long have you been doing it?",
  "How did you get into music in the first place?",
  "What is the funniest or most chaotic thing that has happened to you on stage?",
  "What do you do before every gig to get ready?",
  "What is your favourite song to play live, and what is the song you secretly get sick of?",
  "What do you do when you are not playing music?",
  "Tell me something about you that most fans would be surprised to know.",
  "How do you feel about being on camera: photos, reels, talking to the lens, or none of the above?",
  "What would you like fans to know about you?",
  "Which are your own social handles, and are you happy for me to tag you?",
  "Is there anything about you I should keep out of the content?",
];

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

  const qs = tab === 0 ? BAND_QS : MEMBER_QS;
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
          <img src={`${BASE}ltbh-logo.jpg`} alt="Let There Be House" className="w-20 h-20 rounded-xl object-cover border-2 border-black" />
          <h1 className="text-3xl sm:text-4xl font-black leading-tight">Let There Be House <span style={{ color: GREEN }}>Band Members</span></h1>
        </div>
        <p className="text-black/70">Tap a free tab, type your name at the top, then tell me about yourself. Add three photos at the bottom and press send. Your answers are saved under your own name.</p>
        <div className="flex flex-wrap gap-2">
          {tabs.map((_, i) => (
            <button key={i} type="button" onClick={() => setTab(i)} className="rounded-full border-2 border-black px-4 py-2 font-bold flex items-center gap-1" style={tab === i ? { background: GREEN, borderColor: GREEN, color: "#000" } : { background: "#fff" }}>
              {sent[i] && <Check className="w-4 h-4" />}{label(i)}
            </button>
          ))}
        </div>
        {tab > 0 && (
          <input value={cur.name} onChange={(e) => patch({ name: e.target.value })} placeholder="Your name" className="w-full rounded-lg border-2 border-black p-3 text-lg font-bold" />
        )}
        {qs.map((q, i) => (
          <div key={tab + "-" + i} className="space-y-2">
            <label htmlFor={`m${tab}-${i}`} className="block font-bold">{q}</label>
            <textarea id={`m${tab}-${i}`} value={cur.answers[q] || ""} onChange={(e) => setAnswer(q, e.target.value)} className="w-full min-h-[150px] rounded-lg border-2 border-black bg-neutral-100 p-3 focus:outline-none focus:bg-white" style={{ resize: "vertical" }} onFocus={(e) => (e.currentTarget.style.borderColor = GREEN)} onBlur={(e) => (e.currentTarget.style.borderColor = "#000")} />
          </div>
        ))}
        {tab > 0 && (
          <div className="space-y-3">
            <div className="font-bold">Add 3 photos of yourself. Performing, or just everyday you, both are perfect.</div>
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
