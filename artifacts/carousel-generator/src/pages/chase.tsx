import { useCallback, useEffect, useMemo, useState } from "react";
import { usePresets } from "@/lib/use-presets";

// cybersuite.com/chase : admin only. One row per client with their WhatsApp number and a button for every thing I ever need from them.
// A button opens WhatsApp with the message already typed, so I read it, tweak it if I want and press send. Nothing is ever sent for me.

const PINK = "#ff2d95";
const BASE = (import.meta.env.BASE_URL || "/").replace(/\/$/, "");
const API = `${import.meta.env.BASE_URL}api`;

type Saved = { phone: string; firstName: string };
type WaTemplate = { name: string; body: string; group: string; category: "UTILITY" | "MARKETING"; detailLabel?: string };
type TplRow = WaTemplate & { status: string; rejectedReason?: string };
type TplState = { ready: boolean; error: string; templates: TplRow[]; custom: { name: string; status: string; category: string; body: string; rejectedReason?: string }[] };
const GROUPS = ["Content", "Onboarding", "Money", "Relationship", "Sales"];
const statusLabel = (s: string) => ({ APPROVED: "Approved", PENDING: "In review", REJECTED: "Rejected", PAUSED: "Paused", DISABLED: "Disabled", NOT_SUBMITTED: "Not submitted" } as Record<string, string>)[s] || s;
const statusColour = (s: string) => (s === "APPROVED" ? "#0a8f3c" : s === "REJECTED" || s === "DISABLED" || s === "PAUSED" ? "#c00" : s === "PENDING" ? "#b36b00" : "#666");

// 07123 456789 or +44 7123 456789 both become 447123456789, the form WhatsApp links need.
export function waNumber(raw: string): string {
  let d = raw.replace(/[^\d]/g, "");
  if (d.startsWith("00")) d = d.slice(2);
  if (d.startsWith("0")) d = "44" + d.slice(1);
  return d;
}

const authHeaders = (): Record<string, string> => {
  let pw = "";
  try { pw = localStorage.getItem("cybersuite-pw") || ""; } catch { /* private mode */ }
  return { "Content-Type": "application/json", "x-app-password": pw };
};

type Ask = { id: string; label: string; needsLink?: "welcome" | "treatments" | "font"; build: (o: { hi: string; link: string; amount: string; invoiceLink: string }) => string };

const ASKS: Ask[] = [
  {
    id: "welcome",
    label: "Your form",
    needsLink: "welcome",
    build: ({ hi, link }) => `${hi}, it is Vanessa. Your form still needs filling in and it is the thing that makes your posts sound like you and not like everyone else. It takes about five minutes and it is all in one place: ${link}\n\nTell me once you have done it and I will crack on.`,
  },
  {
    id: "treatments",
    label: "Treatments",
    needsLink: "treatments",
    build: ({ hi, link }) => `${hi}, it is Vanessa. I need to know which treatments you offer so I only post about the ones you actually do. Just tick them here: ${link}\n\nTwo minutes, I promise.`,
  },
  {
    id: "font",
    label: "Font",
    needsLink: "font",
    build: ({ hi, link }) => `${hi}, it is Vanessa. Choose the font you would like for your posts here: ${link}\n\nGo with your gut, it is hard to get this one wrong.`,
  },
  {
    id: "photos",
    label: "Photos and Instagram",
    needsLink: "welcome",
    build: ({ hi, link }) => `${hi}, it is Vanessa. I am short of photos of you and your clinic, and I would also like to connect your Instagram so I can post for you. Both are on your page, near the end: ${link}\n\nReal photos beat stock every time.`,
  },
  {
    id: "invoice",
    label: "Invoice nudge",
    build: ({ hi, amount, invoiceLink }) => `${hi}, it is Vanessa. A quick nudge about your invoice${amount ? ` for ${amount}` : ""}, which is still showing as unpaid on my side.${invoiceLink ? ` You can pay it here: ${invoiceLink}` : ""}\n\nIf you have already sent it, ignore me and I will check my bank. Thank you.`,
  },
  {
    id: "overdue",
    label: "Overdue invoice",
    build: ({ hi, amount, invoiceLink }) => `${hi}, it is Vanessa. Your invoice${amount ? ` for ${amount}` : ""} is now overdue and I need it settled so I can keep your posts going out.${invoiceLink ? ` Here is the link: ${invoiceLink}` : ""}\n\nIf something has gone wrong, tell me today and we will sort it out together.`,
  },
];

