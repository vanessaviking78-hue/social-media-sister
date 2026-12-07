import { Link } from "wouter";

// cybersuite.com/choose : where she picks which leg of the business she is working in today.
// Nine tiles in a 3 by 3 grid, with Very Vanessa (business nine, hot pink) bottom right, after Tailored Recruitment Partners (Let There Be House in black and red with their logo): Social Media Sister (white, black and hot pink) to the hub, Hammered (black and yellow), Freehold Socials (black and blue), Suits in Social Media (black and purple) and Tips and Hacks (black and turquoise) each to their own home.

const PINK = "#ff1493";
const YELLOW = "#ffd60a";
const BLUE = "#00e5ff";
const PURPLE = "#b05cff";
const TURQ = "#1de9c3";
const RED = "#e10600";
const TEAL = "#71b8b0";

export default function ChooseBusiness() {
  return (
    <div className="cb">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=League+Spartan:wght@900&display=swap');
        .cb, .cb * { box-sizing: border-box; font-family: 'League Spartan', 'Impact', 'Arial Black', sans-serif; font-weight: 900; }
        .cb { position: fixed; inset: 0; display: grid; grid-template-columns: repeat(6, 1fr); grid-template-rows: 1fr 1fr 1fr; }
        .cb a.half { grid-column: span 2; }
        .cb a.half { display: flex; flex-direction: column; justify-content: center; padding: 4vh 4vw; text-decoration: none; position: relative; overflow: hidden; transition: filter 200ms; }
        .cb a.half:hover { filter: brightness(1.06); }
        .cb .kicker { font-size: clamp(12px, 1.3vw, 18px); letter-spacing: 0.32em; text-transform: uppercase; margin-bottom: 2vh; }
        .cb h2 { margin: 0; text-transform: uppercase; letter-spacing: -0.03em; line-height: 0.84; font-size: min(6vw, 8vh); }
        .cb .line { height: min(1.2vw, 1.2vh); width: 38%; margin: 2vh 0; }
        .cb .go { display: inline-block; align-self: flex-start; text-transform: uppercase; letter-spacing: 0.2em; font-size: clamp(14px, 1.6vw, 22px); padding: 1.2vh 2vw; border: 3px solid; transition: transform 150ms; }
        .cb a.half:hover .go { transform: translateX(6px); }
        .cb .sms { background: #fff; color: #000; }
        .cb .sms .kicker { color: ${PINK}; }
        .cb .sms .line { background: ${PINK}; }
        .cb .sms .go { background: #000; color: ${PINK}; border-color: #000; }
        .cb .ham { background: #000; color: #fff; }
        .cb .ham .kicker { color: ${YELLOW}; }
        .cb .ham h2 { color: ${YELLOW}; }
        .cb .ham .line { background: ${YELLOW}; }
        .cb .ham .go { background: ${YELLOW}; color: #000; border-color: ${YELLOW}; }
        .cb .fre { background: #000; color: #fff; border-top: 3px solid ${BLUE}; }
        .cb .fre .kicker, .cb .fre h2 { color: ${BLUE}; }
        .cb .fre .line { background: ${BLUE}; }
        .cb .fre .go { background: ${BLUE}; color: #000; border-color: ${BLUE}; }
        .cb .sui { background: #0a0a0a; color: #fff; border-top: 3px solid ${PURPLE}; }
        .cb .sui .kicker, .cb .sui h2 { color: ${PURPLE}; }
        .cb .sui .line { background: ${PURPLE}; }
        .cb .sui .go { background: ${PURPLE}; color: #000; border-color: ${PURPLE}; }
        .cb .tip { background: #000; color: #fff; border-top: 3px solid ${TURQ}; }
        .cb .tip .kicker, .cb .tip h2 { color: ${TURQ}; }
        .cb .tip .line { background: ${TURQ}; }
        .cb .tip .go { background: ${TURQ}; color: #000; border-color: ${TURQ}; }
        .cb .ltb { background: #000; color: #fff; border-top: 3px solid ${RED}; }
        .cb .ltb .kicker, .cb .ltb h2 { color: ${RED}; }
        .cb .ltb .line { background: ${RED}; }
        .cb .ltb .go { background: ${RED}; color: #fff; border-color: ${RED}; }
        .cb .ltb img { width: min(9vh, 9vw); height: min(9vh, 9vw); object-fit: cover; border-radius: 12px; margin-bottom: 2vh; border: 2px solid ${RED}; }
        .cb .rat { background: #000; color: #fff; border-top: 3px solid ${RED}; }
        .cb .rat .kicker, .cb .rat h2 { color: ${RED}; }
        .cb .rat .line { background: ${RED}; }
        .cb .rat .go { background: ${RED}; color: #fff; border-color: ${RED}; }
        .cb .rat img { width: min(9vh, 9vw); height: min(9vh, 9vw); object-fit: cover; object-position: top; border-radius: 12px; margin-bottom: 2vh; border: 2px solid ${RED}; }
        .cb .trp { background: #fff; color: #000; border-top: 3px solid ${TEAL}; }
        .cb .trp .kicker, .cb .trp h2 { color: #2a7f77; }
        .cb .trp .line { background: ${TEAL}; }
        .cb .trp .go { background: ${TEAL}; color: #000; border-color: ${TEAL}; }
        .cb .trp img { width: min(9vh, 9vw); height: min(9vh, 9vw); object-fit: contain; border-radius: 50%; margin-bottom: 2vh; }
        .cb .vv { background: ${PINK}; color: #000; border-top: 3px solid #000; }
        .cb .vv .kicker, .cb .vv h2 { color: #000; }
        .cb .vv .line { background: #fff; }
        .cb .vv .go { background: #000; color: #fff; border-color: #000; }
        .cb .freehouselink { position: absolute; bottom: 2.2vh; left: 50%; transform: translateX(-50%); z-index: 5; background: #000; color: ${BLUE}; padding: 7px 14px; font-size: 11px; letter-spacing: 0.22em; text-transform: uppercase; text-decoration: none; border: 2px solid ${BLUE}; white-space: nowrap; }
        .cb .freehouselink:hover { background: ${BLUE}; color: #000; }
        .cb .back { position: absolute; top: 50%; margin-top: -18px; left: 50%; transform: translateX(-50%); z-index: 5; background: #000; color: #fff; padding: 8px 16px; font-size: 12px; letter-spacing: 0.22em; text-transform: uppercase; text-decoration: none; border: 2px solid #fff; }
        .cb .back:hover { background: ${PINK}; color: #000; }
        @media (max-width: 760px) { .cb { grid-template-columns: 1fr 1fr; grid-template-rows: repeat(5, 1fr); } .cb a.half { grid-column: span 1; } .cb h2 { font-size: min(8vw, 5.5vh); } .cb .kicker { letter-spacing: 0.18em; } .cb .go { padding: 1vh 3vw; letter-spacing: 0.1em; } }
      `}</style>
      <Link href="/" className="back">The Cyber Suite</Link>
      <Link href="/hub" className="half sms">
        <div className="kicker">Business one</div>
        <h2>Social<br />Media<br />Sister</h2>
        <div className="line" />
        <span className="go">Go to the hub</span>
      </Link>
      <Link href="/hammered" className="half ham">
        <div className="kicker">Business two</div>
        <h2>Ham<br />mered</h2>
        <div className="line" />
        <span className="go">Go to Hammered</span>
      </Link>
      <Link href="/freehouse" className="half fre">
        <div className="kicker">Business three</div>
        <h2>Free<br />hold</h2>
        <div className="line" />
        <span className="go">Go to Freehold</span>
      </Link>
      <Link href="/suits" className="half sui">
        <div className="kicker">Business four</div>
        <h2>Suits</h2>
        <div className="line" />
        <span className="go">Go to Suits</span>
      </Link>
      <Link href="/tips" className="half tip">
        <div className="kicker">Business five</div>
        <h2>Tips and<br />Hacks</h2>
        <div className="line" />
        <span className="go">Go to Tips and Hacks</span>
      </Link>
      <Link href="/ltbh" className="half ltb">
        <img src={`${import.meta.env.BASE_URL}ltbh-logo.png`} alt="Let There Be House" />
        <div className="kicker">Business six</div>
        <h2>Let There<br />Be House</h2>
        <div className="line" />
        <span className="go">Go to Let There Be House</span>
      </Link>
      <Link href="/warwithinabreath" className="half rat">
        <img src={`${import.meta.env.BASE_URL}wwab-logo.jpg`} alt="War Within A Breath" />
        <div className="kicker">War Within A Breath</div>
        <h2>RATM</h2>
        <div className="line" />
        <span className="go">Go to RATM</span>
      </Link>
      <Link href="/tailored" className="half trp">
        <img src={`${import.meta.env.BASE_URL}trp-logo.png`} alt="Tailored Recruitment Partners" onError={(e) => { e.currentTarget.style.display = "none"; }} />
        <div className="kicker">Business eight</div>
        <h2>Tailored<br />Recruitment<br />Partners</h2>
        <div className="line" />
        <span className="go">Go to Tailored</span>
      </Link>
      <Link href="/veryvanessa" className="half vv">
        <div className="kicker">Business nine</div>
        <h2>Very<br />Vanessa</h2>
        <div className="line" />
        <span className="go">Go to Very Vanessa</span>
      </Link>
    </div>
  );
}
