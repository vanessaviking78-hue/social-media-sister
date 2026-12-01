import { useEffect, useState } from "react";

// cybersuite.com/socialsjillclienttab: the page Jill hands to the businesses she introduces.
// Explains the packages (no prices), the free content day for Yorkshire businesses, About Vanessa and a Contact Vanessa form.

const PINK = "#ff1f8e";
const INK = "#111";
const BASE = (import.meta.env.BASE_URL || "/").replace(/\/$/, "");
const API = `${BASE}/api`;

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=League+Spartan:wght@400;700;900&display=swap');
.sj, .sj * { font-family:'League Spartan',sans-serif; box-sizing:border-box; }
.sj { background:#fff; color:${INK}; min-height:100vh; }
.sj-w { max-width:880px; margin:0 auto; padding:0 22px 90px; }
.sj-top { display:flex; justify-content:space-between; gap:12px; padding:26px 0 8px; letter-spacing:.26em; font-size:12px; text-transform:uppercase; font-weight:900; }
.sj h1, .sj h2, .sj h3 { font-weight:900; text-transform:uppercase; letter-spacing:-.01em; }
.sj h1 { font-size:clamp(44px,10.5vw,92px); line-height:.92; letter-spacing:-.02em; margin:26px 0 18px; }
.sj h1 span { color:${PINK}; }
.sj h2 { display:inline-block; font-size:clamp(26px,5vw,38px); line-height:1.05; border-bottom:6px solid ${PINK}; padding-bottom:6px; margin:44px 0 18px; }
.sj p, .sj li { font-size:18px; line-height:1.5; margin:0 0 14px; font-weight:700; }
.sj-by { font-weight:900 !important; text-transform:uppercase; letter-spacing:.14em; font-size:14px !important; color:${PINK}; margin:0 0 18px !important; }
.sj-photo { display:block; width:100%; height:auto; margin:6px 0 26px; border-bottom:8px solid ${PINK}; }
.sj-lead { font-size:clamp(19px,3.4vw,23px) !important; max-width:680px; }
.sj-tabs { display:flex; gap:0; margin:8px 0 6px; border-bottom:6px solid ${INK}; flex-wrap:wrap; position:sticky; top:0; z-index:5; background:#fff; }
.sj-sec { scroll-margin-top:70px; }
.sj-tab { background:#fff; color:${INK}; border:0; padding:14px 20px; font-weight:900; text-transform:uppercase; letter-spacing:.06em; font-size:15px; cursor:pointer; }
.sj-tab.on { background:${INK}; color:${PINK}; }
.sj-card { border-left:8px solid ${PINK}; padding:2px 0 2px 16px; margin:0 0 22px; }
.sj-card h3 { font-size:24px; margin:0 0 8px; }
.sj-pink { background:${PINK}; color:${INK}; padding:24px 22px; margin:22px 0; }
.sj-pink p { margin:0; font-size:20px; font-weight:900; }
.sj-form label { display:block; font-weight:900; text-transform:uppercase; letter-spacing:.08em; font-size:13px; margin:18px 0 6px; }
.sj-form input, .sj-form select, .sj-form textarea { width:100%; border:3px solid ${INK}; padding:13px 14px; font-size:17px; font-weight:700; border-radius:0; background:#fff; color:${INK}; }
.sj-form textarea { min-height:130px; resize:vertical; }
.sj-send { margin-top:22px; background:${PINK}; color:${INK}; border:0; padding:16px 28px; font-weight:900; text-transform:uppercase; letter-spacing:.1em; font-size:17px; cursor:pointer; }
.sj-send:disabled { opacity:.5; cursor:default; }
.sj-err { color:#b00020; font-weight:900; margin-top:14px; }
.sj-foot { margin-top:50px; border-top:6px solid ${PINK}; padding-top:14px; font-weight:900; font-size:13px; letter-spacing:.2em; text-transform:uppercase; }
`;

type Tab = "packages" | "about" | "contact";

const INTERESTS = ["Train Your Team", "Growth", "Authority", "My own Cyber Suite", "Not sure yet"];

// About Vanessa: Vanessa's own words, tidied.
const BIO: string[] = [
  "I'm Vanessa, and I'm on the slippery slope to 50 (cripes). I have spent my entire working life creating things.",
  "After my photography and journalism degree at 21, I started my own photography business and spent the next 18 years photographing brides, bridezillas, babies, parties and boudoir shoots. I even had a studio, and it did very well.",
  "Then, at 40, in my infinite wisdom, I decided I wanted to be a barrister. A barrister, with the wig. Not a barista. It was an ADHD moment.",
  "Off I trotted to The Bradford School of Law. Two years in, about to enrol on year three, a thought crept over me: \"What the hell am I doing here?\" I was an exemplary student and I loved the course, but I'm far too verbose and creative for that world, and I'd have been starting again at the bottom of the ladder in my mid forties. No thanks.",
  "So I took a job at a pharmacy that sold aesthetics products to medical injectors. It's a highly compliant industry with very specific rules around MHRA and ASA wording (zzzz). I was employed as a customer service assistant, but when I looked at the pharmacy's socials I realised I could help them far more. I was promoted to Business Development Manager, and I made them an obscene amount of money in a very short time. I received no bonus and very little thanks. So I took the hint and realised my skills would be better used, and better paid, working for the clinics themselves. I left and started working alongside practitioners, getting them new clients and more bookings.",
  "My job is to make your shop window look nice so people want to come inside. Every piece of work I do sits under the umbrella of consumer psychology, because I don't post images and hope for the best.",
  "Anyone who promises you X followers, X revenue or X anything is a charlatan. I only promise to bring your social media to life and put your personality into it.",
  "Seven years on, I have managed over 400 clinics, plus plenty of businesses in other industries along the way. My forte is talking to your customers as a lay person who knows your business, in plain English, with the legalese saved for when it's genuinely needed.",
  "That's enough waffle from me. Get used to it, I can't half gab.",
  "Vanessa x",
];

export default function SocialsJillClient() {
  const [tab, setTab] = useState<Tab>("packages");
  const [name, setName] = useState("");
  const [business, setBusiness] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [interest, setInterest] = useState("Not sure yet");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [done, setDone] = useState(false);

  const go = (t: Tab) => {
    setTab(t);
    try { window.history.replaceState(null, "", t === "packages" ? window.location.pathname : `#${t}`); } catch { /* ignore */ }
    const el = document.getElementById(`sj-${t}`);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  // Everything lives on one page. The tabs are shortcuts that scroll to each part,
  // and a link ending in #about or #contact lands straight there.
  useEffect(() => {
    try {
      const h = window.location.hash.replace("#", "");
      if (h === "about" || h === "contact") setTimeout(() => go(h as Tab), 350);
    } catch { /* ignore */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const ids: Tab[] = ["packages", "about", "contact"];
    const onScroll = () => {
      let current: Tab = "packages";
      for (const id of ids) {
        const el = document.getElementById(`sj-${id}`);
        if (el && el.getBoundingClientRect().top <= 120) current = id;
      }
      setTab(current);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const ready = name.trim() && business.trim() && email.trim();

  async function submit() {
    setBusy(true);
    setErr("");
    try {
      const r = await fetch(`${API}/sms-enquiry`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, business, email, phone, interest, message, src: "jill" }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || "Something went wrong. Please try again.");
      setDone(true);
      document.getElementById("sj-contact")?.scrollIntoView({ behavior: "smooth", block: "start" });
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="sj">
      <style>{CSS}</style>
      <div className="sj-w">
        <div className="sj-top">
          <span>Very Vanessa Media Group</span>
          <span>Introduced by Jill</span>
        </div>

        <h1>
          Social Media Strategy for small to medium <span>enterprises.</span>
        </h1>
        <p className="sj-by">By Vanessa Wormald, The Very Vanessa Media Group</p>
        <img className="sj-photo" src="/jillprop-vanessa.jpg" alt="Vanessa Wormald at her desk with The Cyber Suite on screen" />

        <div className="sj-tabs">
          <button className={`sj-tab ${tab === "packages" ? "on" : ""}`} onClick={() => go("packages")}>The packages</button>
          <button className={`sj-tab ${tab === "about" ? "on" : ""}`} onClick={() => go("about")}>About Vanessa</button>
          <button className={`sj-tab ${tab === "contact" ? "on" : ""}`} onClick={() => go("contact")}>Contact Vanessa</button>
        </div>

        <div id="sj-packages" className="sj-sec">
            <p className="sj-lead" style={{ marginTop: 22 }}>
              You know that social media job that sits on the to do list and never moves? There are three ways to get it off your plate, and every one starts with me spending time in your business so I learn how you really talk.
            </p>

            <div className="sj-pink">
              <p>Free content day for Yorkshire businesses who sign between 1 December and 20 January. We spend the day creating photos and video for your socials, and I turn it into weeks of posts.</p>
            </div>

            <h2>The packages</h2>
            <div className="sj-card">
              <h3>Train Your Team</h3>
              <p>One day in your business teaching your staff to use Claude and ChatGPT for social media, plus general social media training. You leave with a prompt library, post templates, a content planner, a walkthrough of how to schedule, and my DM scripts and engagement techniques for winning new customers. It is written for people who have never opened an AI tool.</p>
            </div>
            <div className="sj-card">
              <h3>Growth</h3>
              <p>I run your socials for you. We start with a research day on your competitors, your customers and your tone of voice, I write you a proposal for what I recommend, and once you say yes I look after your content for 12 months.</p>
            </div>
            <div className="sj-card">
              <h3>Authority</h3>
              <p>Everything in Growth, plus DM scripts and engagement techniques for your team to win new customers, and a monthly report on the enquiries coming in. This is the one for businesses who want their socials to bring in customers and not just look good. You can have me run it personally, or have my team run it using my strategy at a lower monthly cost.</p>
            </div>
            <div className="sj-card">
              <h3>Your own Cyber Suite</h3>
              <p>Your own branded version of The Cyber Suite, my own tools and software, so you can create and schedule your own posts. Choose a login to my Suite set up with your branding, or a completely separate branded version built just for you.</p>
            </div>

            <h2>Built on consumer psychology</h2>
            <p>Every piece of work I do sits under the umbrella of consumer psychology. I think about why people stop scrolling, why they trust a business and why they finally press the button. I don't post images and hope for the best.</p>

            <h2>Written in your voice</h2>
            <p>No AI slop here. Every post reads as human, because every client's work is written in their own brand voice. That might be "ey up duck" colloquial, super high brow professional, or anywhere in between. Nobody should be able to spot that AI was involved. Everything I write is made with feeling, facts and friendliness.</p>

            <h2>Support when you need it</h2>
            <p>Every package includes full business support by WhatsApp during working hours. If something stumps you, send me a message.</p>

            <h2>Newer or smaller business?</h2>
            <p>Just say so when you get in touch. There is a development rate for businesses in their infancy, and we can talk it through.</p>

            <button className="sj-send" onClick={() => go("contact")}>Contact Vanessa</button>
        </div>

        <div id="sj-about" className="sj-sec">
            <h2>About Vanessa</h2>
            {BIO.map((para, i) => (<p key={i}>{para}</p>))}
            <button className="sj-send" onClick={() => go("contact")}>Contact Vanessa</button>
        </div>

        <div id="sj-contact" className="sj-sec">
            <h2>Contact Vanessa</h2>
            {done ? (
              <div className="sj-pink"><p>Thank you. Your enquiry has gone straight to me and I will be in touch very soon. Vanessa x</p></div>
            ) : (
              <div className="sj-form">
                <p>If you would like to talk about any of the packages, fill this in and I will come back to you.</p>
                <label>Your name</label>
                <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
                <label>Your business</label>
                <input value={business} onChange={(e) => setBusiness(e.target.value)} autoComplete="organization" />
                <label>Email</label>
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
                <label>Phone (optional)</label>
                <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} autoComplete="tel" />
                <label>What are you interested in?</label>
                <select value={interest} onChange={(e) => setInterest(e.target.value)}>
                  {INTERESTS.map((i) => (<option key={i} value={i}>{i}</option>))}
                </select>
                <label>Anything you would like me to know (optional)</label>
                <textarea value={message} onChange={(e) => setMessage(e.target.value)} />
                {err && <div className="sj-err">{err}</div>}
                <button className="sj-send" disabled={!ready || busy} onClick={submit}>{busy ? "Sending" : "Send to Vanessa"}</button>
              </div>
            )}
        </div>

        <div className="sj-foot">Social Media Sister, part of the Very Vanessa Media Group</div>
      </div>
    </div>
  );
}
