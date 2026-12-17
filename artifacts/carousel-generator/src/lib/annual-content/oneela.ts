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

// ---------------------------------------------------------------------------------------------
// THE ONEELA YEAR: each month has its own seasonal posts (two carousels and one Myth and Fact),
// the twelve above are spread across the year, and every hook in her Hooks bank becomes a single image post.
// ---------------------------------------------------------------------------------------------
import { VV_CLIENT_HOOK_SETS } from "../vv-client-hooks";

export type OneelaMonth = { n: number; name: string; theme: string };
export const ONEELA_MONTHS: OneelaMonth[] = [
  { n: 1, name: "January", theme: "A fresh start and a tidy list" },
  { n: 2, name: "February", theme: "Couples, love and who is protected" },
  { n: 3, name: "March", theme: "Mothering Sunday and the spring clear out" },
  { n: 4, name: "April", theme: "The new tax year, Easter and family gatherings" },
  { n: 5, name: "May", theme: "Opening up the conversation" },
  { n: 6, name: "June", theme: "Weddings, Father's Day and the people we lean on" },
  { n: 7, name: "July", theme: "Before the summer holidays" },
  { n: 8, name: "August", theme: "Young adults, school holidays and a slower pace" },
  { n: 9, name: "September", theme: "The new January: the autumn admin reset" },
  { n: 10, name: "October", theme: "Autumn, clocks back and cosy paperwork" },
  { n: 11, name: "November", theme: "Winter planning and looking after parents" },
  { n: 12, name: "December", theme: "Christmas, family time and a plan for the new year" },
];

