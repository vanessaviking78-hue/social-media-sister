import TrpLinks from "@/components/trp-links";
// cybersuite.com/trpcontract: the friendly referral and partnership agreement between Vanessa and Jill (TRP).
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
    title: "Why we are writing this down",
    blocks: [
      {
        p: "I am writing this down because I value you and I want this partnership to last for years. We are friends, and our husbands are best friends, so neither of us expects anything to go wrong. This agreement protects us both in our roles. It gives us one page to look at when we are busy, when memories blur, or when a client asks something we had not thought of. It also shows your clients a professional, well run partnership, which suits your brand and mine.",
      },
    ],
  },
  {
    title: "The two of us",
    blocks: [
      {
        head: true,
        table: [
          ["", "Me", "You"],
          ["Name", "Vanessa Wormald", "Jill [surname]"],
          ["Business", "Very Vanessa Media Group Ltd, trading as Social Media Sister and The Cyber Suite", "Tailored Recruitment Partners (TRP)"],
          ["Company number", "[number]", "[number]"],
          ["Address", "[address]", "[address]"],
          ["Email", "[email]", "[email]"],
        ],
      },
    ],
  },
  {
    title: "What we are doing together",
    blocks: [
      { p: "You introduce businesses you already know and trust. I show them what The Cyber Suite and my social media services can do, and I deliver the work. When a business signs and pays, you receive a commission. The services I offer are:" },
      {
        ol: [
          "Training: I go into the business and train their staff to use Claude and ChatGPT, with prompt lists, templates, scheduling and social media training.",
          "Done for you: after a research session and a proposal, I run their social media on a yearly contract.",
          "Their own branded Cyber Suite: I build it, preload year one with content for them to approve, and support them throughout.",
        ],
      },
    ],
  },
  {
    title: "Who does what",
    blocks: [
      { p: "**What I will do**" },
      {
        ul: [
          "Run the demo and discovery conversations for every business you introduce.",
          "Build each client's branded Cyber Suite, load year one with content, and keep the client's approval step so nothing goes out unseen.",
          "Deliver the training, and give business hours support by phone and WhatsApp for any question or glitch.",
          "Create one change or addition per month for each client and add it to their scheduler.",
          "Tell you each month how your introduced clients are getting on.",
          "Invoice the clients, pay your commission on time, and speak well of you and TRP.",
        ],
      },
      { p: "**What you will do**" },
      {
        ul: [
          "Introduce businesses you know and think will benefit, once they are happy for me to contact them.",
          "Describe the service using the honest wording we agree in section 9.",
          "Offer a discount of up to [10] percent if you feel it helps. Anything bigger, we agree together first. Your commission is worked out on the price the client actually pays.",
          "Keep me in the loop on conversations with introduced clients, and speak well of me and my work.",
        ],
      },
    ],
  },
  {
    title: "Packages and prices",
    blocks: [
      {
        head: true,
        table: [
          ["Package", "Price"],
          ["Own branded Cyber Suite, year one, with preloaded content, one change a month, training and business hours support", "£12,000 for the year, or £1,000 a month for twelve months"],
          ["Founding client rate, paid upfront", "£9,000. Five places, until [date in January 2027]"],
          ["Mid size business with more users and extra training days", "£18,000 to £22,000, agreed with you before I quote"],
          ["Corporate business", "From £30,000, quoted case by case"],
          ["Annual licence after year one", "£2,400 a year [to confirm]"],
          ["Staff training day", "As on my current price list"],
          ["Done for you on a yearly contract", "As on my current price list"],
        ],
      },
      { p: "Any business that signs between 1 December 2026 and 20 January 2027 receives a free content day, normally worth £1,500. All prices are [plus VAT where it applies]. The price a client signs at is the price your commission is worked out on." },
    ],
  },
  {
    title: "Your commission",
    blocks: [
      {
        ul: [
          "I pay you 20 percent of the money I actually receive from each business you introduce.",
          "It covers everything they pay me in their first 12 months. After that I pay [10] percent of the annual licence for as long as the client stays with me and this agreement is running.",
          "I pay within 14 days of the client's money reaching my account, with a short statement showing the client, the amount and your commission. Clients who pay monthly mean commission is paid monthly.",
          "An introduction counts when you give me their details, or they contact me and mention you, and either of us confirms it in a message within 7 days.",
          "No commission is due on businesses I already work with before you introduce them.",
          "If I refund a client, the commission on that refund comes off your next payment. If none is due, you repay it within 30 days.",
          "Extra work a client buys later, such as photography or a website, carries commission only if we agree it in writing first.",
        ],
      },
    ],
  },
  {
    title: "Who owns what",
    blocks: [
      {
        ul: [
          "The Cyber Suite, its tools, templates, designs, lead magnet library and code stay mine. Each client receives a licence to use their branded version for as long as they pay for it.",
          "Each client's brand, photos, words, posts and followers belong to the client.",
          "The TRP content hub, posts and lead magnets I made for you belong to TRP. The software underneath stays mine, and TRP can use it free of charge while we work together. If we ever part ways, I will help you take your content with you.",
          "Neither of us uses the other's name, logo or branding without asking first.",
        ],
      },
    ],
  },
  {
    title: "Our clients and our relationships",
    blocks: [
      {
        ul: [
          "Your clients stay your clients, and mine stay mine. Businesses you introduce become clients of mine for the services they buy, and you remain their trusted recruiter.",
          "While this agreement runs and for 12 months afterwards, I will not take an introduced business through another route to avoid paying your commission, and you will not introduce a rival social media tool or service to them.",
          "If I take on a business you introduced for work outside the packages, I will tell you.",
        ],
      },
    ],
  },
  {
    title: "Telling people the truth about the service",
    blocks: [
      {
        ul: [
          "We describe the service honestly: written by a human strategist in the client's own voice, and approved by the client before anything goes out.",
          "We promise no follower numbers, sales or other results.",
          "Until automatic posting to Facebook and Instagram is switched on for a client, we say \"scheduled and approved in The Cyber Suite\".",
          "I follow the advertising rules that apply to each client's sector.",
          "If either of us hears a complaint about the other, we pass it on within 2 working days.",
        ],
      },
    ],
  },
  {
    title: "Tax, invoices and VAT",
    blocks: [
      {
        ul: [
          "I invoice each client directly. You are never responsible for a client's payment.",
          "Each of us looks after our own tax. Please send me a short invoice for each commission payment, adding VAT if you are VAT registered.",
          "Marketing is usually a business expense, and clients should check that with their own accountant. Neither of us gives tax advice.",
        ],
      },
    ],
  },
  {
    title: "Privacy and confidentiality",
    blocks: [
      {
        ul: [
          "We each follow UK GDPR. We pass a person's details to the other only with that person's agreement, and I use contact details you give me only for the introduction and the service.",
          "Client data inside The Cyber Suite is looked after by me under my terms with the client.",
          "We each keep the other's private information private, including prices, methods, client lists and the terms of this agreement, during our partnership and for 2 years afterwards.",
        ],
      },
    ],
  },
  {
    title: "If we ever disagree",
    blocks: [
      {
        ul: [
          "We talk first, in person or on the phone, within 14 days of either of us raising it.",
          "If we cannot settle it, we ask a neutral mediator we both agree on, and share the cost equally.",
          "This agreement follows the law of England and Wales.",
          "Neither of us is responsible for the other's indirect losses, such as lost profit. Nothing here limits any responsibility the law does not allow to be limited.",
        ],
      },
    ],
  },
  {
    title: "How long this lasts and how we end it",
    blocks: [
      {
        ul: [
          "It starts on the date we both sign and runs for 12 months, then renews each year unless either of us gives 30 days written notice.",
          "Either of us can end it at any time with 30 days written notice. We part kindly, hand over what is needed and speak well of each other.",
          "Commission on clients who signed before the end carries on as set out in section 6.",
          "Either of us can end it straight away if the other seriously breaks it and does not put it right within 14 days of being told.",
          "Any change to this agreement is made in writing and agreed by both of us, and a message from each of us counts.",
        ],
      },
    ],
  },
  {
    title: "Signing",
    blocks: [
      {
        head: true,
        table: [
          ["", "Vanessa Wormald, for Very Vanessa Media Group Ltd", "Jill [surname], for Tailored Recruitment Partners"],
          ["Signature", "", ""],
          ["Date", "", ""],
        ],
      },
      { p: "This is a plain English draft, written to be checked by a solicitor before we both sign." },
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

export default function TrpContract() {
  return (
    <div className="tc">
      <style>{CSS}</style>
      <div className="bar" />
      <div className="wrap hero">
        <div className="eyebrow">Vanessa and Jill</div>
        <h1>Our <span>agreement</span></h1>
        <p className="lede">A friendly, plain English agreement between me, Vanessa Wormald, and you, Jill, about how we bring The Cyber Suite and my social media services to your clients.</p>
        <p className="note">The pink highlights are the gaps we still fill in together.</p>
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
        <TrpLinks />
        <div className="rule" aria-hidden="true" />
        &copy; 2026 Very Vanessa Media Group Ltd. All rights reserved.
      </footer>
    </div>
  );
}
