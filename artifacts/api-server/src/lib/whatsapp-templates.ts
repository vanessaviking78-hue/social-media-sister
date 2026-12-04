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
  { name: "stories_ready", group: "Content", category: "UTILITY", body: "Hi {{1}}, your stories are ready in your portal for you to review and approve." },
  { name: "reels_ready", group: "Content", category: "UTILITY", body: "Hi {{1}}, your reels are ready in your portal for you to review and approve." },
  { name: "month_live", group: "Content", category: "UTILITY", body: "Hi {{1}}, your content for this month is now scheduled. No action is needed from you." },
  { name: "approval_reminder", group: "Content", category: "UTILITY", body: "Hi {{1}}, your posts are waiting for your approval in your portal. They will be scheduled once you approve them." },
  { name: "photos_needed", group: "Content", category: "UTILITY", body: "Hi {{1}}, I need some new photos from you to complete this month's posts. Please upload them to your portal." },

  // Onboarding
  { name: "welcome_form", group: "Onboarding", category: "UTILITY", body: "Hi {{1}}, please complete your welcome form so I can set up your content. Here is the link: {{2}} Thank you.", detailLabel: "Link to the form", detailExample: "thecybersuite.com/welcome" },
  { name: "font_form", group: "Onboarding", category: "UTILITY", body: "Hi {{1}}, please choose the font for your posts using this form: {{2}} Thank you.", detailLabel: "Link to the font form", detailExample: "thecybersuite.com/fontlab-form" },
  { name: "treatments_form", group: "Onboarding", category: "UTILITY", body: "Hi {{1}}, please confirm which treatments you offer using this form: {{2}} Thank you.", detailLabel: "Link to the treatments form", detailExample: "thecybersuite.com/treatments-form" },
  { name: "connect_instagram", group: "Onboarding", category: "UTILITY", body: "Hi {{1}}, your Instagram account still needs to be connected so I can post for you. Please connect it here: {{2}} Thank you.", detailLabel: "Link to connect Instagram", detailExample: "thecybersuite.com/connect" },
  { name: "form_reminder", group: "Onboarding", category: "UTILITY", body: "Hi {{1}}, I am just waiting on your form so I can carry on with your content. It takes two minutes." },

  // Money
  { name: "invoice_sent", group: "Money", category: "UTILITY", body: "Hi {{1}}, your invoice has been sent to your email address." },
  { name: "invoice_reminder", group: "Money", category: "UTILITY", body: "Hi {{1}}, a gentle nudge that your invoice is due. Shout if anything is in the way and we will sort it." },
  { name: "invoice_overdue", group: "Money", category: "UTILITY", body: "Hi {{1}}, your invoice is now overdue. Please reply if you need any help with it." },
  { name: "payment_received", group: "Money", category: "UTILITY", body: "Hi {{1}}, your payment has been received. Thank you." },
  { name: "standing_order_set", group: "Money", category: "UTILITY", body: "Hi {{1}}, your standing order has been set up. Thank you." },

  // Relationship
  { name: "call_booked", group: "Relationship", category: "UTILITY", body: "Hi {{1}}, your call with me is booked for {{2}}. Please reply if you need to change it.", detailLabel: "Day and time", detailExample: "Tuesday at 2pm" },
  { name: "call_reminder", group: "Relationship", category: "UTILITY", body: "Hi {{1}}, a reminder that your call with me is {{2}}. Please reply if you need to change it.", detailLabel: "Day and time", detailExample: "tomorrow at 2pm" },
  { name: "report_ready", group: "Relationship", category: "UTILITY", body: "Hi {{1}}, your monthly report is ready. You can read it here: {{2}} Thank you.", detailLabel: "Link to the report", detailExample: "thecybersuite.com/report" },
  { name: "milestone", group: "Relationship", category: "UTILITY", body: "Hi {{1}}, your Instagram account has reached {{2}} this month. The detail is in your monthly report.", detailLabel: "The milestone", detailExample: "1,000 followers" },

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
