import { useEffect, useRef, useState } from "react";
import { Link } from "wouter";

const BASE = import.meta.env.BASE_URL;
// White page, black writing, Tailored Recruitment Partners colours for accents. BRAND and YELLOW are fills, ACCENT is the deeper teal for text on white.
const BRAND = "#59c3bd";
const ACCENT = "#1e6f69";
const YELLOW = "#f5c746";
const INK = "#000000";

// cybersuite.com/trpmarketingsuite : the marketing tools for Tailored Recruitment Partners (TRC).

type Section = { title: string; text: string };

const TABS = [
  { id: "advert", label: "Job advert to post" },
  { id: "post", label: "Post writer" },
  { id: "tips", label: "Tips bank" },
  { id: "testimonial", label: "Testimonial maker" },
  { id: "salary", label: "Salary card" },
  { id: "team", label: "Meet the team" },
  { id: "podcast", label: "Podcast" },
  { id: "season", label: "Hiring year" },
  { id: "leads", label: "Employer leads" },
  { id: "scripts", label: "DM scripts" },
  { id: "report", label: "Monthly report" },
] as const;
type TabId = (typeof TABS)[number]["id"];

const CSS = `
.tms{font-family:'League Spartan',sans-serif;color:${INK};background:#fff}
.tms *{box-sizing:border-box}
.tms h1,.tms h2,.tms h3{font-weight:900;line-height:1.05}
.tms .field{display:block;margin:0 0 12px}
.tms .field span{display:block;font-weight:800;font-size:14px;letter-spacing:.03em;margin-bottom:4px}
.tms input[type=text],.tms input[type=number],.tms textarea,.tms select{width:100%;border:2px solid ${INK};border-radius:10px;padding:10px 12px;font:600 16px 'League Spartan',sans-serif;color:${INK};background:#fff}
.tms textarea{min-height:92px;resize:vertical}
.tms input:focus,.tms textarea:focus,.tms select:focus,.tms button:focus-visible{outline:3px solid ${BRAND};outline-offset:2px}
.tms .btn{border:2px solid ${INK};background:${BRAND};color:${INK};font:900 16px 'League Spartan',sans-serif;padding:10px 18px;border-radius:999px;cursor:pointer}
.tms .btn:hover{background:${YELLOW}}
.tms .btn.ghost{background:#fff}
.tms .btn:disabled{opacity:.5;cursor:default}
.tms .card{border:3px solid ${INK};border-radius:14px;padding:18px;background:#fff}
.tms .out{border:2px solid ${INK};border-left:10px solid ${BRAND};border-radius:10px;padding:14px 16px;margin:0 0 14px;background:#fff}
.tms .out pre{white-space:pre-wrap;font:600 16px/1.5 'League Spartan',sans-serif;margin:8px 0 0}
.tms .pill{border:2px solid ${INK};border-radius:999px;padding:7px 14px;font:800 14px 'League Spartan',sans-serif;background:#fff;color:${INK};cursor:pointer;white-space:nowrap}
.tms .pill.on{background:${BRAND}}
.tms .grid2{display:grid;gap:18px;grid-template-columns:repeat(auto-fit,minmax(300px,1fr))}
.tms .bar{height:14px;background:linear-gradient(90deg,${BRAND} 70%,${YELLOW} 70%)}
.tms .muted{color:#000;opacity:.65}
.tms .err{border:2px solid #b00020;border-radius:10px;padding:10px 12px;font-weight:800;color:#b00020;margin:10px 0}
@media print{.tms .noprint{display:none!important}.tms .printonly{display:block!important}}
.tms .printonly{display:none}
`;

function Field(p: { label: string; value: string; onChange: (v: string) => void; area?: boolean; placeholder?: string }) {
  return (
    <label className="field">
      <span>{p.label}</span>
      {p.area ? (
        <textarea value={p.value} placeholder={p.placeholder} onChange={(e) => p.onChange(e.target.value)} />
      ) : (
        <input type="text" value={p.value} placeholder={p.placeholder} onChange={(e) => p.onChange(e.target.value)} />
      )}
    </label>
  );
}

function CopyBtn({ text, label = "Copy" }: { text: string; label?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      className="btn ghost"
      style={{ padding: "4px 12px", fontSize: 14 }}
      onClick={async () => {
        try { await navigator.clipboard.writeText(text); } catch { /* clipboard blocked */ }
        setDone(true);
        setTimeout(() => setDone(false), 1400);
      }}
    >
      {done ? "Copied" : label}
    </button>
  );
}

function Results({ sections }: { sections: Section[] }) {
  return (
    <div>
      {sections.map((s, i) => (
        <div className="out" key={i}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "center" }}>
            <h3 style={{ fontSize: 20 }}>{s.title}</h3>
            <CopyBtn text={s.text} />
          </div>
          <pre>{s.text}</pre>
        </div>
      ))}
    </div>
  );
}

function useWriter(tool: string) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [sections, setSections] = useState<Section[]>([]);
  async function run(fields: Record<string, string>) {
    setBusy(true); setErr("");
    try {
      const r = await fetch(`${BASE}api/trp-suite/generate`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ tool, fields }) });
      const d = (await r.json()) as { sections?: Section[]; error?: string };
      if (!r.ok || !d.sections) throw new Error(d.error || "Could not write that");
      setSections(d.sections);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Could not write that");
    } finally {
      setBusy(false);
    }
  }
  return { busy, err, sections, run };
}

/* ---------- graphics ---------- */

function wrap(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxW: number, lh: number, maxLines = 30): number {
  const words = text.split(/\s+/);
  let line = "";
  let lines = 0;
  for (const w of words) {
    const test = line ? line + " " + w : w;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, y); y += lh; lines++; line = w;
      if (lines >= maxLines) return y;
    } else line = test;
  }
  if (line) { ctx.fillText(line, x, y); y += lh; }
  return y;
}

