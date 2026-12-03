import { sql } from "drizzle-orm";
import { db } from "@workspace/db";

// One-off content for the Notes workspace (29 Nov 2026): Vanessa's ventures, SOPs, offers, clients, books and idea parking lot,
// written from what she has told Claude. It runs once (guarded by notes_meta), never overwrites a page she has already edited,
// and never deletes anything of hers. Everything here is a first draft for her to correct.

const rowsOf = (r: unknown): any[] => ((r as any)?.rows ?? r ?? []) as any[];
const json = (v: unknown) => JSON.stringify(v ?? null);
const uid = () => Math.random().toString(36).slice(2, 10);

type Block = { id: string; type: string; text: string; checked?: boolean };

// Tiny writing format: "# " h1, "## " h2, "### " h3, "- " bullet, "[] " to-do, "1. " numbered, "> " quote, "!! " callout, "---" divider.
function md(src: string): Block[] {
  const out: Block[] = [];
  for (const raw of src.split("\n")) {
    const line = raw.trim();
    if (!line) continue;
    const b = (type: string, text: string): Block => ({ id: uid(), type, text });
    if (line === "---") out.push(b("divider", ""));
    else if (line.startsWith("### ")) out.push(b("h3", line.slice(4)));
    else if (line.startsWith("## ")) out.push(b("h2", line.slice(3)));
    else if (line.startsWith("# ")) out.push(b("h1", line.slice(2)));
    else if (line.startsWith("[] ")) out.push(b("todo", line.slice(3)));
    else if (line.startsWith("- ")) out.push(b("bullet", line.slice(2)));
    else if (/^\d+\.\s/.test(line)) out.push(b("numbered", line.replace(/^\d+\.\s/, "")));
    else if (line.startsWith("> ")) out.push(b("quote", line.slice(2)));
    else if (line.startsWith("!! ")) out.push(b("callout", line.slice(3)));
    else out.push(b("text", line));
  }
  return out;
}

const TEMPLATE_HEADS = new Set(["Notes", "What it is", "Who it is for", "Next steps", "Steps", "What is included"]);
const untouched = (blocks: Block[]) => (blocks || []).every((b) => !String(b.text || "").trim() || TEMPLATE_HEADS.has(b.text));

async function findPage(parentId: number | null, title: string): Promise<any | undefined> {
  const r = parentId === null
    ? rowsOf(await db.execute(sql`SELECT * FROM notes_pages WHERE parent_id IS NULL AND title = ${title} ORDER BY id LIMIT 1`))
    : rowsOf(await db.execute(sql`SELECT * FROM notes_pages WHERE parent_id = ${parentId} AND title = ${title} ORDER BY id LIMIT 1`));
  return r[0];
}

async function insertPage(p: { parentId?: number | null; title: string; icon?: string; kind?: string; blocks?: Block[]; schema?: unknown[]; props?: Record<string, unknown>; view?: string; sort?: number }) {
  const r = rowsOf(await db.execute(sql`INSERT INTO notes_pages (parent_id, title, icon, kind, blocks, schema, props, view, sort)
    VALUES (${p.parentId ?? null}, ${p.title}, ${p.icon ?? ""}, ${p.kind ?? "page"}, ${json(p.blocks ?? [])}::jsonb, ${json(p.schema ?? [])}::jsonb, ${json(p.props ?? {})}::jsonb, ${p.view ?? "table"}, ${p.sort ?? 0})
    RETURNING *`));
  return r[0];
}

// Make a page exist with this content. A page she has already written in is left alone.
async function upsertChild(parentId: number | null, title: string, icon: string, content: string, sort: number, props?: Record<string, unknown>, oldTitle?: string) {
  let page = await findPage(parentId, title);
  if (!page && oldTitle) {
    page = await findPage(parentId, oldTitle);
    if (page) { await db.execute(sql`UPDATE notes_pages SET title = ${title} WHERE id = ${Number(page.id)}`); page.title = title; }
  }
  if (!page) return insertPage({ parentId, title, icon, blocks: md(content), props: props ?? {}, sort });
  if (untouched(page.blocks as Block[])) {
    await db.execute(sql`UPDATE notes_pages SET blocks = ${json(md(content))}::jsonb, icon = ${page.icon || icon}, updated_at = now() WHERE id = ${Number(page.id)}`);
  }
  if (props) {
    const have = (page.props ?? {}) as Record<string, unknown>;
    const merged = { ...props, ...Object.fromEntries(Object.entries(have).filter(([, v]) => v !== "" && v != null)) };
    await db.execute(sql`UPDATE notes_pages SET props = ${json(merged)}::jsonb WHERE id = ${Number(page.id)}`);
  }
  return page;
}

async function ensureRoot(title: string, def: { icon: string; kind: "page" | "database"; view?: string; schema?: unknown[]; sort: number }) {
  const found = await findPage(null, title);
  if (found) return found;
  return insertPage({ title, icon: def.icon, kind: def.kind, view: def.view, schema: def.schema, sort: def.sort });
}

// ---------------------------------------------------------------- content

