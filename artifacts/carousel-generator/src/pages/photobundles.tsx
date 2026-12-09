import { useEffect, useState } from "react";
import JSZip from "jszip";
import { saveAs } from "file-saver";
import { PS_CSS } from "@/pages/photoshoot";

// cybersuite.com/photobundles : PHOTO BUNDLES. Pick a bundle, one selfie in, the bundle out. Code CLIENT makes it cheaper.
// Monzo cannot tell the site when someone pays, so after sending the form they pay on Monzo and tap "I have paid".
// Black, hot pink and white, League Spartan 900, same look as /photoshoot.
const PINK = "#ff1f8e";
const BASE = (import.meta.env.BASE_URL || "/").replace(/\/$/, "");
const API = `${BASE}/api`;

const XS_CSS = `
.xs-video { position:relative; max-width: 360px; margin: 26px 0 0; border:2px solid #000; background:#000; }
.xs-video video { width:100%; display:block; aspect-ratio:3/4; object-fit:cover; }
.xs-cap { font-size:13px; letter-spacing:.22em; text-transform:uppercase; color:${PINK}; margin-top:10px; }
.xs-sw { display:flex; flex-wrap:wrap; gap:8px; margin-top:6px; }
.xs-sw button { border:2px solid #000; background:#fff; color:#000; padding:8px 12px; font-size:13px; letter-spacing:.08em; text-transform:uppercase; cursor:pointer; display:flex; align-items:center; gap:8px; }
.xs-sw button.on { border-color:${PINK}; box-shadow: 0 0 0 2px ${PINK}; }
.xs-sw i { width:16px; height:16px; border:1px solid #000; display:inline-block; }
.xs-price { font-size: clamp(34px,7vw,56px); line-height:1; color:${PINK}; margin:6px 0 0; }
.xs-ok { color:#0a7a3d; margin-top:10px; font-weight:700; }
.xs-b { display:grid; grid-template-columns:repeat(auto-fill,minmax(160px,1fr)); gap:10px; margin-top:8px; }
.xs-b button { border:2px solid #000; background:#fff; color:#000; padding:12px; text-align:left; cursor:pointer; }
.xs-b button.on { border-color:${PINK}; box-shadow:0 0 0 2px ${PINK}; background:#fff0f7; }
.xs-b b { display:block; font-size:15px; letter-spacing:.06em; text-transform:uppercase; }
.xs-b span { display:block; font-size:13px; color:#555; margin-top:4px; }
.xs-foot { margin-top:40px; font-size:12px; color:#777; text-align:center; }
`;

const j = async (r: Response) => ({ ok: r.ok, status: r.status, body: (await r.json().catch(() => ({}))) as Record<string, any> });

type BundleInfo = { key: string; label: string; blurb: string; count: number; price?: string; needsRoom?: boolean };
const Foot = () => <div className="xs-foot">© 2026 Very Vanessa Media Group Ltd. All rights reserved.</div>;