const MONTH_POSTS: Record<number, Post[]> = {
  1: [
    o("New year, new list. Add one line that matters more than the gym membership",
      ["Most January lists are full of things we will quit by February.", "A will, a lasting power of attorney or a protection check only needs doing once, then reviewing now and then.", "Tick it off in January and the rest of the year feels much lighter."],
      "What is on the top of your list this year?", "FRESH", "Comment FRESH and I will help you tick it off"),
    o("Three questions to ask yourself while the decorations come down",
      ["Does my will still match my life, my home and my family?", "Does anyone I trust have the legal authority to help if I cannot decide for myself?", "Would my income stop the day I stopped working, and who would be doing the sums?"],
      "Which of the three made you pause?", "THREE", "Comment THREE and we can go through them together"),
    mf("A will only needs doing once.", "Life moves on. Marriage, children, a house move or a separation can all mean your will needs a fresh look.", "When did you last read yours?", "REFRESH", "Comment REFRESH and I will tell you what to look for"),
  ],
  2: [
    o("The most romantic thing I can think of is sorting your wills together",
      ["Nothing says I love you like knowing the home will stay yours, whatever happens.", "Couples who sit down together usually find it is far kinder than they feared.", "I will make the tea, you bring the diary."],
      "Would you rather do it side by side or in separate rooms?", "TOGETHER", "Comment TOGETHER and I will tell you how to start"),
    o("Living together for years? The law may not see it the way you do",
      ["Many people believe common law marriage exists in England and Wales. It does not.", "Without the right paperwork, a long term partner can be left with very few rights.", "A will, and sometimes a cohabitation agreement, can put that right."],
      "Does your partner know where they stand?", "PARTNER", "Comment PARTNER for a calm chat about your options"),
    mf("We are basically married, so we are protected.", "Living together does not give a partner the same legal rights as marriage or a civil partnership. A will can help close the gap.", "Have you checked how your home is owned?", "BASICALLY", "Comment BASICALLY and I will explain what that means for you"),
  ],
  3: [
    o("Mum looked after everyone. Who is looking after her plan?",
      ["Mothering Sunday is the perfect moment for the conversation nobody wants to start.", "A lasting power of attorney lets someone she trusts help if she ever cannot manage on her own.", "Putting it in place early keeps decisions with the family and out of a courtroom."],
      "Has anyone asked your mum what she would want?", "MUM", "Comment MUM and I will share a gentle way to bring it up"),
    o("Spring clean your paperwork. Five documents to find this weekend",
      ["Your will, and the name of the person who holds the original.", "Your life insurance and protection policies, plus who is named on them.", "Your lasting power of attorney documents, your pension details and your funeral wishes, all in one folder."],
      "Do you know where yours are right now?", "FOLDER", "Comment FOLDER and I will send you my checklist"),
    mf("Wills are for people with lots of money.", "Anyone with a home, savings, children or a pet they adore has something worth deciding. A will lets you decide it.", "What would you most want to protect?", "PROTECT", "Comment PROTECT and I will explain how it works"),
  ],
  4: [
    o("A new tax year is a good moment to check your cover",
      ["Life cover, critical illness and income protection can all drift out of date.", "A new baby, a bigger mortgage or a change of job often means your cover no longer fits.", "A quick review costs very little and can save a family a great deal."],
      "When did you last look at your policies?", "REVIEW", "Comment REVIEW and I will help you check what you have"),
    o("Easter lunch conversation starters that are kinder than you think",
      ["Ask your parents what they would want if they ever needed extra care.", "Ask who they would trust to make decisions if they could not.", "Ask where the important papers live, then write it down while everyone has a full plate in front of them."],
      "Which question would you find hardest to ask?", "EASTER", "Comment EASTER and I will send a simple guide to the conversation"),
    mf("Talking about this will upset my family.", "Most families feel relieved once the conversation has happened. Silence is usually what causes the worry.", "Who would you like to talk to first?", "TALK", "Comment TALK and I will help you find the words"),
  ],
  5: [
    o("How to start the conversation you have been putting off",
      ["Begin with something small, such as asking where the important papers are kept.", "Share your own wishes first. It makes it easier for everyone else to join in.", "Keep it short. Ten honest minutes beat a perfect plan that never happens."],
      "Who do you need to talk to this month?", "SPEAK", "Comment SPEAK and I will send you a conversation guide"),
    o("Your funeral wishes, written down so nobody has to guess",
      ["Burial or cremation, a quiet service or a big send off, a favourite song or a favourite hymn.", "Writing it down spares your family a lot of guessing at a very tender time.", "It can sit alongside your will, and it can be changed whenever you like."],
      "What is the one song you would want played?", "WISHES", "Comment WISHES and I will explain where to record them"),
    mf("Talking about death brings bad luck.", "Planning has never made anything happen. It only makes a hard day a little softer for the people left behind.", "What would you feel better knowing was sorted?", "LUCK", "Comment LUCK and let us chat about it"),
  ],
  6: [
    o("Just married or about to be? Your old will may no longer count",
      ["In England and Wales, getting married usually cancels an earlier will.", "That can change who inherits and who looks after the children, sometimes without anyone noticing.", "A new will written for your wedding keeps everything exactly as you intend."],
      "Is a will on your wedding to do list?", "WEDDING", "Comment WEDDING and I will tell you what to check"),
    o("Dad says he is fine. A lasting power of attorney says he is organised",
      ["Fathers are famous for saying everything is under control.", "A lasting power of attorney makes sure someone he trusts can step in if he ever needs it.", "Father's Day is a lovely moment to ask the question over a barbecue."],
      "Who would you ask to look after your dad's affairs?", "DAD", "Comment DAD and I will explain how it works"),
    mf("Power of attorney means losing control.", "It means choosing who you trust while you are still able to choose, and you set the rules.", "Who would you pick?", "CONTROL", "Comment CONTROL and I will walk you through it"),
  ],
  7: [
    o("The pre holiday checklist nobody puts on the packing list",
      ["Passport, sun cream and guardians named in your will.", "Travelling with children makes it worth knowing who would care for them if the worst happened.", "A will takes an afternoon and lets you board the plane with a clearer head."],
      "What is on your packing list that matters less than this?", "FLIGHT", "Comment FLIGHT and I will help you tick it off first"),
    o("Going away for the summer? Who would be in charge at home",
      ["Time away can be a good prompt to check that someone you trust holds the legal authority to help.", "A lasting power of attorney covers money and property, and health and welfare, as two separate documents.", "Setting it up before you travel means nobody is scrambling at a difficult moment."],
      "Who has a spare key and a spare plan?", "HOME", "Comment HOME and I will explain the difference"),
    mf("I am too young to need a will.", "Anyone with a home, a partner, children or a pet they adore has things to decide. Age has little to do with it.", "How old were you when you first thought about it?", "YOUNG", "Comment YOUNG and I will show you what a first will involves"),
  ],
  8: [
    o("Your child just turned 18. Did anyone tell you the rules change?",
      ["Once children are adults, parents cannot automatically make decisions for them, even in an emergency.", "Many families put a lasting power of attorney in place so someone can help with money or health decisions.", "It is a quiet bit of paperwork that can matter enormously when a student is away from home."],
      "Have you thought about this for your teenager?", "GROWNUP", "Comment GROWNUP and I will tell you how it works"),
    o("A slower August is a good time to get organised",
      ["The inbox is quieter and the diary has a few gaps.", "Pick one thing from the list: a will, a lasting power of attorney or a protection review.", "A single conversation now can be the best thing you do all summer."],
      "What have you been saving for a quieter week?", "SLOW", "Comment SLOW and I will help you pick the first step"),
    mf("My family will just know what I would want.", "Even close families can disagree when they are grieving. Writing it down lets them focus on each other.", "Would your family answer the same way?", "KNOW", "Comment KNOW and I will help you put it on paper"),
  ],
  9: [
    o("September is the new January. Your admin reset starts here",
      ["New term energy is real, and it works for adults too.", "Pick three things: update your will, check your policies, name your attorneys.", "Done by Halloween means a calmer Christmas."],
      "What would a calmer autumn look like for you?", "RESET", "Comment RESET and I will send you a simple plan"),
    o("Self employed? Your sick pay is you",
      ["There is no employer sick pay waiting if you are too poorly to work.", "Income protection can pay a monthly amount while you recover.", "It is worth looking at while you are well and the bills are still being paid."],
      "How many weeks could you stop working before it hurt?", "BACKUP", "Comment BACKUP and I will explain your options"),
    mf("My employer's death in service covers everything.", "It is a valuable benefit, though it usually ends when you leave the job and may not match what your family needs.", "Do you know exactly what yours pays?", "WORK", "Comment WORK and I will tell you what to check"),
  ],
  10: [
    o("The clocks go back. Use the extra hour for the thing you keep postponing",
      ["One extra hour is enough to gather the details a will needs.", "Write down who you would like to leave things to and who you would trust with your children.", "Bring it along and I will take care of the rest."],
      "What would you do with an extra hour?", "HOUR", "Comment HOUR and I will tell you what to bring"),
    o("Nothing is scarier than a missing will",
      ["Ghosts and ghouls are only here for one night.", "Family arguments over who gets what can last for years.", "A clear will keeps the spooky stories where they belong, on the telly."],
      "What is the scariest bit of paperwork in your house?", "SPOOKY", "Comment SPOOKY and I will help you sort it"),
    mf("Probate is a mountain only experts can climb.", "It can be taken one small step at a time, and you do not have to do it alone.", "Has probate ever worried you?", "STEPS", "Comment STEPS and I will explain the first one"),
  ],
  11: [
    o("Looking after Mum or Dad this winter? A lasting power of attorney can help",
      ["Winter often brings a new level of worry about parents living on their own.", "A lasting power of attorney lets someone they trust sort bills, appointments and care decisions.", "It has to be set up while they can still understand it, so sooner is kinder."],
      "Who is the family organiser in your house?", "PARENTS", "Comment PARENTS and I will explain what is involved"),
    o("Shop around for the sofa. Ask for advice on your will",
      ["Black Friday has bargains on most things.", "A will is one purchase where the right advice matters more than the price tag.", "A conversation about yours costs nothing and can protect a family for decades."],
      "What is the best bargain you have ever found?", "DEAL", "Comment DEAL and I will tell you how I work"),
    mf("I will sort it when I have more money.", "You do not need to be wealthy to have people and things worth protecting.", "What are you waiting for?", "WAIT", "Comment WAIT and I will give you a straight answer"),
  ],
  12: [
    o("The whole family is under one roof. Here is the gentlest way to talk wishes",
      ["Pick a quiet moment, away from the washing up.", "Start with something light, such as where the family papers are kept.", "Remember that sharing your wishes is a gift, and it makes the new year feel lighter."],
      "Who will be at your table this year?", "TABLE", "Comment TABLE and I will send a conversation guide"),
    o("A present that costs nothing and means everything: a plan",
      ["Think of the people who rely on you.", "A will, a lasting power of attorney and a protection check are the quiet kind of gifts.", "They go under no tree and mean everything on the day they are needed."],
      "Who would you give peace of mind to?", "GIFT", "Comment GIFT and I will tell you where to begin"),
    mf("I will get around to it next year.", "Said every December since approximately 2019. A first appointment takes less time than the Christmas shop.", "Is this the year?", "NEXTYEAR", "Comment NEXTYEAR and let us book it in"),
  ],
};

