import { useState } from "react";
import { ACCENT, BASE, BRAND, CopyBtn, Field, Graphic, INK, Pills, PrintBtn, Results, Select, WriteBtn, YELLOW, downloadText, esc, frame, generate, loadImg, star, useStore, useWriter, wrap, type Section } from "./trp-kit";

/* ============ CV writer ============ */

type CvMode = "new" | "rewrite" | "recruiter" | "check";

export function CvTool() {
  const w = useWriter("cv");
  const [mode, setMode] = useState<CvMode>("new");
  const [f, setF] = useState({ name: "", role: "", about: "", jobs: "", skills: "", edu: "", interests: "", cv: "", notes: "", replyWord: "CV" });
  const set = (k: keyof typeof f) => (v: string) => setF({ ...f, [k]: v });
  const needs = mode === "new" ? f.jobs.trim() : f.cv.trim();
  return (
    <div>
      <h2 style={{ fontSize: 28, marginBottom: 6 }}>CV writer</h2>
      <p className="muted noprint">Four ways to use it. It only uses what you give it, so nothing is added that the candidate did not do.</p>
      <Pills<CvMode> value={mode} onChange={setMode} items={[
        { id: "new", label: "Write a CV from scratch" },
        { id: "rewrite", label: "Rewrite an existing CV" },
        { id: "recruiter", label: "Recruiter: tidy a candidate CV" },
        { id: "check", label: "Free CV health check" },
      ]} />
      <div className="grid2">
        <div className="card noprint">
          {mode === "new" && (<>
            <Field label="Name" value={f.name} onChange={set("name")} />
            <Field label="Role they are aiming for" value={f.role} onChange={set("role")} placeholder="Payroll Manager" />
            <Field label="A little about them" value={f.about} onChange={set("about")} area />
            <Field label="Jobs, newest first (title, employer, dates, what they did)" value={f.jobs} onChange={set("jobs")} area />
            <Field label="Skills" value={f.skills} onChange={set("skills")} area />
            <Field label="Education and training" value={f.edu} onChange={set("edu")} area />
            <Field label="Interests" value={f.interests} onChange={set("interests")} />
          </>)}
          {mode !== "new" && (<>
            <Field label={mode === "recruiter" ? "Role it is for" : "Role they are aiming for"} value={f.role} onChange={set("role")} />
            <Field label={mode === "recruiter" ? "Raw CV from the candidate" : "Paste the CV here"} value={f.cv} onChange={set("cv")} area />
            {mode === "recruiter" && <Field label="Your notes from the call" value={f.notes} onChange={set("notes")} area placeholder="Notice period, what they want, anything they said" />}
          </>)}
          <WriteBtn busy={w.busy} disabled={!needs} idle={mode === "check" ? "Check the CV" : "Write it"} onClick={() => w.run({ ...f, mode })} />
          {w.err && <div className="err">{w.err}</div>}
          {mode === "check" && <p className="muted" style={{ marginTop: 12 }}>For the free offer, post it with a reply word, then run each CV that comes in and send the reply it writes.</p>}
        </div>
        <div>
          {w.sections.length > 0 && <div className="noprint" style={{ marginBottom: 10 }}><PrintBtn /></div>}
          <Results sections={w.sections} />
        </div>
      </div>
    </div>
  );
}

/* ============ Employer / employee match up ============ */

const MQ: { q: string; a: [string, string, string, string]; topic: string }[] = [
  { topic: "Working style", q: "A good Monday morning looks like", a: ["Quiet start, emails first", "A quick team catch up, then crack on", "Straight into meetings and conversations", "Out and about meeting people"] },
  { topic: "Feedback", q: "Feedback is best given", a: ["In a formal review", "In a monthly one to one", "A quick word as it happens", "Constantly, no filter"] },
  { topic: "Pace", q: "The pace of work is", a: ["Steady and calm", "Busy with breathing space", "Fast, with deadlines", "Flat out and loving it"] },
  { topic: "Where work happens", q: "Work happens", a: ["In the office every day", "Mostly in the office", "Mostly from home", "Anywhere with wifi"] },
  { topic: "Rules", q: "The way things get done is", a: ["A clear process for everything", "Guidelines and good judgement", "Few rules, lots of trust", "Make it up as we go"] },
  { topic: "Progression", q: "Progression means", a: ["A stable role to master", "Slow and steady growth", "New responsibilities every year", "Promotion as fast as it is earned"] },
  { topic: "Team", q: "The team is", a: ["Independent, little chatter", "Friendly, mostly work", "Close, with the odd social", "Like a family"] },
  { topic: "Change", q: "Change is", a: ["Best avoided", "Fine with plenty of notice", "Part of the job", "The best bit"] },
];

