import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "wouter";
import { usePresets } from "@/lib/use-presets";
import { CLINIC_TREATMENT_BY_ID } from "@/lib/clinic-treatments";
import { buildPlan, formatDateKey, niceTime, planToText, type PlanInput, type Slot, type NeededItem } from "@/lib/post-plan-engine";

// cybersuite.com/post-plan : pick a client and see what to post, when to post it, what is needed and why it should work.
// The facts come from /api/post-plan/:id (their published posts with Instagram numbers, what is scheduled, treatments, photos).
// The planning is in lib/post-plan-engine.ts. White with black and hot pink, same as the rest of Social Media Sister.

const PINK = "#ff1f8e";
const BASE = (import.meta.env.BASE_URL || "/").replace(/\/$/, "");
const KEY = "post-plan-client";

const authHeaders = (): Record<string, string> => {
  const pw = localStorage.getItem("cybersuite-pw") || "";
  return { "x-app-password": pw, Authorization: "Bearer " + pw };
};

const labelOf = (id: string) => CLINIC_TREATMENT_BY_ID.get(id)?.label ?? id.replace(/-/g, " ");
const STATUS_TEXT: Record<NeededItem["status"], string> = { ok: "Ready", missing: "Missing", check: "Check" };

export default function PostPlan() {
  const { presets } = usePresets();
  const [clientId, setClientId] = useState<number | null>(() => {
    const saved = Number(localStorage.getItem(KEY));
    return Number.isInteger(saved) && saved > 0 ? saved : null;
  });
  const [days, setDays] = useState<7 | 14 | 28>(14);
  const [data, setData] = useState<PlanInput | null>(null);
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  // This page is drawn in true colours (white, black, hot pink), so the signed in area's colour flip is switched off here.
  useEffect(() => {
    document.documentElement.classList.add("cs-hub");
    return () => document.documentElement.classList.remove("cs-hub");
  }, []);

  const clients = useMemo(
    () => [...presets].filter((p) => !/hammered|freehouse|freehold/i.test(p.name)).sort((a, b) => a.name.localeCompare(b.name)),
    [presets],
  );

  const load = useCallback(async (id: number) => {
    setLoading(true);
    setErr("");
    try {
      const r = await fetch(`${BASE}/api/post-plan/${id}`, { headers: authHeaders(), cache: "no-store" });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || "bad");
      setData(d as PlanInput);
    } catch (e) {
      setData(null);
      setErr(e instanceof Error && e.message !== "bad" ? e.message : "I could not load that client. Refresh the page and try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (clientId) void load(clientId);
  }, [clientId, load]);

  const plan = useMemo(() => (data ? buildPlan(data, { from: new Date(), days, labelOf }) : null), [data, days]);

  const choose = (id: number | null) => {
    setClientId(id);
    setData(null);
    if (id) localStorage.setItem(KEY, String(id));
    else localStorage.removeItem(KEY);
  };

  const copy = async () => {
    if (!plan || !data) return;
    try {
      await navigator.clipboard.writeText(planToText(data.client.name, plan));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setErr("Copying did not work on this browser. Select the text and copy it by hand.");
    }
  };

  const ins = plan?.insights;
  const confidenceText =
    !ins ? "" :
    ins.confidence === "none" ? "No Instagram numbers for this client yet. The days and times below are a starting point." :
    ins.confidence === "thin" ? `Numbers for ${ins.tracked} posts so far. That is too few to call, so the times are a starting point.` :
    ins.confidence === "some" ? `Numbers for ${ins.tracked} posts. Enough to see a pattern, and it gets sharper with more.` :
    `Numbers for ${ins.tracked} posts. Plenty to go on.`;

  return (
    <div className="pp">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=League+Spartan:wght@500;700;900&display=swap');
        .pp, .pp * { box-sizing: border-box; font-family: 'League Spartan', 'Arial Black', sans-serif; }
        .pp { position: fixed; inset: 0; overflow-y: auto; background: #fff; color: #000; padding: 4vh 5vw 6vh; }
        .pp .top { display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap; margin-bottom: 3vh; }
        .pp a.back, .pp button, .pp a.build { font-weight: 900; color: #fff; background: #000; border: 0; text-decoration: none; text-transform: uppercase; letter-spacing: 0.15em; font-size: 12px; padding: 9px 16px; cursor: pointer; display: inline-block; }
        .pp a.back:hover, .pp button:hover, .pp a.build:hover { background: ${PINK}; }
        .pp button.ghost { background: transparent; color: #000; border: 2px solid #000; }
        .pp button.ghost.on { background: ${PINK}; color: #fff; border-color: ${PINK}; }
        .pp select { font-weight: 900; font-size: 12px; letter-spacing: 0.12em; text-transform: uppercase; padding: 9px 12px; border: 2px solid #000; background: #fff; color: #000; max-width: 260px; }
        .pp h1 { font-weight: 900; margin: 0 0 10px; text-transform: uppercase; letter-spacing: -0.03em; line-height: 0.85; font-size: min(11vw, 14vh); }
        .pp .lead { font-weight: 700; font-size: 18px; line-height: 1.3; max-width: 760px; margin: 0 0 3vh; }
        .pp .stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 12px; margin: 2vh 0; }
        .pp .stat { border: 3px solid ${PINK}; padding: 12px 14px; }
        .pp .stat b { display: block; font-weight: 900; font-size: 26px; color: ${PINK}; line-height: 1.05; }
        .pp .stat span { font-weight: 900; font-size: 11px; letter-spacing: 0.12em; text-transform: uppercase; }
        .pp .stat small { display: block; font-weight: 500; font-size: 13px; color: #555; margin-top: 4px; }
        .pp .note { border-left: 8px solid ${PINK}; padding: 8px 14px; margin: 0 0 16px; font-size: 16px; font-weight: 700; line-height: 1.3; }
        .pp h2 { font-weight: 900; text-transform: uppercase; letter-spacing: -0.02em; font-size: 26px; margin: 4vh 0 12px; }
        .pp .card { border: 3px solid #000; padding: 18px 20px; margin: 0 0 18px; max-width: 980px; }
        .pp .card.done { border-color: #bbb; background: #fafafa; }
        .pp .when { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; margin-bottom: 6px; }
        .pp .date { font-weight: 900; font-size: 22px; text-transform: uppercase; letter-spacing: -0.01em; }
        .pp .time { font-weight: 900; background: ${PINK}; color: #fff; padding: 4px 12px; font-size: 20px; }
        .pp .tag { font-weight: 900; display: inline-block; padding: 3px 9px; font-size: 11px; letter-spacing: 0.1em; text-transform: uppercase; border: 2px solid #000; }
        .pp .tag.ok { border-color: #1a8f4a; color: #1a8f4a; }
        .pp .tag.missing { background: ${PINK}; border-color: ${PINK}; color: #fff; }
        .pp .tag.check { border-color: #000; color: #000; }
        .pp .tag.soft { border-color: #bbb; color: #666; }
        .pp .job { font-weight: 900; font-size: 13px; letter-spacing: 0.14em; text-transform: uppercase; color: ${PINK}; }
        .pp .topic { font-weight: 900; font-size: 30px; line-height: 1.02; letter-spacing: -0.02em; margin: 4px 0 10px; }
        .pp .small { font-weight: 500; font-size: 15px; line-height: 1.4; color: #333; margin: 0 0 8px; }
        .pp .label { font-weight: 900; font-size: 11px; letter-spacing: 0.14em; text-transform: uppercase; margin: 14px 0 6px; }
        .pp ul { margin: 0; padding: 0; list-style: none; }
        .pp li { font-weight: 600; font-size: 16px; line-height: 1.35; padding: 5px 0; border-bottom: 1px solid #eee; }
        .pp li.need { display: grid; grid-template-columns: 78px 1fr; gap: 10px; align-items: start; }
        .pp li.need b { font-weight: 900; }
        .pp .why { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 14px; }
        .pp .why div { border-top: 3px solid ${PINK}; padding-top: 8px; }
        .pp .why p { font-weight: 500; font-size: 15px; line-height: 1.45; margin: 4px 0 0; }
        .pp .moment { background: #fff0f7; border-left: 6px solid ${PINK}; padding: 8px 12px; font-weight: 600; font-size: 15px; line-height: 1.35; margin: 10px 0; }
        .pp .covered { background: #f2f2f2; border-left: 6px solid #000; padding: 8px 12px; font-weight: 700; font-size: 15px; margin: 8px 0; }
        .pp .foot { margin-top: 6vh; font-weight: 500; font-size: 12px; color: #666; }
        .pp .empty { font-weight: 700; font-size: 18px; max-width: 700px; line-height: 1.35; }
      `}</style>

      <div className="top">
        <Link href="/hub" className="back">Social Media Sister</Link>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
          <select value={clientId ?? ""} onChange={(e) => choose(e.target.value ? Number(e.target.value) : null)} aria-label="Client">
            <option value="">Pick a client</option>
            {clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          {([7, 14, 28] as const).map((n) => (
            <button key={n} className={`ghost${days === n ? " on" : ""}`} onClick={() => setDays(n)}>{n} days</button>
          ))}
          <button onClick={() => clientId && void load(clientId)} disabled={!clientId || loading}>{loading ? "Looking..." : "Refresh"}</button>
          <button onClick={copy} disabled={!plan}>{copied ? "Copied" : "Copy plan"}</button>
        </div>
      </div>

      <h1>What to post</h1>
      <p className="lead">Pick a client and I will lay out what to post, which day and time to post it, what you need to have ready and why it should work for them.</p>

      {err && <p className="note">{err}</p>}
      {!clientId && <p className="empty">Choose a client at the top to see their plan.</p>}
      {clientId && loading && !data && <p className="empty">Reading their numbers...</p>}

      {data && plan && ins && (
        <>
          <p className="note">{confidenceText}</p>

          <div className="stats">
            <div className="stat"><b>{ins.postsLast30}</b><span>Posts in 30 days</span><small>{ins.daysSinceLastPost == null ? "Nothing published yet" : ins.daysSinceLastPost === 0 ? "Last one went out today" : `Last one ${ins.daysSinceLastPost} days ago`}</small></div>
            <div className="stat"><b>{ins.scheduledNext14}</b><span>Scheduled, next 14 days</span><small>{ins.scheduledNext14 >= 6 ? "A healthy diary" : "Room for more"}</small></div>
            <div className="stat"><b>{ins.bestFormat ? ins.bestFormat.label : "Not clear yet"}</b><span>Strongest format</span><small>{ins.bestFormat ? `${ins.bestFormat.lift.toFixed(1)} times their average, ${ins.bestFormat.n} posts` : "Needs 3 or more posts that clearly lead"}</small></div>
            <div className="stat"><b>{ins.bestDay ? ins.bestDay.label : "Not clear yet"}</b><span>Strongest day</span><small>{ins.bestDay ? `${ins.bestDay.lift.toFixed(1)} times their average, ${ins.bestDay.n} posts` : "Needs 3 or more posts that clearly lead"}</small></div>
            <div className="stat"><b>{ins.bestWindow ? `${niceTime(ins.bestWindow.time)}` : "Not clear yet"}</b><span>Strongest time</span><small>{ins.bestWindow ? `${ins.bestWindow.lift.toFixed(1)} times their average, ${ins.bestWindow.n} posts` : "Needs 8 or more tracked posts"}</small></div>
          </div>

          {ins.topPosts.length > 0 && (
            <>
              <h2>Their best posts so far</h2>
              <div className="card" style={{ borderColor: "#ddd" }}>
                <ul>
                  {ins.topPosts.map((p, i) => <li key={i}><b>{p.title}</b> <span className="tag soft">{p.format}</span></li>)}
                </ul>
                <p className="small" style={{ marginTop: 10 }}>Worth borrowing the angle from when you write the next ones.</p>
              </div>
            </>
          )}

          {plan.beforeYouStart.length > 0 && (
            <>
              <h2>Sort these first</h2>
              <div className="card">
                <ul>
                  {plan.beforeYouStart.map((n) => (
                    <li className="need" key={n.label}><span><span className={`tag ${n.status}`}>{STATUS_TEXT[n.status]}</span></span><span><b>{n.label}.</b> {n.detail}</span></li>
                  ))}
                </ul>
              </div>
            </>
          )}

          {plan.treatmentQueue.length > 0 && (
            <>
              <h2>Treatment order</h2>
              <div className="card" style={{ borderColor: "#ddd" }}>
                <p className="small">The Monday carousels work down this list. Treatments never posted about come first, then the longest wait.</p>
                <ul>
                  {plan.treatmentQueue.map((q) => (
                    <li key={q.id}><b>{q.label}</b> <span className="small">{q.lastMentionedDays == null ? "not posted about yet" : `last posted about ${q.lastMentionedDays} days ago`}</span></li>
                  ))}
                </ul>
              </div>
            </>
          )}

          <h2>Your next {days} days</h2>
          {plan.slots.length === 0 && <p className="empty">Nothing falls in this window.</p>}
          {plan.slots.map((s) => <SlotCard key={s.dateKey} s={s} />)}
        </>
      )}

      <p className="foot">© 2026 Very Vanessa Media Group Ltd. All rights reserved.</p>
    </div>
  );
}

function SlotCard({ s }: { s: Slot }) {
  const [open, setOpen] = useState(!s.covered);
  return (
    <div className={`card${s.covered ? " done" : ""}`}>
      <div className="when">
        <span className="date">{formatDateKey(s.dateKey)}</span>
        <span className="time">{niceTime(s.time)}</span>
        <span className={`tag ${s.timeSource === "numbers" ? "ok" : "soft"}`}>{s.timeSource === "numbers" ? "From their numbers" : "Starting point"}</span>
        {s.covered && <span className="tag check">Already in the diary</span>}
      </div>
      <div className="job">{s.jobLabel} <span style={{ color: "#555" }}>({s.format})</span></div>
      <div className="topic">{s.topic}</div>

      {s.covered && (
        <div className="covered">
          Scheduled for {niceTime(s.covered.time)}: {s.covered.title}
          {s.coveredNote ? <div style={{ fontWeight: 500, marginTop: 4 }}>{s.coveredNote}</div> : null}
        </div>
      )}
      {s.moment && <div className="moment">{s.moment}</div>}

      <button className="ghost" onClick={() => setOpen((o) => !o)}>{open ? "Hide the detail" : "Show the detail"}</button>

      {open && (
        <>
          <div className="label">{s.hooks[0] === s.topic ? "Other ways in" : "Hook ideas"}</div>
          <ul>{s.hooks.filter((h) => h !== s.topic).map((h) => <li key={h}>{h}</li>)}</ul>

          <div className="label">How it ends</div>
          <p className="small" style={{ fontWeight: 700 }}>{s.closing}</p>

          <div className="label">What you need</div>
          <ul>
            {s.needed.map((n) => (
              <li className="need" key={n.label}><span><span className={`tag ${n.status}`}>{STATUS_TEXT[n.status]}</span></span><span><b>{n.label}.</b> {n.detail}</span></li>
            ))}
          </ul>

          <div className="label">When to post it</div>
          <p className="small">{s.timeWhy}</p>

          <div className="label">Why it will work</div>
          <div className="why">
            <div><b className="job">Their numbers</b><p>{s.why.data}</p></div>
            <div><b className="job">What she is thinking</b><p>{s.why.psychology}</p></div>
            <div><b className="job">How it sells quietly</b><p>{s.why.quietSale}</p></div>
          </div>

          <div style={{ marginTop: 16 }}>
            <Link href={s.tool.href} className="build">Build it in {s.tool.name}</Link>
          </div>
        </>
      )}
    </div>
  );
}
