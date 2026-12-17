// ONEELA: mock up posts for Oneela Protects (wills, power of attorney, trusts, probate and protection), shown on her Annual tab only.
// Four pillars: relatability, enquiries, education, myths and facts. h = hook on slide 1, sl = the three body slides, q = the closing question, w = reply word, x = closing line.
import type { Post } from "./types";
import type { DatedPost } from "./index";

const o = (h: string, sl: [string, string, string], q: string, w: string, x: string): Post => ({
  h, c: sl.join(" "), sl, q, w, x, oneela: true,
  cap: [h, sl.join(" "), q, x.endsWith(".") ? x : `${x}.`].join("\n\n"),
});

// A static Myth and Fact post: one image with a Myth box and a Fact box.
const mf = (myth: string, fact: string, q: string, w: string, x: string): Post => ({
  h: `MYTH: ${myth}`, c: `${myth} ${fact}`, sl: [fact, fact, fact], q, w, x, oneela: true, nov: true, s: fact, mf: [myth, fact],
  cap: [`Myth: ${myth}`, `Fact: ${fact}`, q, x.endsWith(".") ? x : `${x}.`].join("\n\n"),
});

export const ONEELA: Post[] = [
  // Pillar 1: build relationships and show relatability
  o("One minute you are booking a girls' holiday, the next you are writing a will",
    ["Nobody plans to arrive here, and nearly everyone does at some point.", "It usually starts with a house, a baby or a quiet what if at 3am.", "I sit with people through that bit every week, and they nearly always leave feeling lighter."],
    "What was the moment that made you start thinking about it?", "PLAN", "Comment PLAN and I will send you my gentle first steps"),
  o("A will is one of the last love letters you will ever write",
    ["It says who gets the dog, the jewellery and the box of old photographs.", "It also says who looks after the children, which is the line that makes grown adults reach for a tissue.", "Written now, it takes an afternoon. Written never, it becomes everyone else's problem."],
    "Who is the first person you would name in yours?", "LOVE", "Comment LOVE and let us write yours together"),
  o("Behind every will is someone who loves somebody very much",
    ["People often arrive at my office holding a folder and a little bit of guilt.", "They have put it off because picturing life without them hurts too much.", "I tell them the same thing every time: turning up is the brave part."],
    "What has been holding you back?", "BRAVE", "Comment BRAVE when you are ready for a kind, jargon free chat"),
  // Pillar 2: get people enquiring
  o("What would you do if you had an accident and could not pay your mortgage?",
    ["Statutory sick pay does not stretch far when the bills keep arriving.", "Income protection can pay you a monthly amount while you cannot work.", "A short conversation now shows you what your family would have to lean on."],
    "How many months could you cover from your savings?", "COVERED", "Comment COVERED for more info"),
  o("If you were too poorly to speak for yourself, who would speak for you?",
    ["A lasting power of attorney lets someone you trust make decisions if you cannot.", "Without one, your family may have to apply to a court, which takes time and money at a very hard moment.", "You choose the person, you set the rules and you can do it while life is calm."],
    "Who would you trust with that job?", "LPA", "Comment LPA for more info"),
  o("If the person you share your life with was not here tomorrow, would the home stay yours?",
    ["Married, living together or somewhere in between, the answer depends on how things are set up.", "Living together for years does not give your partner the same rights as marriage.", "One conversation can show you where you stand and what to put in place."],
    "Do you know how your home is owned?", "HOME", "Comment HOME for more info"),
  // Pillar 3: informational and educational
  o("Life cover, critical illness cover and income protection, explained like a takeaway menu",
    ["Life cover pays out if you die, so your family can keep the house and the routine.", "Critical illness cover pays a lump sum if you are diagnosed with a serious illness listed in your policy.", "Income protection pays a monthly amount if illness or injury stops you working."],
    "Which one is missing from your order?", "MENU", "Comment MENU for more info"),
  o("Probate explained gently, for anyone staring at a pile of forms",
    ["Probate is the legal permission to deal with the estate of someone who has died.", "It can be taken one small step at a time, and you do not have to do it alone.", "The first job is a calm list of what they owned and who needs to be told."],
    "Do you know what the first step would be?", "PROBATE", "Comment PROBATE for more info"),
  o("A trust is a safe place for what you are leaving to someone special",
    ["Think of it as a very organised promise, with rules you choose.", "Families use trusts to protect a home, look after children or support someone who needs extra care.", "It can keep things safe until the right person is ready to receive them."],
    "Who would you put in the safe place?", "TRUST", "Comment TRUST for more info"),
  // Pillar 4: myths and facts. Static single image posts (the Myth and Fact template), mf = [myth, fact].
  mf("Talking about wills tempts fate.", "Planning has never made anything happen. It only makes hard days a little softer for the people left behind.", "What superstition have you been hiding behind?", "FACT", "Comment FACT and I will share the next myth with you"),
  mf("We have lived together for years, so my partner is covered.", "Living together does not give your partner the same rights as marriage. A will and the right paperwork can put that right.", "Does your partner know where they stand?", "COVERED", "Comment COVERED and I will explain what to put in place"),
  mf("Power of attorney is only for older people.", "Accidents and illness do not check your age first. A lasting power of attorney works at any age.", "Who would step in for you tomorrow?", "TRUSTED", "Comment TRUSTED and I will tell you how it works"),
  mf("Writing a will costs a fortune.", "Not having one usually costs the family far more, and a will takes less time than most people expect.", "What do you think a will costs?", "COST", "Comment COST and I will give you a straight answer"),
  mf("I have nothing worth leaving.", "Your wishes, your words and who looks after your children are worth more than any bank balance.", "What would you most want your family to have?", "LEGACY", "Comment LEGACY and let us talk about what matters"),
  mf("Probate is only for big estates.", "It depends on what someone owned and how it was held, so it is always worth checking.", "Have you ever had to deal with probate?", "CHECK", "Comment CHECK and I will point you in the right direction"),
];

/** ONEELA belongs to Oneela Protects only. */
export const isOneelaClient = (name: string) => /oneela/i.test(name);

/** Dated from today (or 1 January of a later year) on Monday, Wednesday, Friday and Sunday. Dates can be moved on the page. */
export function oneelaPosts(year: number): DatedPost[] {
  const pad = (v: number) => String(v).padStart(2, "0");
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const jan = new Date(year, 0, 1);
  const d = new Date(Math.max(today.getTime(), jan.getTime()));
  const out: DatedPost[] = [];
  ONEELA.forEach((x, i) => {
    while (![1, 3, 5, 0].includes(d.getDay())) d.setDate(d.getDate() + 1);
    out.push({ ...x, id: `oneela-${i}`, month: d.getMonth() + 1, idx: i, date: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` });
    d.setDate(d.getDate() + 1);
  });
  return out;
}
