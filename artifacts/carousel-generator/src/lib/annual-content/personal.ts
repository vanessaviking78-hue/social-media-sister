// The PERSONAL posts: written from what the clinician has told us on their Getting to know you form, in their own first person voice.
// Two a month as extra choices on top of the standard 16. If their form is not filled in there are no Personal posts at all and the page says so.
import type { Post } from "./types";

export type PersonalAnswers = Record<string, string | undefined>;

const one = (t: unknown) => String(t ?? "").replace(/\s+/g, " ").trim();
const lines = (t: unknown) => String(t ?? "").split(/\n+/).map((x) => one(x).replace(/^[-*\d.)\s]+/, "")).filter(Boolean);
const bare = (t: string) => one(t).replace(/[.!?\s]+$/, "");
const cap1 = (t: string) => (t ? t[0].toUpperCase() + t.slice(1) : t);
const sentences = (t: string) => one(t).split(/(?<=[.!?])\s+/).filter(Boolean);
const word = (t: string) => (t.replace(/[^A-Za-z ]/g, " ").trim().split(/\s+/)[0] || "HELLO").toUpperCase();
const BARRED = /botox|anti.?wrinkle|toxin|prescription|poison/i; // never written about, whatever the form says

const mk = (h: string, sl: [string, string, string], q: string, w: string, x?: string): Post => ({ h, c: sl.join(" "), sl, q, w, x, personal: true });

const FACT_HOOKS = ["A little something you might not know about me", "Pull up a chair, I have a confession", "The thing my patients are always surprised to hear", "A bit of me that never makes it into the treatment room", "Meet the person behind the gloves"];
const FACT_Q = ["What is one thing about you that would surprise me?", "Which part of that would you have guessed?", "What do people never guess about you?", "What would your own five facts be?", "Which one of those made you smile?"];
function fact(f: string, i: number): Post {
  const F = cap1(bare(f));
  const bodies: [string, string, string][] = [
    [`${F}. That is me when I am not in the treatment room. It is the bit of me that walks in with me every morning.`, "I think the best appointments happen when we are both just people having a chat. It is much easier to tell me what you really want that way. I would rather know you than just your skin.", "So now you know a little more about who is looking after you. I am always happy to hear something about you in return. It makes every appointment feel less like an appointment."],
    [`${F}. I know, I rarely mention it. It comes up in about one chat in three.`, "My patients tend to hear it halfway through a consultation, usually while I am laughing at myself. It turns out being relaxed makes the whole thing nicer. Nobody has ever regretted a good laugh in a treatment chair.", "I love it when someone tells me their own version. It is how I find out what matters to them. Those details are what make your plan yours."],
    [`${F}. It is probably the thing I would put on a name badge if I could.`, "Clinics can feel very polished and a bit distant. I would rather you walked in feeling like you already half know me. That is what these little facts are for.", "Come and tell me yours when you visit. I am a very good listener and a terrible secret keeper about my own life. Fair swap."],
    [`${F}. It is part of why I do what I do.`, "The real me is a lot like the one you meet in the clinic. Same laugh, same questions, same love of a proper chat. There is no second version of me waiting in the wings.", "If you ever want a clinician you can be completely honest with, I would love to be that person. Start the conversation whenever you are ready."],
    [`${F}. That is the one that makes people lean in.`, "Every clinician is a person first, and I think that matters when you are choosing someone to look after you. You deserve to feel comfortable with the face in front of you. A bit of personality helps.", "Now it is your turn. Tell me something I would not guess about you. I always remember the answers."],
  ];
  return mk(FACT_HOOKS[i % FACT_HOOKS.length], bodies[i % bodies.length], FACT_Q[i % FACT_Q.length], "HELLO", "Comment HELLO and tell me something about you");
}

function story(t: string): Post {
  const S = sentences(t);
  const pad = ["That is where it began for me.", "I have never looked back.", "It is the best decision I ever made."];
  const all = S.length >= 3 ? S : [...S, ...pad].slice(0, Math.max(3, S.length));
  const per = Math.ceil(all.length / 3);
  const chunks: [string, string, string] = [all.slice(0, per).join(" "), all.slice(per, per * 2).join(" ") || pad[1], all.slice(per * 2).join(" ") || pad[2]];
  return mk("How I really ended up in aesthetics", chunks, "What did you want to be when you were small?", "STORY", "Comment STORY and tell me yours");
}

function favourite(tr: string, i: number): Post {
  const T = bare(tr);
  const lo = T.toLowerCase();
  const sets: [string, string, string][] = [
    [`${cap1(lo)} is one of the things I most love doing. It is the appointment I never mind being booked in for. I get properly excited about it.`, "I love the consultation as much as the treatment itself. Talking through what you want, and what you do not, is where it gets personal. Everything I do is planned around you.", "If you have ever wondered whether it is for you, ask me. There is no pressure and no sales speech. Just an honest chat about what would suit you."],
    [`Ask me what I would choose for myself and ${lo} is high on the list. I get a little thrill when a patient books it. It is a real favourite in my clinic.`, "What I enjoy most is how different it is for every person. No two appointments feel the same. That keeps it interesting for me and personal for you.", "Curious? Come and have a conversation first. We can talk through what to expect and how it would fit your life. You decide at your own pace."],
    [`${cap1(lo)} makes my week. I know that sounds dramatic, but ask anyone who has watched me set up for it. I am a very happy clinician on those days.`, "I like it because it gives us a proper reason to slow down and talk. You leave knowing exactly what we did and why. I like that feeling of everyone being on the same page.", "If you want to hear more, just say the word. I will happily explain it without the jargon. Honest answers, always."],
  ];
  return mk(`Why I love doing ${lo}`, sets[i % sets.length], "What treatment are you most curious about?", word(T));
}