// ---- The hook posts: every hook in Oneela's Hooks bank as a single image post ----
const HOOK_PILLARS = ["relatability", "enquiries", "education", "myths"] as const;
const PILLAR_WORD = ["CHAT", "ASK", "GUIDE", "FACT"] as const;
const PILLAR_QUESTIONS: string[][] = [
  ["Does that sound like your house?", "Who else needs to see this?", "What would you add to that list?", "When did you last think about it?", "Which bit made you smile?"],
  ["What would you do first?", "Who would you turn to?", "Have you thought about this one yet?", "How would your family manage?", "What would make this easier for you?"],
  ["Did that surprise you?", "What would you like me to explain next?", "Which bit would you like more detail on?", "Had you heard this before?", "What question have you been saving?"],
  ["Which myth have you believed?", "What have you heard people say about this?", "Did that change your mind?", "What would you like me to bust next?", "Do you know someone who needs to read this?"],
];
const PILLAR_LINE: string[][] = [
  ["I am Oneela, and I sit with families through this every week.", "If this sounds familiar, you are in very good company.", "Nobody gets a handbook for this part of adulthood.", "A kind word and a clear plan go a long way."],
  ["You do not need all the answers before you speak to me.", "One short conversation can show you where you stand.", "It is worth knowing now, while everything is calm.", "Asking the question is the brave part."],
  ["I like to keep this simple, jargon free and kind.", "Understanding your options should never need a law degree.", "A little knowledge now makes the hard days gentler.", "Save this for later, and share it with someone who needs it."],
  ["Plenty of people believe this, and it is an easy one to get tangled up in.", "The law can look very different from what we expect.", "A quick check now can save a family a lot of worry.", "Myths are comfortable, and facts are kinder."],
];

