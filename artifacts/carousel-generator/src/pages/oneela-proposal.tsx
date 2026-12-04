// cybersuite.com/oneelaproposal: a short, friendly proposal for Oneela Protects, introduced by Jill.
// Cyber Suite branding: white page, black type, hot pink, League Spartan, large.
const PINK = "#ff1f8e";
const INK = "#0a0a0a";

type Block =
  | { p: string }
  | { ul: string[] }
  | { ol: string[] }
  | { table: string[][]; head?: boolean };

type Section = { title: string; blocks: Block[] };

const SECTIONS: Section[] = [
  {
    title: "Hello",
    blocks: [
      {
        p: "Jill and I have become good friends, and she has told me all about the lovely work you do at Oneela Protects. Protecting families and businesses is the kind of job people remember you for, and I would love your social media to show that warmth every single week. So I have a friendly offer, put together especially for you.",
      },
    ],
  },
  {
    title: "What you would get",
    blocks: [
      {
        ul: [
          "Three posts a week for a whole year, written in your voice and designed in your purple and gold. That is 156 posts.",
          "Every post written to get people talking, with a simple reply word that lets someone raise their hand privately and comfortably.",
          "Wording written with the rules of your regulated world in mind, so you can post with confidence.",
          "Your own simple version of The Cyber Suite, where you see every post, approve it and watch it get scheduled. Nothing goes out without your yes.",
          "Me on the end of a message if anything puzzles you.",
        ],
      },
    ],
  },
  {
    title: "Two ways to pay",
    blocks: [
      {
        head: true,
        table: [
          ["Option", "What you pay", "Over the year"],
          ["Monthly, by standing order", "£200 a month", "£2,400"],
          ["All at once, upfront", "£2,000", "£2,000, which saves you £400"],
        ],
      },
      { p: "Both options cover the same year of content and the same Cyber Suite. Choose whichever sits more comfortably in your business." },
    ],
  },
  {
    title: "A friendly arrangement",
    blocks: [
      { p: "This is a one-off arrangement, offered because of the friendship between Jill and me and because I would love to help you get going. It is a friend rate for you alone and sits outside my usual packages, which is why I would love a few things in return:" },
      {
        ul: [
          "A short written testimonial once you are happy with how it is going.",
          "Your agreement to be a case study, with you approving everything I share.",
          "Honest feedback along the way, so I can keep making it better.",
        ],
      },
    ],
  },
  {
    title: "Looking after you properly",
    blocks: [
      {
        ul: [
          "A short, friendly agreement covers the twelve months, so we both know where we stand.",
          "You approve every post. Wills, estate planning and insurance are regulated, so you stay in charge of anything said about your services.",
          "Financial and legal advice stays with you, and nobody can honestly promise results. What I do promise is good, consistent, human content.",
          "Your photos, your words and your followers always stay yours.",
        ],
      },
    ],
  },
  {
    title: "How we start",
    blocks: [
      {
        ol: [
          "You fill in the Hello Oneela questions I sent, so I can learn your voice.",
          "We choose how you would like to pay and sign the short agreement.",
          "I build your Cyber Suite and your first batch of posts for you to approve.",
          "Your posts begin appearing, three a week.",
        ],
      },
      { p: "I would love to do this for you." },
      { p: "Much love, Vanessa x" },
    ],
  },
];

// Square brackets mark the gaps Vanessa and Jill still fill in. They are shown with a pink highlight.
function Inline({ text }: { text: string }) {
  const parts = text.split(/(\[[^\]]+\]|\*\*[^*]+\*\*)/g).filter(Boolean);
  return (
    <>
      {parts.map((s, i) => {
        if (s.startsWith("[")) return <mark key={i}>{s}</mark>;
        if (s.startsWith("**")) return <strong key={i}>{s.slice(2, -2)}</strong>;
        return <span key={i}>{s}</span>;
      })}
    </>
  );
}

