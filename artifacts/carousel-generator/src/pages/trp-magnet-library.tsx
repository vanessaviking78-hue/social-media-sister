import { useState } from "react";
import { ACCENT, BASE, BRAND, CopyBtn, INK, PrintBtn } from "./trp-kit";
import { MAGNET_DOCS, type Block, type MagnetDoc } from "./trp-magnet-docs";

// The 20 TRP lead magnet documents: big Italiana title, the picture underneath, the details in Poppins on white.

const pad = (n: number) => String(n).padStart(2, "0");
export const img = (n: number) => `${BASE}trp-magnets/${pad(n)}.jpg`;

export const DOC_CSS = `
.tmd{background:#fff;color:${INK};font-family:'Poppins',sans-serif;max-width:820px;margin:0 auto;padding:36px 40px;border:1.5px solid #bfe6e3;border-radius:18px}
.tmd .eyebrow{font-weight:600;font-size:13px;letter-spacing:.16em;text-transform:uppercase;color:${ACCENT}}
.tmd h1{font-family:'Italiana',serif;font-weight:400;font-size:clamp(44px,8vw,84px);line-height:1;margin:8px 0 18px}
.tmd .pic{width:100%;aspect-ratio:1/1;object-fit:cover;border-radius:14px;display:block;margin:0 0 22px;max-height:560px}
.tmd .hook{font-size:19px;line-height:1.55;margin:0 0 24px}
.tmd h2{font-family:'Italiana',serif;font-weight:400;font-size:30px;margin:26px 0 8px;line-height:1.1}
.tmd h2:after{content:"";display:block;width:56px;height:5px;border-radius:3px;background:${BRAND};margin-top:8px}
.tmd p,.tmd li,.tmd td,.tmd th{font-size:16px;line-height:1.6}
.tmd ul,.tmd ol{padding-left:22px;margin:8px 0}
.tmd li{margin:5px 0}
.tmd table{width:100%;border-collapse:collapse;margin:8px 0}
.tmd th{background:#e9f7f6;text-align:left;font-weight:600}
.tmd th,.tmd td{border:1px solid #bfe6e3;padding:9px 11px;vertical-align:top}
.tmd .end{margin-top:30px;padding-top:18px;border-top:2px solid ${BRAND};font-weight:500}
.tmd .calc{display:grid;gap:10px;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));margin:10px 0}
.tmd .calc label span{display:block;font-weight:600;font-size:14px;margin-bottom:3px}
.tmd .calc input{width:100%;border:2px solid ${INK};border-radius:10px;padding:9px 11px;font:400 16px 'Poppins',sans-serif}
.tmd .total{border:2px solid ${INK};border-left:10px solid ${BRAND};border-radius:10px;padding:14px 16px;margin-top:12px;font-size:20px;font-weight:600}
.tml{display:grid;gap:18px;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));margin:14px 0 26px}
.tml .c{background:#fff;border:1.5px solid #bfe6e3;border-radius:16px;overflow:hidden;cursor:pointer;text-align:left;padding:0;color:${INK};transition:transform .15s,border-color .15s}
.tml .c:hover{transform:translateY(-3px);border-color:${BRAND}}
.tml .c img{width:100%;aspect-ratio:1/1;object-fit:cover;display:block}
.tml .c .tt{font-family:'Italiana',serif;font-size:24px;line-height:1.05;padding:12px 14px 2px}
.tml .c .mm{font-size:13px;font-weight:500;color:${ACCENT};padding:0 14px 14px}
@media print{.tmd{border:0;padding:0;max-width:none}.tmd h2,.tmd table,.tmd .total{break-inside:avoid}.tmd .pic{max-height:420px}}
`;

