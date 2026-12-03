import { useCallback, useEffect, useState } from "react";
import { PS_CSS } from "@/pages/photoshoot";
import { usePresets } from "@/lib/use-presets";

// Vanessa's inbox for the DECEMBER-NEW form. Check Monzo, tick payment seen, set the clinic up, tick done.
const BASE = (import.meta.env.BASE_URL || "/").replace(/\/$/, "");
const API = `${BASE}/api`;
const H = (): Record<string, string> => {
  const pw = localStorage.getItem("cybersuite-pw") || "";
  return { "x-app-password": pw, Authorization: "Bearer " + pw, "Content-Type": "application/json" };
};
type Row = {
  id: string; name: string; clinic: string; email: string; phone: string; insta: string; area: string; colours: string; code: string;
  label: string; client_name: string; pay_state: string; status: string; logo_url: string; created_at: string;
};
const PAY: Record<string, string> = { unpaid: "not paid yet", claimed: "says paid, check Monzo", seen: "payment seen", free: "free code SISTER" };

const gmail = (to: string) =>
  `https://mail.google.com/mail/?authuser=${encodeURIComponent("vanessa@thecybersuite.com")}&view=cm&fs=1&to=${encodeURIComponent(to)}`;
const wa = (phone: string) => {
  let d = phone.replace(/\D/g, "");
  if (d.startsWith("00")) d = d.slice(2);
  else if (d.startsWith("0")) d = "44" + d.slice(1);
  return d;
};

export default function DecNewAdmin() {
  const [rows, setRows] = useState<Row[]>([]);
  const [loadErr, setLoadErr] = useState("");
  const { presets } = usePresets();
  const sorted = [...presets].sort((a, b) => a.name.localeCompare(b.name));
  const load = useCallback(() => fetch(`${API}/decnew/orders`, { headers: H() }).then(async (r) => {
    if (!r.ok) { setLoadErr(r.status === 401 ? "Your login has expired on this browser, so the list cannot load. Log out from the Hub and log back in with the tools password. Your orders are safe." : `The list could not load (error ${r.status}). Your orders are safe, try again in a minute.`); throw new Error("load"); }
    setLoadErr(""); return r.json();
  }).then((x) => setRows(x.orders || [])).catch(() => undefined), []);
  useEffect(() => { load(); const t = setInterval(load, 10000); return () => clearInterval(t); }, [load]);

  const post = async (url: string, body: unknown) => { await fetch(`${API}${url}`, { method: "POST", headers: H(), body: JSON.stringify(body) }); load(); };

  return (
    <div className="ps"><style>{PS_CSS}</style>
      <div className="ps-w">
        <div className="ps-k">DECEMBER-NEW</div>
        <h1 className="ps-h1">DECEMBER-NEW <span>inbox</span></h1>
        <p className="ps-p">Everyone who has filled in the DECEMBER-NEW form. Check Monzo and tick payment seen, set their clinic up, then tick done.</p>
        {loadErr && <p className="ps-p" style={{ color: "#e6007e", fontWeight: 800 }}>{loadErr}</p>}
        {!loadErr && rows.length === 0 && <p className="ps-p">Nobody yet. The first request will land here and in your email.</p>}
        {rows.map((r) => (
          <div key={r.id} className="ps-card" style={{ marginTop: 12 }}>
            <div style={{ display: "flex", gap: 16, alignItems: "flex-start", flexWrap: "wrap" }}>
              {r.logo_url && <a href={`${BASE}${r.logo_url}`} target="_blank" rel="noreferrer"><img src={`${BASE}${r.logo_url}`} alt="logo" style={{ width: 96, height: 96, objectFit: "contain", border: "2px solid #000", background: "#eee" }} /></a>}
              <div style={{ flex: 1, minWidth: 220 }}>
                <div style={{ fontSize: 24 }}>{r.clinic} <span style={{ color: "#ff1f8e" }}>{r.status}</span></div>
                <div style={{ color: "#555", fontSize: 15, marginTop: 4 }}>
                  {r.name}. {r.label}{r.code ? ` (code ${r.code})` : ""}, {PAY[r.pay_state] || r.pay_state}. Area: {r.area}. Colours: {r.colours}.
                </div>
                <div style={{ marginTop: 6, fontSize: 15 }}>
                  <a href={`https://wa.me/${wa(r.phone)}`} target="_blank" rel="noreferrer" style={{ color: "#000" }}>WhatsApp {r.phone}</a>{"  "}
                  <a href={gmail(r.email)} target="_blank" rel="noreferrer" style={{ color: "#000" }}>{r.email}</a>{"  "}
                  <a href={`https://instagram.com/${r.insta}`} target="_blank" rel="noreferrer" style={{ color: "#000" }}>@{r.insta}</a>
                </div>
              </div>
            </div>
            <div style={{ marginTop: 10 }}>
              <label className="ps-l">Which client is this? Their approved images and colours come with them</label>
              <select className="ps-in" value={r.client_name} onChange={(e) => post(`/decnew/orders/${r.id}/client`, { clientName: e.target.value })}>
                <option value="">Not one of my clients yet</option>
                {sorted.map((p) => <option key={p.id} value={p.name}>{p.name}</option>)}
              </select>
              {r.client_name && (() => {
                const c = sorted.find((p) => p.name === r.client_name);
                return c ? <a className="ps-btn alt" href={`/december-new?client=${c.id}`} style={{ marginBottom: 12 }}>Open DECEMBER-NEW for {c.name}</a> : null;
              })()}
            </div>
            <div style={{ marginTop: 10 }}>
              {r.pay_state !== "free" && (
                <label style={{ display: "inline-flex", gap: 8, alignItems: "center", marginRight: 16, fontSize: 15 }}>
                  <input type="checkbox" checked={r.pay_state === "seen"} onChange={(e) => post(`/decnew/orders/${r.id}/payment-seen`, { seen: e.target.checked })} style={{ width: 22, height: 22 }} />
                  Payment seen in Monzo
                </label>
              )}
              <label style={{ display: "inline-flex", gap: 8, alignItems: "center", fontSize: 15 }}>
                <input type="checkbox" checked={r.status === "done"} onChange={(e) => post(`/decnew/orders/${r.id}/status`, { status: e.target.checked ? "done" : "waiting" })} style={{ width: 22, height: 22 }} />
                Set up and done
              </label>
            </div>
          </div>
        ))}
        <div style={{ marginTop: 40, fontSize: 12, color: "#777" }}>© 2026 Very Vanessa Media Group Ltd. All rights reserved.</div>
      </div>
    </div>
  );
}