function band(pct: number): { head: string; line: string } {
  if (pct >= 90) return { head: "A perfect match", line: "Book the interview before someone else does." };
  if (pct >= 75) return { head: "A lovely match", line: "A few things to talk through, and then it is a yes." };
  if (pct >= 55) return { head: "Plenty of common ground", line: "Worth a proper conversation about the gaps." };
  return { head: "Different worlds", line: "Better to find each of you a better fit." };
}

export function MatchTool() {
  const [emp, setEmp] = useState<number[]>(Array(MQ.length).fill(-1));
  const [can, setCan] = useState<number[]>(Array(MQ.length).fill(-1));
  const [word, setWord] = useState("MATCH");
  const done = emp.every((x) => x >= 0) && can.every((x) => x >= 0);
  const pts = done ? MQ.reduce((s, _q, i) => s + (1 - Math.abs(emp[i] - can[i]) / 3), 0) : 0;
  const pct = Math.round((pts / MQ.length) * 100);
  const b = band(pct);
  const diffs = done ? MQ.map((q, i) => ({ q, d: Math.abs(emp[i] - can[i]), i })).sort((x, y) => y.d - x.d) : [];
  const same = done ? MQ.filter((_q, i) => emp[i] === can[i]).map((q) => q.topic) : [];
  const draw = async (c: HTMLCanvasElement) => {
    const ctx = await frame(c, "Employer and employee match up");
    ctx.fillStyle = BRAND; ctx.beginPath(); ctx.arc(540, 520, 250, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = INK; ctx.textAlign = "center";
    ctx.font = "900 220px 'League Spartan', sans-serif";
    ctx.fillText(done ? `${pct}%` : "?%", 540, 580);
    ctx.font = "900 70px 'League Spartan', sans-serif";
    wrap(ctx, done ? b.head : "How well do you match?", 540, 900, 900, 78, 2);
    ctx.font = "700 40px 'League Spartan', sans-serif";
    if (done) { ctx.fillStyle = ACCENT; wrap(ctx, same.length ? `Matched on: ${same.slice(0, 3).join(", ")}` : `Biggest gap: ${diffs[0].q.topic}`, 540, 1040, 880, 52, 2); }
    ctx.textAlign = "left";
  };
  const caption = `I asked an employer and a candidate the same eight questions, to see how well they match. ${done ? `They scored ${pct}%. ${b.line}` : ""}\n\nWould the two of you get on?\n\nComment ${word} and I will send you the questions.\n\n#leedsrecruitment #morleybusiness #yorkshirejobs #leedshr #westyorkshirebusiness`;
  const col = (title: string, val: number[], setVal: (v: number[]) => void) => (
    <div className="card">
      <h3 style={{ fontSize: 22, marginBottom: 10 }}>{title}</h3>
      {MQ.map((q, i) => (
        <div key={q.q} style={{ marginBottom: 12 }}>
          <div style={{ fontWeight: 800, fontSize: 15, marginBottom: 4 }}>{i + 1}. {q.q}</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            {q.a.map((o, k) => (<button key={o} className={`pill ${val[i] === k ? "on" : ""}`} style={{ fontSize: 13, whiteSpace: "normal", textAlign: "left" }} onClick={() => { const n = [...val]; n[i] = k; setVal(n); }}>{o}</button>))}
          </div>
        </div>
      ))}
    </div>
  );
  return (
    <div>
      <h2 style={{ fontSize: 28, marginBottom: 6 }}>Employer and employee match up</h2>
      <p className="muted" style={{ marginBottom: 14 }}>A quick quiz. The employer describes the business, the candidate says what they want, and it scores how well they match. Good for a live demo, a post or a conversation starter.</p>
      <div className="grid2">{col("The employer says the business is", emp, setEmp)}{col("The candidate wants", can, setCan)}</div>
      <div className="grid2" style={{ marginTop: 18 }}>
        <div className="card">
          <h3 style={{ fontSize: 24 }}>{done ? `${pct}%: ${b.head}` : "Answer every question to see the score"}</h3>
          {done && (<>
            <p style={{ fontWeight: 700, margin: "6px 0" }}>{b.line}</p>
            <p style={{ fontWeight: 700 }}>Biggest difference: {diffs[0].q.topic}. {same.length > 0 ? `Matched exactly on ${same.join(", ")}.` : ""}</p>
          </>)}
          <Field label="Reply word" value={word} onChange={setWord} />
          <div className="out"><pre>{caption}</pre></div>
          <CopyBtn text={caption} label="Copy caption" />
          <button className="btn ghost" style={{ marginLeft: 8 }} onClick={() => { setEmp(Array(MQ.length).fill(-1)); setCan(Array(MQ.length).fill(-1)); }}>Start again</button>
        </div>
        <Graphic draw={draw} name="trc-match-up" />
      </div>
    </div>
  );
}

/* ============ Digital downloads ============ */

type Dl = { id: string; title: string; audience: string; kind: "Free" | "Paid"; price: string; link: string; points: string; content: string; promo: string; delivery: string };
const DL_IDEAS = [
  "The six second CV checklist", "Interview question prep sheet", "How to talk about salary: a script", "Job description starter template",
  "Hiring plan checklist for the year", "First week onboarding plan", "Notice period survival guide", "Reference check question list",
];

export function DownloadsTool() {
  const store = useStore<Dl[]>("downloads", []);
  const [f, setF] = useState({ title: "", audience: "Employers", kind: "Free", price: "", link: "", points: "", replyWord: "DOWNLOAD" });
  const [busy, setBusy] = useState("");
  const [err, setErr] = useState("");
  const set = (k: keyof typeof f) => (v: string) => setF({ ...f, [k]: v });
  const items = store.value;
  const add = () => {
    if (!f.title.trim()) return;
    store.set([{ id: Math.random().toString(36).slice(2, 10), title: f.title.trim(), audience: f.audience, kind: f.kind as Dl["kind"], price: f.price, link: f.link, points: f.points, content: "", promo: "", delivery: "" }, ...items]);
    setF({ ...f, title: "", points: "", price: "", link: "" });
  };
  const write = async (d: Dl) => {
    setBusy(d.id); setErr("");
    try {
      const s: Section[] = await generate("download", { title: d.title, audience: d.audience, points: d.points, kind: d.kind, replyWord: f.replyWord });
      const g = (t: string) => s.find((x) => x.title === t)?.text ?? "";
      store.set(items.map((x) => (x.id === d.id ? { ...x, content: g("The download"), promo: g("Promo post"), delivery: g("Delivery message") } : x)));
    } catch (e) { setErr(e instanceof Error ? e.message : "Could not write that"); }
    setBusy("");
  };
  return (
    <div>
      <h2 style={{ fontSize: 28, marginBottom: 6 }}>Digital downloads</h2>
      <p className="muted" style={{ marginBottom: 12 }}>A shelf of free and paid downloads. Add one, let it write the download, the promo post and the message to send, then print it as a PDF. For a paid one, paste the payment link you set up and send it to people who comment.</p>
      {store.note && <div className="err">{store.note}</div>}
      <div className="card noprint" style={{ marginBottom: 16 }}>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 12 }}>
          {DL_IDEAS.map((i) => (<button key={i} className="pill" style={{ fontSize: 13 }} onClick={() => set("title")(i)}>{i}</button>))}
        </div>
        <div className="grid2">
          <Field label="Title" value={f.title} onChange={set("title")} />
          <Select label="Who it is for" value={f.audience} onChange={set("audience")} options={["Employers", "Candidates", "Both"]} />
          <Select label="Free or paid" value={f.kind} onChange={set("kind")} options={["Free", "Paid"]} />
          {f.kind === "Paid" && <Field label="Price" value={f.price} onChange={set("price")} placeholder="£7" />}
          {f.kind === "Paid" && <Field label="Payment link" value={f.link} onChange={set("link")} />}
          <Field label="Reply word" value={f.replyWord} onChange={set("replyWord")} />
        </div>
        <Field label="What it should cover" value={f.points} onChange={set("points")} area />
        <button className="btn" onClick={add} disabled={!f.title.trim()}>Add to the shelf</button>
        {err && <div className="err">{err}</div>}
      </div>
      {!store.ready ? <p>Loading</p> : items.length === 0 ? <div className="card">Nothing on the shelf yet. Tap one of the ideas above to start.</div> : items.map((d) => (
        <div className="out" key={d.id}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
            <h3 style={{ fontSize: 22 }}>{d.title}</h3>
            <span className="pill" style={{ cursor: "default", background: d.kind === "Free" ? BRAND : YELLOW }}>{d.kind}{d.kind === "Paid" && d.price ? ` ${d.price}` : ""}</span>
          </div>
          <div className="muted" style={{ fontWeight: 700 }}>For {d.audience.toLowerCase()}{d.link ? ", payment link saved" : ""}</div>
          <div className="noprint" style={{ display: "flex", gap: 8, flexWrap: "wrap", margin: "10px 0" }}>
            <WriteBtn busy={busy === d.id} idle={d.content ? "Write it again" : "Write it"} onClick={() => void write(d)} />
            {d.content && <PrintBtn label="Print as PDF" />}
            {d.content && <CopyBtn text={d.content} label="Copy download" />}
            {d.promo && <CopyBtn text={d.promo} label="Copy promo post" />}
            {d.delivery && <CopyBtn text={d.link ? `${d.delivery}\n\n${d.link}` : d.delivery} label="Copy delivery message" />}
            <button className="btn ghost" onClick={() => store.set(items.filter((x) => x.id !== d.id))}>Remove</button>
          </div>
          {d.content && <pre>{d.content}</pre>}
          {d.promo && (<><h4 style={{ fontWeight: 900, marginTop: 10 }}>Promo post</h4><pre>{d.promo}</pre></>)}
        </div>
      ))}
    </div>
  );
}

