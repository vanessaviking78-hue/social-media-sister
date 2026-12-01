import { useEffect, useState } from "react";
import { Check, Loader2 } from "lucide-react";
import { toast } from "sonner";

const BASE = import.meta.env.BASE_URL;
const GREEN = "#1fc22b";
const KEY = "ltbhform-v1";

// [section title, [question, starred?][]][]
const DATA: [string, [string, number?][]][] = [
 ["Goals and success", [
  ["What does the band most want from socials in the next 6 to 12 months: bookings, ticket sales, streams, or a bigger fan base?",1],
  ["What would a win look like to you and the band after 90 days?"],
  ["What has worked or flopped on socials before?"],
  ["Who has the final say on the band's direction, you or the band members?"]]],
 ["The band and the audience", [
  ["Who is the ideal audience: fans, bookers, venues, brides, corporate clients, or a mix?",1],
  ["What is the band's genre, line up, and vibe in three words each?"],
  ["Which members love being on camera and which would rather hide?"],
  ["Who are the competitors or bands you admire, and what do you like about how they show up?"],
  ["What is the band's origin story, and is there a gimmick, trademark song, or running joke fans already love?"],
  ["Are there any topics, jokes, or styles that are completely off limits?"]]],
 ["Current state and access", [
  ["Which accounts exist already (Facebook, Instagram, TikTok, YouTube, Threads, any groups), and who holds the logins?",1],
  ["Are the accounts set up under a Business portfolio, and who is the owner? Can I be added as a partner rather than being handed passwords?"],
  ["Are there old accounts, duplicate pages, or fan-run pages that need sorting out?"],
  ["Do they have a website, booking form, ticket link, or mailing list, and who looks after them?"],
  ["Can I see any analytics and past performance you have?"]]],
 ["Content, music and rights", [
  ["Who owns the photos and videos I produce, and how can the band use them? Can we agree a simple licence and a credit line in writing?",1],
  ["Can I use the band's recordings in videos, or will we stick to licensed platform music?"],
  ["Are there existing photos, videos, and live recordings I can pull from?"],
  ["Do the venues or promoters they play for have rules about filming or photography?"],
  ["Do I need release permission from the band members, crew, and guests who appear in the images?"]]],
 ["Photography", [
  ["When can I do a proper shoot with the full band, and where? Are there locations that suit them?",1],
  ["Which gigs, rehearsals, and soundchecks can I attend over the next 3 months, with dates?"],
  ["Will I get backstage and soundcheck access, and who do I contact at each venue?"],
  ["Do they have a wardrobe or colour palette, and is there a brand style already?"],
  ["How soon after a gig do you want the photos delivered?"]]],
 ["Workflow and approvals", [
  ["Who approves content, and how fast can they turn it around?",1],
  ["Who is my day to day contact, and what is the best way to reach them (WhatsApp, email, call)?"],
  ["Will the band send me clips and photos themselves, and in which folder or app?"],
  ["How do you want to receive reporting, and how often?"]]],
 ["Calendar and money", [
  ["What is the budget and scope: which platforms, how many posts, and does the fee include photography?",1],
  ["Are there paid promotion funds for ads or boosting gigs?"],
  ["How is payment handled, and what is the notice period for both sides?"],
  ["Are there any big dates coming up, such as launches, tours, festivals, residencies, or seasonal peaks?"],
  ["Is merchandise, a sponsor, or a brand partnership in play?"]]],
 ["Fans and community", [
  ["Is there an existing fan group or mailing list, and how big is it?"],
  ["Are there regular fans, bookers, or venues who already champion the band and could help spread the word?"],
  ["Who handles comments, DMs, and booking enquiries, and how quickly do they reply?"]]],
 ["Close the meeting with these asks", [
  ["Contact details, logins or partner access, and the next three months of dates"],
  ["The rights agreement and a signed scope"],
  ["A date for the first shoot and a date for the first content review"]]]
];

// LET THERE BE HOUSE DETAILS FORM at /LTBHFORM. Answers save as you type on this device and go to the system when sent.
export default function LtbhForm() {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    document.title = "Let There Be House Details Form";
    try { setAnswers(JSON.parse(localStorage.getItem(KEY) || "{}")); } catch { /* start empty */ }
  }, []);

  const set = (id: string, v: string) => {
    setAnswers((a) => {
      const n = { ...a, [id]: v };
      try { localStorage.setItem(KEY, JSON.stringify(n)); } catch { /* ignore */ }
      return n;
    });
  };

  const send = async () => {
    setSaving(true);
    try {
      let i = 0;
      const list = DATA.flatMap(([section, qs]) => qs.map(([question]) => ({ section, question, answer: answers["q" + i++] || "" })));
      const r = await fetch(`${BASE}api/ltbhform`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ answers: list }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error((d as { error?: string }).error || "Could not save");
      try { localStorage.removeItem(KEY); } catch { /* ignore */ }
      setDone(true);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not save, please try again");
    } finally {
      setSaving(false);
    }
  };

  if (done) {
    return (
      <div className="min-h-screen bg-white text-black flex items-center justify-center p-6 text-center">
        <div className="max-w-md space-y-3">
          <Check className="w-12 h-12 mx-auto" style={{ color: GREEN }} />
          <h1 className="text-3xl font-black">All saved</h1>
          <p>Your answers are safely stored. Thank you.</p>
        </div>
      </div>
    );
  }

  let n = 0;
  return (
    <div className="min-h-screen bg-white text-black" style={{ fontFamily: "'League Spartan', sans-serif" }}>
      <div className="max-w-3xl mx-auto px-4 py-8 pb-32 space-y-8">
        <div className="flex items-center gap-4">
          <img src={`${BASE}ltbh-logo.jpg`} alt="Let There Be House" className="w-20 h-20 rounded-xl object-cover border-2 border-black" />
          <h1 className="text-3xl sm:text-4xl font-black leading-tight">Let There Be House <span style={{ color: GREEN }}>Details Form</span></h1>
        </div>
        <p className="text-black/70">Work down the page and type your answers in the spaces. Starred questions come first if time is short. Your answers save on this device as you type.</p>
        {DATA.map(([title, qs]) => (
          <section key={title} className="space-y-5">
            <h2 className="text-lg font-black uppercase tracking-widest pb-1 border-b-[3px] border-black" style={{ color: GREEN }}>{title}</h2>
            {qs.map(([q, key]) => {
              const id = "q" + n++;
              return (
                <div key={id} className="space-y-2">
                  <label htmlFor={id} className="block font-bold">{key ? <span style={{ color: GREEN }}>{"\u2605 "}</span> : null}{q}</label>
                  <textarea id={id} value={answers[id] || ""} onChange={(e) => set(id, e.target.value)} className="w-full min-h-[150px] rounded-lg border-2 border-black bg-neutral-100 p-3 focus:outline-none focus:bg-white" style={{ resize: "vertical" }} onFocus={(e) => (e.currentTarget.style.borderColor = GREEN)} onBlur={(e) => (e.currentTarget.style.borderColor = "#000")} />
                </div>
              );
            })}
          </section>
        ))}
      </div>
      <div className="fixed bottom-0 inset-x-0 bg-white border-t-[3px] border-black p-3 flex justify-center">
        <button disabled={saving} onClick={() => void send()} className="rounded-full text-white font-black px-10 py-3 text-lg disabled:opacity-40 flex items-center gap-2" style={{ background: "#16a34a" }}>
          {saving && <Loader2 className="w-5 h-5 animate-spin" />} Send my answers
        </button>
      </div>
    </div>
  );
}
