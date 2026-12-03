import { useCallback, useEffect, useState } from "react";
import { Link } from "wouter";

// cybersuite.com/google-reviews : admin only. Link each client to their Google listing, then see their star rating,
// review count and latest Google reviews. Ratings and reviews are fetched live from Google every time.

const PINK = "#ff2d95";
const BASE = (import.meta.env.BASE_URL || "/").replace(/\/$/, "");

type Preset = { presetId: number; name: string };
type Linked = { client: string; placeId: string; name: string | null; address: string | null; rating: number | null; ratingCount: number | null; mapsUrl?: string | null; error?: boolean };
type Found = { placeId: string; name: string; address: string; rating: number | null; ratingCount: number | null };
type Review = { author: string; authorUrl: string | null; rating: number | null; text: string; when: string };
type Detail = { name: string; address: string; rating: number | null; ratingCount: number | null; mapsUrl: string | null; reviews: Review[] };

const authHeaders = (): Record<string, string> => {
  const pw = localStorage.getItem("cybersuite-pw") || "";
  return { "x-app-password": pw, Authorization: "Bearer " + pw, "Content-Type": "application/json" };
};

const stars = (n: number | null) => {
  const r = Math.round(n ?? 0);
  return "★".repeat(r) + "☆".repeat(5 - r);
};

