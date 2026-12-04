import { useState } from "react";
import { LeadMagnetLibrary } from "./trp-magnet-library";
import { ACCENT, BRAND, CopyBtn, Field, Graphic, INK, Pills, PrintBtn, Results, Select, WriteBtn, downloadText, esc, frame, useStore, useWriter, wrap, type Section } from "./trp-kit";

/* ============ Website builder ============ */

function siteHtml(s: Section[], f: Record<string, string>): string {
  const g = (t: string) => s.find((x) => x.title === t)?.text ?? "";
  const lines = (t: string) => g(t).split("\n").map((l) => l.trim()).filter(Boolean);
  const col = f.colour || "#59c3bd";
  const services = lines("Services").map((l) => { const i = l.indexOf(":"); return i > 0 ? [l.slice(0, i), l.slice(i + 1).trim()] : [l, ""]; });
  const why = lines("Why choose us");
  const faq = lines("Questions").map((l) => { const i = l.indexOf("?"); return i > 0 ? [l.slice(0, i + 1), l.slice(i + 1).trim()] : [l, ""]; });
  const p = (t: string) => t.split(/\n\s*\n/).map((x) => `<p>${esc(x)}</p>`).join("");
  const contact = [f.phone && `<a href="tel:${esc(f.phone.replace(/\s/g, ""))}">${esc(f.phone)}</a>`, f.email && `<a href="mailto:${esc(f.email)}">${esc(f.email)}</a>`, f.address && `<span>${esc(f.address)}</span>`].filter(Boolean).join("<br>");
  const btnHref = f.email ? `mailto:${esc(f.email)}` : f.phone ? `tel:${esc(f.phone.replace(/\s/g, ""))}` : "#contact";
  return `<!DOCTYPE html><html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(f.name)}</title><meta name="description" content="${esc(g("Search description"))}">
<link href="https://fonts.googleapis.com/css2?family=Italiana&family=Poppins:wght@400;500&display=swap" rel="stylesheet">
<style>*{box-sizing:border-box}body{margin:0;font-family:'Poppins',Arial,sans-serif;color:#111;line-height:1.6;background:#fff}h1,h2,h3{font-family:'Italiana',Georgia,serif;line-height:1.05;margin:0 0 12px}
.w{max-width:1040px;margin:0 auto;padding:0 22px}header{padding:18px 0;border-bottom:1px solid #e3eeee}header .w{display:flex;justify-content:space-between;align-items:center;gap:12px}.logo{font-family:'Poppins';font-weight:500;font-size:22px}
.hero{padding:72px 0;background:linear-gradient(160deg,#fff 50%,${col}33 100%)}.hero h1{font-size:clamp(40px,7vw,72px);font-weight:900;max-width:14ch}.hero p{font-size:19px;max-width:52ch}
.btn{display:inline-block;background:${col};color:#000;text-decoration:none;font-family:'Poppins';font-weight:500;font-size:18px;padding:14px 28px;border-radius:999px;margin-top:14px}
section{padding:56px 0}h2{font-size:clamp(30px,4vw,44px);font-weight:900}.grid{display:grid;gap:16px;grid-template-columns:repeat(auto-fit,minmax(240px,1fr))}
.box{border:1px solid #cfe9e7;background:linear-gradient(160deg,#fff 55%,${col}22 100%);border-radius:14px;padding:20px}.box h3{font-size:22px}.alt{background:#f6fbfb}details{border-bottom:1px solid #d8e9e8;padding:12px 0}summary{font-weight:500;cursor:pointer}
footer{padding:30px 0;border-top:1px solid #e3eeee;font-size:14px;color:#444}</style></head><body>
<header><div class="w"><div class="logo">${esc(f.name)}</div><a class="btn" style="margin:0;padding:8px 20px;font-size:16px" href="${btnHref}">${esc(g("Call to action"))}</a></div></header>
<div class="hero"><div class="w"><h1>${esc(g("Headline"))}</h1><p>${esc(g("Subheadline"))}</p><a class="btn" href="${btnHref}">${esc(g("Call to action"))}</a></div></div>
<section><div class="w"><h2>About us</h2>${p(g("About"))}</div></section>
<section class="alt"><div class="w"><h2>What we do</h2><div class="grid">${services.map(([a, b]) => `<div class="box"><h3>${esc(a)}</h3><p>${esc(b)}</p></div>`).join("")}</div></div></section>
<section><div class="w"><h2>Why choose us</h2><div class="grid">${why.map((x) => `<div class="box"><p style="margin:0">${esc(x)}</p></div>`).join("")}</div></div></section>
<section class="alt"><div class="w"><h2>Questions</h2>${faq.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join("")}</div></section>
<section id="contact"><div class="w"><h2>Get in touch</h2><p>${contact}</p><a class="btn" href="${btnHref}">${esc(g("Call to action"))}</a></div></section>
<footer><div class="w">${esc(f.name)}${f.area ? `, ${esc(f.area)}` : ""}</div></footer></body></html>`;
}