export default function PhotoBundles() {
  const resume = new URLSearchParams(window.location.search).get("order") || "";
  const [stage, setStage] = useState<"form" | "sending" | "pay" | "claimed" | "free" | "ready">(resume ? "pay" : "form");
  const [msg, setMsg] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [typed, setTyped] = useState("");
  const [bundles, setBundles] = useState<BundleInfo[]>([]);
  const [bundle, setBundle] = useState(window.location.pathname.replace(/\/$/, "") === "/inclinic" ? "inclinic" : new URLSearchParams(window.location.search).get("bundle") || "");
  const [fullLabel, setFullLabel] = useState("£98");
  const [snapsLabel, setSnapsLabel] = useState("£8");
  const [megaLabel, setMegaLabel] = useState("£597");
  const isMega = bundle === "mega";
  const baseLabel = isMega ? megaLabel : fullLabel;
  const [code, setCode] = useState("");
  const [codeNote, setCodeNote] = useState("");
  const [label, setLabel] = useState("£98");
  const [selfie, setSelfie] = useState<File | null>(null);
  const [room, setRoom] = useState<File | null>(null);
  const inClinic = bundle === "inclinic";
  const [consent, setConsent] = useState(false);
  const [marketing, setMarketing] = useState(false);
  const [token, setToken] = useState(resume);
  const [payUrl, setPayUrl] = useState("");
  const [owed, setOwed] = useState("");
  const [slug, setSlug] = useState("");
  const [who, setWho] = useState("");

  useEffect(() => { document.title = "Photo bundles"; }, []);
  useEffect(() => { fetch(`${API}/bundleshoot/bundles`).then((r) => r.json()).then((d) => { setBundles(d.bundles || []); if (d.fullLabel) { setFullLabel(d.fullLabel); setLabel(d.fullLabel); } if (d.snapsLabel) setSnapsLabel(d.snapsLabel); if (d.megaLabel) setMegaLabel(d.megaLabel); }).catch(() => undefined); }, []);

  const refresh = (t: string) =>
    fetch(`${API}/bundleshoot/order/${t}`).then(j).then((r) => {
      if (!r.ok) { setMsg("That link does not look right. Message me and I will sort it."); setStage("form"); return; }
      setWho(String(r.body.name || ""));
      setOwed(String(r.body.label || ""));
      setPayUrl(String(r.body.payUrl || ""));
      if (r.body.slug) { setSlug(String(r.body.slug)); setStage("ready"); return; }
      setStage(r.body.payState === "free" ? "free" : r.body.payState === "claimed" || r.body.payState === "seen" ? "claimed" : "pay");
    }).catch(() => undefined);

  useEffect(() => {
    if (!resume) return;
    refresh(resume);
    const t = setInterval(() => refresh(resume), 20000);
    return () => clearInterval(t);
  }, [resume]);

  useEffect(() => { if (!code.trim()) setLabel(baseLabel); else void checkCode(); }, [bundle]); // eslint-disable-line react-hooks/exhaustive-deps

  const checkCode = async () => {
    setCodeNote("");
    const c = code.trim();
    if (!c) { setLabel(baseLabel); return; }
    const r = await j(await fetch(`${API}/bundleshoot/check-code`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: c, bundle }) }));
    const k = r.body.kind;
    if (k === "half") { setLabel(String(r.body.label)); setCodeNote(`Code applied. Your price is ${r.body.label}.`); }
    else if (k === "free") { setLabel("free"); setCodeNote(`Code applied. This one is on me.${typeof r.body.slotsLeft === "number" ? ` ${r.body.slotsLeft} space${r.body.slotsLeft === 1 ? "" : "s"} left.` : ""}`); }
    else if (k === "gone") { setLabel(baseLabel); setCodeNote("All the SISTER spaces have gone. Clear the box to carry on at the usual price."); }
    else { setLabel(baseLabel); setCodeNote("I do not recognise that code. Check the spelling."); }
  };

  const send = async () => {
    setMsg("");
    if (!bundle) return setMsg("Please choose a bundle");
    if (!name.trim()) return setMsg("Please add your name");
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) return setMsg("Please add your email so I can send your images");
    if (phone.replace(/\D/g, "").length < 10) return setMsg("Please add your WhatsApp number");
    if (!selfie) return setMsg("Please add your selfie");
    if (inClinic && !room) return setMsg("Please add a photo of your clinic room");
    if (inClinic && !typed.trim()) return setMsg("Please add your scrubs colour so your gloves can match");
    if (!consent) return setMsg("Please tick the box so I know you are happy for me to make your images");
    setStage("sending");
    const fd = new FormData();
    fd.append("name", name); fd.append("email", email); fd.append("phone", phone);
    fd.append("bundle", bundle); fd.append("colour", typed.trim()); fd.append("code", code.trim());
    fd.append("consent", "yes"); fd.append("marketing", marketing ? "yes" : "no"); fd.append("selfie", selfie); if (room) fd.append("room", room);
    try {
      const r = await j(await fetch(`${API}/bundleshoot/start`, { method: "POST", body: fd }));
      if (!r.ok) { setMsg(String(r.body.error || "Something went wrong")); setStage("form"); return; }
      setToken(String(r.body.token)); setWho(name); setOwed(String(r.body.label)); setPayUrl(String(r.body.payUrl || ""));
      setStage(r.body.free ? "free" : "pay");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch { setMsg("That did not send, please try again"); setStage("form"); }
  };

  const paid = async () => {
    await fetch(`${API}/bundleshoot/order/${token}/paid`, { method: "POST" }).catch(() => undefined);
    setStage("claimed");
  };

  return (
    <div className="ps"><style>{PS_CSS}{XS_CSS}</style>
      <div className="ps-w">
        <div className="ps-k">Social Media Sister</div>
        {(stage === "form" || stage === "sending") && (<>
          <h1 className="ps-h1">PHOTO <span>BUNDLES</span></h1>
          <p className="ps-p">One selfie. A whole bundle of portraits that look like you on a very good day, with no photographer to book and no hair to fix. Choose your bundle, add your selfie and I will do the rest.</p>
          <div className="ps-card">
            <div className="ps-k">The price</div>
            <div className="xs-price">{label === "free" ? "Free" : label}</div>
            <p className="ps-p" style={{ marginTop: 10 }}>{isMega ? "For the whole MEGA bundle, all 20 bundles in one." : "Per bundle."} Got a code? Pop it in the box and the price changes before you pay anything.</p>
          </div>
          <div className="ps-card">
            <label className="ps-l">Choose your bundle</label>
            <div className="xs-b">
              {bundles.map((b) => (
                <button key={b.key} type="button" className={bundle === b.key ? "on" : ""} onClick={() => { setBundle(b.key); setTimeout(() => document.getElementById("pb-name")?.scrollIntoView({ behavior: "smooth", block: "center" }), 50); }}>
                  <b>{b.label}</b><span>{b.blurb}</span><span>{b.count} images{b.price ? `, ${b.price}` : ""}</span>
                </button>
              ))}
            </div>
            <label className="ps-l">Your name</label>
            <input id="pb-name" className="ps-in" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
            <label className="ps-l">Your email, so I can send your images</label>
            <input className="ps-in" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
            <label className="ps-l">Your WhatsApp number</label>
            <input className="ps-in" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} autoComplete="tel" placeholder="07..." />
            <label className="ps-l">{inClinic ? "Your scrubs colour (your gloves will match it)" : "A colour to use in your images, like your scrubs or brand colour (optional)"}</label>
            <input className="ps-in" value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="dusky rose" />
            <label className="ps-l">Your selfie</label>
            <input className="ps-in" type="file" accept="image/*" onChange={(e) => setSelfie(e.target.files?.[0] || null)} />
            <div style={{ fontSize: 14, color: "#555", marginTop: 6 }}>Face on, good light, no filter, no sunglasses. The better the selfie, the more it looks like you. For the Couples bundle, send one photo with you both in it.</div>
            {(inClinic || isMega) && (<>
              <label className="ps-l">{inClinic ? "A photo of your clinic room" : "A photo of your clinic room (for the IN CLINIC set, optional)"}</label>
              <input className="ps-in" type="file" accept="image/*" onChange={(e) => setRoom(e.target.files?.[0] || null)} />
              <div style={{ fontSize: 14, color: "#555", marginTop: 6 }}>Your treatment room, taken from the doorway in good light, with the couch and a bit of the room in view. Every image will be set in this room.</div>
            </>)}
            <label className="ps-l">Got a code?</label>
            <input className="ps-in" value={code} onChange={(e) => setCode(e.target.value)} onBlur={checkCode} placeholder="Optional" autoCapitalize="characters" />
            {codeNote && <div className={codeNote.startsWith("Code applied") ? "xs-ok" : "ps-err"}>{codeNote}</div>}
            <label style={{ display: "flex", gap: 10, marginTop: 18, fontSize: 16, fontWeight: 700, color: "#222" }}>
              <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} style={{ width: 22, height: 22, flex: "none" }} />
              <span>This selfie is of me. I know the images are made by AI, so they may not be a perfect likeness. I am happy for them to be made, and for you to contact me about them on WhatsApp and email. I understand my selfie and images are deleted after 30 days.</span>
            </label>
            <label style={{ display: "flex", gap: 10, marginTop: 12, fontSize: 16, fontWeight: 700, color: "#222" }}>
              <input type="checkbox" checked={marketing} onChange={(e) => setMarketing(e.target.checked)} style={{ width: 22, height: 22, flex: "none" }} />
              <span>Optional: I would like to hear about other things Social Media Sister makes.</span>
            </label>
            {msg && <div className="ps-err">{msg}</div>}
            <button className="ps-btn" disabled={stage === "sending"} onClick={send}>{stage === "sending" ? "Sending your selfie" : "Make my bundle"}</button>
          </div>
        </>)}

        {stage === "pay" && (<>
          <h1 className="ps-h1">{who ? `${who.split(" ")[0]}, ` : ""}one last <span>step</span></h1>
          <p className="ps-p">Your selfie is safe with me. Pay {owed || "the price"} on Monzo, then tap the pink button underneath so I know to look. Please use your name as the payment reference so I can find you.</p>
          <div className="ps-card">
            {payUrl ? <a className="ps-btn" href={payUrl} target="_blank" rel="noreferrer">Pay {owed} on Monzo</a> : <p className="ps-p">Message me and I will send your {owed} payment link straight over.</p>}
            <button className="ps-btn alt" onClick={paid}>I have paid</button>
            <p style={{ fontSize: 14, color: "#555", marginTop: 14 }}>Keep this page. If you close it, the link in your browser history brings you back.</p>
          </div>
        </>)}

        {stage === "claimed" && (<>
          <h1 className="ps-h1">Thank <span>you</span>. I am on it</h1>
          <p className="ps-p">I will check my Monzo, make your photos and WhatsApp you your own private link. This page updates by itself, so pop back when you like.</p>
        </>)}

        {stage === "free" && (<>
          <h1 className="ps-h1">You are <span>in</span>. This one is on me</h1>
          <p className="ps-p">I will make your photos and WhatsApp you your own private link. This page updates by itself, so pop back when you like.</p>
        </>)}

        {stage === "ready" && (<>
          <h1 className="ps-h1">Your photos are <span>ready</span></h1>
          <p className="ps-p">Tap the button and they are all yours.</p>
          <a className="ps-btn" href={`${BASE}/${slug}`}>Open my photos</a>
        </>)}
        <Foot />
      </div>
    </div>
  );
}

