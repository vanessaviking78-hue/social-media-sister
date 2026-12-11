// DEC TO FEB for Rebecca Webster Hairdressing: 38 ready written 5 slide carousels (cover hook, three body slides, closing CTA slide), one for each planned posting day from Fri 11 Dec 2026 to Sun 14 Feb 2027.
// Monday = service post, Wednesday = nostalgic and funny, Friday = "things that", Sunday = emotional and shareable.
// The 5 hashtags are built from the client's area on the page, so nothing here names a place. Nothing here is rewritten by the AI.
import type { DecemberRow } from "./decembernew";

export type DecFebRow = DecemberRow & { date: string; day: string };

export const DECFEB_ROWS: DecFebRow[] = [
 {
  "id": "df1", "date": "2026-12-11", "day": "Fri 11 Dec",
  "hook": "Things that are true in my chair this week: the Christmas party is closing in and the roots have opinions.",
  "s2": "Every December the diary fills with parties, school plays and one enormous family lunch. Your hair is expected to look fabulous at all of them. I have watched this happen every year, so I have a plan.",
  "s3": "Roots show up fastest under party lights and in photos taken at arm's length. A quick colour touch up lifts everything else you are wearing. It takes less time than wrapping a present.",
  "s4": "Book it now and the Christmas rush cannot squeeze you out. A fresh colour makes the whole outfit sit better. You will walk in feeling like you planned it all along.",
  "cta": "Comment ROOTS for more info", "word": "ROOTS",
  "caption": "Things that are true in my chair this week: the Christmas party is closing in and the roots have opinions. Every December the diary fills with parties, school plays and one enormous family lunch, and your hair is expected to look fabulous at all of them.\n\nRoots show up fastest under party lights and in photos taken at arm's length. A quick colour touch up lifts everything else you are wearing, and it takes less time than wrapping a present.\n\nBook it now and the Christmas rush cannot squeeze you out. You will walk into that party feeling like you planned it all along. Which party are your roots getting ready for? Comment ROOTS for more info."
 },
 {
  "id": "df2", "date": "2026-12-13", "day": "Sun 13 Dec",
  "hook": "Your hair has been to every school play, wedding and difficult day with you. It deserves a lovely send off into the new year.",
  "s2": "It has been tied up in a rush, hidden under a hat and rained on at the school gate. It has put up with a lot this year. It never once complained.",
  "s3": "You spend months looking after everybody else and your hair gets whatever is left over. I see it in my chair every week. Sitting down for an hour is allowed.",
  "s4": "Come and let me wash it, warm it and make it shine again. You can switch your phone to silent while I do. The year deserves a proper full stop.",
  "cta": "Comment SENDOFF and tell me what your hair has survived this year", "word": "SENDOFF",
  "caption": "Your hair has been to every school play, wedding and difficult day with you this year. It has been tied up in a rush, hidden under a hat and rained on at the school gate, and it never once complained.\n\nYou spend months looking after everybody else and your hair gets whatever is left over. I see it in my chair every week, and I would love to see you sit down for an hour.\n\nCome and let me wash it, warm it and make it shine again. Put your phone on silent and let the year have a proper full stop. What has your hair survived this year? Comment SENDOFF and tell me."
 },
 {
  "id": "df3", "date": "2026-12-14", "day": "Mon 14 Dec",
  "hook": "Christmas party hair: book the blow dry now, because half the town books the same Friday.",
  "s2": "A good blow dry turns a decent outfit into a proper entrance. It gives you bounce, shine and the confidence to talk to the people you usually avoid. I can have you party ready in under an hour.",
  "s3": "The Friday before Christmas fills up faster than the supermarket car park. Early slots go to the people who ask first. Sending me a message today puts you at the front of the queue.",
  "s4": "Tell me what you are wearing and I will style the hair to match. Sleek, curly or something with a bit of drama, you choose. You will not need to touch it all night.",
  "cta": "Comment BLOWDRY for more info", "word": "BLOWDRY",
  "caption": "Christmas party hair starts with a good blow dry, and half the town books the same Friday. A blow dry turns a decent outfit into a proper entrance. It gives you bounce, shine and the confidence to chat to the people you usually avoid.\n\nThe Friday before Christmas fills up faster than the supermarket car park, and early slots go to the people who ask first. Tell me what you are wearing and I will style your hair to match, whether that is sleek, curly or a little bit dramatic.\n\nYou will not need to touch it all night, which leaves both hands free for the buffet. What are you wearing to your party this year? Comment BLOWDRY for more info."
 },
 {
  "id": "df4", "date": "2026-12-16", "day": "Wed 16 Dec",
  "hook": "If you ever sat on the stairs with the curly phone cord to ask your mate what she was wearing to the school disco, this one's for you.",
  "s2": "The cord stretched all the way into the hallway for privacy. Your mum kept walking past to see who you were talking to. Somebody always picked up the other phone downstairs.",
  "s3": "The whole conversation was about outfits and, naturally, hair. Would you crimp it, curl it or hope for the best? Everybody asked the same question and nobody had a straight answer.",
  "s4": "These days you can ask me instead, and I promise to pick up on the first ring. I will help you choose a look you love. The cord stays optional.",
  "cta": "Comment CORD if you remember it", "word": "CORD",
  "caption": "If you ever sat on the stairs with the curly phone cord to ask your mate what she was wearing to the school disco, this one is for you. The cord stretched all the way into the hallway for privacy, your mum kept walking past, and someone always picked up the other phone downstairs.\n\nThe whole conversation was about outfits and hair. Would you crimp it, curl it or hope for the best? Everyone asked the same question and nobody had a straight answer.\n\nThese days you can ask me instead, and I promise to pick up on the first ring. Who was the friend you phoned for hair advice? Comment CORD if you remember it."
 },
 {
  "id": "df5", "date": "2026-12-18", "day": "Fri 18 Dec",
  "hook": "Things my clients say with a towel on their head: \"Don't tell anyone I do this at home.\"",
  "s2": "I have heard about the kitchen scissors, the box dye at midnight and the fringe trimmed in the car mirror. Every confession is safe with me. Hairdressers are better than any vault.",
  "s3": "Home tricks happen to the best of us, usually the night before something important. I have fixed every one of them and I never judge. The towel stays on until the gasp.",
  "s4": "Come and tell me everything while I make it right. Your secret stays in the chair. The hair looks amazing by the time we are done.",
  "cta": "Comment SECRET and confess your best home hair moment", "word": "SECRET",
  "caption": "Things my clients say with a towel on their head: \"Don't tell anyone I do this at home.\" I have heard about the kitchen scissors, the box dye at midnight and the fringe trimmed in the car mirror, and every confession is safe with me.\n\nHome tricks happen to the best of us, usually the night before something important. I have fixed every one of them and I have never once judged. The towel stays on until the gasp.\n\nCome and tell me everything while I make it right, and your secret stays in the chair. What is the funniest thing you have ever done to your own hair? Comment SECRET and confess."
 },
 {
  "id": "df6", "date": "2026-12-20", "day": "Sun 20 Dec",
  "hook": "Whatever this year handed you, you showed up for everyone. Come and sit down for an hour and I will do the rest.",
  "s2": "You have organised, cooked, wrapped and remembered every birthday on the calendar. You made it look easy and nobody saw what it cost. I saw it, because you tell me in my chair.",
  "s3": "An hour in my salon belongs only to you. Nobody asks you where the scissors are or what is for dinner. Your only job is to relax and pick a magazine.",
  "s4": "I will wash, cut and style while you breathe out. You leave feeling lighter and looking brilliant. Christmas is allowed to start after that.",
  "cta": "Comment SITDOWN for more info", "word": "SITDOWN",
  "caption": "Whatever this year handed you, you showed up for everyone. You organised, cooked, wrapped and remembered every birthday on the calendar. You made it look easy and nobody saw what it cost.\n\nAn hour in my salon belongs only to you. Nobody asks where the scissors are or what is for dinner, and your only job is to relax and pick a magazine.\n\nI will wash, cut and style while you breathe out, and you leave feeling lighter and looking brilliant. When did you last sit down for a whole hour? Comment SITDOWN for more info."
 },
 {
  "id": "df7", "date": "2026-12-21", "day": "Mon 21 Dec",
  "hook": "Last slots before Christmas: a fresh cut, a gloss and a family photo where you look like yourself after a long lie in.",
  "s2": "A trim takes off the tired ends and gives your style its shape back. A gloss adds shine that catches the light on the big day. Together they make you look refreshed in every photo.",
  "s3": "The family photo lives on the mantelpiece for a whole year. Your hair will be right there in the middle of it. It might as well look gorgeous.",
  "s4": "I have a handful of slots left before Christmas Eve. Message me and I will fit you in. The turkey can wait while you sit in my chair.",
  "cta": "Comment GLOSS for more info", "word": "GLOSS",
  "caption": "Last slots before Christmas! A fresh cut and a gloss will have you looking like yourself after a long lie in. A trim takes off the tired ends and gives your style its shape back, and a gloss adds shine that catches the light on the big day.\n\nThe family photo lives on the mantelpiece for a whole year, and your hair will be right there in the middle of it. It might as well look gorgeous.\n\nI have a handful of slots left before Christmas Eve, so message me and I will fit you in. The turkey can wait while you sit in my chair. Who is standing next to you in the family photo this year? Comment GLOSS for more info."
 },
 {
  "id": "df8", "date": "2026-12-23", "day": "Wed 23 Dec",
  "hook": "If your mum put your hair in sponge rollers on Christmas Eve and you slept on them like a princess on a pea, this one's for you.",
  "s2": "The rollers dug in all night and sleep was out of the question. You were far too excited to care. The curls on Christmas morning were worth every second.",
  "s3": "Mum pinned them with grips that disappeared for ever. She brushed them out and stood back to admire her work. You felt like the best dressed girl in the street.",
  "s4": "Curls still make me smile every time. I can give you that Christmas morning bounce, minus the rollers and the sleepless night. Come and see me before New Year.",
  "cta": "Comment ROLLERS if you remember them", "word": "ROLLERS",
  "caption": "If your mum put your hair in sponge rollers on Christmas Eve and you slept on them like a princess on a pea, this one is for you. The rollers dug in all night and sleep was out of the question, but you were far too excited to care.\n\nMum pinned them with grips that disappeared for ever, brushed them out and stood back to admire her work. You felt like the best dressed girl in the street.\n\nCurls still make me smile every time, and I can give you that Christmas morning bounce without the rollers or the sleepless night. Who did your hair when you were little? Comment ROLLERS if you remember them."
 },
 {
  "id": "df9", "date": "2026-12-25", "day": "Fri 25 Dec",
  "hook": "Merry Christmas from my chair to yours. May your hair behave for the photos and your gravy have no lumps.",
  "s2": "Thank you for trusting me with your hair this year. You have laughed, cried and told me some brilliant stories in my chair. It has been a joy.",
  "s3": "Today I hope you eat too much, laugh loudly and forget about the washing up. Your hair can look after itself for one day. Put the phone down and enjoy the people around you.",
  "s4": "I will be back with the scissors soon. Until then, have the loveliest day. Love, Rebecca.",
  "cta": "Comment MERRY and tell me your favourite Christmas tradition", "word": "MERRY",
  "caption": "Merry Christmas from my chair to yours! May your hair behave for the photos and your gravy have no lumps. Thank you for trusting me with your hair this year, because you have laughed, cried and told me some brilliant stories in my chair.\n\nToday I hope you eat too much, laugh loudly and forget about the washing up. Your hair can look after itself for one day, so put the phone down and enjoy the people around you.\n\nI will be back with the scissors soon. Until then, have the loveliest day. What is your favourite Christmas tradition? Comment MERRY and tell me."
 },
 {
  "id": "df10", "date": "2026-12-27", "day": "Sun 27 Dec",
  "hook": "The week between Christmas and New Year has no name and no rules. I would like to suggest Hair Recovery Week.",
  "s2": "Nobody knows what day it is and the fridge is full of cheese. It is the ideal moment to look after yourself. Your hair has been hot rollered, hairsprayed and hatted all month.",
  "s3": "A wash and a head massage in my salon feels like a holiday. A deep conditioning treatment brings the shine back. You walk out feeling restored.",
  "s4": "Book a quiet hour and have a sit down away from the leftovers. Start the new year with hair that feels loved. The cheese will still be there when you get home.",
  "cta": "Comment RECOVERY for more info", "word": "RECOVERY",
  "caption": "The week between Christmas and New Year has no name and no rules, so I would like to suggest Hair Recovery Week. Nobody knows what day it is and the fridge is full of cheese, which makes it the ideal time to look after yourself.\n\nYour hair has been hot rollered, hairsprayed and hatted all month. A wash and a head massage in my salon feels like a holiday, and a deep conditioning treatment brings the shine right back.\n\nBook a quiet hour away from the leftovers and start the new year with hair that feels loved. The cheese will still be there when you get home. What day of the week do you think it is right now? Comment RECOVERY for more info."
 },
 {
  "id": "df11", "date": "2026-12-28", "day": "Mon 28 Dec",
  "hook": "New year, same lovely you, with a colour that makes people ask if you have been on holiday.",
  "s2": "A fresh colour gives your whole face a lift. Warm tones brighten your skin and soft highlights add movement. People will tell you that you look well rested and you can smile politely.",
  "s3": "We start with a chat about what you love and what you would like to change. I pick shades that suit your skin and your life. You never need to bring a photo, although you can.",
  "s4": "January diaries fill up quickly, so ask me now. A new colour is the quickest way to start the year feeling like yourself. I cannot wait to see your face in the mirror.",
  "cta": "Comment COLOUR for more info", "word": "COLOUR",
  "caption": "New year, same lovely you, with a colour that makes people ask if you have been on holiday. A fresh colour gives your whole face a lift, because warm tones brighten your skin and soft highlights add movement.\n\nWe start with a chat about what you love and what you would like to change, and I pick shades that suit your skin and your life. Bring a photo if you like, although you do not need one.\n\nJanuary diaries fill up quickly, so ask me now. A new colour is the quickest way to start the year feeling like yourself. What colour have you always wanted to try? Comment COLOUR for more info."
 },
 {
  "id": "df12", "date": "2026-12-30", "day": "Wed 30 Dec",
  "hook": "If you used to crimp your hair for the school disco and felt like the height of glamour, this one's for you.",
  "s2": "The crimpers sat on the radiator all afternoon. They sizzled when you clamped them down and your whole bedroom smelled warm. Nobody could tell you the look was anything other than perfection.",
  "s3": "You added a side clip, a splash of body glitter and a dab of blue eyeshadow. Your best mate did exactly the same. You walked in side by side like you owned the place.",
  "s4": "Crimps are back and I will happily do them for you. Or I can give you something smoother and more grown up. Either way, you will look sensational.",
  "cta": "Comment CRIMPS if you owned a pair", "word": "CRIMPS",
  "caption": "If you used to crimp your hair for the school disco and felt like the height of glamour, this one is for you. The crimpers sat on the radiator all afternoon, they sizzled when you clamped them down and your whole bedroom smelled warm.\n\nYou added a side clip, a splash of body glitter and a dab of blue eyeshadow, and your best mate did exactly the same. You walked in side by side like you owned the place.\n\nCrimps are back and I will happily do them for you, or I can give you something smoother and more grown up. What was your signature school disco look? Comment CRIMPS if you owned a pair."
 },
 {
  "id": "df13", "date": "2027-01-01", "day": "Fri 1 Jan",
  "hook": "Things I promise you in 2027: I will tell you when the fringe is a brilliant idea and I will tell you when it is not.",
  "s2": "I will always be honest about what suits you. A good hairdresser listens first, then speaks. You will never leave my chair wondering what I really thought.",
  "s3": "I will keep your secrets, your stories and your sister's name out of the group chat. I will remember how you take your drink. I will finish your style before the coffee goes cold.",
  "s4": "I will never rush you out of the chair. I will help you find a look that makes you feel good every morning. Happy New Year, and thank you for trusting me.",
  "cta": "Comment PROMISE and tell me what you want from your hair this year", "word": "PROMISE",
  "caption": "Things I promise you in 2027: I will tell you when the fringe is a brilliant idea and I will tell you when it is not. A good hairdresser listens first and speaks second, so you will never leave my chair wondering what I really thought.\n\nI will keep your secrets and your stories safe, and I will never rush you out of the chair. I will help you find a look that makes you feel good every single morning.\n\nHappy New Year, and thank you for trusting me. What do you want from your hair this year? Comment PROMISE and tell me."
 },
 {
  "id": "df14", "date": "2027-01-03", "day": "Sun 3 Jan",
  "hook": "January asks everyone to become a new person. I would settle for you feeling like the best version of the old one.",
  "s2": "The adverts shout about new starts and total transformations. You were already doing a pretty good job. A few small changes can make you feel wonderful.",
  "s3": "A fresh cut can change how you stand. A colour you love can change how you speak to yourself in the mirror. Small things add up faster than big promises.",
  "s4": "Come in and tell me what you would like to feel this year. I will take it from there. Take your time, and we will explore the possibilities.",
  "cta": "Comment FRESHSTART and tell me one word for your year", "word": "FRESHSTART",
  "caption": "January asks everyone to become a new person. I would settle for you feeling like the best version of the old one. The adverts shout about new starts and total transformations, and you were already doing a pretty good job.\n\nA fresh cut can change how you stand, and a colour you love can change how you speak to yourself in the mirror. Small things add up faster than big promises.\n\nCome in and tell me what you would like to feel this year, and I will take it from there. What is your one word for this year? Comment FRESHSTART and tell me."
 },
 {
  "id": "df15", "date": "2027-01-04", "day": "Mon 4 Jan",
  "hook": "Post Christmas hair rescue: dry ends, tired colour and tinsel in places tinsel should never be.",
  "s2": "A month of parties, party hats and hairspray leaves hair feeling dry and flat. The ends split, the colour dulls and the shine disappears. It happens to everyone and it is easy to fix.",
  "s3": "I start with a wash and a deep condition that puts the moisture back. A trim removes the damage and freshens your shape. A gloss brings the shine back for the first week of the year.",
  "s4": "You walk out with hair that looks and feels brand new. The tinsel is entirely optional. Book your rescue before the January rush.",
  "cta": "Comment RESCUE for more info", "word": "RESCUE",
  "caption": "Post Christmas hair rescue is open: dry ends, tired colour and tinsel in places tinsel should never be. A month of parties, party hats and hairspray leaves hair feeling dry and flat, and it happens to everyone.\n\nI start with a wash and a deep condition that puts the moisture back. A trim removes the damage and freshens your shape, and a gloss brings the shine back for the first week of the year.\n\nYou walk out with hair that looks and feels brand new. Where is the oddest place you have found tinsel this week? Comment RESCUE for more info."
 },
 {
  "id": "df16", "date": "2027-01-06", "day": "Wed 6 Jan",
  "hook": "If you ever sat in the garden with a bottle of Sun-In and came out a shade of orange nobody ordered, this one's for you.",
  "s2": "The bottle promised sun kissed streaks and you believed every word. You sprayed it on, sat in the sun and waited. Your mum took one look and went very quiet.",
  "s3": "The streaks came out somewhere between ginger and traffic cone. You wore a hat for a month. Nobody mentioned it and everybody noticed.",
  "s4": "I can fix a colour disaster, whatever the decade. I will help you go from orange to lovely in a single visit, or a few if it needs patience. No judgement, ever.",
  "cta": "Comment ORANGE if you have ever been there", "word": "ORANGE",
  "caption": "If you ever sat in the garden with a bottle of Sun-In and came out a shade of orange nobody ordered, this one is for you. The bottle promised sun kissed streaks and you believed every word. Your mum took one look and went very quiet.\n\nThe streaks landed somewhere between ginger and traffic cone, so you wore a hat for a month. Nobody mentioned it and everybody noticed.\n\nI can fix a colour disaster, whatever the decade, and I will never judge. What was your worst hair experiment? Comment ORANGE if you have been there."
 },
 {
  "id": "df17", "date": "2027-01-08", "day": "Fri 8 Jan",
  "hook": "Things that sound like a good idea at 11pm: cutting your own fringe. Things that sound like a good idea the next morning: booking me.",
  "s2": "The scissors look so friendly in the bathroom light. A tiny snip becomes a bigger snip and then a very short snip. By midnight there is no going back.",
  "s3": "A good fringe depends on the way your hair grows and the shape of your face. I check both before a single cut. It takes minutes and saves you months.",
  "s4": "If it has already happened, come and see me. I can blend, soften and reshape. You will leave feeling much better than you did at 11pm.",
  "cta": "Comment FRINGE and confess your worst home cut", "word": "FRINGE",
  "caption": "Things that sound like a good idea at 11pm: cutting your own fringe. Things that sound like a good idea the next morning: booking me. The scissors look so friendly in the bathroom light, and a tiny snip becomes a bigger snip and then a very short snip.\n\nA good fringe depends on the way your hair grows and the shape of your face, and I check both before I make a single cut. It takes minutes and saves you months.\n\nIf it has already happened, come and see me. I can blend, soften and reshape, and you will leave feeling much better than you did at 11pm. What is the worst home cut you have given yourself? Comment FRINGE and confess."
 },
 {
  "id": "df18", "date": "2027-01-10", "day": "Sun 10 Jan",
  "hook": "You spend January looking after everyone's resolutions. What is yours, and can a good haircut be part of it?",
  "s2": "You help the kids with theirs and cheer on your partner's gym plans. Your own list somehow ends up at the bottom. It belongs at the top.",
  "s3": "Resolutions stick when they feel kind. Feeling good in the mirror is a very kind place to begin. Hair is the easiest way to start.",
  "s4": "Tell me what you would like to change and I will help you get there. A fresh style is a promise you can keep in one visit. You deserve to be on your own list.",
  "cta": "Comment MYLIST and share your resolution", "word": "MYLIST",
  "caption": "You spend January looking after everyone's resolutions. You help the kids with theirs, you cheer on your partner's gym plans, and your own list somehow ends up at the bottom. It belongs at the top.\n\nResolutions stick when they feel kind, and feeling good in the mirror is a very kind place to begin. Hair is the easiest way to start, because a fresh style is a promise you can keep in one visit.\n\nTell me what you would like to change and I will help you get there. What is your resolution this year, and can a good haircut be part of it? Comment MYLIST and share it."
 },
 {
  "id": "df19", "date": "2027-01-11", "day": "Mon 11 Jan",
  "hook": "Blue Monday cure: a warm basin, a head massage and someone telling you that you look gorgeous.",
  "s2": "The most miserable day of the year needs a proper plan. I recommend a warm wash, a long head massage and a very good conversation. It works every time.",
  "s3": "Your shoulders drop the moment the warm water starts. The head massage melts the week away. Then a fresh blow dry finishes the job.",
  "s4": "Book the afternoon off and treat yourself to one hour of being looked after. You will walk out feeling brighter than when you came in. Blue Monday does not stand a chance.",
  "cta": "Comment BLUE for more info", "word": "BLUE",
  "caption": "Blue Monday cure: a warm basin, a head massage and someone telling you that you look gorgeous. The most miserable day of the year needs a proper plan, and I recommend a warm wash, a long head massage and a very good chat.\n\nYour shoulders drop the moment the warm water starts, the head massage melts the week away and a fresh blow dry finishes the job.\n\nBook the afternoon off and treat yourself to one hour of being looked after. You will walk out brighter than when you came in. What is your best cure for a gloomy Monday? Comment BLUE for more info."
 },
 {
  "id": "df20", "date": "2027-01-13", "day": "Wed 13 Jan",
  "hook": "If you ever did a home highlight kit with a plastic cap and a crochet hook, this one's for you.",
  "s2": "The cap went on your head like a tight swimming hat. Somebody pulled strands through the tiny holes with a hook that looked like a medieval tool. It hurt, and you did not care.",
  "s3": "The bleach went on, the timer went off and the cap came away. Your streaks were somewhere between blonde and brass. Your sister swore they looked fantastic.",
  "s4": "Highlights have come a long way since then. I use soft, modern techniques that blend beautifully with your natural colour. The hook and the cap stay in the past, and the shine stays with you.",
  "cta": "Comment HOOK if you remember the cap", "word": "HOOK",
  "caption": "If you ever did a home highlight kit with a plastic cap and a crochet hook, this one is for you. The cap went on your head like a tight swimming hat, and somebody pulled strands through the tiny holes with a hook that looked like a medieval tool. It hurt, and you did not care.\n\nThe bleach went on, the timer went off and the cap came away. Your streaks landed somewhere between blonde and brass, and your sister swore they looked fantastic.\n\nHighlights have come a long way since then. I use soft, modern techniques that blend beautifully with your natural colour. Who gave you your first set of highlights? Comment HOOK if you remember the cap."
 },
 {
  "id": "df21", "date": "2027-01-15", "day": "Fri 15 Jan",
  "hook": "Things you can tell your hairdresser that you cannot tell anyone else: the date, the doubts and what your sister really said about your outfit.",
  "s2": "The chair has a magical effect on conversation. You start with a trim and end up telling me your life story. I love every minute of it.",
  "s3": "I have heard the secrets, the celebrations and the long tales about the neighbour's hedge. All of it stays here. Hairdressers are brilliant at forgetting on purpose.",
  "s4": "Come and sit down and talk as much or as little as you like. I will listen, I will style and I will keep every word safe. The mirror reveal is a bonus.",
  "cta": "Comment CHAIR and tell me the best thing you have ever told your hairdresser", "word": "CHAIR",
  "caption": "Things you can tell your hairdresser that you cannot tell anyone else: the date, the doubts and what your sister really said about your outfit. The chair has a magical effect on conversation. You start with a trim and end up telling me your life story, and I love every minute of it.\n\nI have heard the secrets, the celebrations and the long tales about the neighbour's hedge, and all of it stays here. Hairdressers are brilliant at forgetting on purpose.\n\nCome and sit down and talk as much or as little as you like. What is the best thing you have ever told your hairdresser? Comment CHAIR and tell me."
 },
 {
  "id": "df22", "date": "2027-01-17", "day": "Sun 17 Jan",
  "hook": "Grey hair can be silver, stunning and entirely your choice. Whichever way you go, I will back you.",
  "s2": "Some women love their silver and want it to shine. Others prefer to colour it and keep things soft and natural. Both choices are beautiful.",
  "s3": "I will talk you through every option and show you what suits your skin tone. Nobody tells you what you should do in my chair. You decide, and I make it look wonderful.",
  "s4": "A good cut and a toning treatment make silver sparkle. A gentle colour blends the first strands without a hard line. Come and tell me which way you are leaning.",
  "cta": "Comment SILVER and tell me how you feel about yours", "word": "SILVER",
  "caption": "Grey hair can be silver, stunning and entirely your choice. Whichever way you go, I will back you. Some women love their silver and want it to shine, and others prefer to colour it and keep things soft and natural. Both choices are beautiful.\n\nI will talk you through every option and show you what suits your skin tone. Nobody tells you what to do in my chair. You decide and I make it look wonderful.\n\nA good cut and a toning treatment make silver sparkle, and a gentle colour blends the first strands without a hard line. How do you feel about your grey hair? Comment SILVER and tell me."
 },
 {
  "id": "df23", "date": "2027-01-18", "day": "Mon 18 Jan",
  "hook": "Winter hair is thirsty. Static, frizz and hat hair that will not recover. Let's get some moisture back in.",
  "s2": "Central heating, woolly hats and cold winds dry your hair out. It looks flat on top and frizzy underneath. Everyone I know has the same complaint this month.",
  "s3": "A deep conditioning treatment puts the moisture back where it belongs. A trim removes the damaged ends that make it look tired. Your hair will feel softer after one visit.",
  "s4": "I will also show you a few simple tricks to use at home. A little care between appointments makes a big difference. Book a winter rescue and feel the shine come back.",
  "cta": "Comment THIRSTY for more info", "word": "THIRSTY",
  "caption": "Winter hair is thirsty. Static, frizz and hat hair that will not recover are all on the January menu. Central heating, woolly hats and cold winds dry your hair out until it looks flat on top and frizzy underneath.\n\nA deep conditioning treatment puts the moisture back where it belongs, and a trim removes the damaged ends that make it look tired. Your hair will feel softer after one visit.\n\nI will also show you a few simple tricks to use at home, because a little care between appointments makes a big difference. What is your hair doing in this weather? Comment THIRSTY for more info."
 },
 {
  "id": "df24", "date": "2027-01-20", "day": "Wed 20 Jan",
  "hook": "If you used to scrunch your hair with mousse that crunched like a meringue, this one's for you.",
  "s2": "You squirted out a handful of foam the size of a tennis ball. You scrunched it in with both hands until your hair set solid. The crunch was the whole point.",
  "s3": "You finished with a flick of the head and a spray of something with a name like Elnett. It stayed exactly where you put it for three days. Rain, wind and the school run could not move it.",
  "s4": "Today we can give you body and bounce without the crunch. Light products and a good cut do all the work. Your curls will stay soft and springy.",
  "cta": "Comment CRUNCH if this was your hair", "word": "CRUNCH",
  "caption": "If you used to scrunch your hair with mousse that crunched like a meringue, this one is for you. You squirted out a handful of foam the size of a tennis ball and scrunched it in with both hands until your hair set solid. The crunch was the whole point.\n\nYou finished with a flick of the head and a spray of hairspray, and it stayed exactly where you put it for three days. Rain, wind and the school run could not move it.\n\nToday we can give you body and bounce without the crunch, using light products and a good cut. What was your favourite hair product back then? Comment CRUNCH if this was your hair."
 },
 {
  "id": "df25", "date": "2027-01-22", "day": "Fri 22 Jan",
  "hook": "Things that make me love my job: the little gasp when I turn the chair round to the mirror.",
  "s2": "It happens every single day. A woman sits down looking tired and unsure. By the end she is sitting taller and smiling at herself.",
  "s3": "The gasp is my favourite part of the appointment. Sometimes it is followed by a happy tear and sometimes by a selfie. Both are brilliant.",
  "s4": "I would love to give you that moment. Book your next appointment and let me turn the chair round for you. You deserve a proper reveal.",
  "cta": "Comment GASP and tell me about your best mirror moment", "word": "GASP",
  "caption": "Things that make me love my job: the little gasp when I turn the chair round to the mirror. It happens every single day. A woman sits down looking tired and unsure, and by the end she is sitting taller and smiling at herself.\n\nThe gasp is my favourite part of the appointment. Sometimes it is followed by a happy tear and sometimes by a selfie, and both are brilliant.\n\nI would love to give you that moment, so book your next appointment and let me turn the chair round for you. What is your best mirror moment? Comment GASP and tell me."
 },
 {
  "id": "df26", "date": "2027-01-24", "day": "Sun 24 Jan",
  "hook": "Your hair has seen you through every phase. The perm, the fringe, the colour you swore you would never mention. We all have one.",
  "s2": "Every hairstyle tells a story about who you were that year. The big perm was your confident phase. The home cut was your brave one.",
  "s3": "Looking back makes me smile, because every version of you was doing her best. Photos prove it. The hair was always trying its hardest too.",
  "s4": "Today's version of you deserves a style she loves. Come and let me help you write the next chapter. We can leave the perm in the past.",
  "cta": "Comment PHASE and tell me yours", "word": "PHASE",
  "caption": "Your hair has seen you through every phase. The perm, the fringe, the colour you swore you would never mention. We all have one. Every hairstyle tells a story about who you were that year, and the big perm was your confident phase while the home cut was your brave one.\n\nLooking back makes me smile, because every version of you was doing her best. The photos prove it, and the hair was always trying its hardest too.\n\nToday's version of you deserves a style she loves. Come and let me help you write the next chapter. What was your biggest hair phase? Comment PHASE and tell me."
 },
 {
  "id": "df27", "date": "2027-01-25", "day": "Mon 25 Jan",
  "hook": "Colour refresh: that shade from September has gone a bit tired. Let's give it a new wardrobe.",
  "s2": "Colour fades faster in winter than you would expect. Heating, hard water and hats all play their part. Brass and dullness creep in without any warning.",
  "s3": "A toner and a gloss bring the original tone back to life. We can also change the shade completely if you fancy a fresh start. The choice is yours.",
  "s4": "A colour refresh takes less time than a full colour and costs less too. It leaves your hair glossy and your mood lifted. Ask me which option suits you best.",
  "cta": "Comment REFRESH for more info", "word": "REFRESH",
  "caption": "Colour refresh time: that shade from September has gone a bit tired, so let's give it a new wardrobe. Colour fades faster in winter than you would expect. Heating, hard water and hats all play their part, and brass and dullness creep in without any warning.\n\nA toner and a gloss bring the original tone back to life, and we can change the shade completely if you fancy a fresh start. The choice is yours.\n\nA colour refresh takes less time than a full colour and costs less too, and it leaves your hair glossy and your mood lifted. When did you last change your colour? Comment REFRESH for more info."
 },
 {
  "id": "df28", "date": "2027-01-27", "day": "Wed 27 Jan",
  "hook": "If you used to blast the hairdryer so loud you could not hear your mum shouting up the stairs, this one's for you.",
  "s2": "The dryer roared like an aeroplane on the bedroom floor. You held it two inches from your head and hoped for the best. Your mum shouted \"Dinner's ready!\" and you heard nothing.",
  "s3": "Dinner went cold and your hair looked fabulous. It was a fair trade at the time. Nobody ever forgot what you were wearing.",
  "s4": "Modern dryers are quieter and kinder to your hair. I will show you the best way to use yours at home. Your mum can finally hear you coming.",
  "cta": "Comment DRYER and tell me about your teenage routine", "word": "DRYER",
  "caption": "If you used to blast the hairdryer so loud you could not hear your mum shouting up the stairs, this one is for you. The dryer roared like an aeroplane on the bedroom floor, you held it two inches from your head and hoped for the best.\n\nDinner went cold and your hair looked fabulous, which was a fair trade at the time.\n\nModern dryers are quieter and kinder to your hair, and I will happily show you the best way to use yours at home. What was your teenage hair routine? Comment DRYER and tell me."
 },
 {
  "id": "df29", "date": "2027-01-29", "day": "Fri 29 Jan",
  "hook": "Things you promised yourself in January: the gym, an early night, no more snacks in the car. Things you can definitely manage: a haircut.",
  "s2": "We all start the month with a long list of good intentions. By the end of the month, the list has mostly been forgotten. That is perfectly normal.",
  "s3": "A haircut is the one resolution that is easy to keep. You turn up, you sit down, and you leave looking fabulous. No sweating required.",
  "s4": "Book yours before February fills up. Treat it as a win and tick it off your list. You will feel proud of yourself, and you should.",
  "cta": "Comment TICKED and tell me what you have already ticked off", "word": "TICKED",
  "caption": "Things you promised yourself in January: the gym, an early night, no more snacks in the car. Things you can definitely manage: a haircut. We all start the month with a long list of good intentions, and by the end of it most of the list has been forgotten.\n\nA haircut is the one resolution that is easy to keep. You turn up, you sit down and you leave looking fabulous, with no sweating required.\n\nBook yours before February fills up, tick it off your list and feel proud of yourself. Which resolution have you already managed? Comment TICKED and tell me."
 },
 {
  "id": "df30", "date": "2027-01-31", "day": "Sun 31 Jan",
  "hook": "I wish someone had told me at twenty five that I could look after myself as well as I look after everyone else. Pass it on to the woman who needs it.",
  "s2": "I spent years putting everyone first. I thought it was my job and I wore it like a badge. It left me tired and a bit invisible.",
  "s3": "Looking after yourself is allowed, and it can be small. An hour in a chair, a coffee that stays hot, a haircut that makes you stand a little taller. These things add up.",
  "s4": "I see women every week who need to hear this. So I am saying it to you today. You are worth looking after.",
  "cta": "Comment PASSITON and send this to the woman who needs it", "word": "PASSITON",
  "caption": "I wish someone had told me at twenty five that I could look after myself as well as I look after everyone else. I spent years putting everyone first, wore it like a badge, and ended up tired and a bit invisible.\n\nLooking after yourself is allowed, and it can be small. An hour in a chair, a coffee that stays hot, a haircut that makes you stand a little taller. These things add up.\n\nI see women every week who need to hear this, so I am saying it to you today. You are worth looking after. Who needs to read this? Comment PASSITON and send it on."
 },
 {
  "id": "df31", "date": "2027-02-01", "day": "Mon 1 Feb",
  "hook": "Short, long or cannot decide? Come and talk to me before you decide at 2am with the kitchen scissors.",
  "s2": "Choosing a new length is exciting and a little bit scary. I always begin with a proper chat about your lifestyle and your face shape. Then we find the length that makes you feel like you.",
  "s3": "Short styles are low fuss and full of attitude. Long styles are versatile and wonderful for plaits, buns and ponytails. A middle length gives you the best of both.",
  "s4": "I can show you how each one will look before I cut a single strand. You will leave certain, and the kitchen scissors can stay in the drawer. Message me and we will choose together.",
  "cta": "Comment LENGTH for more info", "word": "LENGTH",
  "caption": "Short, long or cannot decide? Come and talk to me before you decide at 2am with the kitchen scissors. Choosing a new length is exciting and a little bit scary, so I always begin with a proper chat about your lifestyle and your face shape.\n\nShort styles are full of attitude and easy to manage, long styles are wonderful for plaits, buns and ponytails, and a middle length gives you the best of both.\n\nI can show you how each one will look before I cut a single strand, so you leave certain. Which length are you leaning towards? Comment LENGTH for more info."
 },
 {
  "id": "df32", "date": "2027-02-03", "day": "Wed 3 Feb",
  "hook": "If you had butterfly clips in every colour in your hair at the same time, this one's for you.",
  "s2": "You bought a whole card of them from the corner shop. Each tiny section of hair got its own clip. By the end you looked like a very happy garden.",
  "s3": "They rattled when you walked and pinged off at random. Your friends wore theirs too, and you all agreed it was a fabulous look. The photos are still in the loft.",
  "s4": "Clips are making a comeback and I can help you wear them well. I will style them into a look that feels modern and fun. Bring your own, and I will show you where they go.",
  "cta": "Comment BUTTERFLY if you owned a card", "word": "BUTTERFLY",
  "caption": "If you had butterfly clips in every colour in your hair at the same time, this one is for you. You bought a whole card of them from the corner shop, and each tiny section of hair got its own clip. By the end you looked like a very happy garden.\n\nThey rattled when you walked and pinged off at random, and your friends wore theirs too. You all agreed it was a fabulous look, and the photos are still in the loft.\n\nClips are making a comeback and I can help you wear them well. What colour were yours? Comment BUTTERFLY if you owned a card."
 },
 {
  "id": "df33", "date": "2027-02-05", "day": "Fri 5 Feb",
  "hook": "Things my chair has heard: tears, laughter and one very long story about a neighbour's hedge.",
  "s2": "People bring all sorts of things to my salon. They bring good news, bad news and news they have been saving for the right ear. I treasure every one.",
  "s3": "Some of the best conversations of my career happened over a pair of scissors. A hair appointment gives you permission to slow down and say what you feel. You leave lighter in more ways than one.",
  "s4": "I will always have the time to listen. My chair is a safe place to talk, laugh and have a little cry if you need one. The hedge story is optional.",
  "cta": "Comment HEDGE if you have a story to share", "word": "HEDGE",
  "caption": "Things my chair has heard: tears, laughter and one very long story about a neighbour's hedge. People bring all sorts of things to my salon. They bring good news, bad news and news they have been saving for the right ear, and I treasure every one.\n\nSome of the best conversations of my career happened over a pair of scissors. A hair appointment gives you permission to slow down and say what you feel, and you leave lighter in more ways than one.\n\nI will always have time to listen, and the hedge story is optional. What is the best story you have told in a salon? Comment HEDGE if you have one to share."
 },
 {
  "id": "df34", "date": "2027-02-07", "day": "Sun 7 Feb",
  "hook": "Lovely women round here, someone out there has been meaning to book a haircut since October. If that is you, I have got you.",
  "s2": "Life gets busy and your own appointment slides down the list. I understand, because I have done it myself. The hair is still waiting patiently.",
  "s3": "You do not need an occasion to book a haircut. Any quiet weekday morning is as good a reason as any. An hour is plenty.",
  "s4": "Send me a message and we will find a time that fits around your week. I will take care of the rest. You will feel wonderful by the end.",
  "cta": "Comment OCTOBER if this is you", "word": "OCTOBER",
  "caption": "Lovely women round here, someone out there has been meaning to book a haircut since October. If that is you, I have got you. Life gets busy and your own appointment slides down the list, and I understand because I have done it myself.\n\nAny day is a good day to book a haircut. Give me an hour and I will take care of everything else.\n\nSend me a message and we will find a time that fits around your week. You will feel wonderful by the end. How long has it been since your last cut? Comment OCTOBER if this is you."
 },
 {
  "id": "df35", "date": "2027-02-08", "day": "Mon 8 Feb",
  "hook": "Galentine's is coming. Book your best friend and yourself into the same afternoon and leave as the best dressed pair in town.",
  "s2": "Two chairs side by side, two blow dries and a lot of giggling. It is the best afternoon you will have all month. I will make sure there is plenty of gossip time.",
  "s3": "You can both choose your own look, or go for matching styles if you are feeling daring. I will style you for dinner, drinks or a night in. You will leave glowing.",
  "s4": "Galentine's falls on Saturday 13th February and slots for the pair of you will go quickly. Message me with your friend's name and your favourite time. I will do the rest.",
  "cta": "Comment GALS for more info", "word": "GALS",
  "caption": "Galentine's is coming! Book your best friend and yourself into the same afternoon and leave as the best dressed pair in town. Two chairs side by side, two blow dries and a lot of giggling is the best afternoon you will have all month.\n\nYou can both choose your own look, or go matching if you are feeling daring. I will style you for dinner, drinks or a night in, and you will leave glowing.\n\nGalentine's falls on Saturday 13th February and slots for two go quickly. Message me with your friend's name and your favourite time. Who are you bringing? Comment GALS for more info."
 },
 {
  "id": "df36", "date": "2027-02-10", "day": "Wed 10 Feb",
  "hook": "If you used to curl your fringe with a hot brush and fill the classroom with body spray, this one's for you.",
  "s2": "You rolled the fringe forward with the brush and held it for ten seconds. It sizzled and so did you. The body spray hung in the air like a perfume cloud.",
  "s3": "Everybody smelled the same and nobody minded. The fringe stood proudly at attention until the bell rang. Then the rain made its comment.",
  "s4": "Fringes today are softer, lighter and easier to style. I will show you how to get that curve without the fumes. Pop in and we will give yours a fresh start.",
  "cta": "Comment BODYSPRAY and tell me your favourite scent", "word": "BODYSPRAY",
  "caption": "If you used to curl your fringe with a hot brush and fill the classroom with body spray, this one is for you. You rolled the fringe forward and held it for ten seconds. It sizzled and so did you, and the body spray hung in the air like a perfume cloud.\n\nEverybody smelled the same and nobody minded. The fringe stood proudly at attention until the bell rang, and then the rain made its comment.\n\nFringes today are softer, lighter and easier to style, and I will show you how to get that curve without the fumes. What was your signature body spray? Comment BODYSPRAY and tell me."
 },
 {
  "id": "df37", "date": "2027-02-12", "day": "Fri 12 Feb",
  "hook": "Things that make a Valentine's dinner better: a blow dry with bounce, a smile you have been practising in the mirror and a table someone else has booked.",
  "s2": "A grand gesture is lovely, and a fresh blow dry on its own makes you feel like the main character. It takes under an hour and it works every time.",
  "s3": "I can style your hair to suit your outfit and the evening. Soft waves for a candlelit table, a sleek finish for a dressy night. Every look keeps its shape from the starter to the pudding.",
  "s4": "Slots go fast the day before Valentine's. Message me today and I will find you a time. Go and enjoy your dinner.",
  "cta": "Comment VALENTINE for more info", "word": "VALENTINE",
  "caption": "Things that make a Valentine's dinner better: a blow dry with bounce, a smile you have been practising in the mirror and a table someone else has booked. A grand gesture is lovely, and a fresh blow dry on its own makes you feel like the main character, and it takes under an hour.\n\nI can style your hair to suit your outfit and the evening, with soft waves for a candlelit table or a sleek finish for a dressy night. Every look keeps its shape from the starter to the pudding.\n\nSlots go fast the day before Valentine's, so message me today and I will find you a time. Where are you going for dinner? Comment VALENTINE for more info."
 },
 {
  "id": "df38", "date": "2027-02-14", "day": "Sun 14 Feb",
  "hook": "To the woman who has loved her family, her friends and her dog fiercely all year, happy Valentine's Day. I hope someone treats you today, even if that someone is you.",
  "s2": "You love in a hundred small ways every day. You make the lunches, send the messages and remember the birthdays. Most of it goes unnoticed.",
  "s3": "I notice, because I hear about it in my chair. You are a wonderful woman and the people around you are lucky. Never forget that.",
  "s4": "Buy yourself the flowers, book the haircut and wear the lipstick. Love yourself as loudly as you love everyone else. Happy Valentine's Day from me.",
  "cta": "Comment LOVEYOU and tell me who you love most", "word": "LOVEYOU",
  "caption": "To the woman who has loved her family, her friends and her dog fiercely all year, happy Valentine's Day. You love in a hundred small ways every day. You make the lunches, send the messages and remember the birthdays, and most of it goes unnoticed.\n\nI notice, because I hear about it in my chair. You are a wonderful woman and the people around you are lucky.\n\nBuy yourself the flowers, book the haircut and wear the lipstick, and love yourself as loudly as you love everyone else. Who do you love the most? Comment LOVEYOU and tell me."
 }
];