export function WebsiteTool() {
  const w = useWriter("website");
  const [f, setF] = useState({ name: "", what: "", area: "", services: "", why: "", phone: "", email: "", address: "", colour: "#59c3bd" });
  const set = (k: keyof typeof f) => (v: string) => setF({ ...f, [k]: v });
  const html = w.sections.length ? siteHtml(w.sections, f) : "";
  return (
    <div>
      <h2 style={{ fontSize: 28, marginBottom: 6 }}>Website builder</h2>
      <p className="muted" style={{ marginBottom: 14 }}>A clean one page website for a small business. It writes the copy and builds the page, and you download one file to put on any hosting. It does not publish anything for you.</p>
      <div className="grid2">
        <div className="card">
          <Field label="Business name" value={f.name} onChange={set("name")} />
          <Field label="What they do" value={f.what} onChange={set("what")} area />
          <Field label="Area" value={f.area} onChange={set("area")} />
          <Field label="Services (one per line)" value={f.services} onChange={set("services")} area />
          <Field label="Why people choose them (true reasons only)" value={f.why} onChange={set("why")} area />
          <div className="grid2">
            <Field label="Phone" value={f.phone} onChange={set("phone")} />
            <Field label="Email" value={f.email} onChange={set("email")} />
          </div>
          <Field label="Address" value={f.address} onChange={set("address")} />
          <label className="field"><span>Accent colour</span><input type="color" value={f.colour} onChange={(e) => set("colour")(e.target.value)} style={{ width: 80, height: 40, border: "2px solid #000", borderRadius: 8, padding: 2 }} /></label>
          <WriteBtn busy={w.busy} disabled={!f.name.trim() || !f.what.trim()} idle="Build the website" onClick={() => w.run(f)} />
          {w.err && <div className="err">{w.err}</div>}
        </div>
        <div>
          {html && (
            <>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 10 }}>
                <button className="btn" onClick={() => downloadText(`${(f.name || "website").toLowerCase().replace(/[^a-z0-9]+/g, "-")}.html`, html)}>Download the page</button>
                <CopyBtn text={html} label="Copy HTML" />
              </div>
              <iframe title="Website preview" srcDoc={html} style={{ width: "100%", height: 720, border: "2px solid #000", borderRadius: 10, background: "#fff" }} />
            </>
          )}
        </div>
      </div>
    </div>
  );
}

/* ============ Social media tips for businesses ============ */