const VENTURES: { title: string; icon: string; body: string }[] = [
  { title: "Hammered", icon: "🏗️", body: `
## What it is
A social media business for the construction industry, separate from Social Media Sister. It shows tradespeople as trustworthy tradesmen and women instead of endless before and afters. Black and yellow, at www.thecybersuite.com/hammered.
## Who it is for
All construction trades and firms.
## How the posts work
- Post 1 shows some work, post 2 is about the tradesperson, post 3 is something fun (a fun fact, a funny story or a meme).
- Every post is a 3 slide carousel: hook on slide 1, body on slide 2, a strong cheeky CTA on slide 3. One template only: full bleed photo with a gradient, text box or block.
- All copy has to be building related.
- Reply word is FREEBIES. Anyone who comments it is sent the link to www.thecybersuite.com/hammeredfreebies by the DM Automations tool.
## Offer and prices
- Free sample: a 5 day trial that I tweak and send back, then a special rate.
- £300 a month for 4 posts and stories a week. After the trial they post themselves, or I post for them at a higher rate.
- A full year of social media for construction at £2k (reply word BUILD).
- Black Friday page at /blackfridayhammered used the same offers and prices as the Social Media Sister Black Friday page.
## Sales partners
- Commission only, 20% at sign up (of the first 3 months' fee). They sell at £300 a month and can go down to £250 to win the deal.
- Dashboard at /hammeredsales, proposals at /hammeredproposal and /hammeredproposal18. Each partner has a tracked link (?ref=name).
- They find leads through the Hammered Instagram, their own contacts and site visits, and they can phone people.
## Where it is up to
- My son sends out the links on Instagram.
- The first 3 posts are about who I am: 500+ businesses, and I have worked on a building site. The building site story (lockdown, my private medical clients could not practise, six weeks on site before going back to marketing) is the first Hammered post.
- A daily scheduled task follows 59 tradesmen at 12:30 from the followers of big trade pages.
## Next steps
[] Get the Hammered Instagram into the account switcher in my Chrome
[] Fill the partner dashboard with leads
[] Finish the first 3 who I am posts
` },
  { title: "Suits & Socials", icon: "⚖️", body: `
## What it is
Social media for solicitors only. Criminal law firms first, because of my two years studying criminal law. A family business: me, my daughter and a friend.
## Who it is for
Solicitors, starting with criminal firms in the north of England and then nationwide.
## The basics
- Instagram: @Suitsinsocialmedia. Reply word is BRIEF.
- Logo reads Suits in Social Media (a purple judge's wig forming an S, on black). The client is set up as Suits & Socials on my tools.
- Posts: no launch issue mastheads, no rule lines, no purple dashes or italics. A purple wig icon or legal scales at the bottom.
- CRM at /suitscrm, built from my Social Media Sister CRM, with its own password. Access for me, Isabella and Rachel only.
- DM scripts are chatty and less salesy, and mention my law background and that it is a family business.
## Offer and prices
- £49 Instagram audit, a written PDF, sold through Beacons. It is a Suits page on my existing Beacons account (beacons.ai/thecybersuite).
## Where it is up to
- The nine launch posts and captions are in the Client Bank. I am posting the launch slides by hand from my iPad.
- I want a list of criminal solicitors with their Instagram handles loaded into the CRM so I can follow them.
## Next steps
[] Load the criminal solicitors list into /suitscrm
[] Set up the £49 audit on Beacons
[] Write the first chatty DM scripts
` },
  { title: "Media Madhouse", icon: "🎪", body: `
## What it is
My affordable social media brand under Very Vanessa Media Group, for any business owner. Black with magenta, cyan and yellow accents. Instagram: @the_media_madhouse.
## Who it is for
Any business owner, including ADHD business owners who need social media support.
## Offer and prices
- Free month offer, tied to my Wet Spaghetti Series book "Why ADHDers Are Fantastic Entrepreneurs": 16 posts in the reader's own business brand, one per business, no expiry date, then a preferential rate. Readers claim it through the QR code to the Instagram page.
## Where it is up to
Price for the ongoing service still to decide.
## Next steps
[] Decide the monthly price after the free month
[] Make the free month claim page
` },
  { title: "Digital Dentists", icon: "🦷", body: `
## What it is
A brand under Very Vanessa Media Group.
## Who it is for
Dental practices.
## Next steps
[] Write down what Digital Dentists is, who it is for and what it costs
` },
  { title: "AI consulting", icon: "🧠", body: `
## What it is
A service where I work out how AI can help a business and then build the tools for them.
## Who it is for
Both my existing clients and new sectors.
## How it could work
- Advise and build tools, not just one of them.
- High ticket clients and lots of small clients.
## Next steps
[] Decide the first sector
[] Price a small package and a high ticket package
` },
  { title: "Books and KDP", icon: "📚", body: `
## What it is
All my self published books on Amazon KDP, paperback, hardback and Kindle. The full list with status is in the Books pipeline database.
## Plans
- The ADHD Wet Spaghetti Series, covers in black and hot pink with a photo of me, League Spartan.
- Planners, one for each of four audiences: aesthetic clinic owners, midlife women with ADHD, mums, and social media for small businesses.
- A sales plan for the books. I would rather work from my phone than a laptop.
## Notes
A new 6x9, 111 page paperback with a full wrap cover (my wedding photo, hot pink League Spartan title) was ready on 22 Nov. Check which title that is.
## Next steps
[] Upload books 3 and 4 of the Wet Spaghetti Series now the KDP title limit has passed
[] Write the books sales plan
` },
  { title: "Content calendar 2027", icon: "📆", body: `
## What it is
A dated 2027 content calendar PDF for clinics: 4 posts a week (endearing, educational, safety, nostalgic), each with a hook and caption. White with black Anton and magenta.
## Offer and prices
Thinking £97 for a whole year's guidance. Clients just need to make the posts.
## Next steps
[] Decide the price
[] Build the PDF
[] Make the launch post
` },
  { title: "Freehold Socials", icon: "🍻", body: `
## What it is
A social media agency for pubs, clubs, bars, restaurants and hotels, with real photos instead of the AI images everyone winces at. Earlier names: Smashed Socials, then Freehouse Socials. Black, white and cyan, League Spartan.
## Offer and prices
- Portal at £99 a month (changed from £49 on 23 Nov).
- Sales partner Scott's packages: 3 months £500, 6 months £875, 12 months £1,800. Only 3, 6 or 12 month packages, apart from the £99 portal. A free content day comes only with 6 months or more, for West Yorkshire clients.
## The accounts
- Instagram: freehold_socials. Facebook page: freehold-socials.
- Scheduled through the Cyber Suite scheduler, daily at 7.13pm. Text only posts at 12 noon daily.
- The bio has a link to a free sample. People who take it get a bundle of posts.
## Next steps
[] Finish the Freehold text posts tool
[] Welcome message that invites new followers to send a photo for a free sample
` },
  { title: "AI in Aesthetics", icon: "🤖", body: `
## What it is
An Instagram and Facebook page, @aiinaesthetics, for the aesthetics industry, separate from my other accounts.
## Plan
- Logo is a mix of the monogram and the syringe options, black and white with a hint of silver.
- Cheap downloads and tips, sold through Stan Store.
- One 3 slide story sequence every day, made with Stories That Sell.
## Next steps
[] Link Stories That Sell to the scheduler
[] Decide the first three downloads
` },
  { title: "Social Media Tips and Hacks", icon: "💥", body: `
## What it is
@socialmediatipsandhacks on Instagram and Meta (set up 29 Nov 2026). General social media tips for anyone, not aesthetics, so it needs ASA but not CAP Code.
## Plan
- 3 high value posts and 3 stories every day, with low cost downloads in the stories.
- Free value: Claude prompts, ChatGPT prompts, image prompts, hooks and story questions.
- A busy, interesting account anyone can follow. I want it to be lucrative because Social Media Sister is not getting the traction it used to.
## Next steps
[] Brainstorm the first campaign
[] List the first 10 low cost downloads
` },
  { title: "Hairdressers and barbers", icon: "✂️", body: `
## What it is
Social media businesses for hairdressers and for barbers. Naming stage: Wild Roots Media for hairdressers and Cut Throat Socials for barbers.
## Next steps
[] Pick the final names
[] Set up the Instagram accounts and logos in black and white with a hint of silver
` },
  { title: "Branded Cyber Suite for businesses", icon: "🏢", body: `
## What it is
A branded version of the Cyber Suite for each business (for example Dale's Dairies, The Cyber Suite). I spend a day in the business setting it up and teach a member of staff to use it. Sold as SaaS, Yorkshire businesses first.
## How it is sold
Jill, a corporate recruitment consultant who looks after hundreds of UK SMEs, sells to clients she already has working relationships with.
## Three options
- Done for you social media management.
- I give them the Cyber Suite and teach them.
- Half and half.
I want high prices, at least five grand each.
## Next steps
[] Send Jill the proposal covering the three options
` },
  { title: "Free WhatsApp group", icon: "💬", body: `
## What it is
A free WhatsApp group for aesthetic injectors, run through Social Media Sister: templates, algorithm info, tips, hacks, compliance advice and AI tips. Comment or DM GROUP to get the link. I have 2 free groups with different audiences, and I post my offers in both so I can see which converts.
## Where it fits
- Sign up page at www.thecybersuite.com/joingroup (name, business type, phone, Instagram).
- Code GROUP gives £49 on the AI Photo Studio package for the first 20 uses.
- The £69 club is offered here first.
## Next steps
[] Track which group converts
` },
];

