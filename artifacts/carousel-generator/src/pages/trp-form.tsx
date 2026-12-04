import { useEffect, useState } from "react";
import { Camera, Loader2 } from "lucide-react";
import { toast } from "sonner";
import TrpLinks from "@/components/trp-links";

const BASE = import.meta.env.BASE_URL;
const ACCENT = "#2a7f77";
const BRAND = "#71b8b0";
const KEY = "trp-form-v1";
const MAX_PHOTOS = 12;

const SECTIONS: [string, string[]][] = [
  ["About you and the business", [
    "Tell me your story. How did Tailored Recruitment Partners begin, and what made you start it?",
    "Which sectors and roles do you recruit for, and which do you absolutely love placing?",
    "Who are your clients (employers) and who are your candidates? Is one side more important to grow on socials?",
    "How would a client describe you in three words? And how would you describe yourself in three words?",
    "Are you a team or a one woman band? Who will be in front of the camera?",
  ]],
  ["What makes you different", [
    "Why would an employer choose you over the big agencies?",
    "What do you do for candidates that other recruiters do not?",
    "What is the one thing you are proudest of, such as a placement, a client relationship or a review?",
    "Which myths about recruiters make you roll your eyes?",
  ]],
  ["Your goals", [
    "What do you want social media to bring you? More candidates, more employers, a bigger name, or all three?",
    "Are there roles you are struggling to fill right now?",
    "What does a great month look like for you in numbers?",
  ]],
  ["Where you are now", [
    "Which accounts do you have (Instagram, Facebook, LinkedIn, TikTok) and what are the handles?",
    "Which platform matters most to your clients and which to your candidates?",
    "What has worked and what has flopped when you have posted before?",
    "Who do you admire online, and who should we never sound like?",
  ]],
  ["Your voice and content", [
    "How do you talk to people? Chatty and warm, polished and corporate, or somewhere in between?",
    "Any words or phrases you love, and any you never want used?",
    "How comfortable are you being on camera, from a quick story to a full reel?",
    "Are you happy to share candidate success stories, and do you have permission to do so?",
    "Which topics could you talk about all day? CV tips, interview nerves, salary conversations, hiring mistakes?",
    "Are there topics that are off limits?",
  ]],
  ["The practical bits", [
    "What are your brand colours and fonts, and where can I find your logo?",
    "Do you have a website and a jobs board, and where should people go when they want to get in touch?",
    "What is the best way to reach you for approvals, and how quickly can you usually turn them around?",
    "Are there key dates in your year, such as busy hiring seasons or events?",
  ]],
];