function loadImg(src: string): Promise<HTMLImageElement | null> {
  return new Promise((res) => {
    const im = new Image();
    im.crossOrigin = "anonymous";
    im.onload = () => res(im);
    im.onerror = () => res(null);
    im.src = src;
  });
}

async function frame(canvas: HTMLCanvasElement, kicker: string) {
  try { await document.fonts.load("900 40px 'League Spartan'"); await document.fonts.load("700 40px 'League Spartan'"); } catch { /* font stays fallback */ }
  const ctx = canvas.getContext("2d")!;
  canvas.width = 1080; canvas.height = 1350;
  ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, 1080, 1350);
  ctx.fillStyle = BRAND; ctx.fillRect(0, 0, 756, 26);
  ctx.fillStyle = YELLOW; ctx.fillRect(756, 0, 324, 26);
  ctx.fillStyle = INK; ctx.textBaseline = "alphabetic";
  ctx.font = "900 30px 'League Spartan', sans-serif";
  ctx.fillStyle = ACCENT;
  ctx.fillText(kicker.toUpperCase(), 72, 110);
  const logo = await loadImg(`${BASE}trp-logo.png`);
  if (logo) {
    const h = 110; const w = (logo.width / logo.height) * h;
    ctx.drawImage(logo, 1080 - 72 - w, 1350 - 72 - h, w, h);
  }
  ctx.fillStyle = INK;
  ctx.font = "800 26px 'League Spartan', sans-serif";
  ctx.fillText("Tailored Recruitment Partners", 72, 1350 - 100);
  ctx.fillStyle = BRAND; ctx.fillRect(72, 1350 - 80, 220, 10);
  ctx.fillStyle = YELLOW; ctx.fillRect(292, 1350 - 80, 70, 10);
  return ctx;
}

