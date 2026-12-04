import TrpLinks from "@/components/trp-links";
// cybersuite.com/trptoolspage: a plain list of everything built for Tailored Recruitment Partners (TRP), in the order to explain it.
// Cyber Suite branding: white page, black type, hot pink, League Spartan, large.
const PINK = "#ff1f8e";
const INK = "#0a0a0a";

type Tool = { name: string; href: string; what: string };
type Group = { title: string; intro: string; tools: Tool[] };

const GROUPS: Group[] = [
  {
    title: "Content Creation Suite",
    intro: "The engine. A whole year of posts, ready to schedule.",
    tools: [
      { name: "Content Hub", href: "/trpsuite#hub", what: "The year by month, 16 posts a month. Pick a layout and a photo for each hook, write every caption with a reply word and Yorkshire hashtags, then press Schedule. Every post is a 7 slide carousel with a Story version." },
      { name: "Calendar view", href: "/trpsuite#hub", what: "The same posts laid out by day. Drag a post to a new day. Monday, Wednesday, Friday and Sunday are set by default." },
      { name: "Design Suite", href: "/trpsuite#design", what: "The approved photo bank in four sections (Jill and Jane, Employers, Employees, Documents), a post creator for one-off posts and the shoot list for content days." },
      { name: "Post Bank", href: "/trpsuite#bank", what: "A waiting room for finished posts. Tick them and place them on Monday, Wednesday, Friday and Sunday." },
      { name: "Reel Maker", href: "/trpsuite#reel", what: "Silent 1080 x 1920 reels where the text box rises up the picture. Preview it, then download the MP4." },
    ],
  },
  {
    title: "Marketing Suite: write and post",
    intro: "Everyday recruiter content, written in minutes.",
    tools: [
      { name: "Job advert to post", href: "/trpmarketingsuite#advert", what: "A live vacancy into posts, stories and a reel." },
      { name: "Post writer", href: "/trpmarketingsuite#post", what: "One idea, three platforms." },
      { name: "Tips bank", href: "/trpmarketingsuite#tips", what: "Ready to post recruiter tips." },
      { name: "Social media tips for businesses", href: "/trpmarketingsuite#smtips", what: "Tip posts, a library, a generator and an email." },
      { name: "Testimonial maker", href: "/trpmarketingsuite#testimonial", what: "Review graphics and captions." },
      { name: "Salary card", href: "/trpmarketingsuite#salary", what: "A clean salary guide graphic." },
      { name: "Meet the team", href: "/trpmarketingsuite#team", what: "Portrait profile posts." },
      { name: "Employee of the month", href: "/trpmarketingsuite#employee", what: "An award graphic and captions." },
      { name: "Interview with a.....", href: "/trpmarketingsuite#interview", what: "A Q and A post series." },
      { name: "Funny stories from the boardroom", href: "/trpmarketingsuite#boardroom", what: "Workplace stories with a punchline." },
      { name: "Hired and Fired", href: "/trpmarketingsuite#podcast", what: "Plan a podcast episode and turn it into a week of content." },
    ],
  },
  {
    title: "Candidates and employers",
    intro: "Tools that help both sides of the table.",
    tools: [
      { name: "CV writer", href: "/trpmarketingsuite#cv", what: "Write, rewrite, tidy or health check a CV." },
      { name: "Employer and employee match up", href: "/trpmarketingsuite#match", what: "A quick quiz with a compatibility score." },
      { name: "Newsletter creator", href: "/trpmarketingsuite#newsletter", what: "A branded email newsletter in HTML." },
      { name: "Website builder", href: "/trpmarketingsuite#website", what: "A clean one page site for a business." },
    ],
  },
  {
    title: "Grow the list",
    intro: "Turn followers into people on your list.",
    tools: [
      { name: "Lead magnets", href: "/trpmarketingsuite#magnets", what: "20 ready made documents, each with its own picture. Someone comments the reply word, a DM sends the link, they land on a download page and their email is saved." },
      { name: "Digital downloads", href: "/trpmarketingsuite#downloads", what: "A shelf of free and paid downloads." },
      { name: "How to do lead magnets", href: "/trpmarketingsuite#magnethow", what: "Instructions, a mini course and a workshop." },
      { name: "How to do email campaigns", href: "/trpmarketingsuite#emailhow", what: "The guide and a campaign builder." },
    ],
  },
  {
    title: "WhatsApp",
    intro: "Conversations where people actually reply.",
    tools: [
      { name: "WhatsApp connection", href: "/trpmarketingsuite#waconnect", what: "A click to chat link and quick replies." },
      { name: "WhatsApp campaigns", href: "/trpmarketingsuite#wacampaign", what: "Broadcast messages that get replies." },
    ],
  },
  {
    title: "Run the business",
    intro: "Keep it all organised.",
    tools: [
      { name: "Hiring year", href: "/trpmarketingsuite#season", what: "The busy and quiet months." },
      { name: "TRP Pipeline", href: "/trpmarketingsuite#pipeline", what: "Everyone following or connected to TRP on Instagram, LinkedIn and Facebook, imported from each platform and tagged as employers or candidates so no one gets forgotten." },
      { name: "Employer leads", href: "/trpmarketingsuite#leads", what: "A saved board of employer conversations." },
      { name: "DM scripts", href: "/trpmarketingsuite#scripts", what: "Replies for the inbox and comments." },
      { name: "Monthly report", href: "/trpmarketingsuite#report", what: "A one page report to print." },
    ],
  },
];

