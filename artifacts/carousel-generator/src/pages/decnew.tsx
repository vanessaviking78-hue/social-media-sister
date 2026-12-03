import { useEffect, useState } from "react";
import { PS_CSS } from "@/pages/photoshoot";

// cybersuite.com/decnew : the DECEMBER-NEW order form, same flow as /xmasshoot. A clinic fills in the form, pays on Monzo and taps "I have paid".
// Black, hot pink and white, League Spartan 900, same look as /xmasshoot.
const PINK = "#ff1f8e";
const BASE = (import.meta.env.BASE_URL || "/").replace(/\/$/, "");
const API = `${BASE}/api`;

const DN_CSS = `
.dn-price { font-size: clamp(34px,7vw,56px); line-height:1; color:${PINK}; margin:6px 0 0; }
.dn-ok { color:#0a7a3d; margin-top:10px; font-weight:700; }
.dn-list { margin:12px 0 0; padding-left:22px; font-size:18px; line-height:1.5; color:#222; font-weight:700; }
.dn-foot { margin-top:40px; font-size:12px; color:#777; letter-spacing:.04em; }
`;

const j = async (r: Response) => ({ ok: r.ok, status: r.status, body: (await r.json().catch(() => ({}))) as Record<string, any> });

export default function DecNew() {
  const resume = new URLSearchParams(window.location.search).get("order") || "";
  const [stage, setStage] = useState<"form" | "sending" | "pay" | "claimed" | "free">(resume ? "pay" : "form");
  const [msg, setMsg] = useState("");
  const [name, setName] = useState("");
  const [clinic, setClinic] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [insta, setInsta] = useState("");
  const [area, setArea] = useState("");
  const [colours, setColours] = useState("");
  const [logo, setLogo] = useState<File | null>(null);
  const [code, setCode] = useState("");
  const [codeNote, setCodeNote] = useState("");
  const [label, setLabel] = useState("£97");
  const [consent, setConsent] = useState(false);
  const [marketing, setMarketing] = useState(false);
  const [token, setToken] = useState(resume);
  const [payUrl, setPayUrl] = useState("");
  const [owed, setOwed] = useState("");
  const [who, setWho] = useState("");

  useEffect(() => { document.title = "DECEMBER-NEW"; }, []);

  const refresh = (t: string) =>
    fetch(`${API}/decnew/order/${t}`).then(j).then((r) => {
      if (!r.ok) { setMsg("That link does not look right. Message me and I will sort it."); setStage("form"); return; }
      setWho(String(r.body.name || ""));
      setOwed(String(r.body.label || ""));
      setPayUrl(String(r.body.payUrl || ""));
      setStage(r.body.payState === "free" ? "free" : r.body.payState === "claimed" || r.body.payState === "seen" ? "claimed" : "pay");
    }).catch(() => undefined);

  useEffect(() => {
    if (!resume) return;
    refresh(resume);
    const t = setInterval(() => refresh(resume), 20000);
    return () => clearInterval(t);
  }, [resume]);

  const checkCode = async () => {
    setCodeNote("");
    const c = code.trim();
    if (!c) { setLabel("£97"); return; }
    const r = await j(await fetch(`${API}/decnew/check-code`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: c }) }));
    const k = r.body.kind;
    if (k === "half") { setLabel(String(r.body.label)); setCodeNote(`Code applied. Your price is ${r.body.label}.`); }
    else if (k === "free") { setLabel("free"); setCodeNote("Code applied. This one is on me."); }
    else { setLabel("£97"); setCodeNote("I do not recognise that code. Check the spelling."); }
  };

  const send = async () => {
    setMsg("");
    if (!name.trim()) return setMsg("Please add your name");
    if (!clinic.trim()) return setMsg("Please add your clinic name");
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) return setMsg("Please add your email so I can get in touch");
    if (phone.replace(/\D/g, "").length < 10) return setMsg("Please add your WhatsApp number");
    if (!insta.trim()) return setMsg("Please add your Instagram @");
    if (!area.trim()) return setMsg("Please tell me your area");
    if (!colours.trim()) return setMsg("Please tell me your clinic colours");
    if (!consent) return setMsg("Please tick the box so I know you are happy for me to get started");
    setStage("sending");
    const fd = new FormData();
    fd.append("name", name); fd.append("clinic", clinic); fd.append("email", email); fd.append("phone", phone);
    fd.append("insta", insta); fd.append("area", area); fd.append("colours", colours); fd.append("code", code.trim());
    fd.append("consent", "yes"); fd.append("marketing", marketing ? "yes" : "no");
    if (logo) fd.append("logo", logo);
    try {
      const r = await j(await fetch(`${API}/decnew/start`, { method: "POST", body: fd }));
      if (!r.ok) { setMsg(String(r.body.error || "Something went wrong")); setStage("form"); return; }
      setToken(String(r.body.token)); setWho(name); setOwed(String(r.body.label)); setPayUrl(String(r.body.payUrl || ""));
      setStage(r.body.free ? "free" : "pay");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch { setMsg("That did not send, please try again"); setStage("form"); }
  };

  const paid = async () => {
    await fetch(`${API}/decnew/order/${token}/paid`, { method: "POST" }).catch(() => undefined);
    setStage("claimed");
  };

  const foot = <div className="dn-foot">© 2026 Very Vanessa Media Group Ltd. All rights reserved.</div>;

  return (
    <div className="ps"><style>{PS_CSS}{DN_CSS}</style>
      <div className="ps-w">
        <div className="ps-k">Social Media Sister</div>
        {(stage === "form" || stage === "sending") && (<>
          <h1 className="ps-h1">DECEMBER<span>-NEW</span></h1>
          <p className="ps-p">Twenty ready written Christmas carousels with captions, set up in your colours, your logo and your area, so December posts itself into place while you get on with your clients.</p>
          <div className="ps-card">
            <div className="ps-k">The price</div>
            <div className="dn-price">{label === "free" ? "Free" : label}</div>
            <ul className="dn-list">
              <li>20 Christmas carousels, each with a cover, three body slides and a call to action</li>
              <li>A caption written for every one, with hashtags for your area</li>
              <li>Styled in your colours, with your logo</li>
            </ul>
            <p className="ps-p" style={{ marginTop: 10 }}>Got a code? Pop it in the box and the price changes before you pay anything.</p>
          </div>
          <div className="ps-card">
            <label className="ps-l">Your name</label>
            <input className="ps-in" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
            <label className="ps-l">Your clinic name</label>
            <input className="ps-in" value={clinic} onChange={(e) => setClinic(e.target.value)} autoComplete="organization" />
            <label className="ps-l">Your email</label>
            <input className="ps-in" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
            <label className="ps-l">Your WhatsApp number</label>
            <input className="ps-in" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} autoComplete="tel" placeholder="07..." />
            <label className="ps-l">Your clinic Instagram @</label>
            <input className="ps-in" value={insta} onChange={(e) => setInsta(e.target.value)} placeholder="@yourclinic" autoCapitalize="none" />
            <label className="ps-l">Your area (this is where your hashtags come from)</label>
            <input className="ps-in" value={area} onChange={(e) => setArea(e.target.value)} placeholder="Harrogate" />
            <label className="ps-l">Your clinic colours</label>
            <input className="ps-in" value={colours} onChange={(e) => setColours(e.target.value)} placeholder="navy and gold" />
            <label className="ps-l">Your logo (optional, a PNG with a clear background works best)</label>
            <input className="ps-in" type="file" accept="image/*" onChange={(e) => setLogo(e.target.files?.[0] || null)} />
            <label className="ps-l">Got a code?</label>
            <input className="ps-in" value={code} onChange={(e) => setCode(e.target.value)} onBlur={checkCode} placeholder="Optional" autoCapitalize="characters" />
            {codeNote && <div className={codeNote.startsWith("Code applied") ? "dn-ok" : "ps-err"}>{codeNote}</div>}
            <label style={{ display: "flex", gap: 10, marginTop: 18, fontSize: 16, fontWeight: 700, color: "#222" }}>
              <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} style={{ width: 22, height: 22, flex: "none" }} />
              <span>I am happy for you to set up my DECEMBER-NEW content and to contact me about it on WhatsApp and email.</span>
            </label>
            <label style={{ display: "flex", gap: 10, marginTop: 12, fontSize: 16, fontWeight: 700, color: "#222" }}>
              <input type="checkbox" checked={marketing} onChange={(e) => setMarketing(e.target.checked)} style={{ width: 22, height: 22, flex: "none" }} />
              <span>Optional: I would like to hear about other things Social Media Sister makes.</span>
            </label>
            {msg && <div className="ps-err">{msg}</div>}
            <button className="ps-btn" disabled={stage === "sending"} onClick={send}>{stage === "sending" ? "Sending" : "Get my DECEMBER-NEW"}</button>
          </div>
          {foot}
        </>)}

        {stage === "pay" && (<>
          <h1 className="ps-h1">{who ? `${who.split(" ")[0]}, ` : ""}one last <span>step</span></h1>
          {payUrl ? (
            <p className="ps-p">Your details are safe with me. Pay {owed || "the price"} on Monzo, then tap the pink button underneath so I know to look. Please use your name as the payment reference so I can find you.</p>
          ) : (
            <p className="ps-p">Your details are safe with me. I will WhatsApp you the payment link for {owed || "the price"} shortly. Once you have paid, tap the pink button underneath so I know to look.</p>
          )}
          <div className="ps-card">
            {payUrl && <a className="ps-btn" href={payUrl} target="_blank" rel="noreferrer">Pay {owed} on Monzo</a>}
            <button className="ps-btn alt" onClick={paid}>I have paid</button>
            <p style={{ fontSize: 14, color: "#555", marginTop: 14 }}>Keep this page. If you close it, the link in your browser history brings you back.</p>
          </div>
          {foot}
        </>)}

        {stage === "claimed" && (<>
          <h1 className="ps-h1">Thank <span>you</span>. I am on it</h1>
          <p className="ps-p">I will check my Monzo, then set up your DECEMBER-NEW in your colours and WhatsApp you as soon as it is ready. This page updates by itself, so pop back when you like.</p>
          {foot}
        </>)}

        {stage === "free" && (<>
          <h1 className="ps-h1">You are <span>in</span>. This one is on me</h1>
          <p className="ps-p">I will set up your DECEMBER-NEW in your colours and WhatsApp you as soon as it is ready.</p>
          {foot}
        </>)}
      </div>
    </div>
  );
}