const SOPS: { title: string; icon: string; oldTitle?: string; body: string }[] = [
  { title: "Onboarding a new client", icon: "👋", body: `
Written for me, so I never have to remember it.
## Before I start
[] Contract: standard rate £650 pcm, and the first term is always a minimum of 3 months so I can adapt to algorithm changes
[] New clients are encouraged to pay upfront for a big reduction
[] Existing clients stay on the rate they joined at
## Send the welcome link
1. Send www.thecybersuite.com/welcome/their-code. One personal link per client. It joins Getting to know you, the treatments form and Font Lab into steps, and their page is created as a draft for me to approve.
2. They tick every treatment they offer (the long list, including body sculpting and dental). The ticks go into the system so every tool knows what it can make for them.
3. They pick their title font in Font Lab.
4. They upload up to 20 photos.
## Set them up on my tools
[] Create the client preset in Presets: name (check the trading name, for example Dr V is Fresher Faces), colours, logo, website
[] Put their area in the caption footnote. That is what sets their hashtags.
[] Approve their draft page and set up their Client Bank
[] Every tool and post must draw on their Getting to know you answers, homework, preset, website and footnote
## Connect Instagram and Facebook
1. Send the connect link. Many clients are not tech savvy, so keep it to the fewest steps and put the instructions in the client homework group.
2. Reconnecting is done in Presets, in the client edit panel, not from Health Check.
3. Facebook needs Page access. A personal Facebook account cannot be connected.
4. If a post fails with an invalidated token error, reconnect in Presets.
!! Stories are not in my contracts. They are an extra, so clients can post their own.
## First content
[] Start with the first month bundle (see Monthly content run)
` },
  { title: "Monthly content run", icon: "🗓️", body: `
## Pick who
1. Open Daily Focus (/daily-focus) to see which client needs content most. Every client gets work every week.
## Choose the bundle
- /skill-4weeks: 16 posts and 16 stories. Monday treatment swipable carousel (Magazine Post), Wednesday funny or nostalgic post as a Magazine Flip reel, Friday things that swipable carousel (Stylish), Sunday static Tweet Maker post. No Saturday post.
- /skill4weeksmix: one clinician photo in, 16 Mix shoot images from the AI Portrait Studio, then 16 posts parked under Yet to post.
- /skillmonth: Monday, Wednesday and Friday posts plus stories.
## Where the information comes from
- Treatments: the client question page first, then the clinic website, then I tell it.
- Area comes from the caption footnote on their preset. Anything I supply is saved back to the preset.
- Content uses The Social Media Sister technique (the pillars and hook formulas).
## Check and schedule
[] Pick the approved photos myself in Stylish
[] Send the finished posts to the Client Bank
[] Tick only the posts I want scheduled
[] Type the first post date and the posts go out Monday, Wednesday, Friday and Sunday. Or use a single day button.
[] Check the previews look exactly like the final posted version
[] The 4 Weeks tool battery fills as each part is scheduled and then shows work complete until the date
## Remember
See My caption rules before I touch a caption.
` },
  { title: "My caption rules", icon: "✍️", body: `
## Voice
- Clients: written as the clinician, in the clinic's first person voice.
- Social Media Sister: written as a social media manager for the aesthetics industry, never as a clinician.
- House voice is professional with humour and personality, and caring. If a client has filled in Getting to know you, their own personality sets the tone. More humour.
## Every caption
- Carries a reply word: Comment WORD.
- Ends with a question that relates to the post.
- Ends with exactly 5 hashtags that relate to the clinic's area, plus beauty or mums themes. Never default to Yorkshire. Social Media Sister's own posts use aesthetic marketing or aesthetic nurse hashtags.
## Carousels
- Slides 2 onwards are three friendly but informative sentences.
- The last slide is the CTA: Comment [TREATMENT NAME] for more info on treatment posts. Posts that are not about a treatment get a more unique closing CTA.
## Never
- A website mention, or any talk of Botox, anti-wrinkle or prescriptions.
- Emojis in captions.
- Negative parallelism, AI patter, the words fluff or faff.
- The biscuit gag, Tuesday gags, recurring cuppa or tea references, or Tag a friend who will get it.
- A warm hue on photos. Keep them exactly as they are.
` },
  { title: "Sales replies and DMs", icon: "📨", oldTitle: "Sales replies", body: `
Everything here is a draft in my voice. Edit before it goes anywhere.
## What each reply word does
- GROUP: sends the free injectors WhatsApp group link.
- FREEBIES: Hammered, sends the Hammered freebies page link.
- BUILD: the Hammered full year offer.
- BRIEF: Suits & Socials.
## Price ladder (check which still applies)
- Social Media Sister standard: £650 pcm, minimum 3 months. Content day £1,250, or £1,000 for an annual client.
- Sales partners sell at £500 a month and can go down to £350 to win the deal (12 Nov).
- £69 club: 5 places. £222 club: January 2027, 10 places.
- Development rate for Kirsty Dove's clinics: £222 a month fixed for a year.
- Hammered: £300 a month, down to £250. Freehold portal: £99 a month.
## Draft: someone wants the free sample
Hi, thanks for following. Send me one photo of you, your logo and your clinic name and I will make you a free set of posts so you can see what I do. Then we can chat about whether you want more of it.
## Draft: they ask the price
Honest answer, it depends what you need. Most of my clients have me do the lot, posts, stories and reel hooks, from £650 a month on a 3 month minimum, because one month is too short to see what the algorithm does with you. If that feels like a stretch right now, I have a club where you make the posts yourself from a monthly pack. Shall I send you both?
## Draft: the £69 club invitation
My accountant says I am a bloody idiot, but I have made something everyone can afford, for anyone just starting out or struggling. Comment or message me and I will send you the invitation.
## Draft: a quiet lead
No pressure at all, I just want to check my message did not get buried. Would a quick chat this week help? If now is not the time, tell me and I will leave you in peace.
## Draft: Suits & Socials opener
I studied criminal law for two years before I ended up in marketing, so I love what you do. We are a little family business, me, my daughter and a friend, and we run Instagram for solicitors. Can I send you a few free posts so you can see what that looks like?
` },
  { title: "Tool Kit and club support", icon: "🎟️", body: `
## The £69 club (5 places)
- Members: Amanda Dougan, Janet Grundy, Genine Kirkwood, Shelley Polson and Natasha LHD (20 posts a month as a favour). Kirsty Bramley Dove is the tester account.
- Each month: 12 posts, 12 stories, reel hooks and scripts, 2 black and white and 2 colour AI photos, and me on WhatsApp.
- I keep members within compliance. I do not make posts about Botox or B12.
- Members agree in a short, plain statement not to discuss the price outside the group. There is no penalty clause.
## Each club month
1. Payment: I invoice or send the reusable Monzo Business payment link on the day each member chose, with their full name as the reference. I track payments myself. Nothing starts automatically.
2. Build the month from Club Build. Members are clients on my tools, each with a Client Bank.
3. I build 20 posts. Pressing Client Bank on their client page sends them to the member's own club page.
4. The member chooses their own 12. The other 8 stay in their bank for later months.
5. Their personal link uses their name. The link thumbnail says Your month's content is here.
6. Cross the month off on Club Build so I never repeat a bundle.
7. At the end of the month they mark each post out of 5 with a reason, and I change things for next month.
## The £222 club
- Launching January 2027 for 10 people. It is the content club, not the development rate.
- 16 posts, 16 stories and 16 reels a month.
- First announcement is a Social Media Sister carousel and people claim it by commenting a reply word.
## Development rate for Kirsty Dove's clinics
- £222 a month, fixed for a year. £22 a month goes to Kirsty for each sign up.
- They apply through a form: willing to do 8 reels a month, will take selfies, can commit to a 1 hour conversation a month, and accept I will not tell them how to inject so they do not tell me how to do social.
- I get an email for each application. Pages: /smskirsty and /kirstyproposal.
## The Aesthetic Tool Kit
- 46 tools. £46 lifetime access or £22 a month through November, £33 a month from 1 December. Sold through Stan Store. No free trial. It does not include the Clinic Content Hub.
- The £79 bundle (Tool Kit, 100 Business Lessons and the Clinic Content Hub) is parked.
## The Daily Five
- £7 a month. 5 social media tasks a day, confetti when they are all ticked. Sold through Stan Store with Zapier.
- Still to do: an admin screen to activate members, and the full bank of 365 tasks.
## AI Photo Studio package (/photoshoot)
- £149 for 20 images. Code GROUP gives £49 for the first 20 uses.
- They send 3 no filter photos, an optional photo of the inside of the clinic, the clinic name and their scrub colour.
- The 20 images: 10 in scrubs, 5 lifestyle and 5 seasonal.
` },
  { title: "Sales partners", icon: "🤝", body: `
## The team
- Deanos: Hammered and Freehold.
- Isabella Gregory and Leah Wood: Social Media Sister and Hammered.
- Kelly Harvey and Rachel Dermaluxe have a sales page.
- Scott, landlord of my local pub: Freehold, to pubs, hotels and restaurants.
- Each person gets 50 leads a day on the team CRM (/crmpage), their own portal, one follow up reminder only and a call booked tab.
## Social Media Sister
- 25% commission, taken at sign up, on anything they bring in. They sell at £500 a month and can go down to £350.
- Partners are paid the same day I am.
- Dashboard: /salesdashboard. Proposal: /salesproposal. Sign up link: www.thecybersuite.com/signup?ref=name.
- Sign ups from a link land as Call booked and only become Signed once I confirm.
- 23 Nov offers, running to 30 Nov: 3 months for the price of 1 (£500), 6 months for the price of 3 (£1,500), 12 months for the price of 6 (£3,000), plus the Xmas photoshoot at £49 and the £275 club. Nothing earned on a free sample or the Xmas photoshoot alone, unless they chase it and sell a package.
## Hammered and Freehold
See their pages under Ideas and ventures.
` },
];

