// Link previews for the sales partner pages. Kept apart from previews.ts because that file is rewritten by scripts/make-link-previews.py.
// Pictures are in artifacts/carousel-generator/public/og/<id>.png (yellow for Hammered, blue for Freehouse Socials, pink for Social Media Sister).
export const SALES_PREVIEWS: { id: string; paths: string[]; title: string; desc: string }[] = [
  { id: "hammeredproposal", paths: ["/hammeredproposal"], title: "Hammered sales partner proposal", desc: "What you earn, how it works and what to say. Sell Hammered to the trade and get paid the same day I do." },
  { id: "hammeredproposal18", paths: ["/hammeredproposal18"], title: "Hammered sales partner: the plain English version", desc: "The short, simple version of the Hammered proposal. What you do, what you earn, and how to start." },
  { id: "hammeredblackfriday", paths: ["/hammeredblackfriday", "/blackfridayhammered"], title: "Hammered Black Friday", desc: "Four ways to get your socials sorted for the trade, at Black Friday prices. Live until the end of Monday 30 November." },
  { id: "hammeredsales", paths: ["/hammeredsales"], title: "Hammered sales dashboard", desc: "Partner login. Log your leads and track your commission." },
  { id: "freehouseproposal", paths: ["/freehouseproposal"], title: "Freehouse Socials sales partner proposal", desc: "What you earn, how it works and what to say. Sell Freehouse Socials to pubs and bars and get paid the same day I do." },
  { id: "freehouseproposal18", paths: ["/freehouseproposal18"], title: "Freehouse Socials sales partner: the plain English version", desc: "The short, simple version of the Freehouse Socials proposal. What you do, what you earn, and how to start." },
  { id: "freehousesales", paths: ["/freehousesales"], title: "Freehouse Socials sales dashboard", desc: "Partner login. Log your leads and track your commission." },
  { id: "salesproposal", paths: ["/salesproposal"], title: "Social Media Sister sales partner proposal", desc: "What you earn, how it works and what to say. Bring in new clinics and earn 25% of every package." },
    { id: "kirstyproposal", paths: ["/kirstyproposal"], title: "For Kirsty: The Aesthetic Shift Community development rate", desc: "£222 a month for your clinics, fixed for a year, and £22 a month for you on every clinic that joins. Social Media Sister, part of the Very Vanessa Media Group." },
    { id: "jillsocialproposal", paths: ["/jillsocialproposal"], title: "For Jill: three ways to work with me", desc: "Done For You, Own It or Half and Half. A branded Cyber Suite for Yorkshire businesses. Social Media Sister, part of the Very Vanessa Media Group." },
    { id: "jillprop", paths: ["/jillprop"], title: "Social Media Strategy for small to medium enterprises, by Vanessa Wormald", desc: "Train Your Team, Done For You or your own Cyber Suite, with a free content day until 20 January. Social Media Sister, part of the Very Vanessa Media Group." },
    { id: "trpcollab", paths: ["/trpcollab"], title: "Proposal for Collaboration: The Cyber Suite and Tailored Recruitment Partners", desc: "Four content days, a podcast, four posts and five stories a week. A goodwill collaboration for Tailored Recruitment Partners, by Vanessa Wormald." },
    { id: "trpmarketingsuite", paths: ["/trpmarketingsuite"], title: "Marketing Suite for Tailored Recruitment Partners", desc: "Job advert to post, testimonials, tips, podcast planner, employer leads and monthly reports. Built by The Cyber Suite." },
    { id: "trpfeed", paths: ["/trpfeed"], title: "Your content feed: Tailored Recruitment Partners", desc: "See a month of your posts laid out like your Instagram feed. Tap any post to read the caption." },
    { id: "trpcontract", paths: ["/trpcontract"], title: "Our agreement: Vanessa and Jill", desc: "A friendly, plain English referral and partnership agreement between Vanessa Wormald and Jill of Tailored Recruitment Partners. Social Media Sister, part of the Very Vanessa Media Group." },
    { id: "trptoolspage", paths: ["/trptoolspage"], title: "Your tools: Tailored Recruitment Partners", desc: "Everything built for TRP on The Cyber Suite, in the order to use it. Content Creation Suite, Marketing Suite, lead magnets and more." },
  {
    id: "trpsuite",
    paths: ["/trpsuite"],
    title: "Tailored Recruitment Partners: Marketing Suite and Content Creation Suite",
    desc: "A full year of ready made posts, a design suite and a calendar that schedules them. Built by The Cyber Suite.",
  },
    { id: "socialsjillclienttab", paths: ["/socialsjillclienttab"], title: "Social Media Strategy for small to medium enterprises, by Vanessa Wormald", desc: "Train Your Team, Growth, Authority or your own Cyber Suite, plus a free content day for Yorkshire businesses. Contact Vanessa to talk it through." },
    { id: "smskirsty", paths: ["/smskirsty"], title: "The Aesthetic Shift Community: the development rate", desc: "£222 a month for a whole year, fixed price. By application only. Social Media Sister, part of the Very Vanessa Media Group." },
  { id: "salesdashboard", paths: ["/salesdashboard"], title: "Social Media Sister sales dashboard", desc: "Partner login. Log your leads and track your commission." },
];