function Graphic({ draw, name }: { draw: (c: HTMLCanvasElement) => Promise<void>; name: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [ver, setVer] = useState(0);
  useEffect(() => { if (ref.current) void draw(ref.current); /* eslint-disable-next-line */ }, [ver, draw]);
  return (
    <div>
      <canvas ref={ref} style={{ width: "100%", maxWidth: 420, border: `3px solid ${INK}`, borderRadius: 12, display: "block" }} />
      <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
        <button className="btn" onClick={() => setVer((v) => v + 1)}>Refresh</button>
        <button className="btn ghost" onClick={() => ref.current?.toBlob((b) => { if (!b) return; const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = `${name}.png`; a.click(); }, "image/png")}>Download PNG</button>
      </div>
    </div>
  );
}

/* ---------- tools ---------- */

function AdvertTool() {
  const w = useWriter("advert");
  const [f, setF] = useState({ role: "", location: "", type: "Permanent", pay: "", sector: "", points: "", replyWord: "APPLY" });
  const set = (k: keyof typeof f) => (v: string) => setF({ ...f, [k]: v });
  return (
    <div className="grid2">
      <div className="card">
        <h2 style={{ fontSize: 28, marginBottom: 6 }}>Job advert to post</h2>
        <p className="muted" style={{ marginBottom: 14 }}>Paste a live vacancy and get a LinkedIn post, Facebook post, Instagram caption, five story frames and a reel idea.</p>
        <Field label="Role" value={f.role} onChange={set("role")} placeholder="Finance Manager" />
        <Field label="Location" value={f.location} onChange={set("location")} placeholder="Leeds" />
        <label className="field"><span>Contract type</span>
          <select value={f.type} onChange={(e) => set("type")(e.target.value)}><option>Permanent</option><option>Temporary</option><option>Contract</option></select>
        </label>
        <Field label="Pay (only what is on the advert)" value={f.pay} onChange={set("pay")} placeholder="Up to the figure in the advert" />
        <Field label="Sector" value={f.sector} onChange={set("sector")} placeholder="Finance, HR, procurement" />
        <Field label="What makes it a good role" value={f.points} onChange={set("points")} area placeholder="Hybrid, a growing business, great team, benefits" />
        <Field label="Reply word" value={f.replyWord} onChange={set("replyWord")} />
        <button className="btn" disabled={w.busy || !f.role.trim()} onClick={() => w.run(f)}>{w.busy ? "Writing" : "Write the posts"}</button>
        {w.err && <div className="err">{w.err}</div>}
      </div>
      <Results sections={w.sections} />
    </div>
  );
}

function PostTool() {
  const w = useWriter("post");
  const [f, setF] = useState({ idea: "", audience: "Employers", extra: "", replyWord: "HIRE" });
  const set = (k: keyof typeof f) => (v: string) => setF({ ...f, [k]: v });
  return (
    <div className="grid2">
      <div className="card">
        <h2 style={{ fontSize: 28, marginBottom: 6 }}>Post writer</h2>
        <p className="muted" style={{ marginBottom: 14 }}>Give it a hook or an idea and get the post for all three platforms in Jill's voice.</p>
        <Field label="Hook or idea" value={f.idea} onChange={set("idea")} area placeholder="Fifty years of recruiting between the two of us, and we still pick up the phone" />
        <label className="field"><span>Who is it for</span>
          <select value={f.audience} onChange={(e) => set("audience")(e.target.value)}><option>Employers</option><option>Candidates</option><option>Both</option></select>
        </label>
        <Field label="Extra detail (true facts only)" value={f.extra} onChange={set("extra")} area />
        <Field label="Reply word" value={f.replyWord} onChange={set("replyWord")} />
        <button className="btn" disabled={w.busy || !f.idea.trim()} onClick={() => w.run(f)}>{w.busy ? "Writing" : "Write the post"}</button>
        {w.err && <div className="err">{w.err}</div>}
      </div>
      <Results sections={w.sections} />
    </div>
  );
}

type Tip = { cat: "Employers" | "Candidates" | "Behind the desk"; hook: string; body: string[]; q: string; word: string };
const TIPS: Tip[] = [
  { cat: "Employers", hook: "I have probably recruited for a business like yours before.", body: ["Twenty six years across HR, finance, marketing, procurement and supply chain will do that.", "It means I already know the questions to ask before you have written the job advert."], q: "What was the last role that took you longer to fill than you planned?", word: "HIRE" },
  { cat: "Employers", hook: "Three weeks to make an offer, then wondering why they took another job.", body: ["Good candidates are rarely on the market for long. They are usually talking to three businesses at once.", "A quick, clear process is the cheapest advantage you will ever get."], q: "How long does your hiring process take from first interview to offer?", word: "FAST" },
  { cat: "Employers", hook: "Big agencies pass your vacancy round five consultants. Mine goes to one person. Me.", body: ["One point of contact means you tell the story once.", "It also means whoever rings the candidate knows exactly why your business is a good place to work."], q: "How many people do you currently have to brief when you hire?", word: "ONE" },
  { cat: "Employers", hook: "What does a bad hire cost? Ask the person who signed off the invoice.", body: ["The salary is the start of it. Add the time spent managing, the team who pick up the slack and the second round of recruiting.", "Taking another week to find the right person is nearly always the cheaper option."], q: "What is the most useful thing a bad hire has ever taught you?", word: "COST" },
  { cat: "Employers", hook: "Salary benchmarking sounds dull until you lose your best finance manager over two thousand pounds.", body: ["I check what the market is paying before a vacancy goes live.", "It takes a short call and saves you an awkward resignation meeting later."], q: "When did you last check your salaries against the market?", word: "BENCH" },
  { cat: "Employers", hook: "Temp, contract or permanent? Three questions that settle it in two minutes.", body: ["How long does the work last? How quickly do you need someone? Does the role need to grow with the business?", "Answer those honestly and the right contract type nearly picks itself."], q: "Which kind of contract has worked best for your business so far?", word: "TYPE" },
  { cat: "Employers", hook: "You do not need a big HR team to hire like a big company.", body: ["You need a clear job description, a quick process and someone to ring candidates back.", "I can be that someone, and you only deal with me."], q: "Who looks after hiring in your business at the moment?", word: "TEAM" },
  { cat: "Employers", hook: "Quiet month for hiring? Good time to fix your job descriptions.", body: ["Most of them were written years ago and copied from the last one.", "A tidy, honest description brings in better applicants in the busy season."], q: "When was your oldest job description last updated?", word: "JD" },
  { cat: "Candidates", hook: "Your CV gets about six seconds. Where is yours spending them?", body: ["Put your latest role, your best result and your location where a busy reader will see them first.", "Everything else can sit underneath."], q: "What is the first thing on your CV that someone sees?", word: "CV" },
  { cat: "Candidates", hook: "Interview nerves are normal. This is what I tell every candidate in the car park.", body: ["You are not being examined. You are working out whether this is a good place to spend your days too.", "Ask a question you actually want the answer to and the nerves settle."], q: "What is the question you always wish you had asked at an interview?", word: "NERVES" },
  { cat: "Candidates", hook: "Salary conversations: say the number first, and say it kindly.", body: ["Know your range before you walk in and give a figure you would be happy to get.", "If it is higher than their budget, I would rather you heard that early than at offer stage."], q: "Have you ever been brave enough to name your number first?", word: "PAY" },
  { cat: "Candidates", hook: "I still meet my candidates in person. Yes, in this decade.", body: ["Teams calls are handy, but a coffee shop chat tells me what a CV cannot.", "I find out what you like, what you dislike and what a good Monday looks like for you."], q: "What would you want a recruiter to know about you that a CV never says?", word: "MEET" },
  { cat: "Candidates", hook: "Five things I look for on a CV before I pick up the phone.", body: ["Clear dates, a short profile, results with numbers, the right keywords and no spelling mistakes.", "Get those five right and you are ahead of most of the pile."], q: "Which of those five is the hardest for you to get right?", word: "FIVE" },
  { cat: "Candidates", hook: "Thinking about changing career at forty? Read this first.", body: ["Your experience is worth more than you think. Employers pay for judgement and a calm head.", "The trick is to describe what you have done in words the new industry uses."], q: "What would you do for a living if you could start again tomorrow?", word: "CHANGE" },
  { cat: "Behind the desk", hook: "I opened this business at my dining room table with a laptop and a phone.", body: ["I wanted to do the school run and still be good at my job.", "I was fully expecting to work alone, and then Jane walked in six months later and never left."], q: "Where did your own business start?", word: "START" },
  { cat: "Behind the desk", hook: "My business partner is also one of my dearest friends. Here is what keeps it working.", body: ["We say the awkward thing out loud on the day it happens.", "Nothing gets saved up for a meeting, and it saves a lot of sulking."], q: "What is the best rule you have ever set at work?", word: "RULE" },
  { cat: "Behind the desk", hook: "Two women, one office in Morley, 26 years of placing people.", body: ["We are independent, so nobody tells us who to call or how long to spend on a vacancy.", "That freedom is why a client rings and gets one of us."], q: "What is the best thing about working for yourself?", word: "TWO" },
  { cat: "Behind the desk", hook: "Ten years ago I recruited three directors for a start up. They now employ over thirty people.", body: ["I still recruit for them. Watching a business grow like that is the best part of my job.", "I like to think I played a small part in it."], q: "What is the proudest moment in your own working life so far?", word: "PROUD" },
];

function TipsTool() {
  const [cat, setCat] = useState<string>("All");
  const [pick, setPick] = useState<Tip | null>(null);
  const list = TIPS.filter((t) => cat === "All" || t.cat === cat);
  const tags = "#leedsrecruitment #morleybusiness #yorkshirejobs #leedshr #westyorkshirebusiness";
  const caption = (t: Tip) => `${t.hook}\n\n${t.body.join("\n\n")}\n\n${t.q}\n\nComment ${t.word}\n\n${tags}`;
  const draw = async (c: HTMLCanvasElement) => {
    if (!pick) return;
    const ctx = await frame(c, pick.cat);
    ctx.fillStyle = INK;
    ctx.font = "900 78px 'League Spartan', sans-serif";
    wrap(ctx, pick.hook, 72, 270, 936, 88, 9);
    ctx.fillStyle = BRAND; ctx.fillRect(72, 1050, 160, 14);
  };
  return (
    <div>
      <h2 style={{ fontSize: 28, marginBottom: 6 }}>Tips bank</h2>
      <p className="muted" style={{ marginBottom: 12 }}>Ready to post. Every caption ends with a question, a reply word and five area hashtags. Check any fact is true for TRC before it goes out.</p>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 14 }}>
        {["All", "Employers", "Candidates", "Behind the desk"].map((c) => (
          <button key={c} className={`pill ${cat === c ? "on" : ""}`} onClick={() => setCat(c)}>{c}</button>
        ))}
      </div>
      <div className="grid2">
        <div>
          {list.map((t, i) => (
            <div className="out" key={i}>
              <div style={{ fontWeight: 900, fontSize: 20 }}>{t.hook}</div>
              <div className="muted" style={{ margin: "4px 0 8px", fontWeight: 700 }}>{t.cat}</div>
              <div style={{ display: "flex", gap: 8 }}>
                <CopyBtn text={caption(t)} label="Copy caption" />
                <button className="btn" style={{ padding: "4px 12px", fontSize: 14 }} onClick={() => setPick(t)}>Make graphic</button>
              </div>
            </div>
          ))}
        </div>
        <div>
          {pick ? (
            <div>
              <div className="out"><pre>{caption(pick)}</pre></div>
              <Graphic draw={draw} name="trc-tip" />
            </div>
          ) : (
            <div className="card">Choose Make graphic on any tip to see the post and download the picture.</div>
          )}
        </div>
      </div>
    </div>
  );
}