const OFFERS: { title: string; status: string; price: string; members: string; body: string }[] = [
  { title: "£69 club", status: "Live", price: "£69 a month", members: "Amanda Dougan, Janet Grundy, Genine Kirkwood, Shelley Polson, Natasha LHD", body: `
## What is included
- 5 places. 12 posts and 12 stories a month, reel hooks and scripts, 2 black and white and 2 colour AI photos.
- Me on the end of WhatsApp, like a big sister in the background.
- Cancel any time. They choose their own 12 of the 20 built posts.
- Details in the SOP Tool Kit and club support.
` },
  { title: "£222 club", status: "Planned", price: "£222 a month", members: "", body: `
## What is included
- Launching January 2027 for 10 people.
- 16 posts, 16 stories and 16 reels a month.
- The earlier £275 club name no longer applies. If they cannot be bothered to post, I post for them at a higher price (£475 was the figure I floated).
` },
  { title: "12 month done for you", status: "Planned", price: "Fee not decided", members: "", body: `
## What is included
- 4 posts a week and 4 stories a week.
- Reel hooks and scripts every month.
- An AI photo shoot every quarter.
- A website if they do not already have one.
- Access to all my guidance downloads (compliance, engagement, sales, getting patients, new followers and more).
` },
  { title: "Standard management", status: "Live", price: "£650 pcm, 3 month minimum", members: "", body: `
## What is included
- Content day: £1,250 for a non annual client, £1,000 for an annual client.
- Existing clients stay on the rate they joined at, some around £200.
- New clients are encouraged to pay upfront for a big reduction.
` },
  { title: "Development rate", status: "Live", price: "£222 a month, fixed for a year", members: "Kirsty Dove's clinics", body: `
## What is included
- Applications through a form. £22 a month to Kirsty for each sign up.
- Pages: /smskirsty and /kirstyproposal.
` },
  { title: "Aesthetic Tool Kit", status: "Live", price: "£46 lifetime or £22 a month (£33 from 1 Dec)", members: "", body: `
## What is included
- 46 tools, sold through Stan Store, no free trial.
- Does not include the Clinic Content Hub.
` },
  { title: "Daily Five", status: "Live", price: "£7 a month", members: "", body: `
## What is included
- 5 social media tasks a day with confetti when they are ticked. Sold through Stan Store and Zapier.
` },
  { title: "AI Photo Studio package", status: "Live", price: "£149, or £49 with code GROUP (first 20 uses)", members: "", body: `
## What is included
- 20 AI images: 10 in scrubs, 5 lifestyle and 5 seasonal.
` },
  { title: "Tea & Tinsel", status: "Live", price: "£550", members: "", body: `
## What is included
- The Q4 bundle for 1 October to 1 January, 4 posts a week of personal, treatment and seasonal content. Pitched as less than one month of socials.
` },
  { title: "2027 content calendar", status: "Planned", price: "£97 (thinking)", members: "", body: `
## What is included
- A dated PDF with 4 posts a week, each with a hook and caption.
` },
  { title: "Hammered", status: "Live", price: "£300 a month or £2k for a year", members: "", body: `
## What is included
- 4 posts and stories a week. See the Hammered page under Ideas and ventures.
` },
  { title: "Freehold portal", status: "Live", price: "£99 a month", members: "", body: `
## What is included
- Content portal for pubs and bars. Scott's packages are 3 months £500, 6 months £875, 12 months £1,800.
` },
  { title: "Suits & Socials Instagram audit", status: "Planned", price: "£49", members: "", body: `
## What is included
- A written PDF audit sold through Beacons.
` },
  { title: "Branded Cyber Suite for businesses", status: "Planned", price: "£5k and up", members: "", body: `
## What is included
- Three options: done for you, I teach them the Cyber Suite, or half and half. Sold through Jill.
` },
];