/* ============ Employee of the month ============ */

export function EmployeeTool() {
  const w = useWriter("employee");
  const [f, setF] = useState({ by: "Employer", name: "", role: "", business: "", month: "", why: "", replyWord: "WELLDONE" });
  const [photo, setPhoto] = useState("");
  const [ok, setOk] = useState(false);
  const set = (k: keyof typeof f) => (v: string) => setF({ ...f, [k]: v });
  const draw = async (c: HTMLCanvasElement) => {
    const ctx = await frame(c, "Employee of the month");
    ctx.fillStyle = BRAND; ctx.fillRect(0, 150, 1080, 560);
    const im = photo ? await loadImg(photo) : null;
    const cx = 540, cy = 430, r = 230;
    ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.clip();
    ctx.fillStyle = "#fff"; ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    if (im) { const s = Math.max((r * 2) / im.width, (r * 2) / im.height); const sw = (r * 2) / s, sh = (r * 2) / s; ctx.drawImage(im, (im.width - sw) / 2, (im.height - sh) / 3, sw, sh, cx - r, cy - r, r * 2, r * 2); }
    ctx.restore();
    ctx.lineWidth = 12; ctx.strokeStyle = "#fff"; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
    star(ctx, 830, 250, 92, YELLOW);
    ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.stroke();
    ctx.fillStyle = INK; ctx.textAlign = "center";
    ctx.font = "900 86px 'League Spartan', sans-serif";
    ctx.fillText(f.name || "Their name", 540, 840);
    ctx.fillStyle = ACCENT; ctx.font = "800 44px 'League Spartan', sans-serif";
    ctx.fillText([f.role, f.business].filter(Boolean).join(", ") || "Role", 540, 900);
    ctx.fillStyle = INK; ctx.font = "800 54px 'League Spartan', sans-serif";
    ctx.fillText(`Employee of the month${f.month ? `, ${f.month}` : ""}`, 540, 990);
    ctx.font = "700 36px 'League Spartan', sans-serif";
    wrap(ctx, f.why, 540, 1050, 860, 46, 3);
    ctx.textAlign = "left";
  };
  return (
    <div>
      <h2 style={{ fontSize: 28, marginBottom: 6 }}>Employee of the month</h2>
      <p className="muted" style={{ marginBottom: 14 }}>A ready to post award graphic and captions. Employers use it to celebrate their own people, and TRC can use it for someone they placed.</p>
      <div className="grid2">
        <div className="card">
          <Select label="Posted by" value={f.by} onChange={set("by")} options={["Employer", "TRC"]} />
          <label className="field"><span>Photo</span>
            <input type="file" accept="image/*" onChange={(e) => { const file = e.target.files?.[0]; if (file) setPhoto(URL.createObjectURL(file)); }} />
          </label>
          <Field label="Name" value={f.name} onChange={set("name")} />
          <Field label="Role" value={f.role} onChange={set("role")} />
          <Field label="Business" value={f.business} onChange={set("business")} />
          <Field label="Month" value={f.month} onChange={set("month")} placeholder="March" />
          <Field label="Why they won" value={f.why} onChange={set("why")} area placeholder="Only what is true. Their words on the graphic too." />
          <Field label="Reply word" value={f.replyWord} onChange={set("replyWord")} />
          <label style={{ display: "flex", gap: 8, alignItems: "center", fontWeight: 800, marginBottom: 12 }}>
            <input type="checkbox" checked={ok} onChange={(e) => setOk(e.target.checked)} /> They are happy for this to be posted
          </label>
          <WriteBtn busy={w.busy} disabled={!ok || !f.name.trim()} idle="Write the captions" onClick={() => w.run(f)} />
          {w.err && <div className="err">{w.err}</div>}
          <div style={{ marginTop: 16 }}><Results sections={w.sections} /></div>
        </div>
        <Graphic draw={draw} name="trc-employee-of-the-month" />
      </div>
    </div>
  );
}