function TestimonialTool() {
  const w = useWriter("testimonial");
  const [f, setF] = useState({ quote: "", who: "", role: "", side: "Employer", replyWord: "REVIEW" });
  const [ok, setOk] = useState(false);
  const set = (k: keyof typeof f) => (v: string) => setF({ ...f, [k]: v });
  const draw = async (c: HTMLCanvasElement) => {
    const ctx = await frame(c, "What clients say");
    ctx.fillStyle = BRAND; ctx.font = "900 220px 'League Spartan', sans-serif"; ctx.fillText("“", 64, 330);
    ctx.fillStyle = INK; ctx.font = "800 60px 'League Spartan', sans-serif";
    const end = wrap(ctx, f.quote || "Your testimonial appears here.", 72, 420, 936, 74, 12);
    ctx.fillStyle = ACCENT; ctx.font = "900 38px 'League Spartan', sans-serif";
    ctx.fillText(f.who || "Name", 72, Math.min(end + 50, 1100));
    ctx.fillStyle = INK; ctx.font = "700 30px 'League Spartan', sans-serif";
    ctx.fillText(f.role, 72, Math.min(end + 96, 1146));
  };
  return (
    <div className="grid2">
      <div className="card">
        <h2 style={{ fontSize: 28, marginBottom: 6 }}>Testimonial maker</h2>
        <p className="muted" style={{ marginBottom: 14 }}>A branded graphic and captions for a client or candidate review. The quote stays exactly as you type it.</p>
        <Field label="Their words" value={f.quote} onChange={set("quote")} area />
        <Field label="Name" value={f.who} onChange={set("who")} />
        <Field label="Their role or business" value={f.role} onChange={set("role")} />
        <label className="field"><span>Employer or candidate</span>
          <select value={f.side} onChange={(e) => set("side")(e.target.value)}><option>Employer</option><option>Candidate</option></select>
        </label>
        <Field label="Reply word" value={f.replyWord} onChange={set("replyWord")} />
        <label style={{ display: "flex", gap: 8, alignItems: "center", fontWeight: 800, marginBottom: 12 }}>
          <input type="checkbox" checked={ok} onChange={(e) => setOk(e.target.checked)} /> I have their permission to share this
        </label>
        <button className="btn" disabled={w.busy || !ok || !f.quote.trim()} onClick={() => w.run(f)}>{w.busy ? "Writing" : "Write the captions"}</button>
        {w.err && <div className="err">{w.err}</div>}
        <div style={{ marginTop: 18 }}><Results sections={w.sections} /></div>
      </div>
      <Graphic draw={draw} name="trc-testimonial" />
    </div>
  );
}

function SalaryTool() {
  const [f, setF] = useState({ role: "", range: "", place: "Leeds", note: "" });
  const set = (k: keyof typeof f) => (v: string) => setF({ ...f, [k]: v });
  const draw = async (c: HTMLCanvasElement) => {
    const ctx = await frame(c, "Salary guide");
    ctx.fillStyle = INK; ctx.font = "900 92px 'League Spartan', sans-serif";
    const y = wrap(ctx, f.role || "Role title", 72, 280, 936, 98, 3);
    ctx.fillStyle = BRAND; ctx.fillRect(72, y + 6, 200, 16);
    ctx.fillStyle = ACCENT; ctx.font = "900 120px 'League Spartan', sans-serif";
    const y2 = wrap(ctx, f.range || "Salary range", 72, y + 170, 936, 130, 2);
    ctx.fillStyle = INK; ctx.font = "800 40px 'League Spartan', sans-serif";
    ctx.fillText(f.place, 72, y2 + 20);
    ctx.font = "700 40px 'League Spartan', sans-serif";
    wrap(ctx, f.note, 72, y2 + 100, 936, 54, 6);
  };
  return (
    <div className="grid2">
      <div className="card">
        <h2 style={{ fontSize: 28, marginBottom: 6 }}>Salary card</h2>
        <p className="muted" style={{ marginBottom: 14 }}>A clean graphic for a role you place. Only type figures you can stand behind and say where they come from in the note.</p>
        <Field label="Role" value={f.role} onChange={set("role")} placeholder="Payroll Manager" />
        <Field label="Salary range" value={f.range} onChange={set("range")} placeholder="£00,000 to £00,000" />
        <Field label="Area" value={f.place} onChange={set("place")} />
        <Field label="Note" value={f.note} onChange={set("note")} area placeholder="Based on roles I have placed this year" />
      </div>
      <Graphic draw={draw} name="trc-salary-card" />
    </div>
  );
}

