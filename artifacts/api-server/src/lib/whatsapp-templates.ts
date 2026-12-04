// Every WhatsApp template TCS knows about. {{1}} is always the client's first name.
// {{2}}, where used, is a short detail typed in Chase at send time (an offer, a date, a link).
// Utility templates are for messages about work already in progress. Anything that sells is Marketing.

export type TemplateGroup = "Content" | "Onboarding" | "Money" | "Relationship" | "Sales";
export type TemplateDef = {
  name: string;
  group: TemplateGroup;
  category: "UTILITY" | "MARKETING";
  body: string;
  detailLabel?: string; // asks for {{2}} when sending
  detailExample?: string;
};

export const TEMPLATES: TemplateDef[] = [
  // Content
  { name: "posts_ready", group: "Content", category: "UTILITY", body: "Hi {{1}}, your posts are ready for you to look over and approve. Pop into your portal when you have a minute." },
  { name: "photos_ready", group: "Content", category: "UTILITY", body: "Hi {{1}}, your new photos are ready for you to review in your portal." },
  { name: "stories_ready", group: "Content", category: "UTILITY", body: "Hi {{1}}, your stories are ready and waiting in your portal. Have a look when you can and tell me if anything needs a tweak." },
  { name: "reels_ready", group: "Content", category: "UTILITY", body: "Hi {{1}}, your reels are ready for you to watch in your portal. Give them a once over and let me know what you think." },
  { name: "month_live", group: "Content", category: "UTILITY", body: "Hi {{1}}, your content is scheduled and your month is all lined up. Nothing more needed from you, I will keep an eye on it." },
  { name: "approval_reminder", group: "Content", category: "UTILITY", body: "Hi {{1}}, I am holding your posts until you have had a look. Once you approve them I can get them scheduled." },
  { name: "photos_needed", group: "Content", category: "UTILITY", body: "Hi {{1}}, I am running low on photos of you and your clinic for this month. A few new ones would make a big difference to your posts." },

  // Onboarding
  { name: "welcome_form", group: "Onboarding", category: "UTILITY", body: "Hi {{1}}, welcome aboard. Your welcome form is the first thing I need, it is what makes your posts sound like you. Here it is: {{2}} Thank you.", detailLabel: "Link to the form", detailExample: "thecybersuite.com/welcome" },
  { name: "font_form", group: "Onboarding", category: "UTILITY", body: "Hi {{1}}, one tiny job for you. Pick the font you would like for your posts here: {{2}} Go with your gut, it is hard to get this one wrong.", detailLabel: "Link to the font form", detailExample: "thecybersuite.com/fontlab-form" },
  { name: "treatments_form", group: "Onboarding", category: "UTILITY", body: "Hi {{1}}, I need to know which treatments you offer so I only post about the ones you actually do. Tick them here: {{2}} It takes two minutes.", detailLabel: "Link to the treatments form", detailExample: "thecybersuite.com/treatments-form" },
  { name: "connect_instagram", group: "Onboarding", category: "UTILITY", body: "Hi {{1}}, your Instagram still needs connecting so I can post for you. It takes a minute and you only do it once: {{2}} Thank you.", detailLabel: "Link to connect Instagram", detailExample: "thecybersuite.com/connect" },
  { name: "form_reminder", group: "Onboarding", category: "UTILITY", body: "Hi {{1}}, I am just waiting on your form so I can carry on with your content. It takes two minutes." },

  // Money
  { name: "invoice_sent", group: "Money", category: "UTILITY", body: "Hi {{1}}, your invoice has just landed in your inbox. Shout if anything looks odd and I will sort it." },
  { name: "invoice_reminder", group: "Money", category: "UTILITY", body: "Hi {{1}}, a gentle nudge that your invoice is due. Shout if anything is in the way and we will sort it." },
  { name: "invoice_overdue", group: "Money", category: "UTILITY", body: "Hi {{1}}, your invoice is now overdue. If something has gone astray or you need a hand with it, just reply and we will get it sorted." },
  { name: "payment_received", group: "Money", category: "UTILITY", body: "Hi {{1}}, your payment has arrived. Thank you, that is all done and dusted." },
  { name: "standing_order_set", group: "Money", category: "UTILITY", body: "Hi {{1}}, I can see your standing order has been set up. Thank you, that makes my life much easier." },

  // Relationship
  { name: "call_booked", group: "Relationship", category: "UTILITY", body: "Hi {{1}}, your call with me is booked for {{2}}. Have a think about anything you want to cover and I will bring the rest.", detailLabel: "Day and time", detailExample: "Tuesday at 2pm" },
  { name: "call_reminder", group: "Relationship", category: "UTILITY", body: "Hi {{1}}, a quick reminder that we are speaking {{2}}. Reply if you need to move it.", detailLabel: "Day and time", detailExample: "tomorrow at 2pm" },
  { name: "report_ready", group: "Relationship", category: "UTILITY", body: "Hi {{1}}, your monthly report is ready. It shows what worked, what did not and what we are doing next: {{2}} Have a read when you have a minute.", detailLabel: "Link to the report", detailExample: "thecybersuite.com/report" },
  { name: "milestone", group: "Relationship", category: "UTILITY", body: "Hi {{1}}, I wanted you to be the first to know that your Instagram has hit {{2}}. That is down to you showing up, well done.", detailLabel: "The milestone", detailExample: "1,000 followers" },

  // Sales (Marketing category, only for clients who have opted in)
  { name: "sales_new_offer", group: "Sales", category: "MARKETING", body: "Hi {{1}}, I have something new I think you will like: {{2}}. Reply YES and I will send you the details.", detailLabel: "The offer in a line", detailExample: "a full month of posts and stories for one low price" },
  { name: "sales_last_chance", group: "Sales", category: "MARKETING", body: "Hi {{1}}, last call on {{2}}. It closes soon and I would hate you to miss it. Reply YES and I will pop the details over.", detailLabel: "The offer and the deadline", detailExample: "the December bundle, ends Friday" },
  { name: "sales_winback", group: "Sales", category: "MARKETING", body: "Hi {{1}}, it has been a while and I have been thinking about you. Things have moved on a lot at my end, including {{2}}. Reply YES if you would like a catch up.", detailLabel: "What is new", detailExample: "a whole new set of tools for clinics" },
  { name: "sales_referral", group: "Sales", category: "MARKETING", body: "Hi {{1}}, do you know another clinic owner who is struggling with their socials? Send them my way and I will say thank you with {{2}}. Reply YES and I will tell you how it works.", detailLabel: "Your thank you", detailExample: "a free month of stories" },
  { name: "sales_upgrade", group: "Sales", category: "MARKETING", body: "Hi {{1}}, your posts are doing well and I think you are ready for more. I can add {{2}} to what you already have. Reply YES and I will send the price.", detailLabel: "What you are adding", detailExample: "reels and a weekly story plan" },
  { name: "sales_new_tool", group: "Sales", category: "MARKETING", body: "Hi {{1}}, I have just launched {{2}} and I built it with clinics like yours in mind. Reply YES and I will show you how it works.", detailLabel: "The tool or product", detailExample: "a tool that writes your captions for you" },
];

export function variableCount(body: string): number {
  const m = body.match(/\{\{(\d+)\}\}/g) || [];
  return m.length ? Math.max(...m.map((x) => Number(x.replace(/\D/g, "")))) : 0;
}

export function exampleRow(t: TemplateDef): string[] {
  const n = variableCount(t.body);
  const ex = ["Sarah", t.detailExample || "this week"];
  return ex.slice(0, n);
}
