import { nv, type Post } from "./types";

// Three novelty posts a month. Each one is a single image with a punchy line and a small line under it, plus a caption with a reply word.
// They take the place of three of the regular posts in a month (never a pinned date).
export const NOVELTY: Post[][] = [
  // January
  [
    nv("Skincare confession time.", "I own 14 moisturisers and use one.", "Every clinic owner has a bathroom cupboard that tells the truth. Mine holds more half used serums than a chemist's clearance shelf, and I am still tempted by a new one. Your secret is safe with me.", "How many unfinished products are in your bathroom right now?", "CUPBOARD", "Comment CUPBOARD with your number and I will not judge"),
    nv("Winter skin plan: four things.", "Cleanser, moisturiser, SPF, early night.", "Forget the cleanse that costs a fortune. Winter skin mostly wants a gentle cleanser, a good moisturiser, SPF and eight hours in bed. The early night is the one my clients argue with most.", "Which of the four are you actually doing?", "FOUR", "Comment FOUR and score yourself out of four"),
    nv("This or that:", "Cleanse in the shower or at the sink?", "There are two camps and neither one backs down. Shower cleansing is quick, sink cleansing gives your face proper attention. Both beat falling asleep in yesterday's make up, which we have all done.", "Shower or sink?", "SINK", "Comment SINK or SHOWER and defend your choice"),
  ],
  // February
  [
    nv("Galentine's scoreboard.", "Rate your skincare routine out of 10.", "Grab a friend and score each other's routines out of ten. Extra marks for sunscreen, a deduction for sharing a face flannel. The top score goes to anyone who washes their make up brushes.", "What score are you giving yourself?", "SCORE", "Comment SCORE with your number"),
    nv("Plot twist: you are the date.", "Book yourself something lovely.", "Valentine's Day can be a quiet night in with a face mask and full control of the remote. I fully support this plan and have a mask for every mood. You are very good company.", "What does your perfect night in look like?", "NIGHTIN", "Comment NIGHTIN and I will pick your mask"),
    nv("Red flags and green flags.", "The skincare aisle edition.", "Red flag: a miracle cream promising a new face by Friday. Green flag: a product that tells you what is inside and does not need a dramatic video. I read ingredient lists for fun, which might be a red flag of its own.", "What is your biggest skincare red flag?", "FLAG", "Comment FLAG and name yours"),
  ],
  // March
  [
    nv("Mum skin truths.", "Nobody warned me about these.", "Nobody tells you that broken sleep shows up on your face before it shows up in your diary. Mums, you are doing brilliantly and you are allowed ten minutes with a serum before the school run.", "What did nobody warn you about?", "WARNED", "Comment WARNED and tell me yours"),
    nv("Finish the sentence:", "My skin has never forgiven me for...", "We all have one. Mine is falling asleep in a full face of make up at a wedding in my twenties and waking up like a crime scene. Spring is a lovely time to forgive your skin and start again.", "Go on, finish the sentence.", "FORGIVE", "Comment FORGIVE and finish it"),
    nv("Spring clean your skincare.", "Check the dates on that cupboard.", "Skincare has a shelf life and the jar at the back of your drawer is older than your toaster. Look for the little open jar symbol on the packaging and bin anything past its best.", "What is the oldest product you own?", "OLDEST", "Comment OLDEST and confess the year"),
  ],
  // April
  [
    nv("Spring skin bingo.", "Tick off what you did this week.", "Moisturised, drank water, wore SPF, removed your make up, got outside for ten minutes. Five boxes, and most of us manage three. Screenshot it, tick yours off and see how your week stacks up.", "How many boxes did you tick?", "BINGO", "Comment BINGO with your score out of five"),
    nv("Hot take:", "Your elbows need moisturiser too.", "I will say it louder for the people at the back. Skin below your chin exists and would like some attention. Elbows, knees and heels have been waiting patiently.", "Which body part do you forget the most?", "ELBOWS", "Comment ELBOWS if you forgot them just now"),
    nv("Wedding season is coming.", "Rate your panic level.", "Invitations are landing and so is the sudden urge to buy a new dress. Skin prep takes weeks, so the best time to start is right now. Pick your panic level and I will help with the rest.", "What is your panic level from one to ten?", "PANIC", "Comment PANIC with your number"),
  ],
  // May
  [
    nv("Sunscreen: love it or hate it?", "The great debate.", "Some people adore a good SPF and some say it feels like a chip pan on their face. There is a lightweight one for every skin type, I promise. Finding yours is a bit like dating.", "What is your biggest SPF complaint?", "SPF", "Comment SPF and have a good moan"),
    nv("Pick your SPF personality.", "Reapply like it is your job.", "The Forgetter, the Over Applier, and the One Who Only Wears It Abroad. Whichever you are, you get a free pass today. A little every day beats a lot once a year.", "Which one are you?", "PERSONALITY", "Comment PERSONALITY and own it"),
    nv("Skincare dupes: yes or no?", "Hot take wanted.", "Some dupes are brilliant and some are a lump of grease in a pretty tub. I am happy to read an ingredient list with you before you buy. Check what you are putting on your face.", "Have you ever regretted a dupe?", "DUPE", "Comment DUPE and tell me the damage"),
  ],
  // June
  [
    nv("Summer skin: pick one.", "Glowy or matte?", "Glow is lovely until you meet a humid afternoon and a hot bus. Both have their moment and both look great with SPF underneath. Choose your side.", "Glowy or matte?", "GLOW", "Comment GLOW or MATTE and pick your side"),
    nv("Dads have skin too.", "Buy him the moisturiser.", "Father's Day is the one day to gently suggest he moves on from the bar of soap. A simple cleanser and an SPF is a gift his face will thank him for. He will pretend not to notice and then use it daily.", "What is the strangest thing your dad puts on his face?", "DAD", "Comment DAD and tell me everything"),
    nv("Festival skin survival.", "Wet wipes are not a plan.", "Glitter, sunshine and a long queue for the portaloos. A micellar water, SPF and a lip balm will carry you a long way. Take the wipes if you must, and give your face a proper cleanse when you get home.", "What is in your festival bag?", "FESTIVAL", "Comment FESTIVAL and list your essentials"),
  ],
  // July
  [
    nv("School holidays survival.", "Rate your sanity.", "Six weeks of snacks, sun cream and someone asking what we are doing today. Put your SPF on first, then theirs, and you have already won the morning. Grab five minutes for you when you can.", "How is your sanity from one to ten?", "SANITY", "Comment SANITY with your number"),
    nv("Beach bag bingo.", "What is always in yours?", "Sun cream, a book you will not read, and a snack that is now sand. Add a lip balm with SPF and a hat and you are properly sorted.", "What is always in your beach bag?", "BAG", "Comment BAG and show me your list"),
    nv("Sun cream fails.", "The stripe, the missed ear, the sandal tan.", "Everyone has missed a spot. The back of the neck, the tops of the ears and the feet are the usual suspects. Set a reminder on your phone and let someone else do your back.", "Which spot do you always miss?", "MISSED", "Comment MISSED and name the spot"),
  ],
  // August
  [
    nv("Holiday skin report.", "Mark your own homework.", "Back from a week away and the mirror has opinions. Be kind to yourself, drink some water and get back to your usual routine. I will not tell anyone you had chips for breakfast.", "What score does your holiday skin get?", "RETURN", "Comment RETURN with your score"),
    nv("Back to school, back to routine.", "Who is more excited, you or the kids?", "The house is quiet and the bathroom shelf is finally yours. A new routine starts with one small step, so choose one product and use it every morning. It is a good week to begin.", "Which product are you restarting with?", "ROUTINE", "Comment ROUTINE and name your product"),
    nv("Pillowcase confession.", "When did you last wash yours?", "Your face spends eight hours a night on it, so it deserves better. Weekly is the sweet spot and silk is lovely if you fancy it. No judgement here, I once went a whole month.", "Be honest, when did you last wash it?", "PILLOW", "Comment PILLOW and be brave"),
  ],
  // September
  [
    nv("The new January.", "Pick your autumn skin goal.", "September has the energy of a new pencil case. Choose one skin goal for the next three months and write it down. Small, specific and doable beats a giant list that is dead by Friday.", "What is your autumn skin goal?", "GOAL", "Comment GOAL and tell me yours"),
    nv("Autumn skin bingo.", "Dry hands, cold nose, chapped lips.", "The heating goes on and the lip balm comes out. Hands, lips and cheeks are the first to complain when the weather turns. Keep a balm in every coat pocket and you will be fine.", "Where do you keep your lip balm?", "BALM", "Comment BALM and tell me where yours lives"),
    nv("Moisturiser: day and night?", "Same one, or two different ones?", "Ideally two, but I know we are busy. A lighter one for the morning and a richer one for bed covers most skins. Tell me what you use and I will tell you what I think.", "Do you use the same one day and night?", "BOTH", "Comment BOTH if you use the same one"),
  ],
  // October
  [
    nv("Things I wish I knew at 25.", "Skin edition.", "Wear the SPF. Drink the water. Take your make up off. Spend less on trends and more on the basics. My twenty five year old self would have rolled her eyes and carried on regardless.", "What would you tell your 25 year old self?", "TWENTYFIVE", "Comment TWENTYFIVE and write her a note"),
    nv("Pumpkin spice everything?", "Including your skincare?", "A pumpkin enzyme in a facial is a lovely thing, and I am drawing the line at a pumpkin spice cleanser. Autumn is the season for gentle exfoliation and a cosy treatment room.", "Pumpkin spice: yes or no?", "PUMPKIN", "Comment PUMPKIN for yes and NOPE for no"),
    nv("Autumn wardrobe, skin edition.", "Time to swap a few things over.", "You swap your sandals for boots, so your skincare can change with the season too. A slightly richer moisturiser and a gentler cleanser suit cooler days. The SPF stays all year.", "What have you swapped for autumn?", "SWAP", "Comment SWAP and list your changes"),
  ],
  // November
  [
    nv("Party prep countdown.", "How is the skin looking?", "Party season is on its way, which means a diary full of photos. Skin loves a plan, so start your routine early and book treatments in good time. Slow and steady gets the glow.", "Which party are you most excited for?", "PARTY", "Comment PARTY and tell me the date"),
    nv("Gift guide: pick one.", "Voucher or candle?", "A voucher means they choose exactly what they want and you do not buy another candle. Both are lovely and neither will be returned. I have a very large stock of candle jokes.", "Voucher or candle?", "VOUCHER", "Comment VOUCHER and I will tell you how to get one"),
    nv("Cold weather, hot take.", "Scalding showers are no friend to skin.", "I know. I love a hot one too. Very hot water strips the oil from your skin and leaves it feeling tight, so lukewarm is kinder. Treat the water like a good bath.", "How hot do you have your shower?", "LUKEWARM", "Comment LUKEWARM if you can cope with it"),
  ],
  // December
  [
    nv("Secret Santa for skin.", "What would you buy?", "I would buy a good moisturiser, a lip balm and a bottle of SPF and call it done. Gift vouchers tick every box too. Nobody has ever complained about a skincare present, apart from my brother.", "What is the best skincare gift you have been given?", "GIFT", "Comment GIFT and tell me yours"),
    nv("Christmas party face check.", "Rate your look out of ten.", "Sparkle, lashes and a touch of highlighter. Put the filter on your day and leave your face as it is. Whatever you wear, you will look fabulous.", "What are you wearing to the party?", "SPARKLE", "Comment SPARKLE and describe the outfit"),
    nv("New year, new skin plan.", "What is yours?", "Keep it simple. One new product, one new habit and one booked appointment is plenty. Write it down and tell someone, which makes it far more likely to stick.", "What is your one thing for the new year?", "ONETHING", "Comment ONETHING and write it down"),
  ],
];