/* ============ Newsletter creator ============ */

function newsletterHtml(s: Section[], audience: string): string {
  const g = (t: string) => s.find((x) => x.title === t)?.text ?? "";
  const para = (t: string) => t.split(/\n\s*\n/).map((p) => `<p style="margin:0 0 14px;font-size:16px;line-height:1.55;color:#000">${esc(p).replace(/\n/g, "<br>")}</p>`).join("");
  const logo = `${window.location.origin}${BASE}trp-logo.png`;
  const vac = g("Vacancies").split("\n").filter(Boolean).map((l) => `<li style="margin:0 0 6px">${esc(l)}</li>`).join("");
  return `<!DOCTYPE html><html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(g("Subject lines").split("\n")[0] || "Newsletter")}</title></head>
<body style="margin:0;padding:0;background:#f3fbfa;font-family:Arial,Helvetica,sans-serif">
<span style="display:none;max-height:0;overflow:hidden">${esc(g("Preview text"))}</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3fbfa"><tr><td align="center" style="padding:20px 10px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#fff;border:1px solid #bfe6e3">
<tr><td style="height:10px;background:#59c3bd;font-size:0">&nbsp;</td></tr>
<tr><td style="padding:22px 28px 6px"><img src="${logo}" alt="Tailored Recruitment Partners" width="72" style="display:block;border:0"><div style="font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:#1e6f69;font-weight:bold;margin-top:10px">News for ${esc(audience.toLowerCase())}</div></td></tr>
<tr><td style="padding:10px 28px 0">${para(g("Opening"))}</td></tr>
<tr><td style="padding:0 28px">${para(g("Main story"))}</td></tr>
<tr><td style="padding:0 28px 6px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#e9f7f6"><tr><td style="padding:14px 18px"><div style="font-weight:bold;color:#1e6f69;margin-bottom:6px">A quick tip</div><div style="font-size:16px;line-height:1.5">${esc(g("Quick tip"))}</div></td></tr></table></td></tr>
<tr><td style="padding:16px 28px 0"><div style="font-weight:bold;font-size:18px;margin-bottom:8px">Roles we are working on</div><ul style="margin:0;padding-left:20px;font-size:16px;line-height:1.5">${vac}</ul></td></tr>
<tr><td style="padding:18px 28px 0">${para(g("Sign off"))}</td></tr>
<tr><td style="padding:14px 28px 22px;font-size:12px;color:#444;border-top:1px solid #bfe6e3">Tailored Recruitment Partners, Morley, Leeds<br>*|LIST:ADDRESSLINE|*<br><a href="*|UNSUB|*" style="color:#1e6f69">Unsubscribe</a></td></tr>
</table></td></tr></table></body></html>`;
}