function favRoundup(list: string[]): Post {
  const five = list.slice(0, 5).map((x) => cap1(bare(x)));
  const half = Math.ceil(five.length / 2);
  return mk("My five favourite things to do in clinic", [
    `${five.slice(0, half).join(", ")}. That is my first half of favourites. I could talk about any of them for an hour.`,
    `${five.slice(half).join(", ")}. That is the rest of the list. Every one of them is something I look forward to.`,
    "I choose what I offer very carefully, so everything I do is something I truly enjoy and believe in. If one of them has caught your eye, tell me which one. I would love to chat it through with you.",
  ], "Which one is on your wish list?", "FAVOURITE");
}

function factsRoundup(list: string[]): Post {
  const five = list.slice(0, 5).map((x) => cap1(bare(x)));
  return mk("Five things about me, and one of them might surprise you", [
    `${five.slice(0, 2).join(". ")}. Those are the first two. I promise I am a very normal person.`,
    `${five.slice(2, 4).join(". ")}. A bit more of me for you. It is the small stuff that makes people interesting.`,
    `${five[4] ? `${five[4]}. ` : ""}That is the lot. Now I would love to hear a few things about you.`,
  ], "Which one is the true surprise?", "FIVE", "Comment FIVE and tell me yours");
}

function adore(t: string): Post {
  const S = sentences(t);
  return mk("What my patients say about me, in their own words", [
    `${S.slice(0, 3).join(" ")}${S.length ? "" : "My patients are very kind."}`,
    "Reviews are lovely and I read every one. The conversations in the room matter more to me than anything I post. It is the feeling people leave with that counts.",
    "If you have never met me, that is the best way to find out for yourself. Book a chat and come as you are. I would love to meet you.",
  ], "What matters most to you when you choose a clinician?", "HELLO", "Comment HELLO and I will say hi");
}

function patient(t: string): Post {
  const S = sentences(t);
  return mk("A letter to the woman I most love looking after", [
    `${S.slice(0, 3).join(" ") || bare(t) + "."} If that sounds like you, this one is for you.`,
    "You do not need to be anyone else when you come to see me. Bring the questions, the doubts and the list in your head. I have heard all of it before, and none of it worries me.",
    "I would love to look after you properly. Come for a chat and we will go at your pace. There is nothing to prove and no pressure to do a thing.",
  ], "What would you most like to ask me?", "LETTER", "Comment LETTER and I will message you");
}

function worries(t: string): Post {
  const S = sentences(t);
  return mk("What I wish I could tell you before you walk in", [
    `${S.slice(0, 3).join(" ") || bare(t) + "."} Those are the worries I hear most. They are completely normal.`,
    "Everybody feels a bit nervous before their first appointment, even the confident ones. You are allowed to ask anything and to change your mind. I will never rush you.",
    "The first conversation is all about listening. You can leave with a plan or with nothing at all. Either way is perfectly fine.",
  ], "What is the one worry you would like me to answer?", "WORRY", "Comment WORRY and ask me anything");
}

/** The Personal bank in the order it is used: two a month from January. Empty when the form has nothing to write from. */
export function personalBank(a: PersonalAnswers | null | undefined): Post[] {
  if (!a) return [];
  const facts = lines(a.facts).slice(0, 5);
  const favs = lines(a.favtreatments).filter((x) => !BARRED.test(x)).slice(0, 5);
  const S = one(a.howstarted), A = one(a.adore), P = one(a.patient), Wo = one(a.worries);
  const fa = (i: number) => (facts[i] ? [fact(facts[i], i)] : []);
  const fv = (i: number) => (favs[i] ? [favourite(favs[i], i)] : []);
  return [
    ...(S ? [story(S)] : []), ...fa(0), ...(A ? [adore(A)] : []), ...fv(0), ...fa(1), ...(P ? [patient(P)] : []), ...fv(1), ...fa(2),
    ...(Wo ? [worries(Wo)] : []), ...fv(2), ...fa(3), ...(facts.length >= 3 ? [factsRoundup(facts)] : []), ...fv(3), ...fa(4), ...fv(4), ...(favs.length >= 3 ? [favRoundup(favs)] : []),
  ];
}

export const hasPersonal = (a: PersonalAnswers | null | undefined) => personalBank(a).length > 0;

/** The two Personal posts for a month (1 to 12). */
export const personalForMonth = (a: PersonalAnswers | null | undefined, month: number): Post[] => personalBank(a).slice((month - 1) * 2, (month - 1) * 2 + 2);
