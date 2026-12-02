import { useEffect, useState } from "react";
import { Check, Loader2 } from "lucide-react";
import { toast } from "sonner";

const BASE = import.meta.env.BASE_URL;
const PINK = "#ff1f8e";
const KEY = "oneela-v1";

const LOVED: [string, string][] = [["Your face and your warmth.", "Your profile photo is smiling, bright and welcoming. People buy from people they like and trust, and you are instantly likeable."], ["Real photos with real clients.", "Your cover photo and so many of your Instagram posts show you sitting alongside the people you help. This is the very best kind of trust building, and many professionals never manage it."], ["A lovely brand.", "The purple and gold of Oneela Protects looks elegant and reassuring. It is a great foundation to build on."], ["Consistency.", "150 posts on Instagram and a growing network on both platforms (463 followers on Facebook and 517 on Instagram) show that you turn up, and that is half the battle."], ["Your mission.", "Protecting businesses and protecting families is a beautiful thing to do for a living, and it comes across in your bio."]];
const TWEAKS: [string, string][] = [["Facebook category.", "Changing “Product/service” to something specific such as Insurance Agency or Estate Planning helps the right people find you."], ["Cover photo logo.", "Your logo is slightly cropped on the left, so the name reads as “LA PROTECTS”. A quick reposition and your brand name will sit proudly in view."], ["Message button.", "Call Now is your only button at the moment. Many women would feel more comfortable sending a message first, so adding one gives them an easier first step."], ["Instagram name and bio.", "Your handle and name are your own name, which is lovely and personal. Adding a keyword such as wills or estate planning to your name field will help people searching for you. Your bio would shine with one clear audience and one friendly next step."], ["A consistent look.", "Your grid has lots of personality, from branded posts to client photos to events. Choosing three or four regular post styles will make you instantly recognisable as you scroll past."], ["Following count.", "You follow 1,368 accounts, which is a lot compared with your 517 followers. A gentle tidy-up will make your profile look even more established."]];
const WORK: [string, string][] = [["Polish the foundations.", "Facebook category, buttons, cover logo, Instagram name, bio and a clear first step for new followers."], ["One lovely look.", "A consistent purple and gold style with your real photographs at the heart of it."], ["Four content themes.", "Fun myth busting, relatable everyday moments (always anonymous), behind the scenes with you, and light, friendly explainers. All built with The Vanessa Wormo Technique of strong hooks and clear pillars."], ["A reply word on every post.", "A simple word to comment that lets people raise their hand privately and comfortably."], ["Local flavour.", "Hashtags and content that tie into the area where your clients live."], ["A steady rhythm.", "The recommended post quota is 3-4 posts a week, on a schedule that fits your life. Some of these will be carousel posts, the ones where people swipe to the next slide, because they tend to get more reach. We will also keep a regular look at what your audience loves so we do more of it."]];
const BIZ: string[] = ["Who is your dream client? Families, business owners, or both? If both, who should we speak to first?", "Which regulator or network do you work under, and are there approval rules for your posts?", "What would a brilliant six months look like for you? More wills booked, more insurance enquiries, more business owners, or something else?", "Are you comfortable doing reels where you chat about various topics, or would you prefer to start behind the camera?", "I recommend 3-4 posts a week. How many could you comfortably live with, and who replies to comments and messages?", "Do you have client permission for the photos used so far, and are there more photos we can use?", "Where would you like people to go after they see a post? A website, a booking page, WhatsApp, a phone call?", "Are there topics you adore talking about, and topics you would like us to steer clear of?"];
const YOU: string[] = ["What are you passionate about, in life and in your work?", "What do you love doing in your spare time? Tell me about your hobbies.", "What is your favourite music? Name the artists, the songs, the decade you would be happiest dancing in the kitchen to.", "Please share three interesting facts about you. The kind that make people say “no way!”", "What do clients say about you most often?", "What makes you laugh out loud?", "If you could wave a wand and have your dream day off, how would you spend it?", "Is there anything about you that you would love us to share, and anything you would rather keep private?"];

