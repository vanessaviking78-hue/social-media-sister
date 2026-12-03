import { useCallback, useEffect, useState } from "react";
import { Link } from "wouter";

// cybersuite.com/google-analytics : admin only. Send a client a private link to share their Google Analytics and
// Search Console, pick which website to read, then see the last 28 days of visitors and search results.

const PINK = "#ff2d95";
const BASE = (import.meta.env.BASE_URL || "/").replace(/\/$/, "");

type Connected = { client: string; email: string | null; ga4Property: string | null; gscSite: string | null };
type Options = { properties: { id: string; name: string; account: string }[]; sites: { url: string; level: string }[]; gaOk: boolean; gscOk: boolean };
type Report = {
  ga4: null | { error?: string; users: number; sessions: number; views: number; newUsers: number; channels: { name: string; sessions: number }[]; pages: { path: string; views: number }[] };
  search: null | { error?: string; clicks: number; impressions: number; position: number | null; queries: { query: string; clicks: number; impressions: number; position: number }[] };
};

const authHeaders = (): Record<string, string> => {
  const pw = localStorage.getItem("cybersuite-pw") || "";
  return { "x-app-password": pw, Authorization: "Bearer " + pw, "Content-Type": "application/json" };
};

export default function GoogleAnalyticsPage() {
  const [presets, setPresets] = useState<string[]>([]);
  const [connected, setConnected] = useState<Connected[]>([]);
  const [client, setClient] = useState("");
  const [link, setLink] = useState("");
  const [options, setOptions] = useState<Options | null>(null);
  const [ga4, setGa4] = useState("");
  const [gsc, setGsc] = useState("");
  const [report, setReport] = useState<Report | null>(null);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const loadConnected = useCallback(async () => {
    const r = await fetch(`${BASE}/api/google-analytics/clients`, { headers: authHeaders() });
    if (r.ok) setConnected((await r.json()).clients || []);
  }, []);

  useEffect(() => {
    (async () => {
      const r = await fetch(`${BASE}/api/pipeline/clients`, { headers: authHeaders() });
      if (r.ok) setPresets(((await r.json()).clients || []).map((c: any) => c.name));
    })();
    loadConnected();
  }, [loadConnected]);

  const current = connected.find((c) => c.client === client) || null;

  const loadReport = async (name: string) => {
    const r = await fetch(`${BASE}/api/google-analytics/report/${encodeURIComponent(name)}`, { headers: authHeaders() });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) { setMsg(d.error || "Could not load the figures"); return; }
    setReport(d);
  };

  const pick = async (name: string) => {
    setClient(name);
    setLink("");
    setOptions(null);
    setReport(null);
    setMsg("");
    if (!name) return;
    const c = connected.find((x) => x.client === name);
    if (c) {
      setGa4(c.ga4Property || "");
      setGsc(c.gscSite || "");
      setBusy(true);
      const r = await fetch(`${BASE}/api/google-analytics/options/${encodeURIComponent(name)}`, { headers: authHeaders() });
      const d = await r.json().catch(() => ({}));
      if (r.ok) setOptions(d); else setMsg(d.error || "Could not reach Google");
      if (c.ga4Property || c.gscSite) await loadReport(name);
      setBusy(false);
    }
  };

  const makeLink = async () => {
    const r = await fetch(`${BASE}/api/google-analytics/link/${encodeURIComponent(client)}`, { headers: authHeaders() });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) { setMsg("Could not make the link"); return; }
    setLink(d.url);
    try { await navigator.clipboard.writeText(d.url); setMsg("Link copied. Send it to the client."); } catch { setMsg("Link made. Copy it below."); }
  };

  const save = async () => {
    setBusy(true);
    await fetch(`${BASE}/api/google-analytics/select`, { method: "POST", headers: authHeaders(), body: JSON.stringify({ client, ga4Property: ga4, gscSite: gsc }) });
    await loadConnected();
    setMsg("Saved.");
    await loadReport(client);
    setBusy(false);
  };

  const remove = async () => {
    if (!window.confirm(`Remove ${client}'s Google connection?`)) return;
    await fetch(`${BASE}/api/google-analytics/clients/${encodeURIComponent(client)}`, { method: "DELETE", headers: authHeaders() });
    setOptions(null);
    setReport(null);
    setMsg("Removed.");
    loadConnected();
  };

  const n = (x: number) => x.toLocaleString("en-GB");

  return (
    <div className="ga">
      <style>{`
        .ga, .ga * { box-sizing: border-box; font-family: 'League Spartan', 'Helvetica Neue', Arial, sans-serif; }
        .ga { min-height: 100vh; background: #fff; color: #000; padding: 28px 5vw 60px; }
        .ga a { color: #000; }
        .ga .top { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; margin-bottom: 18px; }
        .ga h1 { margin: 0; font-weight: 900; font-size: clamp(34px, 6vw, 64px); text-transform: uppercase; letter-spacing: -0.02em; line-height: 0.9; }
        .ga h1 span { color: ${PINK}; }
        .ga h2 { font-weight: 900; text-transform: uppercase; font-size: 22px; margin: 22px 0 10px; }
        .ga button, .ga .btn, .ga select, .ga input[type=text] { border: 2px solid #000; background: #fff; color: #000; font-weight: 800; font-size: 14px; padding: 9px 12px; cursor: pointer; text-decoration: none; display: inline-block; max-width: 100%; }
        .ga button:hover, .ga .btn:hover { background: #000; color: #fff; }
        .ga .pink { background: ${PINK}; border-color: ${PINK}; color: #fff; }
        .ga .row { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 16px; align-items: center; }
        .ga .note { border-left: 6px solid ${PINK}; background: #fff0f7; padding: 10px 14px; margin: 0 0 16px; font-size: 15px; font-weight: 600; }
        .ga .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 8px; margin-bottom: 12px; }
        .ga .stat { border: 2px solid #000; padding: 12px 14px; }
        .ga .stat b { display: block; font-size: 34px; font-weight: 900; line-height: 1; color: ${PINK}; }
        .ga .stat small { font-weight: 700; color: #555; }
        .ga table { width: 100%; border-collapse: collapse; margin-bottom: 10px; }
        .ga td, .ga th { border-bottom: 1px solid #ddd; padding: 7px 6px; text-align: left; font-weight: 600; font-size: 15px; word-break: break-word; }
        .ga th { font-weight: 900; }
        .ga td.num, .ga th.num { text-align: right; white-space: nowrap; }
        .ga .empty { padding: 14px 0; color: #555; font-weight: 600; }
        .ga footer { margin-top: 40px; font-size: 13px; color: #555; font-weight: 600; }
      `}</style>

      <div className="top">
        <h1>Google <span>analytics</span></h1>
        <div className="row" style={{ margin: 0 }}>
          <Link href="/google-reviews" className="btn">Reviews</Link>
          <Link href="/hub" className="btn">Hub</Link>
        </div>
      </div>

      {msg && <p className="note">{msg}</p>}

      <div className="row">
        <select value={client} onChange={(e) => pick(e.target.value)}>
          <option value="">Pick a client</option>
          {presets.map((p) => (
            <option key={p} value={p}>{p}{connected.some((c) => c.client === p) ? " (connected)" : ""}</option>
          ))}
        </select>
        {client && <button className="pink" onClick={makeLink}>{current ? "Make a new link" : "Make the connect link"}</button>}
        {client && current && <button onClick={remove}>Remove</button>}
      </div>

      {link && <p className="note" style={{ wordBreak: "break-all" }}>{link}</p>}
      {!client && <div className="empty">Pick a client and make their connect link. When they press it and say yes, their website visitors and Google searches appear here. It is read only, so nothing on their site can change.</div>}
      {client && !current && !link && <div className="empty">{client} has not connected yet. Make the link and send it to them.</div>}

      {current && (
        <>
          <h2>Which website</h2>
          <p className="empty" style={{ padding: 0 }}>Connected as {current.email || "their Google account"}.</p>
          {options && (
            <div className="row">
              <select value={ga4} onChange={(e) => setGa4(e.target.value)}>
                <option value="">No Analytics property</option>
                {options.properties.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.account})</option>)}
              </select>
              <select value={gsc} onChange={(e) => setGsc(e.target.value)}>
                <option value="">No Search Console site</option>
                {options.sites.map((s) => <option key={s.url} value={s.url}>{s.url}</option>)}
              </select>
              <button className="pink" disabled={busy} onClick={save}>{busy ? "Working..." : "Save and show figures"}</button>
            </div>
          )}
          {options && !options.gaOk && <p className="note">Google Analytics did not share anything. They may not have an Analytics property on that Google account.</p>}
          {options && !options.gscOk && <p className="note">Search Console did not share anything. They may not have verified their website there.</p>}
        </>
      )}

      {report?.ga4 && (
        <>
          <h2>Website visitors, last 28 days</h2>
          {report.ga4.error ? <p className="note">{report.ga4.error}</p> : (
            <>
              <div className="grid">
                <div className="stat"><b>{n(report.ga4.users)}</b><small>Visitors</small></div>
                <div className="stat"><b>{n(report.ga4.newUsers)}</b><small>New visitors</small></div>
                <div className="stat"><b>{n(report.ga4.sessions)}</b><small>Visits</small></div>
                <div className="stat"><b>{n(report.ga4.views)}</b><small>Page views</small></div>
              </div>
              <table>
                <thead><tr><th>Where they came from</th><th className="num">Visits</th></tr></thead>
                <tbody>{report.ga4.channels.map((c) => <tr key={c.name}><td>{c.name}</td><td className="num">{n(c.sessions)}</td></tr>)}</tbody>
              </table>
              <table>
                <thead><tr><th>Most viewed pages</th><th className="num">Views</th></tr></thead>
                <tbody>{report.ga4.pages.map((p) => <tr key={p.path}><td>{p.path}</td><td className="num">{n(p.views)}</td></tr>)}</tbody>
              </table>
            </>
          )}
        </>
      )}

      {report?.search && (
        <>
          <h2>Google searches, last 28 days</h2>
          {report.search.error ? <p className="note">{report.search.error}</p> : (
            <>
              <div className="grid">
                <div className="stat"><b>{n(report.search.clicks)}</b><small>Clicks from Google</small></div>
                <div className="stat"><b>{n(report.search.impressions)}</b><small>Times shown</small></div>
                <div className="stat"><b>{report.search.position ?? "-"}</b><small>Average position</small></div>
              </div>
              <table>
                <thead><tr><th>What people searched</th><th className="num">Clicks</th><th className="num">Shown</th><th className="num">Position</th></tr></thead>
                <tbody>{report.search.queries.map((s) => <tr key={s.query}><td>{s.query}</td><td className="num">{n(s.clicks)}</td><td className="num">{n(s.impressions)}</td><td className="num">{s.position}</td></tr>)}</tbody>
              </table>
            </>
          )}
        </>
      )}

      <footer>© 2026 Very Vanessa Media Group Ltd. All rights reserved.</footer>
    </div>
  );
}
