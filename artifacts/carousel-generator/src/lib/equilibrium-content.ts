// Equilibrium Aesthetics, Worcester: 14 Dec 2026 to 14 Feb 2027. Carousels are 7 slides (hook, five info slides, call to action).
export type EqPost = { id: string; date: string; theme: string; treatment: string; kind: "carousel" | "single"; slides: string[]; caption: string };
export const EQ_POSTS: EqPost[] = [
  {
    "id": "eq01",
    "date": "2026-12-14",
    "theme": "Christmas",
    "treatment": "Dermaplaning",
    "kind": "carousel",
    "slides": [
      "Party season is coming and your make-up wants a smoother canvas",
      "Dermaplaning gently removes fine surface hair and built up dead skin cells. It takes around half an hour and feels pleasantly calm. Skin looks brighter and feels soft straight away.",
      "Foundation tends to sit beautifully afterwards. Powder glides on instead of clinging. Many of my clients book it a few days before a big night out.",
      "I carry out every treatment myself after a proper skin check. We talk through what suits your skin and your diary. You leave knowing exactly how to look after your glow.",
      "Most skin types are suitable and there is no downtime. You can carry on with your day as normal. I will tell you if anything about your skin means we should wait.",
      "Pair it with a Hydro Facial if you would like extra glow. Your skin will feel soft and hydrated. Ask me about the best combination for your event.",
      "Comment DERMAPLANING for more info"
    ],
    "caption": "Christmas party season arrives and suddenly everyone wants skin that behaves under flash photography. Dermaplaning is one of my favourite quick treatments for it. Smooth, bright and ready for velvet, sequins and the office do. Book a few days ahead so your skin is at its best on the night. Which party are you glowing up for? Comment DERMAPLANING for more info #worcesteraesthetics #worcesterbeauty #worcestershirebeauty #worcestermums #worcesterskincare"
  },
  {
    "id": "eq02",
    "date": "2026-12-16",
    "theme": "Christmas",
    "treatment": "Reiki Facial",
    "kind": "carousel",
    "slides": [
      "The calmest hour of your December could be on my treatment couch",
      "A Reiki Facial pairs a lovely facial with gentle energy work. It is slow, quiet and deeply relaxing. Many people drift off, which I take as a compliment.",
      "Reiki is a complementary therapy that sits alongside medical care and works with it. The room is warm and softly lit. All you need to do is lie back and breathe.",
      "Christmas can feel like a to do list with tinsel on. An hour where nobody needs anything from you is a gift worth giving yourself. Skin tends to look softer and more rested afterwards.",
      "The facial is tailored to your skin and your mood on the day. It is unhurried and gentle. We can adjust the pressure and pace to suit you.",
      "Wear something comfortable and arrive a few minutes early. Switch your phone to silent if you can. Take the quiet home with you afterwards.",
      "Comment REIKI for more info"
    ],
    "caption": "December asks a lot of us. Presents, plans, parties and a turkey timetable. My Reiki Facial is the hour that gives something back to you. Gentle, nurturing and wonderfully quiet, with skin that looks rested afterwards. Who in your life needs this more than you do? Comment REIKI for more info #worcesteraesthetics #worcesterbeauty #worcestershirebeauty #worcestermums #worcesterskincare"
  },
  {
    "id": "eq03",
    "date": "2026-12-18",
    "theme": "Christmas",
    "treatment": "Gift vouchers",
    "kind": "carousel",
    "slides": [
      "Still searching for a present for the woman who has everything?",
      "A voucher from Equilibrium Aesthetics lets her choose her own treat. It works for facials, Reiki, head massage and skin treatments. You decide the amount and I take care of the rest.",
      "It is a gift she can enjoy in January when everything goes quiet. Lots of my clients tell me that is when they need it most. It arrives looking lovely too.",
      "Perfect for mums, sisters, best friends and colleagues. Also perfect for you, because nobody is watching if you buy yourself one. I will not tell a soul.",
      "Vouchers can be for a set treatment or a set amount. She chooses her appointment time when she is ready. I will make sure it looks lovely.",
      "Last minute is absolutely fine. Send me a message and I will help you choose. Nobody needs to know it was ordered at the final hour.",
      "Comment VOUCHER for more info"
    ],
    "caption": "Gift buying with a deadline is a special kind of stress. A voucher solves it in a couple of minutes and she gets to choose the treat that suits her best. Reiki, facials, head massage, skin treatments, it is all there. And yes, you are allowed to buy one for yourself. Who is on your list this year? Comment VOUCHER for more info #worcesteraesthetics #worcesterbeauty #worcestershirebeauty #worcestermums #worcesterskincare"
  },
  {
    "id": "eq04",
    "date": "2026-12-21",
    "theme": "Christmas",
    "treatment": "HIFU",
    "kind": "carousel",
    "slides": [
      "HIFU is the treatment my clients tell their friends about",
      "HIFU uses focused ultrasound energy to warm the deeper layers of the skin. That warmth encourages your skin to produce fresh collagen over the following weeks. It involves no needles and no incisions.",
      "I use it on areas like the jawline, cheeks and neck. Most people go straight back to normal life afterwards. Results develop gradually and everyone's skin responds differently.",
      "Every HIFU journey starts with a proper consultation. I check your skin, listen to your goals and tell you honestly whether it suits you. If it does not, I will say so.",
      "Your consultation comes first and the treatment follows in the clinic. You may feel warmth and a tingling sensation as the energy is delivered. Most people tolerate it well.",
      "Your skin keeps building collagen for a few months afterwards. Results vary from person to person. I will always keep your expectations realistic.",
      "Comment HIFU for more info"
    ],
    "caption": "The best skin gifts keep giving long after the wrapping paper has gone. HIFU builds over the following weeks, so a treatment before Christmas could have you looking lovely by the new year. I will always tell you honestly whether it suits you. What is your skin wish for 2027? Comment HIFU for more info #worcesteraesthetics #worcesterbeauty #worcestershirebeauty #worcestermums #worcesterskincare"
  },
  {
    "id": "eq05",
    "date": "2026-12-23",
    "theme": "Christmas",
    "treatment": "Thank you",
    "kind": "single",
    "slides": [
      "Thank you for trusting me with your skin this year"
    ],
    "caption": "As 2026 winds down I want to say a proper thank you. To every client who walked through my door, booked a treatment, sent a lovely message or told a friend about me. It means more than you know. I hope you get time to rest, laugh and eat far too much cheese this week. What was your favourite moment of 2026? #worcesteraesthetics #worcesterbeauty #worcestershirebeauty #worcestermums #worcesterskincare"
  },
  {
    "id": "eq06",
    "date": "2026-12-25",
    "theme": "Christmas",
    "treatment": "Christmas Day",
    "kind": "single",
    "slides": [
      "Merry Christmas from Equilibrium Aesthetics"
    ],
    "caption": "Merry Christmas from Worcester. I hope your day is calm, warm and full of people who make you laugh. Whatever is on the menu, put your feet up at some point. You have earned it. What is the best present you have ever been given? #worcesteraesthetics #worcesterbeauty #worcestershirebeauty #worcestermums #worcesterskincare"
  },
  {
    "id": "eq07",
    "date": "2026-12-28",
    "theme": "New Year",
    "treatment": "Skin resolutions",
    "kind": "carousel",
    "slides": [
      "Skin resolutions you can actually keep",
      "Wear sunscreen every morning. It is one of the most effective habits for your skin and takes ten seconds. Pop it next to your toothbrush so you cannot forget.",
      "Cleanse properly at night, even when the sofa is calling and the pyjamas are on. Your skin does its repair work while you sleep. Give it a clean start.",
      "Book a skin consultation before you buy another random serum. A proper assessment shows what your skin needs. It usually saves money too.",
      "Drink water and eat a few colourful things. Your skin is part of your body and it notices. There is no need to overhaul everything in one go.",
      "Be kind about the results. Skin changes slowly and that is completely normal. Small habits add up over a few months.",
      "Save this for Monday and tell me your skin resolution in the comments"
    ],
    "caption": "Resolutions that need a gym membership and a personality transplant rarely survive January. These three are small and doable. Sunscreen, a proper cleanse and a consultation before the next impulse buy. Start with one and add the others when you feel ready. Which one are you choosing? #worcesteraesthetics #worcesterbeauty #worcestershirebeauty #worcestermums #worcesterskincare"
  },
  {
    "id": "eq08",
    "date": "2027-01-01",
    "theme": "New Year",
    "treatment": "New Year's Day",
    "kind": "single",
    "slides": [
      "Happy New Year, Worcester"
    ],
    "caption": "Happy New Year. Here is to fresh starts, kinder routines and skin that feels good. I am looking forward to seeing you in 2027. Take it gently today, there is no rush. What are you most looking forward to this year? #worcesteraesthetics #worcesterbeauty #worcestershirebeauty #worcestermums #worcesterskincare"
  },
  {
    "id": "eq09",
    "date": "2027-01-04",
    "theme": "New Year",
    "treatment": "Hydro Facial",
    "kind": "carousel",
    "slides": [
      "January skin needs a proper reset",
      "A Hydro Facial cleanses, exfoliates and infuses the skin with hydrating serums in one treatment. It uses a gentle vortex device to do the work. It feels refreshing and there is no downtime.",
      "After weeks of central heating, party food and late nights, skin often looks tired and dull. Hydration brings back a fresh, bouncy look. Make-up applies beautifully afterwards.",
      "I choose the serums to suit your skin on the day. Dry, congested or just plain exhausted, we tailor it to you. You leave with simple aftercare advice for home.",
      "It suits most skin types and is a popular choice before events. Skin feels clean and fresh straight away. A course of treatments can build lovely results.",
      "I often pair it with other treatments depending on your concerns. We talk it through at your consultation. You choose what feels right.",
      "Comment HYDRO for more info"
    ],
    "caption": "Welcome to January, where your skin has survived central heating, mulled everything and about three hours of sleep. A Hydro Facial is the refresh it has been waiting for. Clean, hydrated and glowing, with no recovery time. What is your skin asking for this month? Comment HYDRO for more info #worcesteraesthetics #worcesterbeauty #worcestershirebeauty #worcestermums #worcesterskincare"
  },
  {
    "id": "eq10",
    "date": "2027-01-06",
    "theme": "New Year",
    "treatment": "Reiki Healing",
    "kind": "carousel",
    "slides": [
      "A quiet January starts with a quiet hour",
      "Reiki Healing is a calm session where you stay fully clothed and simply rest. I work with gentle energy to help you relax deeply. Most people describe feeling lighter afterwards.",
      "It is a complementary therapy that sits alongside medical care. There is no pressure to feel anything in particular. Some people notice a shift straight away and others in the days that follow.",
      "The new year can arrive with a lot of expectation. This session gives you space to slow down before you set any goals. Come as you are, tired shoulders and all.",
      "Sessions are unhurried and you stay comfortable throughout. I explain everything before we begin. You can ask questions at any point.",
      "Many of my clients book a regular slot as part of their self care. It becomes a calm anchor in a busy month. Why not make January the start of yours?",
      "Comment REIKI for more info"
    ],
    "caption": "Everyone is talking about new year, new you. I would like to suggest a calmer idea. A quiet hour of Reiki Healing to slow down before you do anything else. No goals, no pressure and no homework. When did you last do absolutely nothing for an hour? Comment REIKI for more info #worcesteraesthetics #worcesterbeauty #worcestershirebeauty #worcestermums #worcesterskincare"
  },
  {
    "id": "eq11",
    "date": "2027-01-08",
    "theme": "New Year",
    "treatment": "Microneedling",
    "kind": "carousel",
    "slides": [
      "Microneedling in plain English",
      "A fine pen device creates tiny, controlled micro-channels in the skin. Your skin responds by starting its natural repair process. Over time that supports smoother, fresher looking skin.",
      "It is often chosen for texture, fine lines and uneven skin tone. A numbing cream keeps you comfortable. Expect a pink glow for a day or two afterwards.",
      "It works best as a course, spaced a few weeks apart. I plan it around your skin and your calendar. Every plan begins with a consultation.",
      "Your skin may look a little flushed straight after, similar to mild sun exposure. I give you clear aftercare advice. Most people are back to their routine quickly.",
      "Sunscreen is essential during your course. Skin in recovery needs protecting. I talk you through exactly what to use.",
      "Comment MICRONEEDLING for more info"
    ],
    "caption": "Microneedling sounds more dramatic than it feels. A fine pen, a numbing cream and a skin that gets on with repairing itself. It is one of my go to treatments for texture and tone, planned as a course to suit you. Which skin concern would you like to talk through? Comment MICRONEEDLING for more info #worcesteraesthetics #worcesterbeauty #worcestershirebeauty #worcestermums #worcesterskincare"
  },
  {
    "id": "eq12",
    "date": "2027-01-11",
    "theme": "New Year",
    "treatment": "Polynucleotides",
    "kind": "carousel",
    "slides": [
      "Polynucleotides: skin hydration with a clever twist",
      "Polynucleotides are purified DNA fragments used in skin treatments. They are placed with tiny injections to support hydration and skin quality. They are often chosen for skin that looks tired or thin.",
      "I assess your skin first and tell you honestly what to expect. Treatments are spaced a couple of weeks apart. Results build gradually and vary from person to person.",
      "Mild swelling or small bumps can appear for a day or two. Most people carry on with their normal plans. I talk you through aftercare before you leave.",
      "It can be combined with other treatments in a plan that suits you. I always explain the options clearly. You will never be pressured to book on the day.",
      "Patience helps with this one. Skin quality improves gradually across a course. I review your progress with you as we go.",
      "Comment POLYNUCLEOTIDES for more info"
    ],
    "caption": "If your skin feels a bit flat after the festive season, polynucleotides could be worth a conversation. They support hydration and skin quality, gradually and with a gentle approach. I will always tell you honestly what to expect. Have you heard of them before? Comment POLYNUCLEOTIDES for more info #worcesteraesthetics #worcesterbeauty #worcestershirebeauty #worcestermums #worcesterskincare"
  },
  {
    "id": "eq13",
    "date": "2027-01-13",
    "theme": "New Year",
    "treatment": "Nurse-led care",
    "kind": "carousel",
    "slides": [
      "What nurse-led actually means for you",
      "I have spent over 40 years in healthcare and that experience shapes every consultation. I look at your skin, your health and your goals together. Safety comes first and always will.",
      "You get honest advice, even when the honest answer is that you do not need a treatment. You will never be rushed or pressured. I would rather you left informed than sold to.",
      "Your consultation is relaxed and friendly. We chat through what bothers you and what you would like to feel good about. Then I suggest a plan at a pace that suits you.",
      "I take a full look at your skin and a careful medical history before any treatment. That keeps you safe and helps me choose well. It also means I can spot things worth mentioning to your GP.",
      "Aftercare matters to me. You will always know how to reach me after your appointment. A treatment is only finished once you feel looked after.",
      "Comment CONSULT to book yours"
    ],
    "caption": "Choosing someone to look after your skin is a big decision. My background is in healthcare and every consultation starts with listening. You get honest advice, a clear plan and time to ask all your questions. What would you most like to ask a nurse about your skin? #worcesteraesthetics #worcesterbeauty #worcestershirebeauty #worcestermums #worcesterskincare"
  },
  {
    "id": "eq14",
    "date": "2027-01-18",
    "theme": "New Year",
    "treatment": "DEP",
    "kind": "carousel",
    "slides": [
      "Meet DEP: a gentle way to help skincare go deeper",
      "DEP stands for Dermo Electroporation. It uses gentle electrical pulses to help active ingredients travel further into the skin. There are no needles involved.",
      "It is a comfortable treatment that many people find very relaxing. Skin often looks fresher and brighter afterwards. It suits most skin types and there is no downtime.",
      "I choose the ingredients to match what your skin needs. Hydration, brightness or a bit of everything. A consultation points us in the right direction.",
      "A session takes around half an hour and feels comfortable. You may notice a slight tingle as the pulses work. Skin often feels refreshed straight afterwards.",
      "It works well as a course or as a boost before an event. We can pair it with other treatments if that suits you. I build the plan around your skin.",
      "Comment DEP for more info"
    ],
    "caption": "Ever wished your expensive serum could work a bit harder? DEP helps active ingredients travel deeper, with no needles and no downtime. I tailor every session to your skin on the day. Which skin goal would you like to chase this winter? Comment DEP for more info #worcesteraesthetics #worcesterbeauty #worcestershirebeauty #worcestermums #worcesterskincare"
  },
  {
    "id": "eq15",
    "date": "2027-01-25",
    "theme": "Treatment",
    "treatment": "Indian Head Massage",
    "kind": "carousel",
    "slides": [
      "The treatment for shoulders you did not realise were up by your ears",
      "Indian Head Massage is a traditional treatment focused on the scalp, neck, shoulders and face. It is done seated and fully clothed. Many people find it deeply relaxing.",
      "It is a lovely choice if you spend your days at a desk or looking down at a phone. Tension has a habit of living in those shoulders. The massage helps you unwind.",
      "Sessions are calm and unhurried. You will leave feeling relaxed and probably a little sleepy. Plan something gentle for the rest of your evening.",
      "Warm, gentle pressure is used across the scalp and shoulders. The pace is slow so your body can ease into it. Hair may feel a little tousled afterwards, which is a good sign.",
      "It is a lovely treat to share with a friend or give as a voucher. Sessions book up so send me a message early. Your shoulders will thank you.",
      "Comment HEADMASSAGE for more info"
    ],
    "caption": "Check your shoulders right now. Are they somewhere near your ears? Indian Head Massage is the unhurried, soothing fix for scalp, neck and shoulder tension. Seated, fully clothed and wonderfully calming. Where do you hold your stress? Comment HEADMASSAGE for more info #worcesteraesthetics #worcesterbeauty #worcestershirebeauty #worcestermums #worcesterskincare"
  },
  {
    "id": "eq16",
    "date": "2027-02-01",
    "theme": "Treatment",
    "treatment": "Chemical peel",
    "kind": "carousel",
    "slides": [
      "Chemical peels: the glow that arrives once the flaking finishes",
      "A chemical peel uses carefully chosen acids to refresh the top layers of skin. It can help with dullness, uneven tone and rough texture. I select the strength to suit you.",
      "Some people have mild flaking for a few days afterwards. That is normal and part of the process. I give you clear aftercare so you know exactly what to do.",
      "Winter is a sensible season for peels because the sun is less strong. Daily sunscreen matters afterwards, whatever the weather. A consultation first makes sure it is right for your skin.",
      "I check your skin and ask about your routine before choosing a peel. Some skin types need a gentler approach. Honest advice comes first.",
      "A course of peels can build results over time. We space them out so skin can recover. Sunscreen is your best friend in between.",
      "Comment PEEL for more info"
    ],
    "caption": "Dull skin in February is extremely common. A chemical peel can help refresh tone and texture, and winter is a sensible time to have one. I choose the strength to suit your skin and talk you through every step. Have you ever tried a peel? Comment PEEL for more info #worcesteraesthetics #worcesterbeauty #worcestershirebeauty #worcestermums #worcesterskincare"
  },
  {
    "id": "eq17",
    "date": "2027-02-03",
    "theme": "Valentine's",
    "treatment": "Valentine's vouchers",
    "kind": "carousel",
    "slides": [
      "Valentine's gift ideas that will outlast a bouquet",
      "A voucher for a Reiki session, a facial or a head massage gives something that lasts. It is thoughtful, personal and easy to wrap. I can prepare one for any amount.",
      "Buy one for your partner, your best friend or your mum. Buy one for yourself too, because self love counts. The recipient chooses when and what.",
      "Ordering is simple. Send me a message and I will sort the details. Get in touch before the 14th so it is ready in good time.",
      "Pick a treatment, a value or leave the choice to the recipient. I will make it look beautiful. Last minute orders are welcome.",
      "A voucher also works as a lovely surprise for a partner who finds it hard to relax. A calm hour does wonders. Valentine's Day looks better when someone has had a rest.",
      "Comment LOVE for more info"
    ],
    "caption": "Flowers last a few days. A treatment voucher lasts as long as she wants it to. Reiki, facials, head massage and more, in any amount you like. Message me before the 14th and I will have it ready for you. Who is getting yours this year? Comment LOVE for more info #worcesteraesthetics #worcesterbeauty #worcestershirebeauty #worcestermums #worcesterskincare"
  },
  {
    "id": "eq18",
    "date": "2027-02-05",
    "theme": "Valentine's",
    "treatment": "Galentine's",
    "kind": "carousel",
    "slides": [
      "Galentine's ideas for the women who hold you together",
      "Book a treatment day with your best friend. Sit side by side for a facial or head massage and put the world on pause. Catching up is easier when you are both relaxed.",
      "Gift each other a voucher and leave the choosing to her. Everyone has a friend who looks after everyone else. This is her turn.",
      "Send this to the friend who answers every crisis text within minutes. She deserves an hour of being looked after. So do you.",
      "Plan a treat day for two. Facials, head massage or Reiki side by side works beautifully. I will help you match treatments and timings.",
      "Galentine's needs no partner at all. It celebrates the friends who show up. A voucher says thank you better than a card.",
      "Comment GALS and I will help you plan it"
    ],
    "caption": "Galentine's might be my favourite excuse to look after the women who look after everyone. A shared treatment day, a voucher or simply an hour with no one needing anything from her. Which of your girls deserves a treat this month? Comment GALS and I will help you plan it #worcesteraesthetics #worcesterbeauty #worcestershirebeauty #worcestermums #worcesterskincare"
  },
  {
    "id": "eq19",
    "date": "2027-02-08",
    "theme": "Valentine's",
    "treatment": "HIFU",
    "kind": "carousel",
    "slides": [
      "Thinking about HIFU? Here is what the timeline looks like",
      "Appointments usually take around an hour including your consultation and prep. You may feel warmth and a little tingling during the treatment. Afterwards you carry on with your day.",
      "Your skin starts producing fresh collagen over the following weeks. Most people see changes build gradually over two to three months. Everyone's skin and timeline differs.",
      "A treatment in February could have you looking fresh by spring. Book a consultation and I will tell you honestly whether HIFU is right for you.",
      "Most people go back to normal activities straight away. Mild redness or tenderness can appear and usually settles quickly. I tell you what to expect before you leave.",
      "Results are gradual, so patience helps. Everyone's skin responds at its own pace. I review how you are getting on at your follow up.",
      "Comment HIFU for more info"
    ],
    "caption": "Love is in the air, and so are questions about HIFU. Here is the honest version. It builds slowly over weeks, it suits some people better than others and a consultation comes first. If you are curious, I would love to chat it through. What is your biggest HIFU question? Comment HIFU for more info #worcesteraesthetics #worcesterbeauty #worcestershirebeauty #worcestermums #worcesterskincare"
  },
  {
    "id": "eq20",
    "date": "2027-02-10",
    "theme": "Valentine's",
    "treatment": "Valentine's glow timeline",
    "kind": "carousel",
    "slides": [
      "Your Valentine's glow plan, starting today",
      "Book a facial or dermaplaning for this week. Smooth, hydrated skin sits beautifully under make-up. Message me soon because diaries fill up quickly.",
      "Keep your routine gentle for the last few days. Skip anything brand new and strong that could irritate your skin. Drink plenty of water and moisturise well.",
      "A calm hour of Reiki beforehand can ease pre-date nerves. Walk in relaxed and walk out glowing. Love always looks better with a settled mind.",
      "Eat well and sleep as much as you can. Skin shows when you have had a rest. A little extra water makes a difference too.",
      "Keep your Valentine's plans realistic and enjoy them. Confidence looks good on everyone. A calm Reiki session beforehand is a lovely extra.",
      "Comment GLOW and I will help you choose"
    ],
    "caption": "Four days to go. If you would like to feel your best on the 14th, this week is the moment to book. A facial, dermaplaning or a quiet hour of Reiki, all chosen around you. Keep your routine simple and give your skin a little extra care. What are your Valentine's plans? Comment GLOW and I will help you choose #worcesteraesthetics #worcesterbeauty #worcestershirebeauty #worcestermums #worcesterskincare"
  },
  {
    "id": "eq21",
    "date": "2027-02-14",
    "theme": "Valentine's",
    "treatment": "Valentine's Day",
    "kind": "single",
    "slides": [
      "Happy Valentine's Day. Love your skin and love your people"
    ],
    "caption": "Happy Valentine's Day to everyone celebrating, and to everyone who is not. Be kind to yourself today. A bit of self care counts as romance in my book. Who is getting the biggest hug from you today? #worcesteraesthetics #worcesterbeauty #worcestershirebeauty #worcestermums #worcesterskincare"
  }
];