export function NewsletterTool() {
  const w = useWriter("newsletter");
  const [f, setF] = useState({ audience: "Employers", topic: "", roles: "", tip: "", win: "" });
  const set = (k: keyof typeof f) => (v: string) => setF({ ...f, [k]: v });
  const html = w.sections.length ? newsletterHtml(w.sections, f.audience) : "";
  return (
    <div>
      <h2 style={{ fontSize: 28, marginBottom: 6 }}>Newsletter creator</h2>
      <p className="muted" style={{ marginBottom: 14 }}>Write a branded newsletter for candidates or employers. You get subject lines, the copy and an email ready HTML file to paste into Mailchimp, plus a print version.</p>
      <div className="grid2">
        <div className="card noprint">
          <Select label="Who is it for" value={f.audience} onChange={set("audience")} options={["Employers", "Candidates"]} />
          <Field label="Main story or news" value={f.topic} onChange={set("topic")} area placeholder="What you want to say this month" />
          <Field label="Roles to feature (one per line)" value={f.roles} onChange={set("roles")} area placeholder="Finance Manager, Leeds, up to the figure on the advert" />
          <Field label="A tip to include" value={f.tip} onChange={set("tip")} area />
          <Field label="Something to celebrate" value={f.win} onChange={set("win")} />
          <WriteBtn busy={w.busy} disabled={!f.topic.trim()} idle="Write the newsletter" onClick={() => w.run(f)} />
          {w.err && <div className="err">{w.err}</div>}
        </div>
        <div>
          {html && (
            <div className="noprint" style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 10 }}>
              <CopyBtn text={html} label="Copy email HTML" />
              <button className="btn ghost" onClick={() => downloadText("tailored-newsletter.html", html)}>Download HTML</button>
              <PrintBtn />
            </div>
          )}
          {html && <iframe title="Newsletter preview" srcDoc={html} style={{ width: "100%", height: 760, border: "2px solid #000", borderRadius: 10, background: "#fff" }} />}
          <div className="noprint" style={{ marginTop: 14 }}><Results sections={w.sections.filter((s) => ["Subject lines", "Preview text"].includes(s.title))} /></div>
        </div>
      </div>
    </div>
  );
}

