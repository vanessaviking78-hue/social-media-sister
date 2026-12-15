// MARY 12 days: Taunton Aesthetics' (Mary's) 12 Days of Christmas offers as 7 slide Annual carousels.
// Only shown on the Annual page when the client is Taunton. h = hook on slide 1, sl = the three body slides, q = the question slide, w = reply word, cap = the whole caption.
import type { Post } from "./types";
import type { DatedPost } from "./index";

const d = (day: number, name: string, price: string, s: [string, string, string], q: string, w: string, cap: string): Post =>
  ({ h: `Day ${day} of 12: ${name}, ${price}`, c: s.join(" "), sl: s, q, w, cap, mary: true, pin: `12-${String(15 + day).padStart(2, "0")}` });

export const MARY_12_DAYS: Post[] = [
  d(1, "The SkinPen Glow", "£175 instead of £225",
    ["One full-face SkinPen microneedling treatment, tailored to your skin.", "It works with your skin's own healing process to help it look smoother and fresher.", "Perfect timing for a bit of party season glow."],
    "How many parties does your skin still have to get through?", "GLOW",
    "On the first day of Christmas, my clinic gave to me a face that looks like it slept eight hours. One full-face SkinPen microneedling treatment is £175 instead of £225. Your skin is about to be the best dressed thing at the party. Comment GLOW for more info."),
  d(2, "A Little Peel of Christmas", "£95 instead of £125",
    ["One AlumierMD chemical peel, chosen at your consultation to suit your skin.", "Peels gently exfoliate to leave skin looking brighter and feeling smoother.", "A lovely quick treatment between the shopping and the wrapping."],
    "What would you do with a spare hour before Christmas?", "PEEL",
    "Day two and I am peeling back the festive price. One AlumierMD chemical peel is £95 instead of £125. It is the quickest way I know to look like you have had a restful December while living an absolutely chaotic one. Comment PEEL for more info."),
  d(3, "The Ultimate Skin Reset", "£255 instead of £350",
    ["One SkinPen treatment and one AlumierMD peel, booked as two separate appointments.", "Each one is spaced so your skin has time to recover and do its thing.", "Think of it as a fresh start for your face before the new year."],
    "Which would you book first, the SkinPen or the peel?", "RESET",
    "Think of this one as a new year for your face, delivered early. One SkinPen treatment and one AlumierMD peel, at separate appointments, for £255 instead of £350. Two treatments, two visits and a lot of compliments. Comment RESET for more info."),
  d(4, "The Skin Transformation", "£510 instead of £675",
    ["Three SkinPen treatments as a complete course.", "Skin renews over time, so a course lets each treatment build on the last.", "This is the one for anyone who wants to see a proper change."],
    "What is the one change you would love to see in your skin by spring?", "TRANSFORM",
    "Three SkinPen treatments for £510 instead of £675. Skin takes time to change, and a course gives it the repeat visits it needs. Your future self will be very smug about this one. Comment TRANSFORM for more info."),
  d(5, "The Peel Collection", "£270 instead of £375",
    ["Three AlumierMD peels, with your plan tailored to your skin.", "A course gives your skin the repeat visits it likes best.", "Ideal if one peel never feels quite enough for you."],
    "Are you a one and done person or a course person?", "COLLECTION",
    "Three AlumierMD peels for £270 instead of £375. I am not saying you need a hobby this winter, but a peel course is a lovely one. Comment COLLECTION for more info."),
  d(6, "The Winter Skin Wardrobe", "£269 instead of £334",
    ["The AlumierMD Core Four collection, four products to cover your daily routine.", "It is the base layer of your skin wardrobe and it never goes out of fashion.", "I will happily talk you through how to use each one."],
    "What is the first thing you would put in your skin wardrobe?", "WARDROBE",
    "You have bought the coat, so let us sort the skin. The AlumierMD Core Four collection is £269 instead of £334. It is a full capsule wardrobe for your face, with no dry cleaning. Comment WARDROBE for more info."),
  d(7, "Build Your Own Skincare Routine", "20% off three products",
    ["Choose any three qualifying full-sized AlumierMD products.", "You pick what suits your skin and I am always here for a second opinion.", "The saving comes off all three, so your basket gets a little cheerier."],
    "Which three products would go in your basket?", "ROUTINE",
    "Pick any three qualifying full-sized AlumierMD products and take 20% off. You choose what goes in your basket and I will happily nosy over it with you. Comment ROUTINE for more info."),
  d(8, "The Eye Revival", "15% off a course of three",
    ["A course of three eligible non-prescription polynucleotide treatments for the eye area.", "Suitability, cost and product checks are all covered at your consultation.", "A gentle option for tired eyes when the diary refuses to slow down."],
    "How many hours of sleep did you get last night, honestly?", "EYES",
    "Tired eyes are not a personality, even though December tries to make them one. A course of three eligible non-prescription polynucleotide treatments is 15% off, subject to cost and product checks. Comment EYES for more info."),
  d(9, "The CryoPen Christmas Extra", "50% off the second lesion",
    ["If you have a second suitable benign skin tag, it can be treated alongside the first.", "The second lesion is 50% off.", "Suitability is always checked at your consultation first."],
    "Have you been putting off a little skin tag for years?", "SKINTAG",
    "Got a second suitable benign skin tag that has been bugging you? Have it treated with the first and the second lesion is 50% off. A tiny gift with a surprisingly big impact. Comment SKINTAG for more info."),
  d(10, "Mary's Skin Journey", "£335 instead of £450",
    ["Two SkinPen treatments with me, from start to finish.", "We plan your skin goals together and check in along the way.", "You get my knowledge, my honest advice and a good natter."],
    "What is the one skin goal you would like us to plan together?", "JOURNEY",
    "Two SkinPen treatments with me for £335 instead of £450. I will talk you through every step, laugh at your jokes and send you home glowing. Comment JOURNEY for more info."),
  d(11, "The Skin Hydration Edit", "15% off a two treatment course",
    ["A two-treatment Profhilo course, where clinically appropriate.", "It is designed to hydrate skin from within and leave it looking more supple.", "Cost and product checks apply and we cover everything at your consultation."],
    "Is your skin more thirsty or more tired right now?", "HYDRATE",
    "A two-treatment Profhilo course is 15% off, where clinically appropriate and subject to cost and product checks. It is a long drink of water for skin that has been running on coffee and good intentions. Comment HYDRATE for more info."),
  d(12, "The Grand Finale", "£125 value for £100",
    ["Buy a £100 gift voucher and receive £25 additional value.", "That is £125 to spend on treatments or skincare.", "It is the present that always fits and never needs returning."],
    "Who on your list is impossible to buy for?", "VOUCHER",
    "Buy a £100 gift voucher and I will add £25 of extra value, so £125 for £100. It is the present that never needs wrapping and never ends up in the wrong size. Comment VOUCHER for more info."),
];

/** MARY 12 days belongs to Taunton only. */
export const isMaryClient = (name: string) => /taunton/i.test(name);

/** Day 1 is 16 December, Day 12 is 27 December. Dates can be moved on the page. */
export function maryPosts(year: number): DatedPost[] {
  return MARY_12_DAYS.map((x, i) => ({ ...x, id: `mary-${i}`, month: 12, idx: i, date: `${year}-${x.pin}` }));
}