export default function ChasePage() {
  const { presets } = usePresets();
  const [saved, setSaved] = useState<Record<string, Saved>>({});
  const [q, setQ] = useState("");
  const [amount, setAmount] = useState("");
  const [invoiceLink, setInvoiceLink] = useState("");
  const [note, setNote] = useState("");
  const [wa, setWa] = useState<{ configured: boolean; templates: WaTemplate[]; optIn: Record<string, boolean> } | null>(null);
  const [waDetail, setWaDetail] = useState("");
  const [tpl, setTpl] = useState<TplState | null>(null);
  const [showTpl, setShowTpl] = useState(false);
  const [tplBusy, setTplBusy] = useState(false);
  const [custom, setCustom] = useState({ name: "", category: "UTILITY", body: "", example: "" });
  const [waTemplate, setWaTemplate] = useState("posts_ready");
  const [waBusy, setWaBusy] = useState(false);
  const [paste, setPaste] = useState("");
  const [showPaste, setShowPaste] = useState(false);
  const [own, setOwn] = useState("");

  useEffect(() => { document.title = "Chase"; }, []);

  // The signed in tools flip the whole page (invert + hue rotate) for the white theme. This page is already white, black and pink,
  // so the flip is switched off here only, and put back when I leave.
  useEffect(() => {
    const root = document.documentElement;
    const hadFlip = root.classList.contains("cs-light");
    const drop = () => { if (root.classList.contains("cs-light")) root.classList.remove("cs-light"); };
    drop();
    const watcher = new MutationObserver(drop);
    watcher.observe(root, { attributes: true, attributeFilter: ["class"] });
    return () => { watcher.disconnect(); if (hadFlip) root.classList.add("cs-light"); };
  }, []);

  const load = useCallback(async () => {
    try {
      const r = await fetch(`${API}/client-whatsapp`, { headers: authHeaders() });
      if (!r.ok) throw new Error(r.status === 401 ? "Please log in to your tools first." : "Could not load the numbers.");
      const d = (await r.json()) as { numbers: { clientName: string; phone: string; firstName: string }[] };
      const m: Record<string, Saved> = {};
      for (const n of d.numbers) m[n.clientName.toLowerCase()] = { phone: n.phone, firstName: n.firstName };
      setSaved(m);
    } catch (e) {
      setNote((e as Error).message);
    }
  }, []);
  useEffect(() => { void load(); }, [load]);

  const loadWa = useCallback(async () => {
    try {
      const r = await fetch(`${API}/whatsapp/status`, { headers: authHeaders() });
      if (r.ok) setWa(await r.json());
    } catch { /* the panel just stays hidden */ }
  }, []);
  useEffect(() => { void loadWa(); }, [loadWa]);

  const loadTpl = useCallback(async () => {
    try {
      const r = await fetch(`${API}/whatsapp/templates`, { headers: authHeaders() });
      if (r.ok) setTpl(await r.json());
    } catch { /* the panel just stays empty */ }
  }, []);
  useEffect(() => { void loadTpl(); }, [loadTpl]);

  const submitTpl = async (payload: { names?: string[]; custom?: typeof custom }) => {
    setTplBusy(true);
    try {
      const r = await fetch(`${API}/whatsapp/templates/submit`, { method: "POST", headers: authHeaders(), body: JSON.stringify(payload) });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "Could not submit.");
      const res = d.results as { name: string; ok: boolean; detail: string }[];
      const bad = res.filter((x) => !x.ok).map((x) => `${x.name}: ${x.detail}`);
      setNote(`Sent ${res.length - bad.length} of ${res.length} to Meta for review.${bad.length ? ` ${bad.join(" | ")}` : ""}`);
      if (payload.custom && !bad.length) setCustom({ name: "", category: "UTILITY", body: "", example: "" });
      await loadTpl();
    } catch (e) {
      setNote((e as Error).message);
    } finally {
      setTplBusy(false);
    }
  };

  const setOptIn = async (name: string, optIn: boolean) => {
    setWa((w) => (w ? { ...w, optIn: { ...w.optIn, [name.toLowerCase()]: optIn } } : w));
    try {
      const r = await fetch(`${API}/whatsapp/opt-in/${encodeURIComponent(name)}`, { method: "PUT", headers: authHeaders(), body: JSON.stringify({ optIn }) });
      if (!r.ok) throw new Error();
    } catch {
      setNote(`I could not save the opt in for ${name}. Try again.`);
    }
  };

  const sendAuto = async (names: string[]) => {
    if (!names.length) { setNote("Nobody is ticked as opted in yet."); return; }
    const chosen = wa?.templates.find((t) => t.name === waTemplate);
    const st = tpl?.templates.find((t) => t.name === waTemplate)?.status;
    if (st && st !== "APPROVED") { setNote(`${waTemplate} is ${statusLabel(st).toLowerCase()} with Meta, so it cannot be sent yet.`); return; }
    if (chosen?.detailLabel && !waDetail.trim()) { setNote(`Fill in "${chosen.detailLabel}" first.`); return; }
    if (!window.confirm(`Send "${waTemplate}" by WhatsApp to ${names.length} client${names.length === 1 ? "" : "s"}?`)) return;
    setWaBusy(true);
    try {
      const r = await fetch(`${API}/whatsapp/send`, { method: "POST", headers: authHeaders(), body: JSON.stringify({ template: waTemplate, clients: names, detail: waDetail }) });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "Could not send.");
      const res = d.results as { client: string; status: string; detail: string }[];
      const sent = res.filter((x) => x.status === "sent").length;
      const problems = res.filter((x) => x.status !== "sent").map((x) => `${x.client}: ${x.detail}`);
      setNote(`Sent ${sent} of ${res.length}.${problems.length ? ` ${problems.join(" | ")}` : ""}`);
    } catch (e) {
      setNote((e as Error).message);
    } finally {
      setWaBusy(false);
    }
  };

  const save = async (name: string, next: Saved) => {
    setSaved((s) => ({ ...s, [name.toLowerCase()]: next }));
    try {
      const r = await fetch(`${API}/client-whatsapp/${encodeURIComponent(name)}`, { method: "PUT", headers: authHeaders(), body: JSON.stringify(next) });
      if (!r.ok) throw new Error();
    } catch {
      setNote(`I could not save the details for ${name}. Try again.`);
    }
  };

  // Paste rows straight from a spreadsheet: client name, optional first name, mobile, in any column order. The cell with a phone number
  // in it is the number, the first text cell is the client and a second text cell is the first name.
  const parsed = useMemo(() => {
    const names = presets.map((p) => p.name);
    const norm = (t: string) => t.toLowerCase().replace(/[^a-z0-9]/g, "");
    const rows: { raw: string; client: string | null; firstName: string; phone: string }[] = [];
    for (const line of paste.split(/\r?\n/)) {
      if (!line.trim()) continue;
      const cells = line.split(/\t|,(?=\s*[+\d(])|;|,/).map((c) => c.trim()).filter(Boolean);
      const phoneCell = cells.find((c) => c.replace(/\D/g, "").length >= 10 && /^[+\d\s()-]+$/.test(c));
      const text = cells.filter((c) => c !== phoneCell);
      const typed = text[0] ?? "";
      const hit =
        names.find((n) => norm(n) === norm(typed)) ??
        names.find((n) => norm(typed).length >= 4 && (norm(n).includes(norm(typed)) || norm(typed).includes(norm(n)))) ??
        null;
      rows.push({ raw: typed || line.slice(0, 30), client: phoneCell ? hit : null, firstName: text[1] ?? "", phone: phoneCell ?? "" });
    }
    return rows;
  }, [paste, presets]);

  const importPasted = async () => {
    const good = parsed.filter((r) => r.client && r.phone);
    for (const r of good) {
      const prev = saved[r.client!.toLowerCase()] ?? { phone: "", firstName: "" };
      await save(r.client!, { phone: r.phone, firstName: r.firstName || prev.firstName });
    }
    setNote(`Saved ${good.length} number${good.length === 1 ? "" : "s"}.`);
    setPaste("");
    setShowPaste(false);
  };

  const list = useMemo(
    () => presets.filter((p) => p.name.toLowerCase().includes(q.toLowerCase())).sort((a, b) => a.name.localeCompare(b.name)),
    [presets, q],
  );

  const origin = typeof window !== "undefined" ? window.location.origin : "";

  const send = async (name: string, ask: Ask) => {
    const s = saved[name.toLowerCase()] ?? { phone: "", firstName: "" };
    const num = waNumber(s.phone);
    if (num.length < 11) { setNote(`Add a mobile number for ${name} first.`); return; }
    // Open the tab straight away so the browser does not block it while the personal link is fetched.
    const tab = window.open("", "_blank");
    try {
      let link = "";
      if (ask.needsLink === "welcome") {
        const r = await fetch(`${API}/welcome-link/${encodeURIComponent(name)}`, { method: "POST", headers: authHeaders() });
        if (!r.ok) throw new Error("Could not make their link.");
        const { token } = (await r.json()) as { token: string };
        link = `${origin}${BASE}/welcome/${token}`;
      } else if (ask.needsLink === "treatments") link = `${origin}${BASE}/treatments-form`;
      else if (ask.needsLink === "font") link = `${origin}${BASE}/fontlab-form`;
      const hi = s.firstName.trim() ? `Hi ${s.firstName.trim()}` : "Hi";
      const text = `${ask.build({ hi, link, amount: amount.trim(), invoiceLink: invoiceLink.trim() })}\n\nThis message was sent from The Cyber Suite™ system.`;
      const url = `https://wa.me/${num}?text=${encodeURIComponent(text)}`;
      if (tab) tab.location.href = url; else window.location.href = url;
      setNote("");
    } catch (e) {
      tab?.close();
      setNote((e as Error).message);
    }
  };

  // Free chat: opens that client's WhatsApp. If I have typed a message above it is already in the box, otherwise the chat opens empty.
  const chat = (name: string) => {
    const s = saved[name.toLowerCase()] ?? { phone: "", firstName: "" };
    const num = waNumber(s.phone);
    if (num.length < 11) { setNote(`Add a mobile number for ${name} first.`); return; }
    const hi = s.firstName.trim() ? `Hi ${s.firstName.trim()}` : "Hi";
    const typed = own.trim();
    const text = typed ? `${hi}, ${typed}\n\nThis message was sent from The Cyber Suite\u2122 system.` : "";
    const url = `https://wa.me/${num}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
    window.open(url, "_blank");
    setNote("");
  };

  const field: React.CSSProperties = { border: "2px solid #000", borderRadius: 8, padding: "8px 10px", fontSize: 14, background: "#fff", color: "#000", minWidth: 0 };

  return (
    <div style={{ minHeight: "100vh", background: "#fff", color: "#000", fontFamily: "League Spartan, sans-serif" }}>
      <div style={{ maxWidth: 1000, margin: "0 auto", padding: "28px 16px 80px" }}>
        <h1 style={{ fontSize: 34, fontWeight: 900, margin: 0 }}>Chase</h1>
        <p style={{ margin: "6px 0 18px", fontSize: 15 }}>
          Add a mobile number and a first name once. Then every button opens WhatsApp with the message already typed. You read it, change it if you like, and press send.
        </p>

        <div style={{ border: `2px solid ${PINK}`, borderRadius: 12, padding: 14, marginBottom: 18 }}>
          <div style={{ fontWeight: 900, color: PINK, marginBottom: 8 }}>For the invoice buttons</div>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <input value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="Amount, e.g. £222" style={{ ...field, width: 160 }} />
            <input value={invoiceLink} onChange={(e) => setInvoiceLink(e.target.value)} placeholder="Invoice or payment link (optional)" style={{ ...field, flex: 1, minWidth: 220 }} />
          </div>
        </div>

        <div style={{ border: "2px solid #000", borderRadius: 12, padding: 14, marginBottom: 18 }}>
          <div style={{ fontWeight: 900, color: PINK, marginBottom: 6 }}>Chat to a client</div>
          <textarea value={own} onChange={(e) => setOwn(e.target.value)} rows={3} placeholder="Type anything you want to say (optional). Then press WhatsApp chat on a client. Leave it empty to just open their chat." style={{ ...field, width: "100%" }} />
        </div>

        {wa && (
          <div style={{ border: "2px solid #000", borderRadius: 12, padding: 14, marginBottom: 18 }}>
            <div style={{ fontWeight: 900, color: PINK, marginBottom: 6 }}>Automatic WhatsApp</div>
            {!wa.configured ? (
              <div style={{ fontSize: 14 }}>Not connected yet. Once the WhatsApp details are added on Railway, this sends approved messages for you to every client ticked as opted in.</div>
            ) : (
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
                <select value={waTemplate} onChange={(e) => setWaTemplate(e.target.value)} style={{ ...field, minWidth: 220 }}>
                  {GROUPS.map((g) => (
                    <optgroup key={g} label={g === "Sales" ? "Sales (marketing)" : g}>
                      {wa.templates.filter((t) => t.group === g).map((t) => {
                        const st = tpl?.templates.find((x) => x.name === t.name)?.status;
                        return <option key={t.name} value={t.name}>{t.name}{st && st !== "APPROVED" ? ` (${statusLabel(st).toLowerCase()})` : ""}</option>;
                      })}
                    </optgroup>
                  ))}
                  {(tpl?.custom || []).length > 0 && (
                    <optgroup label="Your own">
                      {tpl!.custom.map((t) => <option key={t.name} value={t.name}>{t.name}{t.status !== "APPROVED" ? ` (${statusLabel(t.status).toLowerCase()})` : ""}</option>)}
                    </optgroup>
                  )}
                </select>
                {(wa.templates.find((t) => t.name === waTemplate)?.detailLabel || (tpl?.custom || []).some((t) => t.name === waTemplate && /\{\{2\}\}/.test(t.body))) && (
                  <input value={waDetail} onChange={(e) => setWaDetail(e.target.value)} placeholder={wa.templates.find((t) => t.name === waTemplate)?.detailLabel || "Detail line"} style={{ ...field, flex: 1, minWidth: 220 }} />
                )}
                <button
                  disabled={waBusy}
                  onClick={() => void sendAuto(presets.map((p) => p.name).filter((n) => wa.optIn[n.toLowerCase()]))}
                  style={{ border: `2px solid ${PINK}`, background: PINK, color: "#fff", borderRadius: 999, padding: "8px 18px", fontWeight: 800, fontSize: 14, cursor: "pointer" }}
                >
                  {waBusy ? "Sending" : "Send to everyone opted in"}
                </button>
                <span style={{ fontSize: 13 }}>{Object.values(wa.optIn).filter(Boolean).length} opted in</span>
              </div>
            )}
            {wa.configured && <div style={{ fontSize: 13, marginTop: 8 }}>{wa.templates.find((t) => t.name === waTemplate)?.body || tpl?.custom.find((t) => t.name === waTemplate)?.body}</div>}
            {wa.configured && wa.templates.find((t) => t.name === waTemplate)?.category === "MARKETING" && (
              <div style={{ fontSize: 12, marginTop: 6, color: PINK, fontWeight: 700 }}>Sales message. It only goes to clients ticked OK to WhatsApp, and Meta charges more for these.</div>
            )}

            <div style={{ marginTop: 12 }}>
              <button onClick={() => setShowTpl((v) => !v)} style={{ border: "2px solid #000", background: showTpl ? "#000" : "#fff", color: showTpl ? "#fff" : "#000", borderRadius: 999, padding: "6px 14px", fontWeight: 800, fontSize: 13, cursor: "pointer" }}>
                {showTpl ? "Hide my templates" : "My templates"}
              </button>
            </div>
            {showTpl && (
              <div style={{ marginTop: 12 }}>
                {tpl?.error && <div style={{ fontSize: 13, color: "#c00", marginBottom: 8 }}>{tpl.error}</div>}
                {!tpl?.ready && <div style={{ fontSize: 13, marginBottom: 8 }}>To manage templates here, WHATSAPP_WABA_ID needs adding on Railway.</div>}
                {tpl?.ready && (
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 12 }}>
                    <button disabled={tplBusy} onClick={() => void submitTpl({ names: tpl.templates.filter((t) => t.status === "NOT_SUBMITTED").map((t) => t.name) })} style={{ border: `2px solid ${PINK}`, background: PINK, color: "#fff", borderRadius: 999, padding: "6px 14px", fontWeight: 800, fontSize: 13, cursor: "pointer" }}>
                      {tplBusy ? "Sending to Meta" : `Send all not yet submitted (${tpl.templates.filter((t) => t.status === "NOT_SUBMITTED").length})`}
                    </button>
                    <button disabled={tplBusy} onClick={() => void loadTpl()} style={{ border: "2px solid #000", background: "#fff", borderRadius: 999, padding: "6px 14px", fontWeight: 800, fontSize: 13, cursor: "pointer" }}>Refresh status</button>
                  </div>
                )}
                {tpl && GROUPS.map((g) => (
                  <div key={g} style={{ marginBottom: 12 }}>
                    <div style={{ fontWeight: 900, fontSize: 13, marginBottom: 4 }}>{g === "Sales" ? "Sales (marketing)" : g}</div>
                    {tpl.templates.filter((t) => t.group === g).map((t) => (
                      <div key={t.name} style={{ display: "flex", gap: 8, alignItems: "baseline", fontSize: 13, padding: "3px 0", borderTop: "1px solid #eee" }}>
                        <span style={{ fontWeight: 800, minWidth: 150 }}>{t.name}</span>
                        <span style={{ color: statusColour(t.status), fontWeight: 800, minWidth: 90 }}>{statusLabel(t.status)}</span>
                        <span style={{ flex: 1, color: "#444" }}>{t.body}{t.rejectedReason ? ` (Meta says: ${t.rejectedReason})` : ""}</span>
                      </div>
                    ))}
                  </div>
                ))}
                {tpl && tpl.custom.length > 0 && (
                  <div style={{ marginBottom: 12 }}>
                    <div style={{ fontWeight: 900, fontSize: 13, marginBottom: 4 }}>Your own</div>
                    {tpl.custom.map((t) => (
                      <div key={t.name} style={{ display: "flex", gap: 8, alignItems: "baseline", fontSize: 13, padding: "3px 0", borderTop: "1px solid #eee" }}>
                        <span style={{ fontWeight: 800, minWidth: 150 }}>{t.name}</span>
                        <span style={{ color: statusColour(t.status), fontWeight: 800, minWidth: 90 }}>{statusLabel(t.status)}</span>
                        <span style={{ flex: 1, color: "#444" }}>{t.body}</span>
                      </div>
                    ))}
                  </div>
                )}
                {tpl?.ready && (
                  <div style={{ border: "2px dashed #000", borderRadius: 10, padding: 10 }}>
                    <div style={{ fontWeight: 900, fontSize: 13, marginBottom: 6 }}>Write a new one</div>
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 8 }}>
                      <input value={custom.name} onChange={(e) => setCustom({ ...custom, name: e.target.value })} placeholder="name_with_underscores" style={{ ...field, width: 200 }} />
                      <select value={custom.category} onChange={(e) => setCustom({ ...custom, category: e.target.value })} style={field}>
                        <option value="UTILITY">Utility (about work in progress)</option>
                        <option value="MARKETING">Sales (marketing)</option>
                      </select>
                      <input value={custom.example} onChange={(e) => setCustom({ ...custom, example: e.target.value })} placeholder="Example for {{2}}, if you use it" style={{ ...field, flex: 1, minWidth: 200 }} />
                    </div>
                    <textarea value={custom.body} onChange={(e) => setCustom({ ...custom, body: e.target.value })} rows={3} placeholder="Hi {{1}}, ... Use {{1}} for her first name and {{2}} for a detail you type when you send. Do not start or end with a variable." style={{ ...field, width: "100%" }} />
                    <button disabled={tplBusy || !custom.name.trim() || !custom.body.trim()} onClick={() => void submitTpl({ custom })} style={{ marginTop: 8, border: `2px solid ${PINK}`, background: PINK, color: "#fff", borderRadius: 999, padding: "6px 14px", fontWeight: 800, fontSize: 13, cursor: "pointer" }}>
                      Send to Meta for review
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        <div style={{ marginBottom: 16 }}>
          <button onClick={() => setShowPaste((v) => !v)} style={{ border: "2px solid #000", background: showPaste ? "#000" : "#fff", color: showPaste ? "#fff" : "#000", borderRadius: 999, padding: "8px 16px", fontWeight: 800, fontSize: 14, cursor: "pointer" }}>
            Paste from my spreadsheet
          </button>
          {showPaste && (
            <div style={{ border: "2px solid #000", borderRadius: 12, padding: 14, marginTop: 10 }}>
              <p style={{ margin: "0 0 8px", fontSize: 14 }}>
                Copy the rows from your spreadsheet (client name, first name, mobile, any order) and paste them here. I match each row to the client by name and show you what I found before anything is saved.
              </p>
              <textarea value={paste} onChange={(e) => setPaste(e.target.value)} rows={7} placeholder={"Taunton Aesthetics\tSarah\t07123 456789"} style={{ ...field, width: "100%", fontFamily: "monospace" }} />
              {parsed.length > 0 && (
                <div style={{ marginTop: 10, fontSize: 14 }}>
                  <div style={{ fontWeight: 800 }}>
                    {parsed.filter((r) => r.client).length} matched, {parsed.filter((r) => !r.client).length} not matched
                  </div>
                  {parsed.filter((r) => !r.client).map((r, i) => (
                    <div key={i} style={{ color: PINK }}>Could not match: {r.raw}{r.phone ? "" : " (no number found)"}</div>
                  ))}
                  <button onClick={() => void importPasted()} disabled={!parsed.some((r) => r.client)} style={{ marginTop: 10, border: `2px solid ${PINK}`, background: PINK, color: "#fff", borderRadius: 999, padding: "8px 18px", fontWeight: 800, fontSize: 14, cursor: "pointer" }}>
                    Save the matched ones
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {note && <div style={{ background: "#000", color: "#fff", borderRadius: 8, padding: "10px 12px", marginBottom: 14, fontSize: 14 }}>{note}</div>}

        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find a client" style={{ ...field, width: "100%", marginBottom: 14 }} />

        <div style={{ display: "grid", gap: 12 }}>
          {list.map((p) => {
            const s = saved[p.name.toLowerCase()] ?? { phone: "", firstName: "" };
            const ok = waNumber(s.phone).length >= 11;
            return (
              <div key={p.id} style={{ border: "2px solid #000", borderRadius: 12, padding: 12 }}>
                <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
                  <div style={{ fontWeight: 900, fontSize: 17, minWidth: 180, flex: "1 1 180px" }}>{p.name}</div>
                  <input
                    defaultValue={s.firstName}
                    key={`f-${p.id}-${s.firstName}`}
                    placeholder="First name"
                    onBlur={(e) => { if (e.target.value !== s.firstName) void save(p.name, { ...s, firstName: e.target.value }); }}
                    style={{ ...field, width: 130 }}
                  />
                  <input
                    defaultValue={s.phone}
                    key={`p-${p.id}-${s.phone}`}
                    placeholder="Mobile, e.g. 07123 456789"
                    inputMode="tel"
                    onBlur={(e) => { if (e.target.value !== s.phone) void save(p.name, { ...s, phone: e.target.value }); }}
                    style={{ ...field, width: 190 }}
                  />
                  {wa && (
                    <label style={{ display: "flex", gap: 6, alignItems: "center", fontSize: 13, fontWeight: 700 }}>
                      <input type="checkbox" checked={!!wa.optIn[p.name.toLowerCase()]} onChange={(e) => void setOptIn(p.name, e.target.checked)} />
                      OK to WhatsApp
                    </label>
                  )}
                </div>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10 }}>
                  <button
                    onClick={() => chat(p.name)}
                    style={{ border: `2px solid ${ok ? "#000" : "#bbb"}`, background: ok ? "#000" : "#f2f2f2", color: ok ? "#fff" : "#777", borderRadius: 999, padding: "7px 14px", fontWeight: 800, fontSize: 13, cursor: "pointer" }}
                  >
                    WhatsApp chat
                  </button>
                  {ASKS.map((a) => (
                    <button
                      key={a.id}
                      onClick={() => void send(p.name, a)}
                      style={{ border: `2px solid ${ok ? PINK : "#bbb"}`, background: ok ? PINK : "#f2f2f2", color: ok ? "#fff" : "#777", borderRadius: 999, padding: "7px 14px", fontWeight: 800, fontSize: 13, cursor: "pointer" }}
                    >
                      {a.label}
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