function TeamTool() {
  const [f, setF] = useState({ name: "", role: "", words: "", line: "" });
  const [photo, setPhoto] = useState<string>("");
  const set = (k: keyof typeof f) => (v: string) => setF({ ...f, [k]: v });
  const draw = async (c: HTMLCanvasElement) => {
    const ctx = await frame(c, "Meet the team");
    const im = photo ? await loadImg(photo) : null;
    const x = 72, y = 160, w = 936, h = 640;
    ctx.fillStyle = "#eee"; ctx.fillRect(x, y, w, h);
    if (im) {
      const s = Math.max(w / im.width, h / im.height);
      const sw = w / s, sh = h / s;
      ctx.drawImage(im, (im.width - sw) / 2, (im.height - sh) / 3, sw, sh, x, y, w, h);
    }
    ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.strokeRect(x, y, w, h);
    ctx.fillStyle = INK; ctx.font = "900 84px 'League Spartan', sans-serif";
    ctx.fillText(f.name || "Name", 72, 910);
    ctx.fillStyle = ACCENT; ctx.font = "800 44px 'League Spartan', sans-serif";
    ctx.fillText(f.role, 72, 968);
    ctx.fillStyle = INK; ctx.font = "800 40px 'League Spartan', sans-serif";
    ctx.fillText(f.words, 72, 1030);
    ctx.font = "700 36px 'League Spartan', sans-serif";
    wrap(ctx, f.line, 72, 1086, 936, 46, 3);
  };
  return (
    <div className="grid2">
      <div className="card">
        <h2 style={{ fontSize: 28, marginBottom: 6 }}>Meet the team</h2>
        <p className="muted" style={{ marginBottom: 14 }}>Turn a content day portrait into a profile post for Jill or Jane.</p>
        <label className="field"><span>Photo</span>
          <input type="file" accept="image/*" onChange={(e) => { const file = e.target.files?.[0]; if (file) setPhoto(URL.createObjectURL(file)); }} />
        </label>
        <Field label="Name" value={f.name} onChange={set("name")} />
        <Field label="Role" value={f.role} onChange={set("role")} placeholder="Director" />
        <Field label="Three words" value={f.words} onChange={set("words")} placeholder="Organised, team player, fun" />
        <Field label="A line in their own words" value={f.line} onChange={set("line")} area />
      </div>
      <Graphic draw={draw} name="trc-meet-the-team" />
    </div>
  );
}

function PodcastTool() {
  const [mode, setMode] = useState<"plan" | "week">("plan");
  const plan = useWriter("podcast-plan");
  const week = useWriter("episode-week");
  const [p, setP] = useState({ topic: "", audience: "Employers", guest: "", points: "" });
  const [e, setE] = useState({ title: "", summary: "", replyWord: "LISTEN" });
  const names = ["The Honest Hire", "Straight Talking Recruitment", "The Right People", "From the Dining Room Table", "Behind the Vacancy", "The Shortlist", "Offer Accepted", "Two Women and a Vacancy", "The Candid Candidate", "Hired and Honest"];
  const cur = mode === "plan" ? plan : week;
  return (
    <div>
      <h2 style={{ fontSize: 28, marginBottom: 6 }}>Podcast</h2>
      <div style={{ display: "flex", gap: 8, margin: "10px 0 14px", flexWrap: "wrap" }}>
        <button className={`pill ${mode === "plan" ? "on" : ""}`} onClick={() => setMode("plan")}>Episode planner</button>
        <button className={`pill ${mode === "week" ? "on" : ""}`} onClick={() => setMode("week")}>Episode to a week of content</button>
      </div>
      <div className="grid2">
        <div className="card">
          {mode === "plan" ? (
            <>
              <Field label="Topic" value={p.topic} onChange={(v) => setP({ ...p, topic: v })} placeholder="The real cost of a bad hire" />
              <label className="field"><span>Who is it for</span>
                <select value={p.audience} onChange={(ev) => setP({ ...p, audience: ev.target.value })}><option>Employers</option><option>Employees</option><option>Both</option></select>
              </label>
              <Field label="Guest, if any" value={p.guest} onChange={(v) => setP({ ...p, guest: v })} />
              <Field label="Points to cover" value={p.points} onChange={(v) => setP({ ...p, points: v })} area />
              <button className="btn" disabled={plan.busy || !p.topic.trim()} onClick={() => plan.run(p)}>{plan.busy ? "Planning" : "Plan the episode"}</button>
            </>
          ) : (
            <>
              <Field label="Episode title" value={e.title} onChange={(v) => setE({ ...e, title: v })} />
              <Field label="Summary or transcript" value={e.summary} onChange={(v) => setE({ ...e, summary: v })} area placeholder="Paste the summary or transcript here" />
              <Field label="Reply word" value={e.replyWord} onChange={(v) => setE({ ...e, replyWord: v })} />
              <button className="btn" disabled={week.busy || !e.summary.trim()} onClick={() => week.run(e)}>{week.busy ? "Writing" : "Make the week"}</button>
            </>
          )}
          {cur.err && <div className="err">{cur.err}</div>}
          <h3 style={{ fontSize: 20, margin: "20px 0 8px" }}>Name ideas</h3>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {names.map((n) => (<span key={n} className="pill" style={{ cursor: "default", background: n === names[0] ? BRAND : "#fff" }}>{n}</span>))}
          </div>
        </div>
        <Results sections={cur.sections} />
      </div>
    </div>
  );
}