const CLIENTS: { title: string; place?: string; note?: string; pkg?: string }[] = [
  { title: "The Ryder Clinic", note: "Dr Shilpa leads the clinic. Hiten is the contact." },
  { title: "Castle Clinic", place: "Beeston", note: "Dr Lisa Dinley. Dental procedures, so the content is treated differently." },
  { title: "Dr Kathryn Bell", place: "Chippenham", note: "Dentist and aesthetics clinician. First to test the Facebook Page access request." },
  { title: "Dr Lisa Academy" },
  { title: "Clare Connolly Aesthetics", note: "Not the same person as Claire Kirsty (CK)." },
  { title: "Claire Kirsty Aesthetics", note: "Known as CK." },
  { title: "CT Aesthetics", note: "Claire Tasker." },
  { title: "NO 1 BODY SCULPTING", note: "I call it no1body contouring. Test client for the Instagram connect link." },
  { title: "Dr V (Fresher Faces)" },
  { title: "Pura Aesthetics" },
  { title: "Annorlunda Aesthetics", note: "Elaine Williamson." },
  { title: "Teviot Dental Face", note: "Christiane Wassmuth-Gibbs is the lead dentist and facial aesthetics clinician." },
  { title: "Church Street Clinic", note: "Sonja Newton." },
  { title: "Eva Garcia Aesthetics", place: "Liverpool", note: "Her Facebook is a personal account, so it cannot be connected in the scheduler." },
  { title: "AD Aesthetics", note: "Aimee Duarte, AD Aesthetic Pharmacist Ltd." },
  { title: "AMII (Naturally You Aesthetics)" },
  { title: "Forever Young", note: "Emma's Forever Young. Clare Spalding's Forever Young is not a client." },
  { title: "Harwood", place: "Bolton" },
  { title: "Highcroft Aesthetics" },
  { title: "Julie Pawson Aesthetics LTD", note: "A returning client. First to get the combined welcome link." },
  { title: "Kahlo Skin & Soul", place: "Belfast" },
  { title: "The Nail Corner", place: "Wyke, Bradford", note: "Millie." },
  { title: "Rebecca Webster Hairdressing", place: "Rotherham" },
  { title: "Taunton Aesthetics" },
  { title: "Timeless by Sarah", place: "Worthing and Lancing, West Sussex", note: "Timeless Aesthetics with Sarah." },
  { title: "Tweaked by Helen" },
  { title: "ENHANCED", note: "Kelly. Xmas shoot page /kellyxmas." },
  { title: "Dermaluxe", note: "Added 26 Nov 2026. Gets a private collect portal like Kelly's." },
  { title: "Amanda Dougan", pkg: "Club", note: "£69 club." },
  { title: "Janet Grundy", pkg: "Club", note: "£69 club." },
  { title: "Genine Kirkwood", pkg: "Club", note: "£69 club." },
  { title: "Shelley Polson", pkg: "Club", note: "£69 club. Paid by manual bank transfer." },
  { title: "Natasha LHD", pkg: "Club", note: "£69 club, 20 posts a month as a favour." },
];