/** Which pillar each hook belongs to, following the rotation used to order the Hooks bank. */
function pillarOf(i: number, sizes = [48, 36, 33, 33]): number {
  const left = [...sizes]; let k = 0;
  for (;;) for (let p = 0; p < 4; p++) { if (left[p] > 0) { if (k === i) return p; left[p]--; k++; } }
}

const hookPost = (hook: string, i: number): Post => {
  const p = pillarOf(i), word = PILLAR_WORD[p], q = PILLAR_QUESTIONS[p][i % 5], line = PILLAR_LINE[p][i % 4];
  const m = /^Myth: "(.+?)" Fact: (.+)$/.exec(hook);
  if (m) { const x = mf(m[1], m[2], q, word, `Comment ${word} and I will tell you more`); return { ...x, src: hook }; }
  return {
    h: hook, c: hook, q, w: word, x: `Comment ${word} and I will tell you more`, oneela: true, nov: true, src: hook,
    cap: [hook, line, q, `Comment ${word} and I will tell you more.`].join("\n\n"),
  };
};

const ONEELA_HOOK_SET = VV_CLIENT_HOOK_SETS.find((s) => s.key === "oneela")?.hooks ?? [];

type Slot = { post: Post; month: number };
/** The master list, in a fixed order so ids stay put: monthly posts, the original twelve, then the hooks. */
function oneelaMaster(): Slot[] {
  const out: Slot[] = [];
  for (const mo of ONEELA_MONTHS) for (const p of MONTH_POSTS[mo.n] ?? []) out.push({ post: p, month: mo.n });
  ONEELA.forEach((p, i) => out.push({ post: p, month: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 1, 4, 7][i % 15] }));
  ONEELA_HOOK_SET.forEach((h, i) => out.push({ post: hookPost(h, i), month: Math.min(12, Math.floor((i * 12) / ONEELA_HOOK_SET.length) + 1) }));
  return out;
}

/** The whole Oneela year: every month's posts, dated on Monday, Wednesday, Friday and Sunday in that month (from today for the current year). */
export function oneelaYear(year: number): DatedPost[] {
  const pad = (v: number) => String(v).padStart(2, "0");
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const jan = new Date(year, 0, 1);
  const start = new Date(Math.max(today.getTime(), jan.getTime()));
  const master = oneelaMaster().map((s, i) => ({ ...s, i }));
  const out: DatedPost[] = [];
  for (let k = 0; k < 12; k++) {
    const first = new Date(start.getFullYear(), start.getMonth() + k, k === 0 ? start.getDate() : 1);
    const mon = first.getMonth() + 1, yr = first.getFullYear();
    const days = new Date(yr, mon, 0).getDate();
    const prime: string[] = [], rest: string[] = [];
    for (let d = first.getDate(); d <= days; d++) {
      const dt = new Date(yr, mon - 1, d);
      (([1, 3, 5, 0].includes(dt.getDay())) ? prime : rest).push(`${yr}-${pad(mon)}-${pad(d)}`);
    }
    const slots = [...prime, ...rest];
    const mine = master.filter((s) => s.month === mon);
    // carousels and Myth and Fact posts first through the month, hook posts fill in around them
    const written = mine.filter((s) => !s.post.src), hooks = mine.filter((s) => s.post.src);
    const order: typeof mine = [];
    const every = hooks.length ? Math.max(1, Math.floor(hooks.length / Math.max(1, written.length))) : 1;
    let wi = 0;
    hooks.forEach((h, hi) => { order.push(h); if ((hi + 1) % every === 0 && wi < written.length) order.push(written[wi++]); });
    while (wi < written.length) order.push(written[wi++]);
    order.forEach((s, n) => {
      const date = slots[Math.min(n, slots.length - 1)];
      out.push({ ...s.post, id: `oneela-${s.i}`, month: mon, idx: s.i, date });
    });
  }
  return out.sort((a, b) => a.date.localeCompare(b.date));
}

/** The page asks for the Oneela posts by this name. */
export const oneelaPosts = oneelaYear;
