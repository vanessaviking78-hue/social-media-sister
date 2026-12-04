import { useEffect, useState } from "react";
import { ACCENT, BASE, BRAND, INK, PrintBtn } from "./trp-kit";
import { MAGNET_DOCS } from "./trp-magnet-docs";
import { DOC_CSS, img, renderBlock } from "./trp-magnet-library";

// Public landing page for one TRP lead magnet: title, picture, what is inside, email box. After the email the document opens.

const CSS = `
.tml-page{min-height:100vh;background:#fff;color:${INK};font-family:'Poppins',sans-serif}
.tml-page .bar{height:10px;background:${BRAND}}
.tml-page .wrap{max-width:760px;margin:0 auto;padding:30px 20px 50px}
.tml-page .eyebrow{font-weight:600;font-size:13px;letter-spacing:.16em;text-transform:uppercase;color:${ACCENT}}
.tml-page h1{font-family:'Italiana',serif;font-weight:400;font-size:clamp(44px,9vw,88px);line-height:1;margin:8px 0 18px}
.tml-page .pic{width:100%;aspect-ratio:1/1;object-fit:cover;border-radius:16px;display:block;margin:0 0 22px;max-height:520px}
.tml-page .hook{font-size:20px;line-height:1.55;margin:0 0 20px}
.tml-page h3{font-family:'Italiana',serif;font-weight:400;font-size:28px;margin:22px 0 6px}
.tml-page ul{padding-left:22px;margin:6px 0 22px}
.tml-page li{font-size:17px;line-height:1.6;margin:4px 0}
.tml-page .box{border:2px solid ${INK};border-left:10px solid ${BRAND};border-radius:14px;padding:20px;background:#f3fbfa}
.tml-page .box input{width:100%;border:2px solid ${INK};border-radius:10px;padding:12px 14px;font:400 17px 'Poppins',sans-serif;margin:6px 0 12px;background:#fff}
.tml-page .box label{font-weight:600;font-size:14px}
.tml-page .go{width:100%;background:${INK};color:#fff;border:0;border-radius:12px;padding:15px;font:600 18px 'Poppins',sans-serif;cursor:pointer}
.tml-page .go:disabled{opacity:.6;cursor:wait}
.tml-page .small{font-size:13px;opacity:.75;margin:10px 0 0}
.tml-page .err{color:#b00020;font-weight:600;font-size:14px;margin:0 0 10px}
.tml-page .foot{text-align:center;font-size:12px;font-weight:600;padding:22px 0}
@media print{.tml-page .noprint{display:none}}
`;

export default function TrpMagnetLanding({ slug }: { slug: string }) {
  const m = MAGNET_DOCS.find((d) => d.slug === slug);
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [done, setDone] = useState(false);

  useEffect(() => {
    const l = document.createElement("link");
    l.rel = "stylesheet";
    l.href = "https://fonts.googleapis.com/css2?family=Italiana&family=Poppins:wght@300;400;500;600&display=swap";
    document.head.appendChild(l);
    if (m) document.title = `${m.title} | Tailored Recruitment Partners`;
    try { if (m && localStorage.getItem(`trp-magnet-${m.slug}`)) setDone(true); } catch { /* private mode */ }
    return () => { l.remove(); };
  }, [m]);

  if (!m) return null;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) { setErr("That email looks a little off. Have another go?"); return; }
    setErr(""); setBusy(true);
    try {
      const r = await fetch(`${BASE}api/trp-magnets/signup`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug: m.slug, email: email.trim(), name: name.trim(), source: new URLSearchParams(window.location.search).get("src") || "" }),
      });
      if (!r.ok) throw new Error();
      try { localStorage.setItem(`trp-magnet-${m.slug}`, "1"); } catch { /* ignore */ }
      setDone(true);
      window.scrollTo({ top: 0 });
    } catch {
      setErr("Something went wrong on our side. Please try once more.");
    } finally { setBusy(false); }
  };

  return (
    <div className="tml-page">
      <style>{CSS}{DOC_CSS}</style>
      <div className="bar noprint" />
      <div className="wrap">
        {done ? (
          <div>
            <div className="noprint" style={{ background: "#f3fbfa", border: "2px solid #bfe6e3", borderRadius: 14, padding: "14px 18px", marginBottom: 18, fontWeight: 600 }}>
              It is all yours{name ? `, ${name.split(" ")[0]}` : ""}. Save it as a PDF so you always have it.
              <div style={{ marginTop: 10 }}><PrintBtn label="Save as PDF or print" /></div>
            </div>
            <article className="tmd">
              <div className="eyebrow">Tailored Recruitment Partners, for {m.audience.toLowerCase()}</div>
              <h1>{m.title}</h1>
              <img className="pic" src={img(m.n)} alt={m.title} />
              <p className="hook">{m.hook}</p>
              {m.blocks.map(renderBlock)}
              <p className="end">Would you like a hand with any of it? Message Jill or Jane for a friendly chat.</p>
            </article>
          </div>
        ) : (
          <div>
            <div className="eyebrow">Free download from Tailored Recruitment Partners</div>
            <h1>{m.title}</h1>
            <img className="pic" src={img(m.n)} alt={m.title} />
            <p className="hook">{m.hook}</p>
            <h3>What is inside</h3>
            <ul>{m.blocks.map((b, i) => <li key={i}>{b.h}</li>)}</ul>
            <form className="box" onSubmit={submit}>
              <label htmlFor="n">First name</label>
              <input id="n" value={name} onChange={(e) => setName(e.target.value)} autoComplete="given-name" placeholder="Your first name" />
              <label htmlFor="e">Where shall we send it?</label>
              <input id="e" type="email" inputMode="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@yourbusiness.co.uk" />
              {err && <p className="err">{err}</p>}
              <button className="go" disabled={busy} type="submit">{busy ? "One moment..." : "Send me the download"}</button>
              <p className="small">We will only send you helpful hiring and career bits, and you can unsubscribe whenever you like.</p>
            </form>
          </div>
        )}
      </div>
      <div className="foot noprint">&copy; 2026 Very Vanessa Media Group Ltd. All rights reserved.</div>
    </div>
  );
}