/* ============ Interview with a..... ============ */

export function InterviewTool() {
  const w = useWriter("interview");
  const [f, setF] = useState({ who: "", business: "", notes: "", replyWord: "INTERVIEW" });
  const [ok, setOk] = useState(false);
  const set = (k: keyof typeof f) => (v: string) => setF({ ...f, [k]: v });
  const draw = async (c: HTMLCanvasElement) => {
    const ctx = await frame(c, "Interview with a");
    ctx.fillStyle = BRAND; ctx.fillRect(72, 190, 936, 14);
    ctx.fillStyle = INK; ctx.font = "900 150px 'League Spartan', sans-serif";
    wrap(ctx, "Interview with a", 72, 380, 936, 150, 2);
    ctx.fillStyle = ACCENT; ctx.font = "900 130px 'League Spartan', sans-serif";
    const y = wrap(ctx, f.who || "role", 72, 690, 936, 140, 3);
    ctx.fillStyle = INK; ctx.font = "700 44px 'League Spartan', sans-serif";
    wrap(ctx, f.business, 72, y + 20, 936, 56, 2);
    ctx.fillStyle = YELLOW; ctx.fillRect(72, 1090, 300, 14);
    ctx.fillStyle = INK; ctx.font = "800 40px 'League Spartan', sans-serif"; ctx.fillText("Swipe for the answers", 72, 1170);
  };
  return (
    <div>
      <h2 style={{ fontSize: 28, marginBottom: 6 }}>Interview with a.....</h2>
      <p className="muted" style={{ marginBottom: 14 }}>A post series. Pick the kind of person (a hiring manager, a payroll manager, a new starter), add their answers and get the carousel and caption. Leave the notes empty and it writes the questions to ask.</p>
      <div className="grid2">
        <div className="card">
          <Field label="Interview with a..." value={f.who} onChange={set("who")} placeholder="Hiring manager" />
          <Field label="Their business or sector" value={f.business} onChange={set("business")} />
          <Field label="Their answers or your notes" value={f.notes} onChange={set("notes")} area placeholder="Paste what they said. Leave empty to get the questions." />
          <Field label="Reply word" value={f.replyWord} onChange={set("replyWord")} />
          <label style={{ display: "flex", gap: 8, alignItems: "center", fontWeight: 800, marginBottom: 12 }}>
            <input type="checkbox" checked={ok} onChange={(e) => setOk(e.target.checked)} /> They have agreed to be featured
          </label>
          <WriteBtn busy={w.busy} disabled={!f.who.trim() || (f.notes.trim().length > 0 && !ok)} idle="Build the series" onClick={() => w.run({ ...f, ok: ok ? "yes" : "no" })} />
          {w.err && <div className="err">{w.err}</div>}
          <div style={{ marginTop: 16 }}><Results sections={w.sections} /></div>
        </div>
        <Graphic draw={draw} name="trc-interview-with-a" />
      </div>
    </div>
  );
}