export default function GoogleReviewsPage() {
  const [presets, setPresets] = useState<Preset[]>([]);
  const [linked, setLinked] = useState<Linked[]>([]);
  const [configured, setConfigured] = useState(true);
  const [client, setClient] = useState("");
  const [query, setQuery] = useState("");
  const [found, setFound] = useState<Found[]>([]);
  const [detail, setDetail] = useState<Detail | null>(null);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const loadLinked = useCallback(async () => {
    const r = await fetch(`${BASE}/api/google-reviews/clients`, { headers: authHeaders() });
    if (r.ok) {
      const d = await r.json();
      setLinked(d.clients || []);
      setConfigured(!!d.configured);
    }
  }, []);

  useEffect(() => {
    (async () => {
      const r = await fetch(`${BASE}/api/pipeline/clients`, { headers: authHeaders() });
      if (r.ok) setPresets(((await r.json()).clients || []).map((c: any) => ({ presetId: c.presetId, name: c.name })));
    })();
    loadLinked();
  }, [loadLinked]);

  const current = linked.find((l) => l.client === client) || null;

  const pick = async (name: string) => {
    setClient(name);
    setFound([]);
    setDetail(null);
    setMsg("");
    setQuery(name);
    const l = linked.find((x) => x.client === name);
    if (l) await openDetail(name);
  };

  const openDetail = async (name: string) => {
    setBusy(true);
    setMsg("");
    try {
      const r = await fetch(`${BASE}/api/google-reviews/client/${encodeURIComponent(name)}`, { headers: authHeaders() });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || "Could not load reviews");
      setDetail(d);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Could not load reviews");
    } finally {
      setBusy(false);
    }
  };

  const search = async () => {
    if (query.trim().length < 3) return;
    setBusy(true);
    setMsg("");
    try {
      const r = await fetch(`${BASE}/api/google-reviews/search?q=${encodeURIComponent(query.trim())}`, { headers: authHeaders() });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || "Search failed");
      setFound(d.places || []);
      if (!(d.places || []).length) setMsg("Nothing found. Try the clinic name and the town.");
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Search failed");
    } finally {
      setBusy(false);
    }
  };

  const link = async (p: Found) => {
    if (!client) return;
    setBusy(true);
    try {
      const r = await fetch(`${BASE}/api/google-reviews/clients`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({ client, placeId: p.placeId, name: p.name, address: p.address }),
      });
      if (!r.ok) throw new Error("Could not save");
      setFound([]);
      setMsg(`Linked ${client} to ${p.name}.`);
      await loadLinked();
      await openDetail(client);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Could not save");
    } finally {
      setBusy(false);
    }
  };

  const unlink = async () => {
    if (!client || !window.confirm(`Unlink ${client} from Google?`)) return;
    await fetch(`${BASE}/api/google-reviews/clients/${encodeURIComponent(client)}`, { method: "DELETE", headers: authHeaders() });
    setDetail(null);
    setMsg(`${client} is unlinked.`);
    loadLinked();
  };

  return (
    <div className="gr">
      <style>{`
        .gr, .gr * { box-sizing: border-box; font-family: 'League Spartan', 'Helvetica Neue', Arial, sans-serif; }
        .gr { min-height: 100vh; background: #fff; color: #000; padding: 28px 5vw 60px; }
        .gr a { color: #000; }
        .gr .top { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; margin-bottom: 18px; }
        .gr h1 { margin: 0; font-weight: 900; font-size: clamp(34px, 6vw, 64px); text-transform: uppercase; letter-spacing: -0.02em; line-height: 0.9; }
        .gr h1 span { color: ${PINK}; }
        .gr button, .gr .btn, .gr select, .gr input[type=text] { border: 2px solid #000; background: #fff; color: #000; font-weight: 800; font-size: 14px; padding: 9px 12px; cursor: pointer; text-decoration: none; display: inline-block; }
        .gr button:hover, .gr .btn:hover { background: #000; color: #fff; }
        .gr .pink { background: ${PINK}; border-color: ${PINK}; color: #fff; }
        .gr .row { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 16px; align-items: center; }
        .gr .note { border-left: 6px solid ${PINK}; background: #fff0f7; padding: 10px 14px; margin: 0 0 16px; font-size: 15px; font-weight: 600; }
        .gr .card { border: 2px solid #000; padding: 12px 16px; margin-bottom: 8px; display: flex; justify-content: space-between; gap: 10px; flex-wrap: wrap; align-items: center; }
        .gr .card b { font-weight: 900; font-size: 17px; }
        .gr .card small { display: block; color: #666; font-weight: 600; }
        .gr .stars { color: ${PINK}; font-size: 20px; letter-spacing: 2px; }
        .gr .big { font-size: 44px; font-weight: 900; line-height: 1; }
        .gr .review { border: 2px solid #000; padding: 12px 16px; margin-bottom: 8px; }
        .gr .review p { margin: 6px 0 0; font-size: 15px; line-height: 1.45; font-weight: 500; }
        .gr h2 { font-weight: 900; text-transform: uppercase; font-size: 22px; margin: 22px 0 10px; }
        .gr .empty { padding: 20px 0; color: #555; font-weight: 600; }
        .gr footer { margin-top: 40px; font-size: 13px; color: #555; font-weight: 600; }
      `}</style>

      <div className="top">
        <h1>Google <span>reviews</span></h1>
        <div className="row" style={{ margin: 0 }}>
          <Link href="/hub" className="btn">Hub</Link>
        </div>
      </div>

      {!configured && <p className="note">The Google Places key is not switched on yet. Add GOOGLE_PLACES_API_KEY in Railway and redeploy.</p>}
      {msg && <p className="note">{msg}</p>}

      {linked.length > 0 && (
        <>
          <h2>All linked clients</h2>
          {linked.map((l) => (
            <div key={l.client} className="card" style={{ cursor: "pointer" }} onClick={() => pick(l.client)}>
              <div>
                <b>{l.client}</b>
                <small>{l.name}{l.address ? `, ${l.address}` : ""}</small>
              </div>
              <div style={{ textAlign: "right" }}>
                {l.rating != null ? (
                  <>
                    <span className="stars">{stars(l.rating)}</span>
                    <small>{l.rating.toFixed(1)} from {l.ratingCount ?? 0} Google reviews</small>
                  </>
                ) : (
                  <small>{l.error ? "Could not reach Google" : "No rating yet"}</small>
                )}
              </div>
            </div>
          ))}
        </>
      )}

      <h2>Link or check a client</h2>
      <div className="row">
        <select value={client} onChange={(e) => pick(e.target.value)}>
          <option value="">Pick a client</option>
          {presets.map((p) => (
            <option key={p.presetId} value={p.name}>{p.name}{linked.some((l) => l.client === p.name) ? " (linked)" : ""}</option>
          ))}
        </select>
      </div>

      {client && (
        <div className="row">
          <input type="text" style={{ minWidth: 280 }} placeholder="Clinic name and town" value={query} onChange={(e) => setQuery(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") search(); }} />
          <button className="pink" disabled={busy} onClick={search}>{busy ? "Working..." : current ? "Find a different listing" : "Find on Google"}</button>
          {current && <button onClick={unlink}>Unlink</button>}
        </div>
      )}

      {found.map((p) => (
        <div key={p.placeId} className="card">
          <div>
            <b>{p.name}</b>
            <small>{p.address}</small>
            {p.rating != null && <small>{p.rating.toFixed(1)} from {p.ratingCount ?? 0} reviews</small>}
          </div>
          <button className="pink" onClick={() => link(p)}>Link to {client}</button>
        </div>
      ))}

      {detail && (
        <>
          <h2>{detail.name}</h2>
          <div className="card">
            <div>
              <div className="big">{detail.rating != null ? detail.rating.toFixed(1) : "-"}</div>
              <span className="stars">{stars(detail.rating)}</span>
              <small>{detail.ratingCount ?? 0} Google reviews</small>
            </div>
            {detail.mapsUrl && <a className="btn" href={detail.mapsUrl} target="_blank" rel="noopener noreferrer">Open on Google Maps</a>}
          </div>
          <div className="empty">Google shares the latest 5 reviews with tools. The star rating and total are always the full figures.</div>
          {detail.reviews.map((r, i) => (
            <div key={i} className="review">
              <b>{r.authorUrl ? <a href={r.authorUrl} target="_blank" rel="noopener noreferrer">{r.author}</a> : r.author}</b>
              <span className="stars" style={{ marginLeft: 10 }}>{stars(r.rating)}</span>
              <small style={{ color: "#666", fontWeight: 600 }}>{r.when}</small>
              {r.text && <p>{r.text}</p>}
            </div>
          ))}
          <div className="empty" style={{ fontSize: 12 }}>Reviews and ratings come from Google.</div>
        </>
      )}

      {!client && linked.length === 0 && <div className="empty">Pick a client, search for their clinic on Google and link it. After that their rating and latest reviews show here.</div>}

      <footer>© 2026 Very Vanessa Media Group Ltd. All rights reserved.</footer>
    </div>
  );
}