const BOOKS: { title: string; status: string; format: string; series: string; note: string }[] = [
  { title: "For the woman who feels she's a bad mum", status: "Live", format: "Paperback", series: "", note: "Live on KDP 31 Oct 2026. 6x9. Hot pink text on black, cup and saucer cover." },
  { title: "You Can Do This, Mum", status: "", format: "Paperback", series: "", note: "A young mum's guide to pregnancy, motherhood and finding your feet. Pale pink cover with little baby bottles. Points readers to the Hello Baby app. Check the KDP status." },
  { title: "Inside Her Head", status: "", format: "Paperback", series: "Clinic owners", note: "The Consumer Psychology of Your Patients, an interactive workbook for aesthetic clinic owners. About 100 pages, paperback and Kindle. Was The Tick List for Clinic Owners Who Are Knackered. New cover to come. Check the KDP status." },
  { title: "Stoic as Fuck", status: "Writing", format: "Paperback", series: "", note: "Using Stoicism to disarm narcissists, sociopaths and every toxic arsehole you have tried to please. Longer book, romantic relationship scenes, no personal stories in the chapters. Opens with Read This Before You Throw It." },
  { title: "The Arsehole Dictionary", status: "Writing", format: "Paperback", series: "", note: "The ridiculous techniques narcissists use to attempt control. An A to Z, companion to Stoic as Fuck." },
  { title: "Why Can't I Sleep? ADHD and the Circadian Rhythm", status: "Idea", format: "Paperback", series: "Wet Spaghetti Series, book 1", note: "For women over 30, about 75 pages." },
  { title: "Loving Someone With Wet Spaghetti Brain", status: "Writing", format: "Paperback", series: "Wet Spaghetti Series, book 2", note: "A guide for partners, written by the one with the bowl of wet spaghetti for a brain. 100+ pages, 16 chapters, heavy swearing, 3 ADHD facts at the end of every chapter." },
  { title: "Why ADHDers Are Fantastic Entrepreneurs", status: "", format: "Paperback", series: "Wet Spaghetti Series, book 3", note: "Encouraging, ends with the free month of Media Madhouse. Upload planned once the KDP title limit passed (15 Nov)." },
  { title: "Late, Loud and Finally Diagnosed", status: "", format: "Paperback", series: "Wet Spaghetti Series, book 4", note: "A funny, honest guide to ADHD for women over 35. Cover is a photo of me in a pink TV. Upload planned once the KDP title limit passed (15 Nov)." },
  { title: "To Do", status: "Draft saved on KDP", format: "Hardback", series: "", note: "365 pages, colour, glossy, pink doodles. Subtitle: stop fcking procrastinating and get on with it. Price still to set." },
  { title: "The Cyber Suite Social Media Diary", status: "Idea", format: "Hardback", series: "", note: "Black and white, undated, 7 social media tasks a day plus a to do list. Also floated: a black and white version with 5 tasks a day for the clinician." },
  { title: "Planners for four audiences", status: "Idea", format: "Hardback", series: "", note: "Aesthetic clinic owners, midlife women with ADHD, mums, and social media for small businesses." },
];

const IDEAS: { title: string; area: string; note: string }[] = [
  { title: "Creator content kit", area: "Clinics", note: "A boxed kit (tripod, light and so on) so clinic clients can film reels. Source from Temu or Alibaba, custom boxes, an instruction booklet." },
  { title: "Websites for clinic clients", area: "Clinics", note: "Linked to their booking system and socials. Planning stage only." },
  { title: "Own design editor on TCS", area: "Cyber Suite", note: "A Canva style editor with stickers, shapes, moving elements and unique post styles." },
  { title: "Text only posts for every client", area: "Cyber Suite", note: "Different colour options per client." },
  { title: "Link Stories That Sell to the scheduler", area: "Cyber Suite", note: "Schedule its Stories through Social Media Sister's scheduler." },
  { title: "Client logins for Notes", area: "Cyber Suite", note: "Give clients their own version of Notes later." },
  { title: "Bundle: Tool Kit, 100 Business Lessons and Clinic Content Hub at £79", area: "Clinics", note: "Parked for now." },
];

// ---------------------------------------------------------------- the seed

