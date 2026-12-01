// cybersuite.com/jillprop: Vanessa's proposal to Jill for selling The Cyber Suite and social media services to Yorkshire SMEs, with Jill on 10% and room to negotiate.

const PINK = "#ff1f8e";
const INK = "#111";

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=League+Spartan:wght@400;700;900&display=swap');
.jp, .jp * { font-family:'League Spartan',sans-serif; box-sizing:border-box; }
.jp { background:#fff; color:${INK}; min-height:100vh; }
.jp-w { max-width:880px; margin:0 auto; padding:0 22px 90px; }
.jp-top { display:flex; justify-content:space-between; gap:12px; padding:26px 0 8px; letter-spacing:.26em; font-size:12px; text-transform:uppercase; font-weight:900; }
.jp h1, .jp h2, .jp h3 { font-weight:900; text-transform:uppercase; letter-spacing:-.01em; }
.jp h1 { font-size:clamp(44px,10.5vw,92px); line-height:.92; letter-spacing:-.02em; margin:26px 0 18px; }
.jp h1 span { color:${PINK}; }
.jp h2 { display:inline-block; font-size:clamp(26px,5vw,38px); line-height:1.05; border-bottom:6px solid ${PINK}; padding-bottom:6px; margin:52px 0 18px; }
.jp p, .jp li { font-size:18px; line-height:1.5; margin:0 0 14px; font-weight:700; }
.jp-by { font-weight:900 !important; text-transform:uppercase; letter-spacing:.14em; font-size:14px !important; color:#ff1f8e; margin:0 0 18px !important; }
.jp-photo { display:block; width:100%; height:auto; margin:6px 0 26px; border-bottom:8px solid #ff1f8e; }
.jp-lead { font-size:clamp(19px,3.4vw,23px) !important; max-width:680px; }
.jp-opt { border-left:8px solid ${PINK}; padding:2px 0 2px 16px; margin:0 0 18px; }
.jp-grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(160px,1fr)); gap:12px; margin:18px 0; }
.jp-card { background:${INK}; color:#fff; padding:18px 16px; }
.jp-card h3 { font-size:22px; margin:0 0 10px; border-bottom:3px solid ${PINK}; display:inline-block; padding-bottom:3px; }
.jp-card .jp-price { font-weight:900; font-size:36px; color:${PINK}; line-height:1.1; margin:6px 0 4px; }
.jp-card p { color:#fff; font-size:15px; margin:0 0 8px; }
.jp-card .jp-y2 { font-size:13px; border-top:1px solid #444; padding-top:8px; margin:8px 0 0; }
.jp-pink { background:${PINK}; color:${INK}; padding:24px 22px; margin:10px 0 18px; }
.jp-pink p { margin:0; font-size:20px; font-weight:900; }
.jp-pink u { text-decoration:underline; }
.jp ul, .jp ol { padding-left:22px; margin:0 0 14px; }
.jp-note { font-size:15px !important; }
.jp-foot { margin-top:50px; border-top:6px solid ${PINK}; padding-top:14px; font-weight:900; font-size:13px; letter-spacing:.2em; text-transform:uppercase; }
`;

const BIO: string[] = [
  "I'm Vanessa, and I'm on the slippery slope to 50 (cripes). I have spent my entire working life creating things.",
  "After my photography and journalism degree at 21, I started my own photography business and spent the next 18 years photographing brides, bridezillas, babies, parties and boudoir shoots. I even had a studio, and it did very well.",
  "Then, at 40, in my infinite wisdom, I decided I wanted to be a barrister. A barrister, with the wig. Not a barista. It was an ADHD moment.",
  "Off I trotted to The Bradford School of Law. Two years in, about to enrol on year three, a thought crept over me: \"What the hell am I doing here?\" I was an exemplary student and I loved the course, but I'm far too verbose and creative for that world, and I'd have been starting again at the bottom of the ladder in my mid forties. No thanks.",
  "So I took a job at a pharmacy that sold aesthetics products to medical injectors. It's a highly compliant industry with very specific rules around MHRA and ASA wording (zzzz). I was employed as a customer service assistant, but when I looked at the pharmacy's socials I realised I could help them far more. I was promoted to Business Development Manager, and I made them an obscene amount of money in a very short time. I received no bonus and very little thanks. So I took the hint and realised my skills would be better used, and better paid, working for the clinics themselves. I left and started working alongside practitioners, getting them new clients and more bookings.",
  "My job is to make your shop window look nice so people want to come inside. Every piece of work I do sits under the umbrella of consumer psychology, because I don't post images and hope for the best.",
  "Anyone who promises you X followers, X revenue or X anything is a charlatan. I only promise to bring your social media to life and put your personality into it.",
  "Seven years on, I have managed over 400 clinics, plus plenty of businesses in other industries along the way. My forte is talking to your customers as a lay person who knows your business, in plain English, with the legalese saved for when it's genuinely needed.",
  "That's enough waffle from me. Get used to it, I can't half gab.",
  "Vanessa x",
];

export default function JillProp() {
  return (
    <div className="jp">
      <style>{CSS}</style>
      <div className="jp-w">
        <div className="jp-top">
          <span>Very Vanessa Media Group</span>
          <span>For Jill</span>
        </div>

        <h1>
          Social Media Strategy for small to medium <span>enterprises.</span>
        </h1>
        <p className="jp-by">By Vanessa Wormald, The Very Vanessa Media Group</p>
        <img className="jp-photo" src="/jillprop-vanessa.jpg" alt="Vanessa Wormald at her desk with The Cyber Suite on screen" />
        <p className="jp-lead">
          Three ways for the businesses you look after to get their social media sorted, with room for you to flex the price and earn 10% on every one that signs.
        </p>

        <h2>What this is</h2>
        <p>
          Jill, you already look after hundreds of businesses who all need the same thing and none of them have time to do it: proper social media. I am a social media strategist working across many industries, including the medical sector, which is heavy on compliance and taught me to be careful with every word. I have created my own tools and software for efficiency and customer service, and they are called The Cyber Suite.
        </p>
        <p>
          Every business you introduce chooses one of three ways to work with me: I train their team to use AI and social media properly, I run their socials for them, or they get their own version of The Cyber Suite to create and schedule posts themselves. Whichever they pick, I start by spending time in the business, so I learn how they really talk about what they do.
        </p>

        <h2>Built on consumer psychology</h2>
        <p>
          Every piece of work I do sits under the umbrella of consumer psychology. I think about why people stop scrolling, why they trust a business and why they finally press the button. I don't post images and hope for the best.
        </p>

        <h2>Written in their voice</h2>
        <p>
          No AI slop here. Every post reads as human, because every client's work is written in their own brand voice. That might be "ey up duck" colloquial, super high brow professional, or anywhere in between. Nobody should be able to spot that AI was involved. Everything I write is made with feeling, facts and friendliness.
        </p>

        <h2>The three options</h2>
        <div className="jp-opt">
          <p>
            <strong>Option 1: Train Your Team.</strong> I spend a day in the business teaching their staff to use Claude and ChatGPT for social media, plus general social media training. They leave with a prompt library, post templates, a content planner, a walkthrough of how to schedule, and my DM scripts and engagement techniques for winning new customers. It is written for people who have never opened an AI tool.
          </p>
        </div>
        <div className="jp-opt">
          <p>
            <strong>Option 2: Done For You.</strong> I start with a research day: their competitors, their customers, their tone of voice. Then I write a proposal for what I recommend, and once they say yes I run their socials on a 12 month contract. There are two levels. <strong>Growth</strong> is full content management. <strong>Authority</strong> is everything in Growth plus DM scripts and engagement techniques for their team to win new customers, with a monthly report on the enquiries coming in. It comes two ways: run by me personally, or run by my team using my strategy, at a lower monthly price.
          </p>
        </div>
        <div className="jp-opt">
          <p>
            <strong>Option 3: Your Own Cyber Suite.</strong> Their own branded version of The Cyber Suite, so "Dale's Dairies" gets "Dale's Dairies, The Cyber Suite", with their name and colours on it. They use it to create and schedule their own posts. <strong>Tester</strong> gives them their own login to my Suite, set up with their branding. <strong>Full build</strong> is a completely separate branded version, built for them.
          </p>
        </div>

        <h2>What it costs</h2>
        <div className="jp-grid">
          <div className="jp-card"><h3>Train Your Team</h3><div className="jp-price">£1,950</div><p>One day, up to 8 staff</p><p className="jp-y2">Year two: top up days at £1,250</p></div>
          <div className="jp-card"><h3>Growth</h3><div className="jp-price">£9,000</div><p>£750 a month, research day included</p><p className="jp-y2">Year two: £9,000</p></div>
          <div className="jp-card"><h3>Authority: my team</h3><div className="jp-price">£12,000</div><p>£1,000 a month, research day included. Run by my team, led by my strategy</p><p className="jp-y2">Year two: £12,000</p></div>
          <div className="jp-card"><h3>Authority: with me</h3><div className="jp-price">£15,000</div><p>£1,250 a month, research day included. Run by me personally</p><p className="jp-y2">Year two: £15,000</p></div>
          <div className="jp-card"><h3>Suite: Tester</h3><div className="jp-price">£3,000</div><p>£250 a month</p><p className="jp-y2">Year two: £3,000</p></div>
          <div className="jp-card"><h3>Suite: Full build</h3><div className="jp-price">£5,350</div><p>£2,950 build, then £200 a month</p><p className="jp-y2">Year two: £2,400</p></div>
        </div>
        <p className="jp-note">
          All prices are year one totals. Pay the year upfront and I take 10% off the monthly charges. If a business starts with Train Your Team and moves to Growth or Authority within 60 days, the training fee comes off their first year.
        </p>

        <h2>Free content day, 1 December to 20 January</h2>
        <div className="jp-pink">
          <p>
            Anyone who signs between 1 December and 20 January gets a free content day with me, worth <u>£1,250</u>. We spend the day creating photos and video for their socials, and I turn it into weeks of posts. It applies to every option above.
          </p>
        </div>

        <h2>Development rate for smaller and newer businesses</h2>
        <p>
          A business in its infancy still needs social media, and often has the least money to spend on it. If they have been trading for under two years, or have fewer than five staff, I can offer Growth at <strong>£450 a month</strong> for the first 12 months. After that they move to the standard rate. It is offered at my discretion and in limited places, so it is for you to bring out when it will win the deal.
        </p>

        <h2>Your room to negotiate, Jill</h2>
        <p>
          You know these businesses and I do not, so the pricing is yours to flex. You can reduce the fee, spread the payments, swap fee for extras such as a second content day or a half day of training, bundle options together, or offer the development rate, whichever wins the business. I will issue the quote and contract at whatever figure you agree with them. Hold on to the 12 month term where you can, because it keeps the work consistent for them.
        </p>

        <h2>What is included</h2>
        <ul>
          <li>A day in their business with me, learning how they talk</li>
          <li>Everything written in their own voice and checked against UK advertising rules</li>
          <li>A written guide the whole team can use</li>
          <li>DM scripts and engagement techniques (in Train Your Team and Authority)</li>
          <li>A monthly check in on Growth, Authority and Cyber Suite contracts</li>
          <li>Full business support by WhatsApp during working hours, included in every package</li>
        </ul>

        <h2>What is not included</h2>
        <ul>
          <li>Paid advertising spend (I can set this up as an extra, priced separately)</li>
          <li>Professional photography or video shoots (my content day is £1,250, and free for anyone who signs between 1 December and 20 January)</li>
          <li>Travel outside Yorkshire that needs more than a day, which I will quote separately</li>
        </ul>

        <h2>Your part, Jill</h2>
        <p>
          You already have the relationships, and that is the hard part. You make the introduction and tell the owner what I do in your own words. I take it from there: a call, a written quote within 24 hours, and a start date in the diary.
        </p>
        <div className="jp-pink">
          <p>
            Your commission is 10% of the year one fee actually agreed, paid on the day I am paid. Growth at £9,000 earns you <u>£900</u>. Authority with me at £15,000 earns you <u>£1,500</u>, and Authority with my team at £12,000 earns you <u>£1,200</u>. A Full build at £5,350 earns you <u>£535</u>.
          </p>
        </div>

        <h2>How a business starts</h2>
        <ol>
          <li>You introduce me to the owner or the person who handles their marketing.</li>
          <li>I call them, ask a lot of nosy questions, and send a quote the next day.</li>
          <li>They choose an option and sign.</li>
          <li>I come in for the training, research or set up day.</li>
          <li>Their training, socials or Cyber Suite are up and running within a week.</li>
        </ol>

        <h2>Terms</h2>
        <ul>
          <li>Growth, Authority and Cyber Suite contracts run for 12 months from the start date</li>
          <li>Payment monthly by Direct Debit, or upfront for the year with 10% off the monthly charges</li>
          <li>Each business owns its own content, photos and customer data</li>
          <li>Nobody honest can promise follower numbers, so I promise something better: consistent, good looking, well written posts that sound like them</li>
        </ul>

        <h2>About Vanessa</h2>
        {BIO.map((para, i) => (<p key={i}>{para}</p>))}

        <h2>Next step</h2>
        <p>
          Send me the first three businesses you think would suit, with a line on each about what they do and who runs their marketing. I will prepare a quote for each of them before you make the introductions.
        </p>

        <div className="jp-foot">Social Media Sister, part of the Very Vanessa Media Group</div>
      </div>
    </div>
  );
}
