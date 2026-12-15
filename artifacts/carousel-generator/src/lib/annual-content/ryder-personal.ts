// The Ryder Clinic's Personal posts: the same form answers as the master Personal bank, written in Dr Mistry's calm, formal first person voice.
import type { PersonalAnswers } from "./personal";
import type { RyderRow } from "./ryder-kit";
import { r } from "./ryder-kit";

const one = (t: unknown) => String(t ?? "").replace(/\s+/g, " ").trim();
const lines = (t: unknown) => String(t ?? "").split(/\n+/).map((x) => one(x).replace(/^[-*\d.)\s]+/, "")).filter(Boolean);
const bare = (t: string) => one(t).replace(/[.!?\s]+$/, "");
const cap1 = (t: string) => (t ? t[0].toUpperCase() + t.slice(1) : t);
const sentences = (t: string) => one(t).split(/(?<=[.!?])\s+/).filter(Boolean);
const word = (t: string) => (t.replace(/[^A-Za-z ]/g, " ").trim().split(/\s+/)[0] || "HELLO").toUpperCase();
const BARRED = /botox|anti.?wrinkle|toxin|prescription|poison/i;

const mk = (h: string, sl: [string, string, string], q: string, w: string, kind: "t" | "a"): RyderRow => ({ ...r(h, "", q, w, kind), sl });

const FACT_HOOKS = ["Something you may not know about me", "A little about the person behind the clinic", "A more personal note", "Beyond the consulting room", "A small detail about me"];
const FACT_Q = ["What would you like to know about me?", "Is there anything that surprises you?", "What do you value in a clinician?", "What would you like to ask me?", "What matters most to you in the person who looks after you?"];
function fact(f: string, i: number): RyderRow {
  const F = cap1(bare(f));
  const bodies: [string, string, string][] = [
    [`${F}. It is a small part of who I am outside the clinic.`, "I believe patients are best served when they know the person who is caring for them. It makes it easier to speak openly about what you would like.", "Thank you for taking an interest. I would be glad to hear something about you in return."],
    [`${F}. I do not often mention it.`, "A consultation is a conversation between two people, and I value the time to understand you properly. What I share is offered in the same spirit.", "I hope it helps you feel at ease before we meet."],
    [`${F}. It says something about me that my work does not.`, "A clinic should feel human as well as professional. I would like you to know the person you are trusting with your care.", "You are welcome to tell me something about yourself when we meet."],
  ];
  return mk(FACT_HOOKS[i % FACT_HOOKS.length], bodies[i % bodies.length], FACT_Q[i % FACT_Q.length], "HELLO", "a");
}

function story(t: string): RyderRow {
  const S = sentences(t);
  const pad = ["That is where my path began.", "It has shaped how I practise to this day.", "I remain grateful for it."];
  const all = S.length >= 3 ? S : [...S, ...pad].slice(0, Math.max(3, S.length));
  const per = Math.ceil(all.length / 3);
  return mk("How I came to this work", [all.slice(0, per).join(" "), all.slice(per, per * 2).join(" ") || pad[1], all.slice(per * 2).join(" ") || pad[2]], "What first drew you to your own work?", "STORY", "a");
}

function favourite(tr: string, i: number): RyderRow {
  const T = bare(tr), lo = T.toLowerCase();
  const sets: [string, string, string][] = [
    [`${cap1(lo)} is one of the treatments I most value offering.`, "I enjoy the consultation as much as the treatment, because it is where the plan becomes personal. Everything I do is built around you.", "If you wonder whether it is right for you, you are welcome to ask. There is no pressure, only an honest conversation."],
    [`${cap1(lo)} is a treatment I choose to offer with care.`, "Each patient responds differently, which keeps my work thoughtful and your plan individual. I explain what to expect before anything is decided.", "You are welcome to arrange a conversation first. You may proceed at your own pace."],
    [`I take particular satisfaction in ${lo}.`, "It gives us a proper reason to talk through your concerns and your expectations. You leave knowing exactly what was done and why.", "If you would like to hear more, I will gladly explain it in plain language."],
  ];
  return mk(`Why I value offering ${lo}`, sets[i % sets.length], "Which treatment would you like to understand better?", word(T), "t");
}

function favRoundup(list: string[]): RyderRow {
  const five = list.slice(0, 5).map((x) => cap1(bare(x)));
  const half = Math.ceil(five.length / 2);
  return mk("The treatments I most enjoy offering", [
    `${five.slice(0, half).join(", ")}. These are the first of the treatments I enjoy most.`,
    `${five.slice(half).join(", ")}. These are the remainder, and each is offered with equal care.`,
    "I choose what I offer carefully, so that everything is something I believe in and can explain clearly. If one of them interests you, I would be glad to discuss it.",
  ], "Which would you like to hear more about?", "FAVOURITE", "t");
}

function factsRoundup(list: string[]): RyderRow {
  const five = list.slice(0, 5).map((x) => cap1(bare(x)));
  return mk("Five things about me", [
    `${five.slice(0, 2).join(". ")}. These are the first two.`,
    `${five.slice(2, 4).join(". ")}. A little more about me.`,
    `${five[4] ? `${five[4]}. ` : ""}That is the whole list. I would be glad to hear a few things about you.`,
  ], "Which of these did you least expect?", "FIVE", "a");
}

function adore(t: string): RyderRow {
  const S = sentences(t);
  return mk("What patients have said about me", [
    S.slice(0, 3).join(" ") || "Patients have been very kind.",
    "I read every message with care. What matters most to me is how patients felt during the consultation.",
    "If you have not yet met me, you are welcome to arrange a conversation. I would be glad to meet you.",
  ], "What matters most to you when choosing a clinician?", "HELLO", "a");
}

function patient(t: string): RyderRow {
  const S = sentences(t);
  return mk("The patient I most enjoy looking after", [
    `${S.slice(0, 3).join(" ") || bare(t) + "."} If that describes you, this post is for you.`,
    "You do not need to be anyone other than yourself when you visit. Bring your questions and your doubts, as I have heard them before and none of them concerns me.",
    "I would be glad to look after you properly. We can proceed at your pace, with no pressure to decide anything.",
  ], "What would you most like to ask me?", "LETTER", "t");
}

function worries(t: string): RyderRow {
  const S = sentences(t);
  return mk("What I would like to say before your first appointment", [
    `${S.slice(0, 3).join(" ") || bare(t) + "."} These are the worries I hear most often, and they are entirely understandable.`,
    "Most people feel some apprehension before a first visit. You may ask anything, and you may change your mind at any point.",
    "The first conversation is mainly about listening. You may leave with a plan or with nothing at all, and either is perfectly acceptable.",
  ], "Which worry would you like me to address?", "WORRY", "t");
}

/** Same order and same two a month as the master Personal bank. Empty when the form has nothing to write from. */
export function ryderPersonalBank(a: PersonalAnswers | null | undefined): RyderRow[] {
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