const H2 = { fontWeight: 900, fontSize: "clamp(26px,5.5vw,34px)", lineHeight: 1.1, textTransform: "uppercase" as const, margin: "54px 0 0" };
const BAR = <div style={{ width: 48, height: 5, background: PINK, margin: "12px 0 22px" }} />;
const LAB = { fontWeight: 900, fontSize: 12, letterSpacing: ".22em", textTransform: "uppercase" as const, marginBottom: 10 };

function Bullets({ items }: { items: [string, string][] }) {
  return (
    <ul style={{ listStyle: "none", padding: 0 }}>
      {items.map(([a, b]) => (
        <li key={a} style={{ position: "relative", paddingLeft: 26, marginBottom: 12 }}>
          <span style={{ position: "absolute", left: 0, top: 10, width: 10, height: 10, background: PINK }} />
          <b style={{ fontWeight: 800 }}>{a}</b> {b}
        </li>
      ))}
    </ul>
  );
}

// HELLO ONEELA: a welcome, a look at her pages and 16 questions. Answers save as she types on this device and go to the system when sent.
export default function OneelaForm() {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    document.title = "Hello Oneela | Social Media Sister";
    try { setAnswers(JSON.parse(localStorage.getItem(KEY) || "{}")); } catch { /* start empty */ }
  }, []);

  const set = (id: string, v: string) => {
    setAnswers((a) => {
      const n = { ...a, [id]: v };
      try { localStorage.setItem(KEY, JSON.stringify(n)); } catch { /* ignore */ }
      return n;
    });
  };

  const all = [...BIZ, ...YOU];
  const answered = all.filter((_, i) => (answers["q" + i] || "").trim()).length;

  const send = async () => {
    setSaving(true);
    try {
      const list = [
        { section: "About you", question: "Name", answer: answers.name || "" },
        { section: "About you", question: "Email or phone", answer: answers.contact || "" },
        ...all.map((question, i) => ({ section: i < BIZ.length ? "Your business" : "About you", question: String(i + 1).padStart(2, "0") + ". " + question, answer: answers["q" + i] || "" })),
      ];
      const r = await fetch(`${BASE}api/oneelaform`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ answers: list }) });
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

  const font = { fontFamily: "'League Spartan', sans-serif", fontWeight: 500, fontSize: 18, lineHeight: 1.55 };

  if (done) {
    return (
      <div className="min-h-screen bg-white text-black flex items-center justify-center p-6 text-center" style={{ fontFamily: "'League Spartan', sans-serif" }}>
        <div className="max-w-md space-y-3">
          <Check className="w-12 h-12 mx-auto" style={{ color: PINK }} />
          <h1 style={{ fontWeight: 900, fontSize: 34, textTransform: "uppercase" }}>Thank you, Oneela</h1>
          <p>Your answers are with me. I am excited to get started on your proposal.</p>
          <p style={{ fontWeight: 900 }}>Much love, <span style={{ color: PINK }}>Vanessa x</span></p>
        </div>
      </div>
    );
  }

  const field = (i: number, q: string, rows: number) => (
    <div key={i} style={{ marginBottom: 30 }}>
      <label htmlFor={"q" + i} style={{ display: "flex", gap: 16, fontWeight: 700 }}>
        <span style={{ fontWeight: 900, fontSize: 26, lineHeight: 1.1, color: PINK, minWidth: 44 }}>{String(i + 1).padStart(2, "0")}</span>
        <span>{q}</span>
      </label>
      <textarea id={"q" + i} rows={rows} placeholder="Type your answer here" value={answers["q" + i] || ""} onChange={(e) => set("q" + i, e.target.value)}
        style={{ width: "100%", marginTop: 12, font: "inherit", padding: "14px 16px", border: "2px solid #000", borderRadius: 0, background: "#fff", color: "#000", resize: "vertical" }} />
    </div>
  );

  return (
    <div className="min-h-screen bg-white text-black" style={font}>
      <div style={{ maxWidth: 780, margin: "0 auto", padding: "0 24px" }}>
        <div style={{ paddingTop: 34, fontWeight: 900, fontSize: 13, letterSpacing: ".26em", textTransform: "uppercase" }}>A proposal for <span style={{ color: PINK }}>Oneela Ahmad</span></div>
        <h1 style={{ fontWeight: 900, fontSize: "clamp(46px,11vw,84px)", lineHeight: 0.98, textTransform: "uppercase", margin: "34px 0 26px" }}>Hello<br /><span style={{ color: PINK }}>Oneela</span><br />a warm<br />welcome</h1>
        <div style={{ fontWeight: 900, fontSize: "clamp(20px,4vw,26px)", lineHeight: 1.25 }}>A look at your pages and a few questions</div>
        <div style={{ fontSize: 15, marginTop: 8 }}>Prepared by Vanessa Wormald, Social Media Sister<br />2 December 2026</div>
        <div style={{ margin: "30px 0 0", border: `6px solid ${PINK}`, background: PINK, maxWidth: 480 }}>
          <img src={`${BASE}oneela-vanessa.jpg`} alt="Vanessa at The Cyber Suite" style={{ display: "block", width: "100%", height: "auto" }} />
        </div>
      </div>
      <div style={{ background: PINK, color: "#fff", marginTop: 40, padding: "30px 0" }}>
        <div style={{ maxWidth: 780, margin: "0 auto", padding: "0 24px" }}>
          <div style={{ fontWeight: 900, fontSize: "clamp(22px,5vw,30px)", textTransform: "uppercase" }}>Friendly first. Trust follows.</div>
          <div style={{ fontWeight: 900, fontSize: 12, letterSpacing: ".2em", marginTop: 8, textTransform: "uppercase" }}>Oneela Protects + Facebook + Instagram</div>
        </div>
      </div>

      <div style={{ maxWidth: 780, margin: "0 auto", padding: "0 24px" }}>
        <h2 style={H2}>Hello, and welcome</h2>{BAR}
        <p style={{ marginBottom: 16 }}>Dear Oneela,</p>
        <p style={{ marginBottom: 16 }}>Jill introduced us and I could not be more delighted. I'm Vanessa. I have spent 20 years in social media, and the last seven helping professionals show up online as exactly who they are. I have worked with hundreds of businesses, and my favourite people are the ones who spend their working lives looking after others. That is very much you.</p>
        <p style={{ marginBottom: 16 }}>I have had a good look around your Facebook page and your Instagram, and I am genuinely impressed. You have a smile that makes people feel safe, and in a line of work that most people find daunting, that is worth more than any clever marketing trick. Wills and estate planning are things people put off for years, and you are the kind of person who makes the whole thing feel manageable. Your pages already show it.</p>

        <h2 style={H2}>What I love</h2>{BAR}
        <Bullets items={LOVED} />

        <h2 style={H2}>A few little tweaks that make a big difference</h2>{BAR}
        <Bullets items={TWEAKS} />
        <div style={{ border: "2px solid #000", padding: "22px 24px", margin: "26px 0" }}>
          <div style={{ ...LAB, color: PINK }}>A word on compliance</div>
          <p>Insurance and estate planning are regulated, so I will always keep your content clear, fair and above board, and check any approval rules you work under. It is a part of the job I take very seriously.</p>
        </div>

        <h2 style={H2}>Why I think this will work for you</h2>{BAR}
        <div style={{ background: PINK, color: "#fff", padding: "24px 26px", margin: "22px 0" }}>
          <div style={{ ...LAB, color: "#000" }}>The psychology behind it</div>
          <p style={{ marginBottom: 16 }}>For the last seven years my clients' audiences have been primarily women over 35, so we are off to a good start. They are the family organisers, the ones who hold everyone's worries in their head. They scroll for a giggle, a feeling of being understood and someone who seems kind, and a will is the last thing on their minds.</p>
          <p>So we make them smile first. When people feel warm towards you, trust follows, and trust is what makes someone pick up the phone. Humour is also a wonderful way into a topic people find hard, because it takes the dread out of the room.</p>
        </div>
        <p style={{ marginBottom: 16 }}>This is why I believe in being friendly and letting the selling take care of itself. If Oneela comes across as the lovely, capable woman you would happily hand your family's future to, the enquiries arrive naturally. Every post will be worth reading even if the person never buys, and every call to action will feel like an invitation to a chat.</p>

        <h2 style={H2}>How we could work together</h2>{BAR}
        <Bullets items={WORK} />
      </div>

      <div style={{ position: "sticky", top: 0, background: "#000", color: "#fff", zIndex: 5, fontWeight: 900, fontSize: 12, letterSpacing: ".18em", textTransform: "uppercase", marginTop: 40 }}>
        <div style={{ maxWidth: 780, margin: "0 auto", padding: "11px 24px", display: "flex", justifyContent: "space-between" }}>
          <span>Your answers</span><span><b style={{ color: PINK }}>{answered}</b> of {all.length} done</span>
        </div>
        <div style={{ height: 4, background: "#333" }}><div style={{ height: 4, width: `${(answered / all.length) * 100}%`, background: PINK, transition: "width .3s" }} /></div>
      </div>

      <div style={{ maxWidth: 780, margin: "0 auto", padding: "0 24px" }}>
        <h2 style={H2}>Questions about your business</h2>{BAR}
        <p style={{ fontWeight: 800, marginBottom: 20 }}>Fill in these boxes. Short and scruffy answers are perfect. Everything saves on this device as you type, so you can come back to it.</p>
        <div style={{ background: "#000", color: "#fff", padding: "22px 24px", margin: "0 0 28px", borderLeft: `8px solid ${PINK}` }}>
          <div style={{ ...LAB, color: PINK }}>Where to fill these in</div>
          <p style={{ margin: 0 }}>Right here. Type your answers into the boxes under each question, then press the pink send button at the very bottom. You do not need to answer everything at once.</p>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(240px,1fr))", gap: 18, marginBottom: 34 }}>
          {[["name", "Your name"], ["contact", "Email or phone"]].map(([id, label]) => (
            <div key={id}>
              <label htmlFor={id} style={{ fontWeight: 800, fontSize: 15, letterSpacing: ".04em", textTransform: "uppercase" }}>{label}</label>
              <input id={id} value={answers[id] || ""} onChange={(e) => set(id, e.target.value)} style={{ display: "block", width: "100%", marginTop: 8, font: "inherit", padding: "14px 16px", border: "2px solid #000", borderRadius: 0, background: "#fff", color: "#000" }} />
            </div>
          ))}
        </div>
        {BIZ.map((q, i) => field(i, q, 3))}

        <h2 style={H2}>Questions about you</h2>{BAR}
        <p style={{ fontWeight: 800, marginBottom: 20 }}>This is my favourite part. People follow people, so the more of you we can show, the better.</p>
        {YOU.map((q, i) => field(BIZ.length + i, q, i === 3 ? 5 : 3))}
      </div>

      <div style={{ background: PINK, padding: "34px 0 40px", marginTop: 50 }}>
        <div style={{ maxWidth: 780, margin: "0 auto", padding: "0 24px" }}>
          <div style={{ fontWeight: 900, fontSize: "clamp(24px,5vw,34px)", lineHeight: 1.15, textTransform: "uppercase", color: "#fff" }}>If you fill in these questions, I'll draw up a full proposal for you.</div>
          <button type="button" onClick={send} disabled={saving || answered === 0}
            style={{ marginTop: 22, font: "inherit", fontWeight: 900, textTransform: "uppercase", letterSpacing: ".08em", fontSize: 17, background: "#000", color: "#fff", border: 0, padding: "18px 34px", cursor: "pointer", opacity: answered === 0 ? 0.6 : 1, display: "inline-flex", alignItems: "center", gap: 10 }}>
            {saving && <Loader2 className="w-5 h-5 animate-spin" />} Send my answers to Vanessa
          </button>
          <div style={{ fontWeight: 900, fontSize: 24, lineHeight: 1.15, marginTop: 34 }}>MUCH LOVE,<br /><span style={{ color: "#fff" }}>VANESSA X</span>
            <div style={{ fontWeight: 500, fontSize: 13, marginTop: 6 }}>Vanessa Wormald - Social Media Sister</div>
          </div>
        </div>
      </div>
    </div>
  );
}
