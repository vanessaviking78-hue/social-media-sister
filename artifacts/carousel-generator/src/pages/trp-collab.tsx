// cybersuite.com/trpcollab: Vanessa's goodwill collaboration proposal for Tailored Recruitment Partners (TRP), TRP branding to match /trpsuite: faint turquoise page, square tiles, Italiana and Poppins.

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Italiana&family=Poppins:wght@300;400;500;600&family=League+Spartan:wght@400;500;600;700;800&display=swap');
.tc{--ink:#000;--paper:#f3fbfa;--teal:#59c3bd;--teal-deep:#1e6f69;--yellow:#f5c746;--tile:linear-gradient(160deg,#ffffff 55%,#e9f7f6 100%);--tileline:#bfe6e3;--muted:#3f4a49;--line:#d6eeec;--display:'Italiana','Marcellus',Georgia,serif;--body:'Poppins',-apple-system,'Segoe UI',sans-serif;margin:0;background:var(--paper);color:var(--ink);font-family:var(--body);font-size:16px;line-height:1.65;min-height:100vh}
.tc, .tc *{box-sizing:border-box}
.tc h1,.tc h2,.tc h3{font-family:var(--display);font-weight:400;color:var(--ink);line-height:1.02;margin:0;text-wrap:balance}
.tc p{margin:0 0 1em;max-width:68ch}
.tc a{color:var(--ink)}
.tc :focus-visible{outline:3px solid var(--teal-deep);outline-offset:3px}
.tc .wrap{max-width:1040px;margin:0 auto;padding:0 20px}
@media (prefers-reduced-motion:reduce){.tc *,.tc *::before,.tc *::after{animation:none!important;transition:none!important}}
.tc .rule{height:6px;background:var(--teal);border-radius:3px;width:min(88vw,900px);margin:0 auto}
.tc .hero{background:var(--paper);color:var(--ink);padding:48px 0 56px;text-align:center}
.tc .hero .mark{font-family:var(--display);font-weight:400;font-size:clamp(76px,19vw,200px);line-height:.95;letter-spacing:-.01em;margin:28px 0 6px}
.tc .hero .sub{font-weight:500;letter-spacing:.42em;padding-left:.42em;font-size:clamp(13px,2.8vw,30px);color:var(--teal-deep);text-transform:uppercase;margin:0 0 30px;max-width:none}
.tc .hero .tag{display:inline-block;background:var(--teal);color:#000;font-family:var(--display);letter-spacing:.08em;text-transform:uppercase;font-size:16px;padding:6px 22px;border-radius:999px;margin-top:36px}
.tc .hero h1{font-size:clamp(40px,8vw,84px);margin:22px 0 10px}
.tc .hero .names{font-family:var(--display);font-size:clamp(26px,5vw,48px);line-height:1.1;margin:0 auto 22px;max-width:none}
.tc .hero p{color:var(--muted);font-size:18px;margin-left:auto;margin-right:auto}
.tc .hero .by{color:var(--muted);font-size:14px;margin:22px auto 0}
.tc .biz-t{color:var(--teal-deep)}
.tc .cs,.tc .biz-c{font-family:'League Spartan','Poppins',sans-serif;font-weight:700;color:var(--ink);background:none}
.tc .role,.tc .role p,.tc .role li,.tc .role td,.tc .role th,.tc .role h3,.tc .role .when,.tc .role .big{font-family:'League Spartan','Poppins',sans-serif}
.tc .role h3,.tc .role .when,.tc .role .big,.tc .role th{font-weight:600}
.tc .logos{display:flex;align-items:center;justify-content:center;gap:clamp(14px,4vw,40px);margin:8px auto 26px}
.tc .logos img{width:clamp(110px,22vw,190px);height:clamp(110px,22vw,190px);border-radius:50%;object-fit:cover;display:block}
.tc .logos .amp{font-family:'League Spartan',sans-serif;font-weight:700;font-size:clamp(40px,8vw,80px);line-height:1}
.tc section{padding:0 0 56px;background:var(--paper)}
.tc section.alt{background:var(--paper)}
.tc section::before{content:"";display:block;height:6px;background:var(--teal);border-radius:3px;margin:0 auto 48px;width:min(88vw,900px)}
.tc .eyebrow{font-weight:500;color:var(--teal-deep);letter-spacing:.42em;text-transform:uppercase;font-size:13px;margin-bottom:12px}
.tc h2{font-size:clamp(34px,5.5vw,60px);margin-bottom:20px}
.tc h2 em{font-style:normal;background:linear-gradient(transparent 62%,var(--teal) 62%)}
.tc h3{font-size:26px;margin-bottom:8px}
.tc .grid{display:grid;gap:18px;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));margin-top:26px}
.tc .card{background:var(--tile);border:1.5px solid var(--tileline);border-radius:0;padding:24px;min-width:0;box-shadow:0 6px 14px -10px rgba(30,111,105,.4)}
.tc .card::before{content:"";display:block;height:4px;width:28px;background:var(--teal);border-radius:2px;margin-bottom:14px}
.tc .card .big{font-family:var(--display);font-size:52px;line-height:1;color:var(--ink)}
.tc .card p{margin-bottom:.6em;font-size:15px}
.tc .callout{background:var(--teal);border:3px solid var(--ink);border-radius:0;padding:26px 28px;margin-top:28px}
.tc .callout p{margin:0;color:#000}
.tc ul.tick{list-style:none;padding:0;margin:14px 0}
.tc ul.tick li{padding:6px 0 6px 30px;position:relative;max-width:68ch}
.tc ul.tick li::before{content:"";position:absolute;left:0;top:14px;width:14px;height:14px;background:var(--teal)}
.tc .names{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));margin-top:20px;text-align:left}
.tc .name{border:1.5px solid var(--tileline);border-radius:0;padding:14px 16px;background:var(--tile)}
.tc .name b{font-family:var(--display);font-weight:400;font-size:22px;display:block;line-height:1.1}
.tc .name span{font-size:13px;color:var(--muted)}
.tc .name.top{border-color:var(--ink);border-width:3px;background:var(--yellow)}
.tc .tablewrap{overflow-x:auto;margin-top:22px;border:1.5px solid var(--tileline);border-radius:0;background:var(--tile)}
.tc table{border-collapse:collapse;width:100%;min-width:640px;font-size:15px}
.tc th{background:var(--teal);color:#000;border-bottom:3px solid var(--ink);font-family:var(--display);font-weight:400;text-align:left;padding:12px 14px;font-size:18px;letter-spacing:.03em}
.tc td{padding:12px 14px;border-top:1px solid var(--line);vertical-align:top}
.tc .gosuite{display:grid;grid-template-columns:minmax(0,320px) 1fr;gap:0;border:3px solid var(--ink);background:var(--tile);text-decoration:none;color:var(--ink);margin-top:10px;max-width:760px}
.tc .gosuite img{width:100%;height:100%;object-fit:cover;display:block;border-right:3px solid var(--ink);background:var(--paper)}
.tc .gosuite .txt{padding:22px 24px;display:flex;flex-direction:column;justify-content:center;gap:8px}
.tc .gosuite .txt b{font-family:var(--display);font-weight:400;font-size:clamp(28px,4vw,40px);line-height:1.05}
.tc .gosuite .txt span{font-family:'League Spartan','Poppins',sans-serif;font-size:15px;color:var(--muted)}
.tc .gosuite .go{align-self:flex-start;background:var(--yellow);border:2px solid var(--ink);padding:8px 18px;font-family:'League Spartan','Poppins',sans-serif;font-weight:600;font-size:15px}
@media (max-width:560px){.tc .gosuite{grid-template-columns:1fr}.tc .gosuite img{border-right:0;border-bottom:3px solid var(--ink)}}
.tc .time{display:grid;gap:14px;margin-top:24px}
.tc .step{display:grid;grid-template-columns:140px 1fr;gap:16px;align-items:start;border-left:6px solid var(--teal);padding:4px 0 4px 18px}
.tc .step .when{font-family:var(--display);font-size:26px;color:var(--ink)}
.tc .step p{margin:0}
@media (max-width:560px){.tc .step{grid-template-columns:1fr;gap:4px}}
.tc footer{background:var(--paper);color:var(--muted);text-align:center;padding:0 20px 30px;font-size:13px}
.tc footer .rule{margin-bottom:26px}
.tc .closing{font-family:var(--display);font-size:clamp(30px,5vw,50px);line-height:1.1;margin:30px 0 14px}
`;

const HTML = `<header class="hero">
  <div class="wrap">
    <div class="rule" aria-hidden="true"></div>
    <div class="mark">Tailored</div>
    <p class="sub">Recruitment Partners</p>
    <div class="rule" aria-hidden="true"></div>
    <span class="tag">Collaboration</span>
    <h1>Proposal for Collaboration</h1>
    <div class="logos"><img src="${import.meta.env.BASE_URL}tcs-logo-new.png" alt="The Cyber Suite"><span class="amp">&amp;</span><img src="${import.meta.env.BASE_URL}trp-logo.png" alt="Tailored Recruitment Partners"></div>
    <p>Four content days, four posts a week, five stories a week and a podcast called Hired and Fired. Written for Jill and Jane, so the people who need an honest recruiter can find one.</p>
    <p class="by">Prepared by Vanessa Wormald, Very Vanessa Media Group &middot; 3 December 2026</p>
  </div>
</header>
<section>
  <div class="wrap">
    <div class="eyebrow">Why I am writing this</div>
    <h2>You tell employers the truth. <em>Let me help them hear it.</em></h2>
    <p>Jill, you opened the business in 2016 at your dining room table with a laptop and a phone. Twenty six years of recruiting later, you and Jane tell employers what they need to hear without the sales waffle, and you still meet your candidates in person. That is a brand big agencies cannot copy, and at the moment very few people can see it online.</p>
    <p>You told me posting has never brought a response and that there has never been a process behind it. I can fix that, and it is the easiest part of the plan. Everything below is built around one aim: more employers talking to you, because you said that is the new business you need to hit your £15k to £20k billing months.</p>
    <p>A little about me. I am a social media strategist with 20 years in the job and seven of them in the compliance heavy medical sector, where one careless word gets a business in trouble. I have worked with over 300 clinics, and I built my own software, <span class="cs">The Cyber Suite</span>, so content gets written, approved and posted without anything slipping through the cracks. I write in a person's own voice, which for you means professional, warm and never false.</p>
  </div>
</section>
<section class="alt role">
  <div class="wrap">
    <div class="eyebrow">The collaboration at a glance</div>
    <h2>Three things we do <em>together</em></h2>
    <div class="grid">
      <div class="card">
        <div class="big">4</div>
        <h3>Content days</h3>
        <p>Professional photography, video for reels and podcast recordings. Each content day is worth £1,500.</p>
      </div>
      <div class="card">
        <div class="big">4 + 5</div>
        <h3>Posts and stories every week</h3>
        <p>Four posts a week (Monday, Wednesday, Friday and Sunday) and five stories a week, written, designed and published by me on Facebook, Instagram and LinkedIn.</p>
      </div>
      <div class="card">
        <div class="big">1</div>
        <h3>Trusted partner</h3>
        <p>You recommend me to the employers you already work with, and Jill makes the introduction in her own words.</p>
      </div>
    </div>
    <div class="callout">
      <p><strong>A gesture of goodwill.</strong> This whole arrangement sits between two businesses who rate each other. We agree KPIs together so we both know what good looks like, and there is no penalty on either side if a target is missed.</p>
    </div>
  </div>
</section>
<section class="role">
  <div class="wrap">
    <div class="eyebrow">Part one</div>
    <h2>The four content days</h2>
    <p>Each day produces a library that feeds the posting for weeks. You told me you are not comfortable on camera, so the day is built to be gentle. We start with photographs, move to a relaxed recorded conversation, and the video clips come out of that conversation. Nobody performs to a lens. If something feels awkward we stop and go again.</p>
    <div class="grid">
      <div class="card">
        <h3>Professional images</h3>
        <ul class="tick">
          <li>Brand portraits of Jill and Jane</li>
          <li>The Morley office, at-desk and candidate meeting shots</li>
          <li>Plain, polished images for LinkedIn and Facebook</li>
        </ul>
      </div>
      <div class="card">
        <h3>Video for reels</h3>
        <ul class="tick">
          <li>Short clips cut from the day</li>
          <li>Ready for Instagram, Facebook and LinkedIn</li>
          <li>Captioned and branded in your colours</li>
        </ul>
      </div>
      <div class="card">
        <h3>Podcast recordings</h3>
        <ul class="tick">
          <li>Several full episodes recorded each day</li>
          <li>Topics for employers and for candidates</li>
          <li>Clips from every episode become reels</li>
        </ul>
      </div>
    </div>
  </div>
</section>
<section class="alt">
  <div class="wrap">
    <div class="eyebrow">Part two</div>
    <h2>A podcast and a <em>YouTube channel</em></h2>
    <p>The recordings go out in two ways. Full episodes live on a new YouTube channel I will set up for you, and the best moments are cut into reels for every other platform. One conversation then feeds a week of content. The format is two friends who have recruited for 26 years chatting about what employers and employees really need to know, with the occasional guest from HR, finance or one of your long standing clients.</p>
    <p>Topics for employers include hiring mistakes, the real cost of a bad hire, salary benchmarking and how to make an offer people accept. Topics for employees cover CV tips, interview nerves, the salary conversation and how to change career at 40. Here are the names I would put on the shortlist. The yellow one is my favourite.</p>
    <div class="names">
      <div class="name top"><b>The Honest Hire</b><span>Says the brand out loud</span></div>
      <div class="name"><b>Straight Talking Recruitment</b><span>Plain speaking, like you</span></div>
      <div class="name"><b>The Right People</b><span>From your own tagline</span></div>
      <div class="name"><b>From the Dining Room Table</b><span>Your 2016 origin story</span></div>
      <div class="name"><b>Behind the Vacancy</b><span>What happens before the advert</span></div>
      <div class="name"><b>The Shortlist</b><span>Quick, sharp, easy to remember</span></div>
      <div class="name"><b>Offer Accepted</b><span>The moment everyone wants</span></div>
      <div class="name"><b>Two Women and a Vacancy</b><span>Jill and Jane, with personality</span></div>
      <div class="name"><b>The Candid Candidate</b><span>For the employee side</span></div>
      <div class="name"><b>Hired and Honest</b><span>Short enough for a cover image</span></div>
    </div>
  </div>
</section>
<section class="role">
  <div class="wrap">
    <div class="eyebrow">Part three</div>
    <h2>Posting on <em>Facebook, Instagram and LinkedIn</em></h2>
    <p>I write, design and publish everything. Employers are your priority and LinkedIn is where most of them look, so LinkedIn gets the sharpest authority content, Facebook reaches local candidates and business owners, and Instagram carries the personality.</p>
    <div class="grid">
      <div class="card"><div class="big">4</div><h3>Posts a week</h3><p>Monday, Wednesday, Friday and Sunday on Facebook, Instagram and LinkedIn, adapted to suit each platform.</p></div>
      <div class="card"><div class="big">5</div><h3>Stories a week</h3><p>On Facebook, Instagram and LinkedIn, from polls and Q&amp;As to life in the Morley office.</p></div>
      <div class="card"><div class="big">1</div><h3>Voice</h3><p>Professional, friendly and warm. You said you refuse to sound like the corporate agencies, so I will not write like them.</p></div>
    </div>
    <p style="margin-top:22px">Every caption ends with a clear invitation to reply on the platform, so people talk to you where they are already scrolling. Approvals come to you by email or text and, as you can turn them round quickly, nothing waits long.</p>
  </div>
</section>
<section class="alt role">
  <div class="wrap">
    <div class="eyebrow">Still to decide</div>
    <h2>Who looks after the <em>inbox</em></h2>
    <p>Messages and comments are where the new business arrives, so this decision matters. We have three sensible options and can choose together.</p>
    <div class="grid">
      <div class="card"><h3>Option A. <span class="biz-t">TRP</span></h3><p>You or Jane answer every message. You keep the personal touch and I send you a quick prompt when something needs a reply.</p></div>
      <div class="card"><h3>Option B. Me</h3><p>I answer comments and first messages in your voice using agreed scripts and pass anything that looks like a lead straight to you.</p></div>
      <div class="card"><h3>Option C. Shared</h3><p>I handle comments and general questions. You take every employer enquiry and candidate conversation yourselves.</p></div>
    </div>
  </div>
</section>
<section class="role">
  <div class="wrap">
    <div class="eyebrow">Part four</div>
    <h2>Trusted <em>partner</em></h2>
    <p>You will recommend me to the employers you already work with, and Jill will make that introduction in her own words. Many of your clients are small and mid sized Yorkshire businesses that need social media and have no one to do it. They already trust your judgement, so the recommendation does the hard part.</p>
    <p>Anyone you introduce gets the same care you give your candidates, and I will always send them back to you with a good word. Any commercial terms for client introductions are agreed separately in writing.</p>
  </div>
</section>
<section class="alt role">
  <div class="wrap">
    <div class="eyebrow">Agreed together</div>
    <h2>KPIs, with <em>no penalties</em></h2>
    <p>These are starting suggestions for us to talk through and change. They give us a shared yardstick and a monthly conversation. They carry no penalty for either of us, because the whole arrangement is goodwill.</p>
    <div class="tablewrap">
      <table>
        <thead><tr><th>What we measure</th><th>Where</th><th>Starting suggestion</th></tr></thead>
        <tbody>
          <tr><td>Posts published every week</td><td>Facebook, Instagram, LinkedIn</td><td>4 a week (Mon, Wed, Fri, Sun), every week</td></tr>
          <tr><td>Stories published every week</td><td>Facebook, Instagram, LinkedIn</td><td>5 a week, every week</td></tr>
          <tr><td>Content days completed</td><td>Studio and office</td><td>4 days over the agreed period</td></tr>
          <tr><td>Podcast episodes released</td><td>YouTube and reels</td><td>To agree after day one</td></tr>
          <tr><td>Employer conversations started</td><td>Messages and comments</td><td>To agree after month one, using a baseline</td></tr>
          <tr><td>LinkedIn followers and profile views</td><td>LinkedIn</td><td>Steady monthly growth, to agree</td></tr>
          <tr><td>Client and candidate testimonials collected</td><td>All platforms</td><td>One a month, to agree</td></tr>
          <tr><td>Introductions made to your clients</td><td>Jill</td><td>To agree with Jill</td></tr>
        </tbody>
      </table>
    </div>
    <p style="margin-top:18px">We review the numbers together once a month. One extra employer client a month moves you a long way towards your £15k to £20k target, so that is the result I am watching.</p>
  </div>
</section>
<section class="role">
  <div class="wrap">
    <div class="eyebrow">Proposed timeline</div>
    <h2>Built around <em>your year</em></h2>
    <p>You told me September to November and March to June are your strong months, and that July, August and December go quiet. I have planned the content days so the library is ready before each busy spell. Dates are suggestions for us to settle.</p>
    <div class="time">
      <div class="step"><div class="when">January</div><p>Kick off, agree KPIs and the inbox choice, and plan the first Hired and Fired episodes. Content day one for brand photos and the first recordings. Posting starts.</p></div>
      <div class="step"><div class="when">February</div><p>Content day two. YouTube channel set up and the first episodes released ahead of your March push.</p></div>
      <div class="step"><div class="when">April</div><p>Content day three, recorded in the middle of your busy season so the content is current and real.</p></div>
      <div class="step"><div class="when">September</div><p>Content day four, ahead of your strongest hiring months.</p></div>
    </div>
  </div>
</section>
<section class="role">
  <div class="wrap">
    <div class="eyebrow">Next steps</div>
    <h2>What happens <em>next</em></h2>
    <ul class="tick">
      <li>Jill and Jane read this and tell me what to change.</li>
      <li>We agree the KPIs, the inbox option and the first Hired and Fired episodes.</li>
      <li>I book content day one and send the short list of things to bring.</li>
    </ul>
    <p class="closing">Let's blast the bollocks off this!</p>
    <p>Let me know your thoughts and I'll draw up a contract for us both.</p>
    <p>Much love,<br><strong>Vanessa x</strong></p>
  </div>
</section>
<section class="role">
  <div class="wrap">
    <div class="eyebrow">See it for yourself</div>
    <h2>Step straight into <em>the suite</em></h2>
    <p>Everything I have built for TRP lives in one place. One link takes you to all of it.</p>
    <a class="gosuite" href="https://www.thecybersuite.com/trpsuite">
      <img src="https://www.thecybersuite.com/og/trpsuite.png" alt="Tailored Recruitment Partners Marketing Suite and Content Creation Suite" width="640" height="336" loading="lazy">
      <span class="txt"><b>Tailored Recruitment Partners Suite</b><span>Marketing Suite and Content Creation Suite, with the year of posts, the calendar, the photo bank and the reel maker.</span><span class="go">Open the suite</span></span>
    </a>
  </div>
</section>
<footer>
  <div class="rule" aria-hidden="true"></div>
  &copy; 2026 Very Vanessa Media Group Ltd. All rights reserved.
</footer>`;

export default function TrpCollab() {
  return (
    <>
      <style>{CSS}</style>
      <div className="tc" dangerouslySetInnerHTML={{ __html: HTML }} />
    </>
  );
}