type Tip = { cat: string; hook: string; body: string[]; q: string; word: string };
const TIPS: Tip[] = [
  { cat: "Posting", hook: "Post when your customers are scrolling, not when you are free.", body: ["Look at which of your last ten posts got the most comments and note when you posted them.", "Do more of that. Your own numbers beat any article about the best time to post."], q: "When does your business get the most comments?", word: "TIME" },
  { cat: "Posting", hook: "One post a week you keep up beats five posts in January.", body: ["Pick a number you can manage in your busiest month.", "People remember the business that turns up steadily."], q: "How many posts can you honestly manage each week?", word: "WEEKLY" },
  { cat: "Posting", hook: "Your first line decides whether anyone reads the second.", body: ["Put the interesting bit first.", "Save the background for later in the post."], q: "What was the first line of your last post?", word: "HOOK" },
  { cat: "Posting", hook: "Keep a note on your phone for post ideas.", body: ["Every question a customer asks is a post waiting to happen.", "Write it down when you hear it and you will never stare at a blank screen."], q: "What was the last question a customer asked you?", word: "IDEA" },
  { cat: "Engagement", hook: "Reply to every comment, and do it early.", body: ["A quick human answer tells people someone is home.", "Ask a question back and the conversation keeps going."], q: "How quickly do you answer comments?", word: "REPLY" },
  { cat: "Engagement", hook: "Comment on other people's posts before you post your own.", body: ["Spend ten minutes being useful on three local business posts.", "People often visit the profile of someone who said something kind."], q: "Whose post did you last comment on?", word: "COMMENT" },
  { cat: "Engagement", hook: "End every post with one easy question.", body: ["Make it something people can answer in a few words.", "The easier the question, the more likely someone is to reply."], q: "What is the easiest question your customers could answer?", word: "ASK" },
  { cat: "LinkedIn", hook: "Post from your own profile, not just the company page.", body: ["People like hearing from people.", "Share what you are working on as yourself and tag the business."], q: "When did you last post from your own profile?", word: "LINKEDIN" },
  { cat: "LinkedIn", hook: "Tell the story behind the vacancy, not just the job title.", body: ["Say what the team does, what a good first month looks like and why the role is open.", "Good candidates want to picture the job."], q: "What would a great candidate want to know that your advert leaves out?", word: "ROLE" },
  { cat: "LinkedIn", hook: "Photos of real people beat stock photos.", body: ["Use pictures of your own team and workplace, with their permission.", "People trust faces they can believe."], q: "When did you last take a photo of your team?", word: "FACES" },
  { cat: "Facebook", hook: "Local Facebook groups are free advertising, if you follow the rules.", body: ["Read the group rules first.", "Answer questions and be helpful for a while before you promote anything."], q: "Which local group do you already belong to?", word: "GROUP" },
  { cat: "Facebook", hook: "Pin your best post to the top of your page.", body: ["New visitors see it first.", "Use the post that explains what you do and how to get in touch."], q: "Which post would you pin?", word: "PIN" },
  { cat: "Instagram", hook: "Write a bio that says who you help, where, and how to reach you.", body: ["One clear line beats a long list.", "Ask a friend to read it for five seconds and tell you what you do."], q: "Could a stranger tell what you do from your bio?", word: "BIO" },
  { cat: "Instagram", hook: "Use stories for the quick, scruffy stuff.", body: ["Feed posts can be tidy.", "Stories can be a quick behind the scenes look with a question sticker."], q: "What could you show in a story today?", word: "STORY" },
  { cat: "Video", hook: "Film one thirty second video on your phone this week.", body: ["Say what you do, who you do it for and one thing you know.", "Natural light, steady hands, done."], q: "What is the one thing you could explain in thirty seconds?", word: "VIDEO" },
  { cat: "Video", hook: "Add captions to your videos.", body: ["Plenty of people watch with the sound off.", "Captions let them follow along."], q: "Do you watch videos with the sound on?", word: "CAPTION" },
];
const TAGS = "#leedsbusiness #morleybusiness #yorkshirebusiness #smallbusinesstips #westyorkshirebusiness";
const tipCaption = (t: Tip) => `${t.hook}\n\n${t.body.join("\n\n")}\n\n${t.q}\n\nComment ${t.word}\n\n${TAGS}`;

type TipMode = "bank" | "library" | "generator" | "emails";