const SEASONS = [
  { m: "January and February", mood: "Building up", focus: "Introductions, the dining room story, meet the team, podcast launch. Content days one and two.", ideas: ["Meet Jill and Jane", "The origin story", "What candidates ask me in January", "First podcast clip"] },
  { m: "March to June", mood: "Busy", focus: "Employer authority, proof and candidate tips with a clear reply word on every post.", ideas: ["Live vacancies as posts", "Testimonials", "Salary cards", "Hiring plan checklist"] },
  { m: "July and August", mood: "Quiet", focus: "Personality, podcast clips and fixing job descriptions. Plan the September rush.", ideas: ["Fix your job descriptions", "Summer podcast episodes", "Behind the desk", "September is coming"] },
  { m: "September to November", mood: "Busy", focus: "Market watch, salary benchmarking, hiring plans and thank you posts.", ideas: ["Live vacancies", "Market update in 30 seconds", "Offer accepted stories", "Year end hiring checklist"] },
  { m: "December", mood: "Quiet", focus: "Thank yous, the year in review and January resignation warnings.", ideas: ["Thank you to clients", "Year in review", "January resignations are coming", "Season countdown"] },
];

function SeasonTool() {
  return (
    <div>
      <h2 style={{ fontSize: 28, marginBottom: 6 }}>Hiring year</h2>
      <p className="muted" style={{ marginBottom: 14 }}>Built on TRC's real calendar: busy from March to June and September to November, quieter in July, August and December.</p>
      <div className="grid2">
        {SEASONS.map((s) => (
          <div className="card" key={s.m} style={{ borderLeft: `14px solid ${s.mood === "Busy" ? BRAND : YELLOW}` }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
              <h3 style={{ fontSize: 26 }}>{s.m}</h3>
              <span className="pill" style={{ cursor: "default", background: s.mood === "Busy" ? BRAND : YELLOW }}>{s.mood}</span>
            </div>
            <p style={{ margin: "10px 0", fontWeight: 700 }}>{s.focus}</p>
            <ul style={{ paddingLeft: 20, margin: 0, fontWeight: 700 }}>{s.ideas.map((i) => (<li key={i}>{i}</li>))}</ul>
          </div>
        ))}
      </div>
    </div>
  );
}

type Lead = { id: string; name: string; business: string; source: string; note: string; stage: string; added: string };
const STAGES: { id: string; label: string }[] = [
  { id: "spotted", label: "Spotted" },
  { id: "chatted", label: "Chatted" },
  { id: "call", label: "Call booked" },
  { id: "signed", label: "Signed" },
  { id: "later", label: "Not now" },
];

function LeadsTool() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [note, setNote] = useState("");
  const [f, setF] = useState({ name: "", business: "", source: "LinkedIn", note: "" });
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => {
    fetch(`${BASE}api/trp-suite/leads`).then((r) => r.json()).then((d: { leads?: Lead[] }) => { setLeads(d.leads ?? []); setLoaded(true); }).catch(() => {
      try { setLeads(JSON.parse(localStorage.getItem("trp-leads") || "[]")); } catch { /* none */ }
      setNote("Saving on this device only for now."); setLoaded(true);
    });
  }, []);
  function save(next: Lead[]) {
    setLeads(next);
    try { localStorage.setItem("trp-leads", JSON.stringify(next)); } catch { /* storage blocked */ }
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      fetch(`${BASE}api/trp-suite/leads`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ leads: next }) }).catch(() => setNote("Saving on this device only for now."));
    }, 500);
  }
  const add = () => {
    if (!f.name.trim() && !f.business.trim()) return;
    save([{ id: Math.random().toString(36).slice(2, 10), ...f, stage: "spotted", added: new Date().toISOString().slice(0, 10) }, ...leads]);
    setF({ name: "", business: "", source: f.source, note: "" });
  };
  const move = (id: string, dir: number) => save(leads.map((l) => {
    if (l.id !== id) return l;
    const i = STAGES.findIndex((s) => s.id === l.stage);
    const n = Math.max(0, Math.min(STAGES.length - 1, i + dir));
    return { ...l, stage: STAGES[n].id };
  }));
  return (
    <div>
      <h2 style={{ fontSize: 28, marginBottom: 6 }}>Employer leads</h2>
      <p className="muted" style={{ marginBottom: 12 }}>Every employer conversation from comments, messages and Jill's introductions, with a stage for each. The count of signed employers is the number to watch each month.</p>
      {note && <div className="err">{note}</div>}
      <div className="card" style={{ marginBottom: 16 }}>
        <div className="grid2">
          <Field label="Name" value={f.name} onChange={(v) => setF({ ...f, name: v })} />
          <Field label="Business" value={f.business} onChange={(v) => setF({ ...f, business: v })} />
          <label className="field"><span>Where from</span>
            <select value={f.source} onChange={(e) => setF({ ...f, source: e.target.value })}><option>LinkedIn</option><option>Facebook</option><option>Instagram</option><option>Jill introduction</option><option>Podcast</option><option>Other</option></select>
          </label>
          <Field label="Note" value={f.note} onChange={(v) => setF({ ...f, note: v })} />
        </div>
        <button className="btn" onClick={add}>Add lead</button>
      </div>
      {!loaded ? <p>Loading</p> : (
        <div style={{ display: "grid", gap: 14, gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))" }}>
          {STAGES.map((s) => {
            const col = leads.filter((l) => l.stage === s.id);
            return (
              <div key={s.id}>
                <div style={{ fontWeight: 900, fontSize: 20, borderBottom: `6px solid ${s.id === "signed" ? YELLOW : BRAND}`, paddingBottom: 4, marginBottom: 8 }}>{s.label} ({col.length})</div>
                {col.map((l) => (
                  <div key={l.id} className="out" style={{ padding: 10 }}>
                    <div style={{ fontWeight: 900 }}>{l.business || l.name}</div>
                    {l.business && l.name && <div style={{ fontWeight: 700 }}>{l.name}</div>}
                    <div className="muted" style={{ fontWeight: 700, fontSize: 14 }}>{l.source} &middot; {l.added}</div>
                    {l.note && <div style={{ fontSize: 15, fontWeight: 600, marginTop: 4 }}>{l.note}</div>}
                    <div style={{ display: "flex", gap: 6, marginTop: 8 }}>
                      <button className="btn ghost" style={{ padding: "2px 10px", fontSize: 14 }} onClick={() => move(l.id, -1)} aria-label="Move back">Back</button>
                      <button className="btn" style={{ padding: "2px 10px", fontSize: 14 }} onClick={() => move(l.id, 1)} aria-label="Move on">Next</button>
                      <button className="btn ghost" style={{ padding: "2px 10px", fontSize: 14 }} onClick={() => save(leads.filter((x) => x.id !== l.id))}>Remove</button>
                    </div>
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

const SCRIPTS: { cat: string; title: string; text: string }[] = [
  { cat: "Employers", title: "First reply to an employer enquiry", text: "Hi [name], thanks for getting in touch. I would love to hear about the role. What does the person need to do on a good day, and how soon do you need them? Then I can tell you honestly whether I am the right person to help." },
  { cat: "Employers", title: "When they ask what it costs", text: "Good question. It depends on the role and the contract type, so I would rather talk it through than guess. I can ring you for ten minutes this week. When suits you?" },
  { cat: "Employers", title: "When they already use an agency", text: "That is fine, plenty of my clients did too. If you ever have a vacancy that is taking longer than you would like, I will take it on personally, and you only deal with me." },
  { cat: "Employers", title: "Following up after a call", text: "Lovely to talk to you today, [name]. As promised, I will start looking for the [role] and come back to you with a shortlist. If anything changes on your side, message me here or ring me." },
  { cat: "Employers", title: "Gentle chase after silence", text: "Hi [name], I thought of you when I saw a strong [role] come onto the market. Still looking, or has that one been filled?" },
  { cat: "Employers", title: "Comment on a business owner's post", text: "That is a really good point about [topic]. I see it a lot when I am hiring across Yorkshire. Thanks for sharing it." },
  { cat: "Candidates", title: "First reply to a candidate", text: "Hi [name], lovely to hear from you. Tell me a bit about what you are looking for, and what a good job looks like for you. I would like to meet you in person if you are near Leeds." },
  { cat: "Candidates", title: "When they ask about salary", text: "I will give you an honest idea of the range for that role in Yorkshire. Do you have a figure in mind? Say it to me and I will tell you straight whether it is realistic." },
  { cat: "Candidates", title: "After an interview", text: "How did it go? Tell me what you liked, and anything you were unsure about, and I will pass it on and get you feedback." },
  { cat: "Candidates", title: "Unsuccessful application", text: "Thanks for your patience, [name]. It was not to be on this one, and I am sorry. I would like to keep you in mind, so can we have a quick catch up next week?" },
  { cat: "Comments", title: "Reply to a comment with the reply word", text: "Thanks for commenting, [name]. I will send you a message now with the details." },
  { cat: "Comments", title: "Reply to a congratulations", text: "Thank you [name], that means a lot. It is a joy to see it work out." },
  { cat: "Comments", title: "Reply to a disagreement", text: "Fair point, [name], and I can see why you think so. It is different in every business, which is why I always start by asking questions." },
  { cat: "Comments", title: "Reply to a share", text: "Thank you for sharing this, [name]. I hope it helps someone you know." },
];

function ScriptsTool() {
  const [cat, setCat] = useState("Employers");
  return (
    <div>
      <h2 style={{ fontSize: 28, marginBottom: 6 }}>DM and comment scripts</h2>
      <p className="muted" style={{ marginBottom: 12 }}>One voice for whoever looks after the inbox. Swap the square brackets for the real details.</p>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 14 }}>
        {["Employers", "Candidates", "Comments"].map((c) => (<button key={c} className={`pill ${cat === c ? "on" : ""}`} onClick={() => setCat(c)}>{c}</button>))}
      </div>
      {SCRIPTS.filter((s) => s.cat === cat).map((s) => (
        <div className="out" key={s.title}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "center" }}>
            <h3 style={{ fontSize: 20 }}>{s.title}</h3>
            <CopyBtn text={s.text} />
          </div>
          <pre>{s.text}</pre>
        </div>
      ))}
    </div>
  );
}

function ReportTool() {
  const [f, setF] = useState({ month: "", posts: "", stories: "", reach: "", followers: "", conv: "", calls: "", signed: "", wins: "", next: "" });
  const set = (k: keyof typeof f) => (v: string) => setF({ ...f, [k]: v });
  const rows: [string, string][] = [
    ["Posts published", f.posts], ["Stories published", f.stories], ["Reach", f.reach], ["New followers", f.followers],
    ["Employer conversations", f.conv], ["Calls booked", f.calls], ["Employers signed", f.signed],
  ];
  return (
    <div>
      <div className="noprint">
        <h2 style={{ fontSize: 28, marginBottom: 6 }}>Monthly report</h2>
        <p className="muted" style={{ marginBottom: 12 }}>Type in the month's numbers and print a one page report for the monthly catch up with Jill and Jane.</p>
        <div className="card" style={{ marginBottom: 16 }}>
          <div className="grid2">
            <Field label="Month" value={f.month} onChange={set("month")} placeholder="January 2027" />
            <Field label="Posts published" value={f.posts} onChange={set("posts")} />
            <Field label="Stories published" value={f.stories} onChange={set("stories")} />
            <Field label="Reach" value={f.reach} onChange={set("reach")} />
            <Field label="New followers" value={f.followers} onChange={set("followers")} />
            <Field label="Employer conversations" value={f.conv} onChange={set("conv")} />
            <Field label="Calls booked" value={f.calls} onChange={set("calls")} />
            <Field label="Employers signed" value={f.signed} onChange={set("signed")} />
          </div>
          <Field label="Wins this month" value={f.wins} onChange={set("wins")} area />
          <Field label="Next month" value={f.next} onChange={set("next")} area />
          <button className="btn" onClick={() => window.print()}>Print or save as PDF</button>
        </div>
      </div>
      <div className="card" style={{ maxWidth: 760 }}>
        <div className="bar" style={{ margin: "-18px -18px 18px", borderRadius: "10px 10px 0 0" }} />
        <div style={{ fontWeight: 900, letterSpacing: ".1em", color: ACCENT, fontSize: 14, textTransform: "uppercase" }}>Monthly report</div>
        <h2 style={{ fontSize: 40, margin: "4px 0 16px" }}>Tailored Recruitment Partners</h2>
        <div style={{ fontWeight: 800, fontSize: 22, marginBottom: 12 }}>{f.month || "Month"}</div>
        <div style={{ display: "grid", gap: 10, gridTemplateColumns: "repeat(auto-fit,minmax(150px,1fr))" }}>
          {rows.map(([k, v]) => (
            <div key={k} style={{ border: `2px solid ${INK}`, borderRadius: 10, padding: 10 }}>
              <div style={{ fontWeight: 900, fontSize: 32 }}>{v || "0"}</div>
              <div style={{ fontWeight: 700, fontSize: 14 }}>{k}</div>
            </div>
          ))}
        </div>
        {f.wins && (<><h3 style={{ fontSize: 22, margin: "18px 0 6px", borderBottom: `5px solid ${BRAND}`, display: "inline-block" }}>Wins</h3><p style={{ whiteSpace: "pre-wrap", fontWeight: 600 }}>{f.wins}</p></>)}
        {f.next && (<><h3 style={{ fontSize: 22, margin: "18px 0 6px", borderBottom: `5px solid ${YELLOW}`, display: "inline-block" }}>Next month</h3><p style={{ whiteSpace: "pre-wrap", fontWeight: 600 }}>{f.next}</p></>)}
        <div style={{ marginTop: 18, fontSize: 12, fontWeight: 700 }}>The Cyber Suite for Tailored Recruitment Partners</div>
      </div>
    </div>
  );
}

export default function TrpMarketingSuite() {
  const initial = (() => {
    const h = typeof window !== "undefined" ? window.location.hash.replace("#", "") : "";
    return (TABS.find((t) => t.id === h)?.id ?? "advert") as TabId;
  })();
  const [tab, setTab] = useState<TabId>(initial);
  const [logoOk, setLogoOk] = useState(true);
  useEffect(() => {
    const l = document.createElement("link");
    l.rel = "stylesheet";
    l.href = "https://fonts.googleapis.com/css2?family=League+Spartan:wght@400;600;700;800;900&display=swap";
    document.head.appendChild(l);
    return () => { l.remove(); };
  }, []);
  const go = (id: TabId) => { setTab(id); try { window.history.replaceState(null, "", `#${id}`); } catch { /* no history */ } };
  return (
    <div className="tms min-h-screen flex flex-col">
      <style>{CSS}</style>
      <div className="bar noprint" />
      <div className="noprint" style={{ maxWidth: 1100, width: "100%", margin: "0 auto", padding: "26px 18px 0" }}>
        <Link href="/trpsuite#suites" style={{ fontWeight: 900, fontSize: 13, letterSpacing: ".16em", textTransform: "uppercase", color: ACCENT }}>Tailored Recruitment Partners / Suites</Link>
        <div style={{ display: "flex", alignItems: "center", gap: 16, margin: "14px 0 18px" }}>
          {logoOk && <img src={`${BASE}trp-logo.png`} alt="Tailored Recruitment Partners" style={{ width: 84, height: 84, objectFit: "contain", border: `3px solid ${INK}`, borderRadius: 14 }} onError={() => setLogoOk(false)} />}
          <h1 style={{ fontSize: "clamp(32px,6vw,54px)" }}>Marketing <span style={{ color: ACCENT }}>Suite</span></h1>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 22 }}>
          {TABS.map((t) => (<button key={t.id} className={`pill ${tab === t.id ? "on" : ""}`} onClick={() => go(t.id)}>{t.label}</button>))}
        </div>
      </div>
      <div style={{ maxWidth: 1100, width: "100%", margin: "0 auto", padding: "0 18px 40px", flex: 1 }}>
        {tab === "advert" && <AdvertTool />}
        {tab === "post" && <PostTool />}
        {tab === "tips" && <TipsTool />}
        {tab === "testimonial" && <TestimonialTool />}
        {tab === "salary" && <SalaryTool />}
        {tab === "team" && <TeamTool />}
        {tab === "podcast" && <PodcastTool />}
        {tab === "season" && <SeasonTool />}
        {tab === "leads" && <LeadsTool />}
        {tab === "scripts" && <ScriptsTool />}
        {tab === "report" && <ReportTool />}
      </div>
      <footer className="noprint" style={{ textAlign: "center", fontSize: 12, padding: "22px 0", fontWeight: 700 }}>
        <div className="bar" style={{ marginBottom: 18 }} />
        &copy; 2026 Very Vanessa Media Group Ltd. All rights reserved.
      </footer>
    </div>
  );
}