function Calc() {
  const [v, setV] = useState({ salary: "", weeks: "", hours: "", rate: "", recruit: "", extras: "" });
  const num = (k: keyof typeof v) => parseFloat(v[k]) || 0;
  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement>) => setV({ ...v, [k]: e.target.value });
  const paid = (num("salary") / 52) * num("weeks");
  const mgr = num("hours") * num("rate") * num("weeks");
  const total = paid + mgr + num("recruit") + num("extras");
  const gbp = (n: number) => "£" + Math.round(n).toLocaleString("en-GB");
  const rows: [keyof typeof v, string][] = [
    ["salary", "Annual salary (£)"], ["weeks", "Weeks they were paid but not performing"], ["hours", "Manager hours a week spent on the problem"],
    ["rate", "Manager cost per hour (£)"], ["recruit", "Cost of recruiting again (£)"], ["extras", "Training and equipment wasted (£)"],
  ];
  return (
    <div>
      <div className="calc">
        {rows.map(([k, l]) => (<label key={k}><span>{l}</span><input type="number" inputMode="decimal" value={v[k]} onChange={set(k)} /></label>))}
      </div>
      <div className="total">Paid but not performing {gbp(paid)}<br />Manager time {gbp(mgr)}<br />Total cost of this hire {gbp(total)}</div>
    </div>
  );
}

export function renderBlock(b: Block, i: number) {
  return (
    <div key={i}>
      <h2>{b.h}</h2>
      {b.p && <p>{b.p}</p>}
      {"calc" in b && <Calc />}
      {"items" in b && b.items && (b.numbered ? <ol>{b.items.map((x, j) => <li key={j}>{x}</li>)}</ol> : <ul>{b.items.map((x, j) => <li key={j}>{x}</li>)}</ul>)}
      {"table" in b && (
        <table>
          <thead><tr>{b.table.head.map((h, j) => <th key={j}>{h}</th>)}</tr></thead>
          <tbody>{b.table.rows.map((r, j) => <tr key={j}>{r.map((c, k) => <td key={k}>{c || " "}</td>)}</tr>)}</tbody>
        </table>
      )}
    </div>
  );
}

const promo = (m: MagnetDoc) =>
  `${m.hook}\n\nWe have put together a free ${m.title.toLowerCase()} for ${m.audience.toLowerCase()}.\n\nWhich part of this do you find hardest?\n\nComment ${m.word} and we will send it to you.`;

export function LeadMagnetLibrary() {
  const [open, setOpen] = useState<MagnetDoc | null>(null);
  const [who, setWho] = useState<"All" | "Employers" | "Candidates">("All");
  const list = MAGNET_DOCS.filter((m) => who === "All" || m.audience === who);
  return (
    <div>
      <style>{DOC_CSS}</style>
      {open ? (
        <div>
          <div className="noprint" style={{ display: "flex", gap: 8, flexWrap: "wrap", margin: "0 0 14px" }}>
            <button className="btn ghost" onClick={() => setOpen(null)}>All lead magnets</button>
            <PrintBtn label="Print or save as PDF" />
            <CopyBtn text={promo(open)} label="Copy promo post" />
          </div>
          <article className="tmd">
            <div className="eyebrow">Tailored Recruitment Partners, for {open.audience.toLowerCase()}</div>
            <h1>{open.title}</h1>
            <img className="pic" src={img(open.n)} alt={open.title} />
            <p className="hook">{open.hook}</p>
            {open.blocks.map(renderBlock)}
            <p className="end">Would you like a hand with any of it? Message Jill or Jane for a friendly chat.</p>
          </article>
        </div>
      ) : (
        <div>
          <div className="noprint" style={{ display: "flex", gap: 8, flexWrap: "wrap", margin: "10px 0 0" }}>
            {(["All", "Employers", "Candidates"] as const).map((w) => (
              <button key={w} className={`pill ${who === w ? "on" : ""}`} onClick={() => setWho(w)}>{w}</button>
            ))}
          </div>
          <div className="tml">
            {list.map((m) => (
              <button key={m.n} className="c" onClick={() => { setOpen(m); window.scrollTo({ top: 0 }); }}>
                <img src={img(m.n)} alt="" loading="lazy" />
                <div className="tt">{pad(m.n)}. {m.title}</div>
                <div className="mm">For {m.audience.toLowerCase()}, reply word {m.word}</div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