function BlockView({ b }: { b: Block }) {
  if ("p" in b) return <p className="para"><Inline text={b.p} /></p>;
  if ("ul" in b) return <ul className="list">{b.ul.map((t, i) => <li key={i}><Inline text={t} /></li>)}</ul>;
  if ("ol" in b) return <ol className="list">{b.ol.map((t, i) => <li key={i}><Inline text={t} /></li>)}</ol>;
  const rows = b.table;
  const head = b.head ? rows[0] : null;
  const body = b.head ? rows.slice(1) : rows;
  return (
    <div className="tablewrap">
      <table>
        {head && (
          <thead>
            <tr>{head.map((c, i) => <th key={i}><Inline text={c} /></th>)}</tr>
          </thead>
        )}
        <tbody>
          {body.map((r, i) => (
            <tr key={i}>{r.map((c, j) => (j === 0 ? <th key={j} scope="row"><Inline text={c} /></th> : <td key={j}><Inline text={c} /></td>))}</tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=League+Spartan:wght@400;500;600;700;800;900&display=swap');
.tc{font-family:'League Spartan',system-ui,sans-serif;background:#fff;color:${INK};min-height:100vh}
.tc *{box-sizing:border-box}
.tc .bar{height:18px;background:${PINK}}
.tc .wrap{max-width:1000px;margin:0 auto;padding:0 28px}
.tc .hero{padding:64px 28px 40px}
.tc .eyebrow{font-weight:800;letter-spacing:.3em;text-transform:uppercase;font-size:clamp(13px,1.6vw,18px);color:${PINK}}
.tc h1{font-weight:900;font-size:clamp(52px,10vw,128px);line-height:.9;letter-spacing:-.03em;margin:16px 0 22px;text-transform:uppercase}
.tc h1 span{color:${PINK}}
.tc .lede{font-weight:500;font-size:clamp(20px,2.4vw,30px);line-height:1.3;max-width:30em;margin:0}
.tc .note{margin:26px 0 0;font-weight:600;font-size:clamp(15px,1.6vw,19px);color:#444}
.tc .group{border-top:10px solid ${INK};padding:40px 0 18px}
.tc .gnum{font-weight:900;color:${PINK};font-size:clamp(48px,8vw,96px);line-height:.85}
.tc h2{font-weight:900;font-size:clamp(30px,5vw,56px);line-height:1;letter-spacing:-.02em;margin:6px 0 20px;text-transform:uppercase}
.tc .para{font-weight:500;font-size:clamp(18px,2vw,24px);line-height:1.45;margin:0 0 18px}
.tc .list{margin:0 0 18px;padding-left:1.2em}
.tc .list li{font-weight:500;font-size:clamp(18px,2vw,24px);line-height:1.45;margin:0 0 12px}
.tc .list li::marker{color:${PINK};font-weight:800}
.tc mark{background:#ffe0ef;color:${INK};padding:0 .2em;border-radius:3px}
.tc strong{font-weight:800}
.tc .tablewrap{overflow-x:auto;margin:0 0 18px}
.tc table{border-collapse:collapse;width:100%;min-width:560px}
.tc th,.tc td{text-align:left;vertical-align:top;padding:14px 16px;border:2px solid ${INK};font-size:clamp(16px,1.8vw,21px);line-height:1.35;font-weight:500}
.tc thead th{background:${INK};color:#fff;font-weight:800}
.tc tbody th{font-weight:800;background:#fafafa}
.tc .signrow td{height:70px}
.tc footer{text-align:center;padding:40px 20px 48px;font-weight:500;font-size:14px;color:#555}
.tc footer .rule{height:10px;background:${PINK};max-width:520px;margin:0 auto 24px}
@media print{.tc .bar,.tc .rule{-webkit-print-color-adjust:exact;print-color-adjust:exact}.tc .group{break-inside:avoid-page}}
`;

export default function OneelaProposal() {
  return (
    <div className="tc">
      <style>{CSS}</style>
      <div className="bar" />
      <div className="wrap hero">
        <div className="eyebrow">For Oneela and Jill</div>
        <h1>A little <span>proposal</span></h1>
        <p className="lede">A friendly idea from me, Vanessa Wormald, to give Oneela Protects a year of social media that is already sorted.</p>
      </div>
      <div className="wrap">
        {SECTIONS.map((s, i) => (
          <section key={s.title} className="group">
            <div className="gnum">{String(i + 1).padStart(2, "0")}</div>
            <h2>{s.title}</h2>
            {s.blocks.map((b, j) => <BlockView key={j} b={b} />)}
          </section>
        ))}
      </div>
      <footer>
        <div className="rule" aria-hidden="true" />
        &copy; 2026 Very Vanessa Media Group Ltd. All rights reserved.
      </footer>
    </div>
  );
}
