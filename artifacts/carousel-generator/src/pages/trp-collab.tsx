// cybersuite.com/trpcollab: Vanessa's goodwill collaboration proposal for Tailored Recruitment Partners (TRC), white with pink and turquoise bars.

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=League+Spartan:wght@600;700;800&family=Poppins:wght@400;500;600&display=swap');
.tc{--ink:#0b0b0b;--paper:#f3fbfa;--pink:#ff2d95;--teal:#59c3bd;--teal-deep:#1e5f5b;--yellow:#f5c746;--cream:#faf6ef;--muted:#444b4c;--line:#e6e0d3;--display:'League Spartan','Arial Black',sans-serif;--body:'Poppins',-apple-system,'Segoe UI',sans-serif;margin:0;background:#f3fbfa;color:#0b0b0b;font-family:'Poppins',-apple-system,'Segoe UI',sans-serif;font-size:16px;line-height:1.65;min-height:100vh}
.tc, .tc *{box-sizing:border-box}
.tc{margin:0;background:var(--paper);color:var(--ink);font-family:var(--body);font-size:16px;line-height:1.65}
.tc h1,.tc h2,.tc h3{font-family:var(--display);color:var(--ink);line-height:1.05;margin:0;text-wrap:balance}
.tc p{margin:0 0 1em;max-width:68ch}
.tc a{color:var(--ink)}
.tc :focus-visible{outline:3px solid var(--pink);outline-offset:3px}
.tc .wrap{max-width:1040px;margin:0 auto;padding:0 20px}
@media (prefers-reduced-motion:reduce){.tc *,.tc *::before,.tc *::after{animation:none!important;transition:none!important}}
.tc .hero{background:#f3fbfa;color:var(--ink);padding:0 0 48px}
.tc .hero .tag{display:inline-block;border:2px solid var(--ink);color:var(--ink);font-family:var(--display);font-weight:700;letter-spacing:.08em;text-transform:uppercase;font-size:14px;padding:6px 14px;border-radius:999px}
.tc .hero h1{font-weight:800;font-size:clamp(40px,8vw,84px);margin:22px 0 10px}
.tc .hero .names{font-family:var(--display);font-weight:800;font-size:clamp(26px,5vw,48px);line-height:1.1;margin:0 0 22px}
.tc .hero p{color:var(--muted);font-size:18px}
.tc .hero .by{color:var(--muted);font-size:14px;margin:22px 0 0}
.tc .bar{height:16px;background:linear-gradient(90deg,var(--pink) 50%,var(--teal) 50%);margin-bottom:48px}
.tc .biz-t{color:#1fa39b}
.tc .biz-c{color:var(--pink)}
.tc section{padding:0 0 56px;background:#f3fbfa}
.tc section.alt{background:#f3fbfa}
.tc section::before{content:"";display:block;height:16px;background:linear-gradient(90deg,var(--pink) 50%,var(--teal) 50%);margin-bottom:48px}
.tc .eyebrow{font-family:var(--display);font-weight:700;color:var(--pink);letter-spacing:.1em;text-transform:uppercase;font-size:14px;margin-bottom:10px}
.tc h2{font-size:clamp(30px,5vw,48px);font-weight:800;margin-bottom:20px}
.tc h2 em{font-style:normal;background:linear-gradient(transparent 62%,var(--yellow) 62%)}
.tc h3{font-size:24px;font-weight:700;margin-bottom:8px}
.tc .grid{display:grid;gap:18px;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));margin-top:26px}
.tc .card{background:var(--paper);border:2px solid var(--ink);border-radius:14px;padding:24px;min-width:0}
.tc .card .big{font-family:var(--display);font-weight:800;font-size:44px;line-height:1;color:var(--ink)}
.tc .card p{margin-bottom:.6em;font-size:15px}
.tc .callout{background:linear-gradient(160deg,#fff 55%,#e9f7f6 100%);border:2px solid var(--ink);border-radius:14px;padding:26px 28px;margin-top:28px}
.tc .callout p{margin:0}
.tc ul.tick{list-style:none;padding:0;margin:14px 0}
.tc ul.tick li{padding:6px 0 6px 30px;position:relative;max-width:68ch}
.tc ul.tick li::before{content:"";position:absolute;left:0;top:14px;width:14px;height:14px;border-radius:50%;background:var(--pink)}
.tc .names{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));margin-top:20px}
.tc .name{border:2px solid var(--ink);border-radius:12px;padding:14px 16px;background:linear-gradient(160deg,#fff 55%,#e9f7f6 100%)}
.tc .name b{font-family:var(--display);font-size:21px;display:block;line-height:1.1}
.tc .name span{font-size:13px;color:var(--muted)}
.tc .name.top{border-color:var(--pink);border-width:4px}
.tc .tablewrap{overflow-x:auto;margin-top:22px;border:2px solid var(--ink);border-radius:14px}
.tc table{border-collapse:collapse;width:100%;min-width:640px;font-size:15px}
.tc th{background:#fff;color:var(--ink);border-bottom:4px solid var(--pink);font-family:var(--display);text-align:left;padding:12px 14px;font-size:16px;letter-spacing:.03em}
.tc td{padding:12px 14px;border-top:1px solid var(--line);vertical-align:top}
.tc .time{display:grid;gap:14px;margin-top:24px}
.tc .step{display:grid;grid-template-columns:120px 1fr;gap:16px;align-items:start;border-left:6px solid var(--pink);padding:4px 0 4px 18px}
.tc .step .when{font-family:var(--display);font-weight:800;font-size:22px;color:var(--ink)}
.tc .step p{margin:0}
@media (max-width:560px){.tc .step{grid-template-columns:1fr;gap:4px}}
.tc footer{background:#f3fbfa;color:var(--muted);text-align:center;padding:0 20px 30px;font-size:14px}
.tc footer .bar{margin-bottom:26px}
.tc .closing{font-family:var(--display);font-weight:800;font-size:clamp(28px,5vw,46px);line-height:1.1;margin:30px 0 14px}
`;

const HTML = `<header class="hero">
  <div class="bar" aria-hidden="true"></div>
  <div class="wrap">
    <span class="tag">Collaboration</span>
    <h1>Proposal for Collaboration</h1>
    <p class="names"><span class="biz-c">The Cyber Suite</span> and <span class="biz-t">Tailored Recruitment Partners</span></p>
    <p>Four content days, three posts a week, five stories a week and a podcast with your names on it. Written for Jill and Jane, so the people who need an honest recruiter can find one.</p>
    <p class="by">Prepared by Vanessa Wormald, Very Vanessa Media Group &middot; 3 December 2026</p>
  </div>
</header>
<section>
  <div class="wrap">
    <div class="eyebrow">Why I am writing this</div>
    <h2>You tell employers the truth. <em>Let me help them hear it.</em></h2>
    <p>Jill, you opened the business in 2016 at your dining room table with a laptop and a phone. Twenty six years of recruiting later, you and Jane tell employers what they need to hear without the sales waffle, and you still meet your candidates in person. That is a brand big agencies cannot copy, and at the moment very few people can see it online.</p>
    <p>You told me posting has never brought a response and that there has never been a process behind it. I can fix that, and it is the easiest part of the plan. Everything below is built around one aim: more employers talking to you, because you said that is the new business you need to hit your £15k to £20k billing months.</p>
    <p>A little about me. I am a social media strategist with 20 years in the job and seven of them in the compliance heavy medical sector, where one careless word gets a business in trouble. I have worked with over 300 clinics, and I built my own software, <span class="biz-c">The Cyber Suite</span>, so content gets written, approved and posted without anything slipping through the cracks. I write in a person's own voice, which for you means professional, warm and never false.</p>
  </div>
</section>
<section class="alt">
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
        <div class="big">3 + 5</div>
        <h3>Posts and stories every week</h3>
        <p>Three posts and five stories a week, written, designed and published by me on Facebook, Instagram and LinkedIn.</p>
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
<section>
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
    <p>Topics for employers include hiring mistakes, the real cost of a bad hire, salary benchmarking and how to make an offer people accept. Topics for employees cover CV tips, interview nerves, the salary conversation and how to change career at 40. Here are the names I would put on the shortlist. The pink one is my favourite.</p>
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
<section>
  <div class="wrap">
    <div class="eyebrow">Part three</div>
    <h2>Posting on <em>Facebook, Instagram and LinkedIn</em></h2>
    <p>I write, design and publish everything. Employers are your priority and LinkedIn is where most of them look, so LinkedIn gets the sharpest authority content, Facebook reaches local candidates and business owners, and Instagram carries the personality.</p>
    <div class="grid">
      <div class="card"><div class="big">3</div><h3>Posts a week</h3><p>On Facebook, Instagram and LinkedIn, adapted to suit each platform.</p></div>
      <div class="card"><div class="big">5</div><h3>Stories a week</h3><p>On Facebook, Instagram and LinkedIn, from polls and Q&amp;As to life in the Morley office.</p></div>
      <div class="card"><div class="big">1</div><h3>Voice</h3><p>Professional, friendly and warm. You said you refuse to sound like the corporate agencies, so I will not write like them.</p></div>
    </div>
    <p style="margin-top:22px">Every caption ends with a clear invitation to reply on the platform, so people talk to you where they are already scrolling. Approvals come to you by email or text and, as you can turn them round quickly, nothing waits long.</p>
  </div>
</section>
<section class="alt">
  <div class="wrap">
    <div class="eyebrow">Still to decide</div>
    <h2>Who looks after the <em>inbox</em></h2>
    <p>Messages and comments are where the new business arrives, so this decision matters. We have three sensible options and can choose together.</p>
    <div class="grid">
      <div class="card"><h3>Option A. <span class="biz-t">TRC</span></h3><p>You or Jane answer every message. You keep the personal touch and I send you a quick prompt when something needs a reply.</p></div>
      <div class="card"><h3>Option B. Me</h3><p>I answer comments and first messages in your voice using agreed scripts and pass anything that looks like a lead straight to you.</p></div>
      <div class="card"><h3>Option C. Shared</h3><p>I handle comments and general questions. You take every employer enquiry and candidate conversation yourselves.</p></div>
    </div>
  </div>
</section>
<section>
  <div class="wrap">
    <div class="eyebrow">Part four</div>
    <h2>Trusted <em>partner</em></h2>
    <p>You will recommend me to the employers you already work with, and Jill will make that introduction in her own words. Many of your clients are small and mid sized Yorkshire businesses that need social media and have no one to do it. They already trust your judgement, so the recommendation does the hard part.</p>
    <p>Anyone you introduce gets the same care you give your candidates, and I will always send them back to you with a good word. Any commercial terms for client introductions are agreed separately in writing.</p>
  </div>
</section>
<section class="alt">
  <div class="wrap">
    <div class="eyebrow">Agreed together</div>
    <h2>KPIs, with <em>no penalties</em></h2>
    <p>These are starting suggestions for us to talk through and change. They give us a shared yardstick and a monthly conversation. They carry no penalty for either of us, because the whole arrangement is goodwill.</p>
    <div class="tablewrap">
      <table>
        <thead><tr><th>What we measure</th><th>Where</th><th>Starting suggestion</th></tr></thead>
        <tbody>
          <tr><td>Posts published every week</td><td>Facebook, Instagram, LinkedIn</td><td>3 a week, every week</td></tr>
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
<section>
  <div class="wrap">
    <div class="eyebrow">Proposed timeline</div>
    <h2>Built around <em>your year</em></h2>
    <p>You told me September to November and March to June are your strong months, and that July, August and December go quiet. I have planned the content days so the library is ready before each busy spell. Dates are suggestions for us to settle.</p>
    <div class="time">
      <div class="step"><div class="when">January</div><p>Kick off, agree KPIs and the inbox choice, pick the podcast name. Content day one for brand photos and the first recordings. Posting starts.</p></div>
      <div class="step"><div class="when">February</div><p>Content day two. YouTube channel set up and the first episodes released ahead of your March push.</p></div>
      <div class="step"><div class="when">April</div><p>Content day three, recorded in the middle of your busy season so the content is current and real.</p></div>
      <div class="step"><div class="when">September</div><p>Content day four, ahead of your strongest hiring months.</p></div>
    </div>
  </div>
</section>
<section>
  <div class="wrap">
    <div class="eyebrow">Next steps</div>
    <h2>What happens <em>next</em></h2>
    <ul class="tick">
      <li>Jill and Jane read this and tell me what to change.</li>
      <li>We agree the KPIs, the inbox option and the podcast name.</li>
      <li>I book content day one and send the short list of things to bring.</li>
    </ul>
    <p class="closing">Let's blast the bollocks off this!</p>
    <p>Let me know your thoughts and I'll draw up a contract for us both.</p>
    <p>Much love,<br><strong>Vanessa x</strong></p>
  </div>
</section>
<footer>
  <div class="bar" aria-hidden="true"></div>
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