export function PhotoBundlesView({ slug }: { slug: string }) {
  const [d, setD] = useState<{ name: string; bundle?: string; ready: boolean; expired: boolean; images: { n: number; label: string; url: string }[]; expiresAt?: string; shoots?: { key: string; label: string; ready: boolean; images: { n: number; label: string; url: string }[] }[] } | null | "none">(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    document.title = "Your photo bundle";
    const load = () => fetch(`${API}/bundleshoot/view/${slug}`).then((r) => (r.ok ? r.json() : "none")).then(setD).catch(() => undefined);
    load();
    const t = setInterval(load, 20000);
    return () => clearInterval(t);
  }, [slug]);
  const zip = async () => {
    if (!d || d === "none") return;
    setBusy(true);
    const z = new JSZip();
    if (d.shoots) {
      for (const sh of d.shoots) for (const im of sh.images) z.file(`${sh.label.replace(/[^A-Za-z0-9 ]/g, "")}/photo-${String(im.n).padStart(2, "0")}.png`, await (await fetch(`${BASE}${im.url}`)).blob());
    } else {
      for (const im of d.images) z.file(`photo-${String(im.n).padStart(2, "0")}.png`, await (await fetch(`${BASE}${im.url}`)).blob());
    }
    saveAs(await z.generateAsync({ type: "blob" }), d.shoots ? "my-xmas-shoots.zip" : "my-photo-bundle.zip");
    setBusy(false);
  };
  const days = d && d !== "none" && d.expiresAt ? Math.max(0, Math.ceil((new Date(d.expiresAt).getTime() - Date.now()) / 86400000)) : null;
  return (
    <div className="ps"><style>{PS_CSS}{XS_CSS}</style>
      <div className="ps-w">
        <div className="ps-k">PHOTO BUNDLE{d && d !== "none" && d.bundle ? `: ${d.bundle}` : ""}</div>
        {d === null && <h1 className="ps-h1">Loading</h1>}
        {d === "none" && (<><h1 className="ps-h1">Hmm, <span>I cannot</span> find that</h1><p className="ps-p">Check the link I sent you, or message me and I will pop it over again.</p></>)}
        {d && d !== "none" && d.expired && (<><h1 className="ps-h1">This link has <span>expired</span></h1><p className="ps-p">Your photos stay for 30 days and then they are deleted. Message me if you would like another bundle.</p></>)}
        {d && d !== "none" && !d.expired && d.shoots && (<>
          <h1 className="ps-h1">{d.name.split(" ")[0]}, <span>here you go</span></h1>
          <p className="ps-p">Three Christmas shoots, all in one place. Tap a photo to open it, or take the lot in one go. They stay here for {days ?? 30} more day{days === 1 ? "" : "s"}, so download them today.{!d.ready ? " Some of your shoots are still being made. Keep this page open, it refreshes by itself." : ""}</p>
          {d.shoots.some((sh) => sh.images.length > 0) && <button className="ps-btn" disabled={busy} onClick={zip}>{busy ? "Zipping" : `Download all ${d.shoots.reduce((a, sh) => a + sh.images.length, 0)}`}</button>}
          {d.shoots.map((sh) => (
            <div key={sh.key} style={{ marginTop: 28 }}>
              <div className="ps-k">{sh.label}</div>
              {sh.images.length === 0 ? <p className="ps-p">Cooking now.</p> : (
                <div className="ps-grid">
                  {sh.images.map((im) => (
                    <div key={im.n}>
                      <a href={`${BASE}${im.url}`} target="_blank" rel="noreferrer"><img src={`${BASE}${im.url}`} alt={im.label} loading="lazy" /></a>
                      <a className="ps-btn alt" style={{ padding: "8px 12px", fontSize: 11 }} href={`${BASE}${im.url}`} download={`${sh.key}-photo-${im.n}.png`}>Download</a>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </>)}
        {d && d !== "none" && !d.expired && !d.shoots && !d.ready && (<><h1 className="ps-h1">Your photos are <span>cooking</span></h1><p className="ps-p">I am making your photos now. Keep this page open, it refreshes by itself when they are ready.</p></>)}
        {d && d !== "none" && !d.expired && !d.shoots && d.ready && (<>
          <h1 className="ps-h1">{d.name.split(" ")[0]}, <span>here you go</span></h1>
          <p className="ps-p">Tap a photo to open it, or take the lot in one go. They stay here for {days ?? 30} more day{days === 1 ? "" : "s"}, so download them today and put them to work.</p>
          <button className="ps-btn" disabled={busy} onClick={zip}>{busy ? "Zipping" : `Download all ${d.images.length}`}</button>
          <div className="ps-grid">
            {d.images.map((im) => (
              <div key={im.n}>
                <a href={`${BASE}${im.url}`} target="_blank" rel="noreferrer"><img src={`${BASE}${im.url}`} alt={im.label} loading="lazy" /></a>
                <a className="ps-btn alt" style={{ padding: "8px 12px", fontSize: 11 }} href={`${BASE}${im.url}`} download={`photo-${im.n}.png`}>Download</a>
              </div>
            ))}
          </div>
        </>)}
        <Foot />
      </div>
    </div>
  );
}

// cybersuite.com/photoshop : the shop window for every photo bundle. Each card goes to the order page with that bundle chosen.
export function PhotoShop() {
  const [list, setList] = useState<BundleInfo[]>([]);
  const [labels, setLabels] = useState({ full: "£98", snaps: "£8", mega: "£597", megaGroup: "£150" });
  useEffect(() => {
    document.title = "Photo shop";
    fetch(`${API}/bundleshoot/bundles`).then((r) => r.json()).then((d) => {
      setList(d.bundles || []);
      setLabels({ full: d.fullLabel || "£98", snaps: d.snapsLabel || "£8", mega: d.megaLabel || "£597", megaGroup: d.megaGroupLabel || "£150" });
    }).catch(() => undefined);
  }, []);
  const mega = list.find((b) => b.key === "mega");
  const rest = list.filter((b) => b.key !== "mega");
  return (
    <div className="ps"><style>{PS_CSS}{XS_CSS}</style>
      <div className="ps-w">
        <div className="ps-k">Social Media Sister</div>
        <h1 className="ps-h1">PHOTO <span>SHOP</span></h1>
        <p className="ps-p">One selfie in, a whole bundle of photos of you out. Pick a bundle, send your selfie and I will do the rest. Each bundle is {labels.full}, or just {labels.snaps} with the code CLIENT or GROUP.</p>
        {mega && (
          <div className="ps-card">
            <div className="ps-k">Best value</div>
            <h2 className="ps-h1" style={{ fontSize: "clamp(26px,6vw,42px)" }}>{mega.label}</h2>
            <p className="ps-p">{mega.blurb} {mega.count} images in total.</p>
            <div className="xs-price" style={{ fontSize: "clamp(48px,11vw,84px)" }}>{labels.megaGroup}</div>
            <p className="ps-p" style={{ marginTop: 4 }}>with the code GROUP. {labels.mega} without a code.</p>
            <a className="ps-btn" href={`${BASE}/photobundles?bundle=mega`}>Order the MEGA bundle</a>
          </div>
        )}
        <div className="xs-b" style={{ gridTemplateColumns: "repeat(auto-fill,minmax(220px,1fr))", gap: 14 }}>
          {rest.map((b) => (
            <div key={b.key} className="ps-card" style={{ margin: 0, height: "100%", display: "flex", flexDirection: "column", cursor: "pointer" }} onClick={() => { window.location.href = `${BASE}/photobundles?bundle=${b.key}`; }}>
              <b style={{ display: "block", fontSize: 17, letterSpacing: ".06em", textTransform: "uppercase" }}>{b.label}</b>
              <span style={{ display: "block", fontSize: 14, color: "#555", margin: "6px 0" }}>{b.blurb}</span>
              <span style={{ display: "block", fontSize: 13, letterSpacing: ".12em", textTransform: "uppercase", color: "#555" }}>{b.count} images</span>
              <div className="xs-price" style={{ fontSize: "clamp(52px,12vw,84px)", margin: "10px 0 0" }}>{labels.snaps}</div>
              <span style={{ display: "block", fontSize: 14, fontWeight: 700, margin: "2px 0 14px" }}>with the code CLIENT or GROUP. {labels.full} without a code.</span>
              <a className="ps-btn" style={{ marginTop: "auto" }} href={`${BASE}/photobundles?bundle=${b.key}`}>Order this bundle</a>
            </div>
          ))}
        </div>
        <Foot />
      </div>
    </div>
  );
}
