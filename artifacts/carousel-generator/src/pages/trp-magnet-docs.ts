// The 20 lead magnet documents for Tailored Recruitment Partners (TRP).
// Number matches the image file in public/trp-magnets/NN.jpg and the Downloads folder.

export type Block =
  | { h: string; p?: string; items?: string[]; numbered?: boolean }
  | { h: string; p?: string; table: { head: string[]; rows: string[][] } }
  | { h: string; p?: string; calc: true };

export type MagnetDoc = {
  n: number;
  title: string;
  audience: "Employers" | "Candidates";
  word: string;
  slug?: string; // set when the download has its own landing page
  hook: string;
  blocks: Block[];
};

export const MAGNET_DOCS: MagnetDoc[] = [
  {
    n: 1, title: "The Bad Hire Cost Calculator", audience: "Employers", word: "COST", slug: "bad-hire-cost-calculator",
    hook: "A wrong hire never shows up as one line on an invoice. This sheet adds up the bits that hide.",
    blocks: [
      { h: "Work it out in two minutes", p: "Put in your own numbers and the total appears. Every figure comes from your own business, your salary and your time.", calc: true },
      { h: "The costs people forget", items: ["The team who quietly pick up the slack", "The customer who got a slower reply while someone was learning the job", "The manager who had a very long chat on a Friday afternoon", "The second round of recruiting, with the advert, the interviews and the waiting", "The confidence of the people who liked the last person"] },
      { h: "What to do with the total", items: ["Put it next to what a careful, slightly slower hire would have cost", "Write down the one question that would have spotted the problem at interview", "Add that question to your process for next time"] },
    ],
  },
  {
    n: 2, title: "The Job Advert Glow Up", audience: "Employers", word: "ADVERT", slug: "job-advert-glow-up",
    hook: "Ten swaps that turn a tired advert into one people actually reply to.",
    blocks: [
      { h: "Before and after", table: { head: ["Tired advert", "Glow up"], rows: [
        ["Fast paced environment", "We are busy on Mondays and calmer by Thursday. Here is what a normal week looks like."],
        ["Competitive salary", "Pay range stated plainly, with the benefits listed underneath."],
        ["Must be a team player", "You will share a small office with six people who cover for each other."],
        ["Duties include but are not limited to", "Your five main jobs, in plain words."],
        ["Apply now", "Send your CV, or ring us for a chat first. We answer the phone."],
        ["Looking for a rockstar", "Looking for someone calm, organised and good with people."],
      ] } },
      { h: "The five line advert", items: ["Job title people would type into a search", "Where it is, and how often they are in the office", "What the business does, in two lines", "What a good first month looks like", "The pay range and what happens next"] },
      { h: "Read it back", p: "Read the advert aloud as if you were the candidate. If you would not reply to it, rewrite the first two lines and try again." },
    ],
  },
  {
    n: 3, title: "15 Interview Questions That Get the Truth", audience: "Employers", word: "QUESTIONS", slug: "15-interview-questions",
    hook: "Rehearsed answers are easy to give. These questions need a real story.",
    blocks: [
      { h: "The 15", numbered: true, items: [
        "Tell me about a day at work that went wrong, and what you did next.",
        "What did you do last month that you are quietly proud of?",
        "Who was the hardest person you have worked with, and what did you learn?",
        "Tell me about a time you changed your mind.",
        "What would your last manager say you need a nudge on?",
        "How do you decide what to do first when everything is urgent?",
        "Tell me about a mistake you owned up to.",
        "What did you not enjoy in your last role?",
        "What does a good Monday look like for you?",
        "When did you last learn something new at work, and how?",
        "How do you like to be told when you are getting something wrong?",
        "What would make you leave a job within a year?",
        "Tell me about a time you helped a colleague who was not in your team.",
        "What question do you wish more interviewers asked you?",
        "What would you want us to know that your CV does not say?",
      ] },
      { h: "How to listen", items: ["A real story has names, places and a messy middle", "A rehearsed answer is tidy from the first word", "Silence is allowed. Count to five before you fill it", "Write down what they said, not what you thought of it"] },
    ],
  },
  {
    n: 4, title: "The First 90 Days Plan", audience: "Employers", word: "ONBOARD",
    hook: "The first week decides whether a new starter feels welcome. The first 90 days decide whether they stay.",
    blocks: [
      { h: "Before day one", items: ["Equipment, logins and a desk ready", "A named person to look after them", "A short message the week before saying who they will meet"] },
      { h: "Week one", items: ["A tour and introductions on the first morning", "A simple timetable for the five days", "A lunch with the team", "One small task finished by Friday", "A check in at the end of day three and a longer chat on Friday"] },
      { h: "Weeks two to four", items: ["Shadow the people they will work with", "Agree three things that a good first month looks like", "A weekly 20 minute catch up with their manager"] },
      { h: "Days 30 to 60", items: ["Hand over a piece of work that is properly theirs", "Ask what has surprised them, good and bad", "Write down what they have asked for and who is doing it"] },
      { h: "Days 60 to 90", items: ["A proper review in the diary, not squeezed in", "Ask what would make them stay another year", "Say thank you out loud"] },
    ],
  },
  {
    n: 5, title: "Yorkshire Salary Cheat Sheet", audience: "Employers", word: "PAY",
    hook: "A short method for checking what a role really pays before the advert goes live.",
    blocks: [
      { h: "Five places to look", items: ["Three live adverts for the same role within an hour of you", "Your own team, and what the next person up would expect", "A recruiter who places that role every month (we are happy to be that call)", "Your last two hires, and what they were offered", "The salary of the person who left"] },
      { h: "Fill this in for each role", table: { head: ["Role", "Lowest I found", "Highest I found", "What we offer", "Why"], rows: [["", "", "", "", ""], ["", "", "", "", ""], ["", "", "", "", ""], ["", "", "", "", ""]] } },
      { h: "Before you publish", items: ["Say the range in the advert", "List the benefits next to it, not three clicks away", "Decide now how far you can move for the right person", "Check again every six months, because the market does not wait"] },
      { h: "A word from us", p: "We keep a close eye on what roles are paying across Yorkshire. If you would like a quick benchmark for a vacancy, message Jill or Jane and we will talk it through." },
    ],
  },
  {
    n: 6, title: "The 10 Minute Hiring Audit", audience: "Employers", word: "AUDIT",
    hook: "Score your hiring process in ten minutes and find the one thing worth fixing first.",
    blocks: [
      { h: "Score yourself", p: "One point for each yes.", items: [
        "We reply to every applicant, even when the answer is no",
        "Our job descriptions have been updated in the last year",
        "We state the pay range in the advert",
        "Candidates hear from us within two working days of applying",
        "The whole process takes under three weeks",
        "Interviewers know the questions before the day",
        "We tell people the next step at the end of every interview",
        "Offers are made by phone first, then in writing",
        "New starters have equipment and a plan on day one",
        "We ask every leaver why they went",
      ] },
      { h: "Your score", table: { head: ["Score", "What it tells you"], rows: [
        ["0 to 3", "Good people are slipping away. Start with replying to every applicant."],
        ["4 to 6", "A solid base. Pick the slowest step and halve it."],
        ["7 to 9", "You are ahead of most. Look at the first week for new starters."],
        ["10", "Lovely. Ring us. We would like to meet you."],
      ] } },
    ],
  },
  {
    n: 7, title: "The Offer Letter Pack", audience: "Employers", word: "OFFER",
    hook: "A good candidate who says yes can still disappear. This pack keeps the yes warm.",
    blocks: [
      { h: "The phone call first", p: "Ring before you write. Something like: We would love you to join us. The salary is the figure we spoke about. When could you give us an answer? Then stop talking and let them respond." },
      { h: "The letter, in five parts", numbered: true, items: ["A warm opening line that says why you picked them", "Job title, start date and where they will work", "Salary, hours, holiday and notice period", "Anything they have to do before they start, such as references", "A thank you, and who to ring with questions"] },
      { h: "The follow up between yes and day one", items: ["A message within 24 hours of acceptance", "A short note from their new manager the following week", "An invitation to pop in for an informal hello before the start date, if they live nearby", "A check in the week before, with the first day timetable"] },
      { h: "Watch for", items: ["A candidate who goes quiet for more than three days", "A late request for a higher figure", "A phone call you get asked to move"] },
    ],
  },
  {
    n: 8, title: "The Counter Offer Survival Guide", audience: "Employers", word: "COUNTER",
    hook: "Your chosen candidate hands in their notice and their boss suddenly finds more money. Here is how to stay calm.",
    blocks: [
      { h: "See it coming", items: ["Ask at interview how they will feel if their current boss makes an offer", "Ask why they are looking, and write down the real reason", "Agree the resignation conversation with them before they have it"] },
      { h: "When it happens", numbered: true, items: ["Thank them for telling you straight away", "Ask what the counter offer is, and listen", "Go back to the reasons they gave you for leaving", "Remind them of what they are moving towards, not only away from", "Never raise your offer in a panic. Talk about the role"] },
      { h: "Questions worth asking them", items: ["Will the money change the reason you wanted to leave?", "How will it feel next time you want a pay rise?", "What would you tell a friend in your position?"] },
      { h: "Keep a second name warm", p: "Always have one runner up who is still interested. It is kind to them and it keeps the pressure off you." },
    ],
  },
  {
    n: 9, title: "The Ghosting Prevention Playbook", audience: "Employers", word: "GHOST",
    hook: "Candidates vanish for ordinary reasons. These touchpoints keep them in the room.",
    blocks: [
      { h: "Why people go quiet", items: ["Nobody told them the next step", "They had a better offer and felt awkward", "The process took longer than they could wait", "Nobody asked how they felt"] },
      { h: "The touchpoints", table: { head: ["When", "What to do"], rows: [
        ["Within 2 days of applying", "Reply, even if it is only to say you have it"],
        ["After every interview", "Tell them the next step and the date"],
        ["Between interview and offer", "A short message, even if nothing has changed"],
        ["After they say yes", "A note from their new manager"],
        ["Notice period", "A fortnightly check in"],
        ["The week before they start", "The first day timetable"],
      ] } },
      { h: "A script for the quiet ones", p: "Hello, I wanted to check that all is well. If something has changed, that is completely fine, and I would rather know. Either way, I am here if you want a chat." },
    ],
  },
  {
    n: 10, title: "Hiring Timeline Planner", audience: "Employers", word: "TIMELINE",
    hook: "Count back from the day you need someone and see when you really have to start.",
    blocks: [
      { h: "Work backwards", table: { head: ["Step", "Usual time", "Your dates"], rows: [
        ["Day the new person starts", "", ""],
        ["Notice period", "1 to 3 months for many roles", ""],
        ["Offer, references and checks", "1 to 2 weeks", ""],
        ["Second interviews", "1 week", ""],
        ["First interviews", "1 week", ""],
        ["Shortlisting", "3 to 5 days", ""],
        ["Advert live", "2 weeks", ""],
        ["Job description and pay agreed", "1 week", ""],
      ] } },
      { h: "Add the real life", items: ["School holidays and the weeks everyone is away", "Bank holidays", "Your year end or busiest month", "The person who signs it all off being on holiday"] },
      { h: "The sum", p: "Add the notice period to the rest and you will usually find that the right time to start looking was a few weeks ago. The second best time is today." },
    ],
  },
  {
    n: 11, title: "The Exit Interview Question Bank", audience: "Employers", word: "STAY",
    hook: "Twenty questions that find out why people really leave, so you can fix it for the ones who stay.",
    blocks: [
      { h: "Before you start", items: ["Ask somebody who was not their manager", "Choose a quiet room and a calm time", "Tell them nothing will be held against them"] },
      { h: "The questions", numbered: true, items: [
        "What made you start looking?", "What made you say yes to the new role?", "What did you enjoy most here?", "What did you enjoy least?",
        "Did the job turn out to be what you expected?", "How was your relationship with your manager?", "Did you feel your work was noticed?", "Did you have what you needed to do the job well?",
        "Was there a point where you nearly left earlier?", "What would have changed your mind?", "How did you find the pay and benefits?", "Were there chances to learn and grow?",
        "How was the workload?", "How was the culture in your team?", "What do you wish we had known sooner?", "What would you change tomorrow if it were up to you?",
        "Would you recommend us to a friend?", "Would you ever come back?", "Is there anyone here who deserves a thank you?", "Is there anything else you would like to say?",
      ] },
      { h: "After the interview", items: ["Write up the three themes that come up most", "Share them with the leadership team", "Choose one change and put a date on it"] },
    ],
  },
  {
    n: 12, title: "Employer Brand Mini Audit", audience: "Employers", word: "BRAND",
    hook: "Candidates look you up before they apply. See what they see.",
    blocks: [
      { h: "Spend 15 minutes as a candidate", numbered: true, items: [
        "Search your business name. What comes up first?",
        "Open your LinkedIn page. Does it say what you do and who works there?",
        "Look at your last five posts. Would you want to work with the people in them?",
        "Read your reviews. Are they answered?",
        "Open your careers page, or the place you advertise. Can you find it in two clicks?",
        "Read your latest job advert out loud",
        "Ask someone outside the business what they think you do",
      ] },
      { h: "Score each out of five", table: { head: ["Area", "Score", "One fix"], rows: [["Search results", "", ""], ["LinkedIn page", "", ""], ["Social posts", "", ""], ["Reviews", "", ""], ["Careers page", "", ""], ["Job adverts", "", ""]] } },
      { h: "Quick wins", items: ["Put real photos of your real team on the page", "Reply to every review, even the grumpy ones", "Add a line about what a normal week feels like"] },
    ],
  },
  {
    n: 13, title: "The 20 Point CV Makeover Checklist", audience: "Candidates", word: "CV",
    hook: "Twenty small fixes that help a busy reader see you in the first six seconds.",
    blocks: [
      { h: "The top of the page", items: ["Your name, town, phone number and email, spelled correctly", "A two line profile saying who you are and what you want", "No photo, date of birth or home address needed", "A job title that matches the kind of role you want"] },
      { h: "Your experience", items: ["Latest role first, with dates", "Each role shows one result, with a number if you have one", "Start sentences with a verb such as led, built, fixed or saved", "Cut anything older than 15 years down to a line", "Explain any gap in one honest sentence", "Words from the advert used truthfully"] },
      { h: "Skills and education", items: ["Skills listed near the top, not hidden on page two", "Qualifications with the year", "Training you have done recently"] },
      { h: "Finish", items: ["Two pages at most", "One clear font, size 10 or 11", "No spelling mistakes, read it aloud once", "Saved as a PDF with your name in the file name", "A friend has read it", "A version saved for each type of role you apply for"] },
    ],
  },
  {
    n: 14, title: "LinkedIn Headline and About Swipe File", audience: "Candidates", word: "LINKEDIN",
    hook: "Fill in the blanks and your profile sounds like you, in about ten minutes.",
    blocks: [
      { h: "Headline templates", items: ["[Job title] helping [who you help] to [what you help them do]", "[Job title] in [sector] | [one thing you are known for]", "[Job title] who loves [thing] and is good at [thing]", "Open to [type of role] in [area]"] },
      { h: "About section template", numbered: true, items: [
        "Line one: who you are and what you do, in plain words",
        "Line two: who you do it for and what changes because of you",
        "Line three: one proud moment, with a number",
        "Line four: what you care about at work",
        "Line five: how to get in touch",
      ] },
      { h: "A worked example", p: "I help small businesses keep their books tidy so the owners can sleep. Over the last eight years I have looked after the accounts for more than 30 local firms and cut one client's month end from ten days to three. I love a clean spreadsheet and a calm Friday afternoon. If you need a hand with payroll or accounts, send me a message." },
      { h: "Tidy up", items: ["A clear photo where you are smiling", "A banner that says what you do", "Your location and the type of role you want", "Three skills at the top"] },
    ],
  },
  {
    n: 15, title: "The Interview Nerves Rescue Kit", audience: "Candidates", word: "NERVES",
    hook: "Nerves are normal. This is the kit we hand to people in the car park.",
    blocks: [
      { h: "The night before", items: ["Lay out your clothes, CV and a pen", "Check the route and where you will park", "Write down your three best examples", "Go to bed 30 minutes earlier than usual"] },
      { h: "The 4 minute reset", numbered: true, items: ["Sit in the car and breathe in for four, out for six, five times", "Roll your shoulders back and down", "Say your name and the job title out loud", "Remind yourself that you are also interviewing them", "Walk in 10 minutes early"] },
      { h: "Five answers to rehearse", items: ["Tell me about yourself, in under a minute", "Why this job?", "Tell me about a time you solved a problem", "What are you most proud of?", "Do you have any questions for us?"] },
      { h: "Questions you can ask", items: ["What does a good first month look like?", "How would you describe the team?", "What would make someone really successful here?", "What happens next?"] },
      { h: "If your mind goes blank", p: "Say: Could I take a second to think about that? Nobody minds. Take a sip of water and begin again." },
    ],
  },
  {
    n: 16, title: "The Pay Rise Script Pack", audience: "Candidates", word: "RAISE",
    hook: "Word for word scripts for asking for more, and for what to say when the answer is not yet.",
    blocks: [
      { h: "Before you ask", items: ["Write down three things you have done in the last year, with numbers", "Find out what similar roles pay", "Decide the figure you want and the lowest you would accept", "Book a proper meeting, not a corridor chat"] },
      { h: "Asking", p: "I have really enjoyed this year, and I am proud of what I have done, including [result]. I would like to talk about my salary. Based on what I am doing and what the market is paying, I would like to ask for [figure]." },
      { h: "If they say they need to think", p: "Of course. When could we pick this up again? I would like to put a date in the diary." },
      { h: "If they say no", p: "I understand. What would I need to do to get to that figure, and by when? Could we agree it in writing?" },
      { h: "If they offer less", p: "Thank you. That is helpful. Could you tell me how you reached that figure? I would like to see whether there is a way to meet in the middle, perhaps with a review in six months." },
      { h: "After the meeting", items: ["Send a short thank you email with what you agreed", "Put the review date in your diary", "Keep a note of wins so the next conversation is easy"] },
    ],
  },
  {
    n: 17, title: "The Returners Guide", audience: "Candidates", word: "RETURN",
    hook: "Going back to work after a break takes courage. Here is how to make it feel doable.",
    blocks: [
      { h: "Start with what you have", items: ["List everything you did during the break, from running the PTA to caring for family. These are real skills", "List what you did before the break, with results", "Write down the type of day you want your working week to look like"] },
      { h: "Your CV and the gap", items: ["Put the break in one honest line, with the years", "Put a skills summary at the top", "Include any courses, volunteering or projects", "Do not apologise for it"] },
      { h: "What to say at interview", p: "I took time out to care for my family. I am now ready to come back, and I have kept my skills up through [course or activity]. I am looking for [type of role] where I can [what you will do well]." },
      { h: "Ease back in", items: ["Ask about part time, hybrid and term time roles", "Consider temporary or contract work as a way back in", "Talk to a recruiter who knows local employers who welcome returners", "Give yourself a month to find your feet"] },
    ],
  },
  {
    n: 18, title: "Job Advert Decoder", audience: "Candidates", word: "DECODE",
    hook: "What the words in the advert often mean, and which ones deserve a question.",
    blocks: [
      { h: "The decoder", table: { head: ["The advert says", "It might mean", "Ask"], rows: [
        ["Fast paced", "Very busy, sometimes chaotic", "What does a typical day look like?"],
        ["Wear many hats", "A small team with a lot to do", "What would my first three priorities be?"],
        ["Competitive salary", "A figure they would rather not say", "What is the range?"],
        ["Family atmosphere", "Close team, possibly informal", "How are decisions made?"],
        ["Self starter", "Little training", "How will I be supported in the first month?"],
        ["Flexible hours", "Could be good, could be on call", "What are the core hours?"],
        ["Unlimited holiday", "May mean you take less", "How many days did people take last year?"],
        ["Immediate start", "They are in a hurry", "Why has the role come up?"],
      ] } },
      { h: "Green flags", items: ["Pay stated clearly", "Clear duties and a named manager", "A real process with dates", "Benefits listed in full"] },
      { h: "Red flags worth a closer look", items: ["No pay, no location and no name", "The same role advertised again and again", "A very long list of requirements for an entry level job"] },
    ],
  },
  {
    n: 19, title: "Which Career Suits You Quiz", audience: "Candidates", word: "QUIZ",
    hook: "Ten quick questions to find the kind of work that fits the way you like to spend your days.",
    blocks: [
      { h: "Pick the answer closest to you", p: "Choose A, B, C or D for each one and keep a tally.", numbered: true, items: [
        "On a good day I mostly... A) fix a problem B) talk to people C) make something tidy D) come up with something new",
        "At a team meeting I am the one who... A) keeps us on time B) makes everyone feel included C) checks the detail D) has the idea nobody expected",
        "I feel proudest when... A) the job is finished B) someone says thank you C) there are no errors D) people ask how I thought of that",
        "My ideal desk is... A) busy and practical B) near other people C) quiet and organised D) a bit messy and full of ideas",
        "When something goes wrong I... A) get on with it B) ring someone C) check what happened D) look for another way",
        "I am most comfortable with... A) tools and tasks B) conversations C) numbers and lists D) words and pictures",
        "I would hate to... A) sit still all day B) work alone C) rush D) do the same thing twice",
        "I learn best by... A) doing B) talking C) reading D) trying things out",
        "Friends would say I am... A) reliable B) warm C) careful D) creative",
        "The Sunday evening feeling I want is... A) I got things done B) I did some good C) everything is in order D) I made something",
      ] },
      { h: "Your result", table: { head: ["Mostly", "You might enjoy"], rows: [
        ["A", "Practical and operational work, such as logistics, facilities, engineering, production and project delivery"],
        ["B", "People focused work, such as HR, recruitment, customer service, account management and care"],
        ["C", "Detail and accuracy, such as finance, payroll, procurement, compliance and administration"],
        ["D", "Creative and ideas work, such as marketing, design, content and business development"],
      ] } },
      { h: "Next step", p: "This is a starting point. If your answer surprised you, we would love to hear which one it was." },
    ],
  },
  {
    n: 20, title: "The Notice Period Handbook", audience: "Candidates", word: "RESIGN",
    hook: "How to leave well, handle the counter offer and keep your reputation shiny.",
    blocks: [
      { h: "Before you resign", items: ["Check your contract for the notice period", "Have your new offer in writing", "Know what you will say if you are asked to stay"] },
      { h: "The resignation", numbered: true, items: ["Ask for a private meeting with your manager", "Say it clearly and kindly in the first minute", "Thank them for what you have learned", "Hand over a short, dated letter", "Agree who will be told, and when"] },
      { h: "If a counter offer comes", p: "Thank them and say you will think it over. Go back to the reasons you started looking. If more money would not change them, you already know your answer." },
      { h: "Your notice period", items: ["Make a handover list for your replacement", "Finish what you can and be honest about what you cannot", "Say proper goodbyes and keep in touch with people you like", "Stay professional until the last day"] },
      { h: "Your first week in the new job", items: ["Learn names first", "Ask lots of questions", "Say yes to the lunch invitation", "Write down what you notice before you get used to it"] },
    ],
  },
];