const NEXT = [
  "Connect Facebook and Instagram so scheduled posts and Stories publish by themselves.",
  "Load your own ready made lead magnets.",
  "Switch on the email and WhatsApp buttons on the lead magnets.",
  "Link to your CRM, once we know what it offers.",
];

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=League+Spartan:wght@400;500;600;700;800;900&display=swap');
.tt{font-family:'League Spartan',system-ui,sans-serif;background:#fff;color:${INK};min-height:100vh}
.tt *{box-sizing:border-box}
.tt .bar{height:18px;background:${PINK}}
.tt .wrap{max-width:1180px;margin:0 auto;padding:0 28px}
.tt .hero{padding:64px 0 40px}
.tt .eyebrow{font-weight:800;letter-spacing:.3em;text-transform:uppercase;font-size:clamp(13px,1.6vw,18px);color:${PINK}}
.tt h1{font-weight:900;font-size:clamp(64px,13vw,168px);line-height:.88;letter-spacing:-.03em;margin:16px 0 22px;text-transform:uppercase}
.tt h1 span{color:${PINK}}
.tt .lede{font-weight:500;font-size:clamp(20px,2.6vw,32px);line-height:1.25;max-width:26em;margin:0}
.tt .group{border-top:10px solid ${INK};padding:44px 0 20px}
.tt .gnum{font-weight:900;color:${PINK};font-size:clamp(56px,9vw,120px);line-height:.85}
.tt h2{font-weight:900;font-size:clamp(36px,6vw,76px);line-height:.95;letter-spacing:-.02em;margin:6px 0 10px;text-transform:uppercase}
.tt .gintro{font-weight:600;font-size:clamp(18px,2.2vw,26px);margin:0 0 26px}
.tt .tool{display:grid;grid-template-columns:minmax(0,5fr) minmax(0,7fr);gap:8px 32px;padding:22px 0;border-top:2px solid #e8e8e8}
.tt .tool:first-of-type{border-top:2px solid ${INK}}
.tt .tool b{font-weight:800;font-size:clamp(24px,3vw,38px);line-height:1.05}
.tt .tool b a{color:inherit;text-decoration:underline;text-decoration-color:${PINK};text-decoration-thickness:4px;text-underline-offset:5px}
.tt .tool b a:hover{color:${PINK}}
.tt .tool b a:focus-visible{outline:3px solid ${PINK};outline-offset:3px}
.tt .tool p{margin:0;font-weight:500;font-size:clamp(17px,1.9vw,23px);line-height:1.35}
@media (max-width:720px){.tt .tool{grid-template-columns:1fr}}
.tt .next{background:${INK};color:#fff;padding:56px 0;margin-top:40px}
.tt .next h2{color:#fff}
.tt .next h2 span{color:${PINK}}
.tt .next li{font-weight:600;font-size:clamp(19px,2.3vw,28px);line-height:1.3;margin:0 0 14px}
.tt .next ul{margin:18px 0 0;padding-left:1.1em}
.tt .next li::marker{color:${PINK}}
.tt .go{display:grid;grid-template-columns:minmax(0,380px) 1fr;border:5px solid ${INK};text-decoration:none;color:${INK};background:#fff;margin:40px 0 0}
.tt .go img{width:100%;height:100%;object-fit:cover;display:block;border-right:5px solid ${INK}}
.tt .go .t{padding:28px;display:flex;flex-direction:column;justify-content:center;gap:12px}
.tt .go b{font-weight:900;font-size:clamp(30px,4vw,52px);line-height:.95;text-transform:uppercase}
.tt .go span.d{font-weight:500;font-size:clamp(16px,1.8vw,21px)}
.tt .go .btn{align-self:flex-start;background:${PINK};color:#fff;font-weight:800;font-size:clamp(16px,1.8vw,22px);padding:12px 26px;letter-spacing:.04em;text-transform:uppercase}
@media (max-width:640px){.tt .go{grid-template-columns:1fr}.tt .go img{border-right:0;border-bottom:5px solid ${INK}}}
.tt footer{text-align:center;padding:36px 20px 44px;font-weight:500;font-size:14px;color:#555}
.tt footer .rule{height:10px;background:${PINK};max-width:520px;margin:0 auto 24px}
`;

export default function TrpToolsPage() {
  return (
    <div className="tt">
      <style>{CSS}</style>
      <div className="bar" />
      <div className="wrap hero">
        <div className="eyebrow">Tailored Recruitment Partners</div>
        <h1>Your <span>tools</span></h1>
        <p className="lede">Everything built for TRP on The Cyber Suite, in the order to use it. Start at the top and work down.</p>
      </div>
      <div className="wrap">
        {GROUPS.map((g, i) => (
          <section key={g.title} className="group">
            <div className="gnum">{String(i + 1).padStart(2, "0")}</div>
            <h2>{g.title}</h2>
            <p className="gintro">{g.intro}</p>
            {g.tools.map((t) => (
              <div key={t.name} className="tool"><b><a href={t.href}>{t.name}</a></b><p>{t.what}</p></div>
            ))}
          </section>
        ))}
        <a className="go" href="https://www.thecybersuite.com/trpsuite">
          <img src="https://www.thecybersuite.com/og/trpsuite.png" alt="Tailored Recruitment Partners Marketing Suite and Content Creation Suite" width="640" height="336" loading="lazy" />
          <span className="t"><b>Open the TRP suite</b><span className="d">Both suites, the year of posts, the calendar, the photo bank and the reel maker, all in one place.</span><span className="btn">Open the suite</span></span>
        </a>
      </div>
      <section className="next">
        <div className="wrap">
          <div className="eyebrow">Still to come</div>
          <h2>Next <span>steps</span></h2>
          <ul>{NEXT.map((n) => <li key={n}>{n}</li>)}</ul>
        </div>
      </section>
      <footer>
        <TrpLinks />
        <div className="rule" aria-hidden="true" />
        &copy; 2026 Very Vanessa Media Group Ltd. All rights reserved.
      </footer>
    </div>
  );
}
