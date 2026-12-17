// NEWIDEAS: the growing bank of hooks for Social Media Sister and VVMG, shown on the Annual page for those two clients only.
// Add a new post to NEWIDEAS and it appears in the section. h = hook on slide 1, sl = the three body slides, q = the closing question, w = reply word, x = closing line.
import type { Post } from "./types";
import type { DatedPost } from "./index";

const CLOSE = "So you are good at socials. Now you just need a strategy. DM me STRAT for my 2027 tips";
const TAGS = "#aestheticmarketing #aestheticsocialmedia #aestheticclinicowner #aestheticnurse #aestheticsbusiness";

const n = (h: string, sl: [string, string, string], q: string, w = "STRAT", x = CLOSE): Post => ({
  h, c: sl.join(" "), sl, q, w, x, newideas: true,
  cap: [h, sl.join(" "), q, x.endsWith(".") ? x : `${x}.`, TAGS].join("\n\n"),
});

export const NEWIDEAS: Post[] = [
  n("Sign 1: You move with the times",
    ["The lotus flower stock image and the 2019 filter have both retired.", "You noticed before anyone had to tell you, and swapped them for something that looks like your clinic.", "Fresh content tells people your clinic is alive and busy."],
    "What is the oldest thing still hanging about on your feed?"),
  n("Sign 2: You work with the algorithm",
    ["A save beats a like, and a share beats a save.", "So you make posts people want to keep and send to their sister.", "The algorithm then shows your clinic to more of the women who need to see it."],
    "When did you last send a post to a friend?"),
  n("Sign 3: You go on camera",
    ["You press record with the wobbly bits, the bad lighting and the cough.", "People book with the person they have watched being human, and video is the quickest way to get them watching.", "Your first one will be the worst one, and that is the reason to make it."],
    "What is the one thing holding you back from pressing record?"),
  n("Sign 4: You post the reel before you feel ready",
    ["Ready never arrives.", "Done gets seen, and a reel out in the world does more for your clinic than a perfect one sitting in your drafts.", "You have made peace with that, and your followers can tell."],
    "How many reels are sitting in your drafts right now?"),
  n("Sign 5: Your first second does the work",
    ["The hook decides whether anyone sees the rest.", "So you spend more time on the opening line than on the whole caption.", "A good hook stops a thumb mid scroll, and a stopped thumb is where every booking starts."],
    "What was the last hook that made you stop scrolling?"),
  n("Sign 6: You answer comments like a real person",
    ["Within the hour, with actual words, and sometimes with a joke.", "Early replies tell the algorithm your post is worth showing to more people.", "They also tell your future clients that someone is home."],
    "How quickly do you reply when someone comments on your post?"),
  n("Sign 7: You show faces",
    ["Yours, your team's and your treatment room on a Wednesday morning.", "Women over 35 book from people they feel they already know.", "Faces build that feeling faster than any price list."],
    "When did your face last appear on your own feed?"),
  n("Sign 8: You read your insights for fun",
    ["You can tell me what your audience saved last month and why.", "Saves and shares show what people want more of, while likes tell you what they politely noticed.", "You adjust before the numbers drop, which keeps your clinic one step ahead."],
    "What was your most saved post last month?"),
  n("Sign 9: You post when you are tired",
    ["Your content runs on a system, so a rubbish week still has a post in it.", "Batching and scheduling mean consistency does not depend on how much sleep you got.", "Consistency is what the algorithm rewards, and your followers notice when you show up."],
    "What does your posting plan look like on your worst week?"),
  n("Sign 10: You stay compliant and still sound like yourself",
    ["Your posts follow the CAP Code and the ASA guidance.", "Compliance sits in the background and your voice sits at the front, so nobody would ever guess.", "That combination protects your clinic and keeps people reading."],
    "Which advertising rule do you find the trickiest?"),
];

/** NEWIDEAS belongs to Social Media Sister and VVMG only. */
export const isNewIdeasClient = (name: string) => /very\s*vanessa|vvmg|social\s*media\s*sis|^sms$/i.test(name);

/** Dated from today (or 1 January of a later year) on Monday, Wednesday, Friday and Sunday. Dates can be moved on the page. */
export function newIdeasPosts(year: number): DatedPost[] {
  const pad = (v: number) => String(v).padStart(2, "0");
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const jan = new Date(year, 0, 1);
  const d = new Date(Math.max(today.getTime(), jan.getTime()));
  const out: DatedPost[] = [];
  NEWIDEAS.forEach((x, i) => {
    while (![1, 3, 5, 0].includes(d.getDay())) d.setDate(d.getDate() + 1);
    out.push({ ...x, id: `newideas-${i}`, month: d.getMonth() + 1, idx: i, date: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` });
    d.setDate(d.getDate() + 1);
  });
  return out;
}