export function SocialTipsTool() {
  const [mode, setMode] = useState<TipMode>("bank");
  const [cat, setCat] = useState("All");
  const [pick, setPick] = useState<Tip | null>(null);
  const gen = useWriter("smtip");
  const mail = useWriter("tip-email");
  const [g, setG] = useState({ platform: "LinkedIn", topic: "", audience: "Local business owners", replyWord: "TIPS" });
  const [m, setM] = useState({ topic: "" });
  const cats = ["All", ...Array.from(new Set(TIPS.map((t) => t.cat)))];
  const list = TIPS.filter((t) => cat === "All" || t.cat === cat);
  const draw = async (c: HTMLCanvasElement) => {
    if (!pick) return;
    const ctx = await frame(c, `Social media tip, ${pick.cat}`);
    ctx.fillStyle = INK; ctx.font = "400 80px 'Italiana', serif";
    wrap(ctx, pick.hook, 72, 270, 936, 90, 9);
    ctx.fillStyle = BRAND; ctx.fillRect(72, 1050, 160, 14);
  };
  return (
    <div className="print-wrap">
      <h2 style={{ fontSize: 28, marginBottom: 6 }}>Social media tips for businesses</h2>
      <p className="muted noprint">Post them on TRC's own pages, give clients a library to read, write a fresh tip on any topic, or send the weekly tips email.</p>
      <Pills<TipMode> value={mode} onChange={setMode} items={[
        { id: "bank", label: "Daily tip posts" },
        { id: "library", label: "Library for clients" },
        { id: "generator", label: "Tip generator" },
        { id: "emails", label: "Weekly tips email" },
      ]} />
      {(mode === "bank" || mode === "library") && (
        <div className="noprint" style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 14 }}>
          {cats.map((c) => (<button key={c} className={`pill ${cat === c ? "on" : ""}`} onClick={() => setCat(c)}>{c}</button>))}
        </div>
      )}
      {mode === "bank" && (
        <div className="grid2">
          <div>
            {list.map((t) => (
              <div className="out" key={t.hook}>
                <div style={{ fontWeight: 900, fontSize: 20 }}>{t.hook}</div>
                <div className="muted" style={{ margin: "4px 0 8px", fontWeight: 700 }}>{t.cat}</div>
                <div style={{ display: "flex", gap: 8 }}>
                  <CopyBtn text={tipCaption(t)} label="Copy caption" />
                  <button className="btn" style={{ padding: "4px 12px", fontSize: 14 }} onClick={() => setPick(t)}>Make graphic</button>
                </div>
              </div>
            ))}
          </div>
          <div>{pick ? (<div><div className="out"><pre>{tipCaption(pick)}</pre></div><Graphic draw={draw} name="trc-social-tip" /></div>) : <div className="card">Choose Make graphic on any tip to see the post and download the picture.</div>}</div>
        </div>
      )}
      {mode === "library" && (
        <div>
          <div className="noprint" style={{ marginBottom: 10 }}><PrintBtn label="Print the library as a PDF" /></div>
          <div className="grid2">
            {list.map((t) => (
              <div className="card" key={t.hook} style={{ breakInside: "avoid" }}>
                <div className="muted" style={{ fontWeight: 800, fontSize: 13, textTransform: "uppercase", letterSpacing: ".08em" }}>{t.cat}</div>
                <h3 style={{ fontSize: 22, margin: "4px 0 8px" }}>{t.hook}</h3>
                {t.body.map((b) => (<p key={b} style={{ fontWeight: 600, margin: "0 0 8px" }}>{b}</p>))}
                <p style={{ fontWeight: 800, color: ACCENT }}>Try this: {t.q}</p>
              </div>
            ))}
          </div>
        </div>
      )}
      {mode === "generator" && (
        <div className="grid2">
          <div className="card">
            <Select label="Platform" value={g.platform} onChange={(v) => setG({ ...g, platform: v })} options={["LinkedIn", "Facebook", "Instagram", "TikTok", "All of them"]} />
            <Field label="Topic" value={g.topic} onChange={(v) => setG({ ...g, topic: v })} placeholder="Posting vacancies, replying to comments, filming a video" />
            <Field label="Who it is for" value={g.audience} onChange={(v) => setG({ ...g, audience: v })} />
            <Field label="Reply word" value={g.replyWord} onChange={(v) => setG({ ...g, replyWord: v })} />
            <WriteBtn busy={gen.busy} disabled={!g.topic.trim()} idle="Write a tip" onClick={() => gen.run(g)} />
            {gen.err && <div className="err">{gen.err}</div>}
          </div>
          <Results sections={gen.sections} />
        </div>
      )}
      {mode === "emails" && (
        <div className="grid2">
          <div className="card">
            <Field label="This week's tip topic" value={m.topic} onChange={(v) => setM({ topic: v })} placeholder="Replying to comments" />
            <WriteBtn busy={mail.busy} disabled={!m.topic.trim()} idle="Write the email" onClick={() => mail.run(m)} />
            {mail.err && <div className="err">{mail.err}</div>}
          </div>
          <Results sections={mail.sections} />
        </div>
      )}
    </div>
  );
}

/* ============ WhatsApp connection ============ */

type Wa = { number: string; name: string; message: string };

function waLink(w: Wa): string {
  let n = w.number.replace(/[^0-9+]/g, "");
  if (n.startsWith("+")) n = n.slice(1);
  else if (n.startsWith("00")) n = n.slice(2);
  else if (n.startsWith("0")) n = "44" + n.slice(1);
  return n ? `https://wa.me/${n}${w.message ? `?text=${encodeURIComponent(w.message)}` : ""}` : "";
}