/* ============ Funny stories from the boardroom ============ */

export function BoardroomTool() {
  const w = useWriter("boardroom");
  const [f, setF] = useState({ setting: "A Monday morning meeting", theme: "", real: "", replyWord: "STORY" });
  const set = (k: keyof typeof f) => (v: string) => setF({ ...f, [k]: v });
  const story = w.sections.find((s) => s.title === "The story")?.text ?? "";
  const draw = async (c: HTMLCanvasElement) => {
    const ctx = await frame(c, "Funny stories from the boardroom");
    ctx.fillStyle = YELLOW; ctx.fillRect(72, 160, 936, 880);
    ctx.fillStyle = INK; ctx.font = "800 44px 'League Spartan', sans-serif";
    const text = story ? story.split(/\n\s*\n/).slice(0, 3).join("  ") : "Your story appears here.";
    wrap(ctx, text, 110, 240, 860, 58, 12);
  };
  return (
    <div>
      <h2 style={{ fontSize: 28, marginBottom: 6 }}>Funny stories from the boardroom</h2>
      <p className="muted" style={{ marginBottom: 14 }}>Tell it what really happened and it changes every name and sharpens the telling. Leave that empty and it writes a made up scene, opened with Imagine this, so nobody mistakes it for a real client.</p>
      <div className="grid2">
        <div className="card">
          <Field label="Setting" value={f.setting} onChange={set("setting")} />
          <Field label="Theme" value={f.theme} onChange={set("theme")} placeholder="The meeting that could have been an email" />
          <Field label="What really happened (optional)" value={f.real} onChange={set("real")} area placeholder="No names, just what happened and how it ended" />
          <Field label="Reply word" value={f.replyWord} onChange={set("replyWord")} />
          <WriteBtn busy={w.busy} idle="Write the story" onClick={() => w.run(f)} />
          {w.err && <div className="err">{w.err}</div>}
          <div style={{ marginTop: 16 }}><Results sections={w.sections} /></div>
        </div>
        <Graphic draw={draw} name="trc-boardroom-story" />
      </div>
    </div>
  );
}