export async function runNotesSeedV2(): Promise<void> {
  await db.execute(sql`CREATE TABLE IF NOT EXISTS notes_meta (key TEXT PRIMARY KEY, done_at TIMESTAMPTZ NOT NULL DEFAULT now())`);
  const claimed = rowsOf(await db.execute(sql`INSERT INTO notes_meta (key) VALUES ('seed_v2') ON CONFLICT DO NOTHING RETURNING key`));
  if (!claimed.length) return;
  try {
    const ideas = await ensureRoot("Ideas and ventures", { icon: "💡", kind: "page", sort: 3 });
    for (const [i, v] of VENTURES.entries()) await upsertChild(Number(ideas.id), v.title, v.icon, v.body, i);

    const sops = await ensureRoot("SOPs and scripts", { icon: "📋", kind: "page", sort: 8 });
    for (const [i, s] of SOPS.entries()) await upsertChild(Number(sops.id), s.title, s.icon, s.body, i, undefined, s.oldTitle);

    const offers = await ensureRoot("Offers and pricing", { icon: "💷", kind: "database", view: "table", sort: 7,
      schema: [{ id: "status", name: "Status", type: "select", options: ["Live", "Planned", "Retired"] }, { id: "price", name: "Price", type: "text" }, { id: "members", name: "Who is on it", type: "text" }] });
    for (const [i, o] of OFFERS.entries()) {
      await upsertChild(Number(offers.id), o.title, "", o.body, i, { status: o.status, price: o.price, members: o.members }, o.title === "£222 club" ? "£275 club" : undefined);
    }

    const clients = await ensureRoot("Clients", { icon: "👩‍⚕️", kind: "database", view: "table", sort: 4,
      schema: [{ id: "status", name: "Status", type: "select", options: ["Active", "Onboarding", "Paused", "Left"] }, { id: "package", name: "Package", type: "select", options: ["Done for you", "Club", "Development rate", "Tool kit only"] }, { id: "renewal", name: "Renewal", type: "date" }, { id: "price", name: "Price", type: "text" }, { id: "promised", name: "Promised", type: "text" }] });
    const cschema = (clients.schema ?? []) as { id: string }[];
    if (!cschema.some((c) => c.id === "place")) {
      await db.execute(sql`UPDATE notes_pages SET schema = ${json([...cschema, { id: "place", name: "Place", type: "text" }])}::jsonb WHERE id = ${Number(clients.id)}`);
    }
    const example = await findPage(Number(clients.id), "Example client (delete me)");
    if (example && untouched(example.blocks as Block[]) && example.props?.status === "Active" && example.props?.package === "Done for you") {
      await db.execute(sql`DELETE FROM notes_pages WHERE id = ${Number(example.id)}`);
    }
    for (const [i, c] of CLIENTS.entries()) {
      if (await findPage(Number(clients.id), c.title)) continue;
      await insertPage({ parentId: Number(clients.id), title: c.title, sort: i,
        props: { status: "Active", ...(c.pkg ? { package: c.pkg } : {}), ...(c.place ? { place: c.place } : {}) },
        blocks: md("## Notes\n" + (c.note ?? "") + "\n## What I have promised them\n") });
    }

    const books = await ensureRoot("Books pipeline", { icon: "📚", kind: "database", view: "board", sort: 9,
      schema: [{ id: "status", name: "Status", type: "select", options: ["Idea", "Writing", "Draft saved on KDP", "Live"] }, { id: "format", name: "Format", type: "select", options: ["Paperback", "Hardback", "Kindle"] }, { id: "series", name: "Series", type: "text" }] });
    for (const [i, b] of BOOKS.entries()) {
      if (await findPage(Number(books.id), b.title)) continue;
      await insertPage({ parentId: Number(books.id), title: b.title, icon: "📖", sort: i, props: { status: b.status, format: b.format, series: b.series }, blocks: md("## Notes\n" + b.note) });
    }

    const parking = await ensureRoot("Ideas parking lot", { icon: "🅿️", kind: "database", view: "board", sort: 10,
      schema: [{ id: "status", name: "Status", type: "select", options: ["New", "Parked", "Doing", "Dropped"] }, { id: "score", name: "Score out of 5", type: "number" }, { id: "area", name: "Area", type: "select", options: ["Clinics", "Cyber Suite", "Books", "Other"] }, { id: "next", name: "Next step", type: "text" }] });
    for (const [i, d] of IDEAS.entries()) {
      if (await findPage(Number(parking.id), d.title)) continue;
      await insertPage({ parentId: Number(parking.id), title: d.title, icon: "💭", sort: i, props: { status: "New", area: d.area }, blocks: md("## What it is\n" + d.note) });
    }
  } catch (err) {
    await db.execute(sql`DELETE FROM notes_meta WHERE key = 'seed_v2'`);
    throw err;
  }
}


// ---------------------------------------------------------------- SOPs and scripts, second batch (3 Dec 2026)