export function WhatsAppConnectTool() {
  const store = useStore<Wa>("whatsapp", { number: "", name: "Tailored Recruitment Partners", message: "Hi, I saw your post and would like a chat." });
  const w = store.value;
  const link = waLink(w);
  const set = (k: keyof Wa) => (v: string) => store.set({ ...w, [k]: v });
  const draw = async (c: HTMLCanvasElement) => {
    const ctx = await frame(c, "Message us");
    ctx.fillStyle = BRAND; ctx.beginPath(); ctx.roundRect(72, 300, 936, 420, 40); ctx.fill();
    ctx.fillStyle = INK; ctx.font = "400 110px 'Italiana', serif";
    wrap(ctx, "Message us on WhatsApp", 120, 440, 840, 118, 2);
    ctx.font = "400 64px 'Italiana', serif";
    ctx.fillText(w.number || "Your number", 120, 650);
    ctx.fillStyle = INK; ctx.font = "600 44px 'Poppins', sans-serif";
    wrap(ctx, "Quick questions, a CV, or a vacancy. Jill or Jane will reply.", 72, 840, 936, 58, 3);
  };
  const greeting = `Hello and thank you for getting in touch with ${w.name}. Tell us what you are looking for and Jill or Jane will reply as soon as they can.`;
  const away = `Thanks for your message. We are away from the desk at the moment and will reply when we are back, usually within a working day.`;
  const quick = [
    ["Looking for a job", "Lovely to hear from you. What kind of role are you after, and where? Send your CV here and I will take a look."],
    ["Hiring", "Thanks for getting in touch. What is the role, and how soon do you need someone? I will ring you for ten minutes to talk it through."],
    ["Salary question", "I will give you an honest idea of the range. Which role is it, and where?"],
  ];
  return (
    <div>
      <h2 style={{ fontSize: 28, marginBottom: 6 }}>WhatsApp connection</h2>
      <p className="muted" style={{ marginBottom: 14 }}>Save TRC's WhatsApp number once and get a click to chat link, a button graphic, and the greeting, away message and quick replies for the WhatsApp Business app. The link is for bios, buttons and email signatures. In captions, ask people to comment the reply word and send the link in a message.</p>
      {store.note && <div className="err">{store.note}</div>}
      <div className="grid2">
        <div className="card">
          <Field label="WhatsApp number" value={w.number} onChange={set("number")} placeholder="07700 900123" />
          <Field label="Business name" value={w.name} onChange={set("name")} />
          <Field label="First message people send" value={w.message} onChange={set("message")} area />
          <h3 style={{ fontSize: 20, margin: "14px 0 6px" }}>Your click to chat link</h3>
          {link ? (<>
            <div className="out" style={{ wordBreak: "break-all" }}><pre>{link}</pre></div>
            <div style={{ display: "flex", gap: 8 }}>
              <CopyBtn text={link} label="Copy link" />
              <a className="btn ghost" href={link} target="_blank" rel="noreferrer" style={{ textDecoration: "none" }}>Test it</a>
            </div>
          </>) : <p className="muted">Add the number to see the link.</p>}
          <h3 style={{ fontSize: 20, margin: "18px 0 6px" }}>Where to put it</h3>
          <ul style={{ paddingLeft: 20, fontWeight: 600, margin: 0 }}>
            <li>The contact button on the Facebook page</li>
            <li>The Instagram and LinkedIn bios</li>
            <li>The email signature for Jill and Jane</li>
            <li>A link sent in a message to anyone who comments a reply word</li>
          </ul>
        </div>
        <div>
          <Graphic draw={draw} name="trc-whatsapp-button" />
          <h3 style={{ fontSize: 20, margin: "18px 0 8px" }}>For the WhatsApp Business app</h3>
          {[["Greeting message", greeting], ["Away message", away], ...quick.map((q) => [`Quick reply: ${q[0]}`, q[1]])].map(([t, x]) => (
            <div className="out" key={t}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "center" }}><h4 style={{ fontWeight: 900 }}>{t}</h4><CopyBtn text={x} /></div>
              <pre>{x}</pre>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ============ How to do email campaigns ============ */

const EMAIL_STEPS: [string, string][] = [
  ["Get permission first", "Only email people who have agreed to hear from you, and keep a note of when and how they agreed. Never email a bought list. The Information Commissioner's Office has plain guidance on this."],
  ["Choose your email tool", "Use a proper email service such as Mailchimp. It looks after unsubscribes and the legal footer for you."],
  ["Build your list", "Add a sign up form to your pages, offer a free download in return for an address, and ask in person, always saying what they will receive."],
  ["Set a real sender name", "Send from a person at the business, for example Jill at Tailored Recruitment Partners. People open emails from people."],
  ["Plan the sequence", "Start with a welcome email, follow with two useful ones, then make one clear offer. Four or five emails over two weeks is plenty."],
  ["Write one email for one action", "A subject line under fifty characters, a short friendly body and a single button or reply. If you want two things, send two emails."],
  ["Test before you send", "Send it to yourself, read it on your phone and click every link."],
  ["Pick a day and stick to it", "The same day each week teaches people when to expect you."],
  ["Read the right numbers", "Replies and clicks tell you more than opens. Watch unsubscribes too, they are feedback."],
  ["Tidy the list twice a year", "Remove people who never open or reply, after a last friendly 'still want these?' email."],
];

export function EmailHowToTool() {
  const [mode, setMode] = useState<"guide" | "builder">("guide");
  const w = useWriter("email-campaign");
  const [f, setF] = useState({ business: "", goal: "", audience: "", offer: "", count: "4", sender: "" });
  const set = (k: keyof typeof f) => (v: string) => setF({ ...f, [k]: v });
  return (
    <div>
      <h2 style={{ fontSize: 28, marginBottom: 6 }}>How to do email campaigns</h2>
      <p className="muted noprint">A plain English guide for businesses, with a builder that writes the whole sequence.</p>
      <Pills<"guide" | "builder"> value={mode} onChange={setMode} items={[{ id: "guide", label: "The guide" }, { id: "builder", label: "Campaign builder" }]} />
      {mode === "guide" ? (
        <div>
          <div className="noprint" style={{ marginBottom: 10 }}><PrintBtn /></div>
          <div className="grid2">
            {EMAIL_STEPS.map(([t, x], i) => (
              <div className="card" key={t} style={{ breakInside: "avoid" }}>
                <div style={{ fontWeight: 900, color: ACCENT }}>Step {i + 1}</div>
                <h3 style={{ fontSize: 22, margin: "2px 0 6px" }}>{t}</h3>
                <p style={{ fontWeight: 600, margin: 0 }}>{x}</p>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="grid2">
          <div className="card">
            <Field label="Business" value={f.business} onChange={set("business")} />
            <Field label="Goal" value={f.goal} onChange={set("goal")} placeholder="Book more discovery calls" />
            <Field label="Who receives it" value={f.audience} onChange={set("audience")} />
            <Field label="Offer or news" value={f.offer} onChange={set("offer")} area />
            <Select label="Number of emails" value={f.count} onChange={set("count")} options={["3", "4", "5"]} />
            <Field label="Sender name" value={f.sender} onChange={set("sender")} />
            <WriteBtn busy={w.busy} disabled={!f.business.trim() || !f.goal.trim()} idle="Write the campaign" onClick={() => w.run(f)} />
            {w.err && <div className="err">{w.err}</div>}
          </div>
          <Results sections={w.sections} />
        </div>
      )}
    </div>
  );
}

/* ============ WhatsApp campaigns ============ */

export function WhatsAppCampaignTool() {
  const w = useWriter("wa-campaign");
  const [f, setF] = useState({ business: "", goal: "", audience: "", offer: "", sender: "" });
  const set = (k: keyof typeof f) => (v: string) => setF({ ...f, [k]: v });
  return (
    <div>
      <h2 style={{ fontSize: 28, marginBottom: 6 }}>WhatsApp campaigns</h2>
      <p className="muted" style={{ marginBottom: 14 }}>Writes the broadcast, two other versions, a gentle follow up and the replies. You send them from the WhatsApp Business app for now. Sending from the suite needs the WhatsApp Business account connected first.</p>
      <div className="grid2">
        <div className="card">
          <Field label="Business" value={f.business} onChange={set("business")} />
          <Field label="Goal" value={f.goal} onChange={set("goal")} placeholder="Fill a vacancy, share a free download" />
          <Field label="Who gets it" value={f.audience} onChange={set("audience")} />
          <Field label="Offer or news" value={f.offer} onChange={set("offer")} area />
          <Field label="Sender name" value={f.sender} onChange={set("sender")} />
          <WriteBtn busy={w.busy} disabled={!f.business.trim() || !f.goal.trim()} idle="Write the messages" onClick={() => w.run(f)} />
          {w.err && <div className="err">{w.err}</div>}
          <h3 style={{ fontSize: 20, margin: "18px 0 6px" }}>Before you send</h3>
          <ul style={{ paddingLeft: 20, fontWeight: 600, margin: 0 }}>
            <li>Only message people who have agreed to hear from you on WhatsApp</li>
            <li>Say who you are in the first line</li>
            <li>Give an easy way to stop, such as replying STOP</li>
            <li>Broadcast lists only reach people who have saved your number</li>
            <li>One message, one question, no walls of text</li>
          </ul>
        </div>
        <Results sections={w.sections} />
      </div>
    </div>
  );
}

/* ============ Lead magnets ============ */

type Magnet = { title: string; audience: string; hook: string; items: string[]; word: string };
const MAGNETS: Magnet[] = [
  { title: "The six second CV checklist", audience: "Candidates", hook: "Your CV gets about six seconds. Here is a checklist to make them count.", word: "CV", items: ["Name, town and phone number at the top", "A two line profile saying who you are and what you want", "Latest job first, with dates", "One result per role, with a number if you have one", "Words from the advert used honestly in your CV", "No photo, home address or date of birth needed", "Two pages at most", "Saved as a PDF with your name in the file name", "Read aloud once to catch typos"] },
  { title: "Interview prep sheet", audience: "Candidates", hook: "Walk into the interview knowing the answers you wanted to give.", word: "PREP", items: ["Read the advert twice and underline what they ask for", "Write three examples of you doing those things", "Find out what the business does and who its customers are", "Prepare your answer to Tell me about yourself in under a minute", "Choose two questions you genuinely want answered", "Plan your journey and arrive ten minutes early", "Have your CV and a pen with you", "Write down your salary range before you walk in", "Send a thank you message afterwards"] },
  { title: "The salary conversation script", audience: "Candidates", hook: "A calm way to talk about money before it gets awkward.", word: "PAY", items: ["Know your range before the call", "Say the figure you would be happy with, clearly and kindly", "Ask what the full package includes", "Ask when the salary is reviewed", "If it is lower than you hoped, ask what could change it", "Do not apologise for asking", "Say you will think about it, if you need to", "Put the final offer in writing"] },
  { title: "Job description starter template", audience: "Employers", hook: "A job description people actually finish reading.", word: "JD", items: ["Job title that people would search for", "Location and how often they work from there", "Two lines on what the business does", "What a good first month looks like", "Five main duties, in plain words", "Must have and nice to have, kept separate", "Pay range and benefits", "How many interview stages and how long it takes", "Who they will report to"] },
  { title: "Hiring plan checklist for the year", audience: "Employers", hook: "Plan your hiring before the busy months arrive.", word: "PLAN", items: ["List the roles you expect to need this year", "Check salaries against the market before each vacancy", "Update every job description", "Decide who interviews and who signs off", "Block interview time in diaries early", "Agree your notice period expectations", "Plan the first week for each new starter", "Set a date to review how it went"] },
  { title: "First week onboarding plan", audience: "Employers", hook: "The first week decides whether a new starter stays.", word: "START", items: ["Equipment and logins ready before day one", "A named person to look after them", "A tour and introductions on the first morning", "A simple timetable for the week", "One small task finished by Friday", "A lunch or coffee with the team", "A short check in at the end of day three", "A longer chat on Friday about how it is going"] },
];

export function LeadMagnetsTool() {
  const [mode, setMode] = useState<"library" | "ready" | "builder">("library");
  const [open, setOpen] = useState<Magnet | null>(null);
  const w = useWriter("magnet");
  const [f, setF] = useState({ topic: "", audience: "Employers", format: "Checklist", points: "", replyWord: "FREE" });
  const set = (k: keyof typeof f) => (v: string) => setF({ ...f, [k]: v });
  const promo = (m: Magnet) => `${m.hook}\n\nI have put together a free ${m.title.toLowerCase()} for ${m.audience.toLowerCase()}.\n\nWhat is the part you find hardest?\n\nComment ${m.word} and I will send it to you.\n\n#leedsrecruitment #morleybusiness #yorkshirejobs #leedshr #westyorkshirebusiness`;
  return (
    <div>
      <h2 style={{ fontSize: 28, marginBottom: 6 }}>Lead magnets</h2>
      <p className="muted noprint">Free downloads that earn a conversation. People comment the reply word, you send the download in a message and invite them to a chat. Print any of them as a PDF.</p>
      <Pills<"library" | "ready" | "builder"> value={mode} onChange={setMode} items={[{ id: "library", label: "The 20 documents" }, { id: "ready", label: "Ready made" }, { id: "builder", label: "Magnet builder" }]} />
      {mode === "library" ? (
        <LeadMagnetLibrary />
      ) : mode === "ready" ? (
        <div className="grid2">
          <div>
            {MAGNETS.map((m) => (
              <div className="out noprint" key={m.title}>
                <div style={{ fontWeight: 900, fontSize: 20 }}>{m.title}</div>
                <div className="muted" style={{ fontWeight: 700, margin: "2px 0 8px" }}>For {m.audience.toLowerCase()}, reply word {m.word}</div>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <button className="btn" style={{ padding: "4px 12px", fontSize: 14 }} onClick={() => setOpen(m)}>Open</button>
                  <CopyBtn text={promo(m)} label="Copy promo post" />
                </div>
              </div>
            ))}
          </div>
          <div>
            {open ? (
              <div className="card">
                <div className="noprint" style={{ marginBottom: 10 }}><PrintBtn /></div>
                <div style={{ fontWeight: 900, color: ACCENT, letterSpacing: ".1em", textTransform: "uppercase", fontSize: 13 }}>Tailored Recruitment Partners</div>
                <h3 style={{ fontSize: 32, margin: "4px 0 10px" }}>{open.title}</h3>
                <p style={{ fontWeight: 600 }}>{open.hook}</p>
                <ol style={{ paddingLeft: 22, fontWeight: 600, lineHeight: 1.8 }}>{open.items.map((i) => (<li key={i}>{i}</li>))}</ol>
                <p style={{ fontWeight: 700, marginTop: 14 }}>Want a hand with any of it? Message Jill or Jane for a friendly chat.</p>
              </div>
            ) : <div className="card">Open any of the six to read it and print it.</div>}
          </div>
        </div>
      ) : (
        <div className="grid2">
          <div className="card">
            <Field label="Topic" value={f.topic} onChange={set("topic")} placeholder="How to write a job advert that gets replies" />
            <Select label="Who it is for" value={f.audience} onChange={set("audience")} options={["Employers", "Candidates", "Both"]} />
            <Select label="Format" value={f.format} onChange={set("format")} options={["Checklist", "Template", "Short guide", "Script"]} />
            <Field label="What it should cover" value={f.points} onChange={set("points")} area />
            <Field label="Reply word" value={f.replyWord} onChange={set("replyWord")} />
            <WriteBtn busy={w.busy} disabled={!f.topic.trim()} idle="Build the lead magnet" onClick={() => w.run(f)} />
            {w.err && <div className="err">{w.err}</div>}
          </div>
          <div>
            {w.sections.length > 0 && <div className="noprint" style={{ marginBottom: 10 }}><PrintBtn /></div>}
            <Results sections={w.sections} />
          </div>
        </div>
      )}
    </div>
  );
}

/* ============ How to do lead magnets (for businesses) ============ */

const LM_STEPS: [string, string][] = [
  ["Pick one problem", "Choose one thing your ideal customer is stuck on this month. A lead magnet that solves one small problem beats a big guide nobody finishes."],
  ["Choose a format you can finish", "A one page checklist, a template, a short video or a five day email course. Pick the one you can make this week."],
  ["Make it useful on its own", "Give away something you would be happy to be paid for. People judge your paid work by your free work."],
  ["Give it a plain name", "Say what it is and who it is for, for example The first week plan for new starters."],
  ["Choose how people ask for it", "On social media, ask them to comment a word and send it in a message. On a page, use a short form with name and email and a clear line about what they will receive."],
  ["Say thank you straight away", "Send it within minutes, with one friendly line inviting them to reply with a question."],
  ["Follow up kindly", "Two days later, ask how they got on. A week later, mention how you could help. Then stop."],
  ["Count what happens", "Note how many asked, how many replied and how many became a conversation. Keep what works and change what does not."],
];

export function LeadMagnetHowToTool() {
  const [mode, setMode] = useState<"steps" | "course" | "workshop">("steps");
  const course = useWriter("howto-course");
  const shop = useWriter("howto-workshop");
  const [f, setF] = useState({ business: "", audience: "", topic: "", know: "" });
  const set = (k: keyof typeof f) => (v: string) => setF({ ...f, [k]: v });
  const cur = mode === "course" ? course : shop;
  return (
    <div>
      <h2 style={{ fontSize: 28, marginBottom: 6 }}>How to do lead magnets</h2>
      <p className="muted noprint">For TRC's business clients: the instructions, then a builder for a mini course or a workshop they can use to attract customers.</p>
      <Pills<"steps" | "course" | "workshop"> value={mode} onChange={setMode} items={[{ id: "steps", label: "Instructions" }, { id: "course", label: "Mini course builder" }, { id: "workshop", label: "Workshop builder" }]} />
      {mode === "steps" ? (
        <div>
          <div className="noprint" style={{ marginBottom: 10 }}><PrintBtn /></div>
          <div className="grid2">
            {LM_STEPS.map(([t, x], i) => (
              <div className="card" key={t} style={{ breakInside: "avoid" }}>
                <div style={{ fontWeight: 900, color: ACCENT }}>Step {i + 1}</div>
                <h3 style={{ fontSize: 22, margin: "2px 0 6px" }}>{t}</h3>
                <p style={{ fontWeight: 600, margin: 0 }}>{x}</p>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="grid2">
          <div className="card">
            <Field label="Their business type" value={f.business} onChange={set("business")} placeholder="Accountancy practice" />
            <Field label="Who they want to attract" value={f.audience} onChange={set("audience")} />
            <Field label="Topic" value={f.topic} onChange={set("topic")} />
            <Field label="What they know best" value={f.know} onChange={set("know")} area />
            <WriteBtn busy={cur.busy} disabled={!f.business.trim() || !f.topic.trim()} idle={mode === "course" ? "Build the mini course" : "Build the workshop"} onClick={() => cur.run(f)} />
            {cur.err && <div className="err">{cur.err}</div>}
          </div>
          <div>
            {cur.sections.length > 0 && <div className="noprint" style={{ marginBottom: 10 }}><PrintBtn /></div>}
            <Results sections={cur.sections} />
          </div>
        </div>
      )}
    </div>
  );
}