// TAILORED RECRUITMENT PARTNERS questions at /tailoredform. Answers and photos save to the database and are emailed to Vanessa.
export default function TrpForm() {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [photos, setPhotos] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    document.title = "Tailored Recruitment Partners";
    try {
      const s = JSON.parse(localStorage.getItem(KEY) || "null") as { answers?: Record<string, string>; photos?: string[] } | null;
      if (s) { setAnswers(s.answers ?? {}); setPhotos(s.photos ?? []); return; }
    } catch { /* start empty */ }
    fetch(`${BASE}api/trp`).then((r) => r.json()).then((d: { answers?: { question: string; answer: string }[]; photos?: string[] }) => {
      const m: Record<string, string> = {};
      (d.answers ?? []).forEach((a) => { if (a.answer) m[a.question] = a.answer; });
      setAnswers(m);
      setPhotos(d.photos ?? []);
    }).catch(() => undefined);
  }, []);

  const keep = (a: Record<string, string>, p: string[]) => { try { localStorage.setItem(KEY, JSON.stringify({ answers: a, photos: p })); } catch { /* ignore */ } };
  const setAnswer = (q: string, v: string) => setAnswers((a) => { const n = { ...a, [q]: v }; keep(n, photos); return n; });

  const addPhotos = async (files: FileList | null) => {
    if (!files || !files.length) return;
    setUploading(true);
    let next = photos;
    try {
      for (const file of Array.from(files)) {
        if (next.length >= MAX_PHOTOS) { toast.error(`That is the ${MAX_PHOTOS} photo limit`); break; }
        const fd = new FormData();
        fd.append("image", file);
        const r = await fetch(`${BASE}api/trp/photo`, { method: "POST", body: fd });
        const d = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error((d as { error?: string }).error || "Could not upload");
        next = [...next, (d as { url: string }).url];
        setPhotos(next);
        keep(answers, next);
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not upload, please try again");
    } finally {
      setUploading(false);
    }
  };

  const send = async () => {
    setSaving(true);
    try {
      const list = SECTIONS.flatMap(([, qs]) => qs).map((question) => ({ question, answer: answers[question] || "" }));
      const r = await fetch(`${BASE}api/trp`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ answers: list, photos }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error((d as { error?: string }).error || "Could not save");
      toast.success("Saved, thank you");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not save, please try again");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen text-black" style={{ fontFamily: "'Poppins', sans-serif", background: "#f3fbfa" }}>
      <div className="max-w-3xl mx-auto px-4 py-8 pb-40 space-y-6">
        <div className="flex items-center gap-4">
          <img src={`${BASE}trp-logo.png`} alt="Tailored Recruitment Partners" className="w-28 h-28 rounded-full object-contain border-2 border-black" />
          <h1 className="text-3xl sm:text-4xl font-medium leading-tight">Tailored <span style={{ color: ACCENT }}>Recruitment</span> Partners</h1>
        </div>
        <p className="text-black/70">Take your time with these. The more of you I can see in your answers, the more your posts will sound like you. Skip anything you do not fancy answering, and add your photos at the bottom.</p>
        {SECTIONS.map(([title, list], si) => {
          const offset = SECTIONS.slice(0, si).reduce((n, [, l]) => n + l.length, 0);
          return (
            <section key={title} className="space-y-5">
              <h2 className="text-lg font-medium uppercase tracking-widest pb-1 border-b-[3px] border-black" style={{ color: ACCENT }}>{title}</h2>
              {list.map((q, i) => (
                <div key={q} className="space-y-2">
                  <label htmlFor={`q${offset + i}`} className="block font-bold">{offset + i + 1}. {q}</label>
                  <textarea id={`q${offset + i}`} value={answers[q] || ""} onChange={(e) => setAnswer(q, e.target.value)} className="w-full min-h-[130px] rounded-lg border-2 border-black bg-white p-3 focus:outline-none" style={{ resize: "vertical" }} onFocus={(e) => (e.currentTarget.style.borderColor = BRAND)} onBlur={(e) => (e.currentTarget.style.borderColor = "#000")} />
                </div>
              ))}
            </section>
          );
        })}
        <section className="space-y-3">
          <h2 className="text-lg font-medium uppercase tracking-widest pb-1 border-b-[3px] border-black" style={{ color: ACCENT }}>Your photos and logo</h2>
          <p className="text-black/70">Add photos of you, your team, your office and your logo. Up to {MAX_PHOTOS}, and you can pick several at once.</p>
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
            {photos.map((p, i) => (
              <div key={p} className="relative aspect-square rounded-xl border-2 border-black overflow-hidden bg-neutral-100">
                <img src={`${BASE}${p.replace(/^\//, "")}`} alt={`Photo ${i + 1}`} className="w-full h-full object-cover" />
                <button type="button" aria-label="Remove photo" className="absolute top-1 right-1 rounded-full bg-black text-white w-7 h-7 font-medium" onClick={() => { const n = photos.filter((x) => x !== p); setPhotos(n); keep(answers, n); }}>x</button>
              </div>
            ))}
            {photos.length < MAX_PHOTOS && (
              <label className="aspect-square rounded-xl border-2 border-dashed border-black flex flex-col items-center justify-center cursor-pointer bg-neutral-100 gap-1">
                {uploading ? <Loader2 className="w-8 h-8 animate-spin" style={{ color: ACCENT }} /> : <Camera className="w-8 h-8" style={{ color: ACCENT }} />}
                <span className="text-xs font-bold">Add photos</span>
                <input type="file" multiple accept="image/jpeg,image/png,image/webp" className="hidden" disabled={uploading} onChange={(e) => { void addPhotos(e.target.files); e.target.value = ""; }} />
              </label>
            )}
          </div>
        </section>
        <TrpLinks />
        <footer className="text-center text-xs text-black/50 pt-6">© 2026 Very Vanessa Media Group Ltd. All rights reserved.</footer>
      </div>
      <div className="fixed bottom-0 inset-x-0 bg-white border-t-[3px] border-black p-3 flex justify-center">
        <button disabled={saving || uploading} onClick={() => void send()} className="rounded-full text-black font-medium px-10 py-3 text-lg disabled:opacity-40 flex items-center gap-2" style={{ background: BRAND }}>
          {saving && <Loader2 className="w-5 h-5 animate-spin" />} Send my answers
        </button>
      </div>
    </div>
  );
}