const SOPS_V3: { title: string; icon: string; body: string }[] = [
  { title: "Chasing payments", icon: "💷", body: `
## The rule
All monthly payers pay by standing order. I do not spend my time chasing money.
[] Standing order is set up before the first month begins
[] Contract renewals follow my 28 day policy: notice before renewal
## When a payment is late
1. Open /chase on The Cyber Suite and find the client.
2. Press their WhatsApp button. The message opens ready to send.
3. Send the gentle version first.
4. If it is still outstanding, send the firmer version.
### Gentle version
> Hi lovely, quick one from me. I have not spotted this month's payment yet. Could you have a look when you get a minute? If it has gone and I have missed it, tell me and I will check my end.
### Firmer version
> Hi, I am following up on this month's payment, which is now overdue. I work on a standing order basis so that neither of us has to think about it. Can you let me know today when it will be with me, please.
## Remember
Chasing is a tool job, not a feelings job. One message, sent, done.
` },
  { title: "Telling clients about standing orders", icon: "🏦", body: `
For the client group chat and for new clients.
## Group chat message
> Hello everyone. A small admin change from me. From now on all monthly payments are by standing order. It means you never have to remember me and I never have to nudge you, which is better for both of us. If you are already on one, you do not need to do a thing. If you are not, message me and I will help you get it sorted.
## New client wording
> I work on a standing order so that payment is one less thing on your list. Set it up before we start and then we can both forget about it and get on with the fun part.
## If someone resists
> I understand it is a change. The standing order is how I keep my prices where they are and my time on your content rather than on invoices.
` },
  { title: "Free sample for a prospect", icon: "🎁", body: `
## What I need from them
[] One photo of them
[] Their logo
[] Their clinic name
## What I make
- 8 posts from AI Portrait Studio images, designed, with captions and hashtags
- A shareable download page they open from a link
## Steps
1. Run the free sample pack skill with the photo, logo and clinic name.
2. Check every caption against My caption rules.
3. Send the link with the message below.
### Sending message
> Here is your free set. Eight posts, captions and hashtags written, ready to go. Have a scroll and tell me which one is your favourite.
## Follow up
Give them a couple of days to look, then send the follow up.
> Did you get a chance to open your posts? I would love to know which one you liked best. If you want a month of this every month, I can tell you how it works in a quick chat.
` },
  { title: "Discovery call script", icon: "📞", body: `
Conversation, not an interrogation. I write nothing down until after.
## Open
> Thanks for making time. Before I tell you anything about me, tell me about the clinic. What do you do, who do you love treating and what is happening on your socials at the moment?
## Questions I ask
- What have you tried on social media so far, and what happened?
- How many hours a week does it eat from you?
- What does a good month look like in the clinic?
- Is there anything you will not post about or would hate to see on your page?
- Who else is involved in decisions?
## What I explain
- I do the posts, stories and reel hooks. I keep it inside advertising compliance.
- The first term is a minimum of 3 months, because one month is too short to see what the algorithm does with you.
- Pricing: £650 pcm. Paying upfront gets a big reduction.
## Close
> Based on what you have told me, this is what I would do first. Would you like me to put it in a proposal, or shall we start with a free sample so you can see my work?
## Afterwards
[] Note what they said in their Clients page
[] Send the follow up within the day
` },
  { title: "Cold DM to a clinic", icon: "💌", body: `
Short, warm, and one request only.
## Version one
> Hi, I have been enjoying your page. I run social media for aesthetic clinics and I would love to make you a free set of posts so you can see what I do. All I need is a photo, your logo and your clinic name. Fancy it?
## Version two for a quiet page
> Hi, your treatments look lovely and your page deserves more eyes on it. I make a free set of posts for clinics so they can see what a fresh feed feels like. Shall I send you the details?
## If they reply yes
Move to Free sample for a prospect.
## If there is no reply
Send one nudge a few days later and then leave it. See Sales replies and DMs for the quiet lead message.
` },
  { title: "Handling objections", icon: "🛡️", body: `
## It is too expensive
> I hear you. What I do is the whole job, posts, stories and reel hooks, on a 3 month minimum so we can see results. If that is a stretch right now, I have a club where you make the posts yourself from a monthly pack. Would you like details of both?
## I need to think about it
> Of course. What is the main thing you want to think about? If it is price, timing or whether it will work, I would rather answer it now than leave you guessing.
## I already have someone
> That is fine. If they are doing a brilliant job, stay. If you ever want a second opinion on your page, I will give you one for free.
## Can I just do one month
> You can, but I would be doing you a disservice. One month is too short to see what the algorithm does with your content. Three months lets me adapt and lets you see a real result.
## Can you guarantee followers or clients
> No honest person can guarantee that. What I can promise is consistent, compliant content in your own voice, which is what builds trust and bookings over time.
## Will you post about Botox or prescription treatments
> I keep everything inside UK advertising rules, so I do not post about prescription treatments. I make your treatments and your personality the stars instead.
` },
  { title: "Compliance check before anything goes out", icon: "✅", body: `
Every post, every client, every time.
## Before I schedule
[] No mention of Botox, anti-wrinkle or prescription talk
[] No website mention
[] No emojis in captions
[] Reply word present: Comment WORD
[] Caption ends with a question that relates to the post
[] Exactly 5 hashtags for the clinic's area
[] Photos are exactly as they are, no warm hue
[] Written as the clinician for clients, as a social media manager for Social Media Sister
## If I am unsure
Check the CAP Code, ASA guidance and MHRA rules before it goes out. If it still feels doubtful, it does not go.
## Why
Compliance is my specialism. A post that gets a clinic into trouble is worse than no post.
` },
  { title: "Saying no to a client request", icon: "🙅", body: `
When a client asks for something I will not do, usually because of compliance.
## Script
> I love the enthusiasm. I cannot post that one because it would put your clinic at risk with the advertising rules. Here is what I can do instead that gets you the same result safely.
## Steps
1. Say no clearly and kindly in the first sentence.
2. Give one short reason.
3. Offer an alternative straight away.
## Never
Apologise three times. One no, one alternative.
` },
  { title: "Asking for a testimonial", icon: "⭐", body: `
Ask when a client is happy, not when they are busy.
## Message
> I am so glad you are happy with how things are going. Would you do me a favour and write two or three lines about what working together has been like? A quote I can share would mean the world.
## Steps
1. Ask in the moment they say something nice.
2. Ask for two or three lines, never an essay.
3. Check the wording before I share it.
4. Thank them properly.
## Where it goes
Sales pages and proposals on The Cyber Suite.
` },
  { title: "A client wants to leave", icon: "👋", body: `
## First
Stay calm. Check the contract and my 28 day policy.
## Script
> Thank you for telling me. I am sorry to see you go and I want to leave things tidy. Can I ask what made the difference? It helps me improve. And whatever you decide, the door is always open.
## Steps
[] Confirm the notice date in writing
[] Check what is outstanding
[] Hand over their photos and anything they own
[] Remove their access and disconnect their accounts
[] Mark them as Left in Clients
## Afterwards
No sulking. A good goodbye is how they send their friends to me.
` },
  { title: "If I am ever off", icon: "🧭", body: `
So nobody has to guess and I never rely on anyone to remember.
## Where everything lives
- My tools: www.thecybersuite.com
- Clients, offers, ventures and these SOPs: the Notes tab on The Cyber Suite
- Daily Focus (/daily-focus): which client needs content most
- Client Bank: finished posts waiting to be scheduled
- Chase (/chase): payment and form nudges
- Presets: each client's colours, logo, area and connections
## If I am away for a few days
[] Posts already in the Client Bank keep going
[] Anything urgent from a client goes to me on WhatsApp
## Rule
If it is not written down here, it does not exist. Add it.
` },
];

export async function runNotesSeedV3(): Promise<void> {
  await db.execute(sql`CREATE TABLE IF NOT EXISTS notes_meta (key TEXT PRIMARY KEY, done_at TIMESTAMPTZ NOT NULL DEFAULT now())`);
  const claimed = rowsOf(await db.execute(sql`INSERT INTO notes_meta (key) VALUES ('seed_v3_sops') ON CONFLICT DO NOTHING RETURNING key`));
  if (!claimed.length) return;
  try {
    const sops = await ensureRoot("SOPs and scripts", { icon: "📋", kind: "page", sort: 8 });
    for (const [i, s] of SOPS_V3.entries()) await upsertChild(Number(sops.id), s.title, s.icon, s.body, 20 + i);
    await db.execute(sql`UPDATE notes_pages SET blocks = replace(blocks::text, 'The Social Media Sister technique', 'The Vanessa Wormo Technique')::jsonb WHERE blocks::text LIKE '%The Social Media Sister technique%'`);
  } catch (err) {
    await db.execute(sql`DELETE FROM notes_meta WHERE key = 'seed_v3_sops'`);
    throw err;
  }
}
