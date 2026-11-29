// The Tips and Hacks Hook Bank: slide 1 hooks and story questions for @socialmediatipsandhacks (29 Nov 2026).
// Kept apart from the clinic Hook Bank (hook-bank.ts) so none of these show up in the clinic tools, and nothing here is about clinics or aesthetics.
// To add a hook, add a line to TIPSHACKS_HOOKS. The group says what the hook is for, and kind says whether it is a post hook or a story question.

export type TipsHacksGroup =
  | "Social media manager call-outs"
  | "Algorithm myths"
  | "AI hooks"
  | "ASA rules"
  | "Money"
  | "Unpopular opinions"
  | "Story questions";
export type TipsHacksKind = "hook" | "story question";
export type TipsHacksHook = { code: string; group: TipsHacksGroup; kind: TipsHacksKind; text: string };

export const TIPSHACKS_HOOK_GROUPS: { group: TipsHacksGroup; label: string }[] = [
  { group: "Social media manager call-outs", label: "Call out the bad habits of social media managers and agencies, never a named person" },
  { group: "Algorithm myths", label: "Bust the myths about the algorithm, posting times and hashtags" },
  { group: "AI hooks", label: "Claude and ChatGPT prompts, Prompt Fight and AI captions" },
  { group: "ASA rules", label: "ASA rules for giveaways, gifted products, pricing and offers, in plain English" },
  { group: "Money", label: "Followers versus sales and what actually pays the bills" },
  { group: "Unpopular opinions", label: "Hot takes that get people commenting" },
  { group: "Story questions", label: "Question stickers and polls for stories" },
];

export const TIPSHACKS_HOOKS: TipsHacksHook[] = [
  // Social media manager call-outs
  { code: "TH1", group: "Social media manager call-outs", kind: "hook", text: "I bet your social media manager never told you this." },
  { code: "TH2", group: "Social media manager call-outs", kind: "hook", text: "Your social media manager has known this for months and charged you anyway." },
  { code: "TH3", group: "Social media manager call-outs", kind: "hook", text: "If your social media manager does this, check your invoice." },
  { code: "TH4", group: "Social media manager call-outs", kind: "hook", text: "Ask your social media manager these five questions and watch their face." },
  { code: "TH5", group: "Social media manager call-outs", kind: "hook", text: "You are paying someone £300 a month to post a quote on a pink background." },
  { code: "TH6", group: "Social media manager call-outs", kind: "hook", text: "Your agency's \"strategy\" is a Canva template and a prayer." },
  { code: "TH7", group: "Social media manager call-outs", kind: "hook", text: "I have worked with over 500 businesses. This is what the bad ones always do." },

  // Algorithm myths
  { code: "TH8", group: "Algorithm myths", kind: "hook", text: "Posting at 7pm is a lie told by people who sell scheduling tools." },
  { code: "TH9", group: "Algorithm myths", kind: "hook", text: "Hashtags will not save you. This will." },
  { code: "TH10", group: "Algorithm myths", kind: "hook", text: "Everyone said post every day. My reach went up when I posted less." },
  { code: "TH11", group: "Algorithm myths", kind: "hook", text: "Your reach is dying because of one boring habit." },
  { code: "TH12", group: "Algorithm myths", kind: "hook", text: "Stop asking Instagram to like you and give it what it actually wants." },

  // AI hooks
  { code: "TH13", group: "AI hooks", kind: "hook", text: "ChatGPT writes like a robot because you ask it like one. Steal my prompt." },
  { code: "TH14", group: "AI hooks", kind: "hook", text: "I ran the same prompt through Claude and ChatGPT. One of them embarrassed itself." },
  { code: "TH15", group: "AI hooks", kind: "hook", text: "Your customers can tell your captions are AI. Here is the fix." },
  { code: "TH16", group: "AI hooks", kind: "hook", text: "Three prompts I would never have shared when I charged for this." },
  { code: "TH17", group: "AI hooks", kind: "hook", text: "You are using AI like a search engine. Try this instead." },

  // ASA rules
  { code: "TH18", group: "ASA rules", kind: "hook", text: "You are probably breaking an advertising rule right now and nobody has told you." },
  { code: "TH19", group: "ASA rules", kind: "hook", text: "That giveaway you ran last week? Let's check it." },
  { code: "TH20", group: "ASA rules", kind: "hook", text: "Gifted product and no label? The ASA does read Instagram." },
  { code: "TH21", group: "ASA rules", kind: "hook", text: "\"Was £50, now £30\" can land you in trouble. Do this instead." },

  // Money
  { code: "TH22", group: "Money", kind: "hook", text: "Followers do not pay your bills. This does." },
  { code: "TH23", group: "Money", kind: "hook", text: "10,000 followers and no sales. I know why." },
  { code: "TH24", group: "Money", kind: "hook", text: "Your competitor with 400 followers is outselling you. Here is the reason." },
  { code: "TH25", group: "Money", kind: "hook", text: "The comment you ignore is the sale you lost." },

  // Unpopular opinions
  { code: "TH26", group: "Unpopular opinions", kind: "hook", text: "Hot take: most business Instagram is a diary nobody asked for." },
  { code: "TH27", group: "Unpopular opinions", kind: "hook", text: "Delete these five posts today." },
  { code: "TH28", group: "Unpopular opinions", kind: "hook", text: "Your logo is not your brand and I will prove it." },
  { code: "TH29", group: "Unpopular opinions", kind: "hook", text: "Your bio is costing you customers. Check it in ten seconds." },
  { code: "TH30", group: "Unpopular opinions", kind: "hook", text: "Posting without a plan is just expensive guessing." },

  // Story questions
  { code: "TS1", group: "Story questions", kind: "story question", text: "Has a social media manager ever ghosted you? Be honest." },
  { code: "TS2", group: "Story questions", kind: "story question", text: "Would you rather have 10k followers or 10 buyers?" },
  { code: "TS3", group: "Story questions", kind: "story question", text: "What is the worst advice you have been given about Instagram?" },
  { code: "TS4", group: "Story questions", kind: "story question", text: "Do you actually know what your agency did last month?" },
  { code: "TS5", group: "Story questions", kind: "story question", text: "Have you ever bought followers? No judgement. Genuinely asking." },
];
