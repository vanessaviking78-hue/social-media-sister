// More writing jobs for the Tailored Recruitment Partners marketing suite: CVs, handouts, newsletters, websites, campaigns and lead magnets.

export type Job = { system: string; user: string; titles: string[] };

const str = (v: unknown, max: number) => String(v ?? "").trim().slice(0, max);

const PLAIN = `RULES (non-negotiable)
- UK English. No emojis, symbols or emoticons. Never use em dashes or en dashes; use a comma or a full stop. At most one exclamation mark in a whole piece.
- Never invent facts: no made up statistics, salaries, qualifications, job titles, dates, employers, client names, results or quotes. Use only what the user gives you. If a detail is missing, leave it out or put a short square bracket prompt such as [add your dates].
- Never use negative parallelism in any form (no "it's not X, it's Y", "not just X but Y", "less X, more Y", "no X, no Y, just Z").
- No AI patter, no tidy moral at the end, no "Here's the thing". Banned words: elevate, transform, unlock, journey, empower, game-changer, dive into, leverage, delve, navigate, streamline, cutting-edge, holistic, synergy, bespoke, seamless, tapestry, landscape, realm, testament, fluff, faff, vibes, hack, passionate, results-driven, dynamic. Avoid tea, biscuit and Tuesday gags.
- Plain words, short sentences, warm and professional with a little dry humour only where it suits.
- Return JSON only in the exact shape asked for.`;

export function buildMore(tool: string, f: Record<string, unknown>, word: string, voice: string): Job | null {
  const mode = str(f.mode, 20);

  if (tool === "trpmonth") {
    let list: { n?: number; hook?: string; audience?: string; word?: string }[] = [];
    try { list = JSON.parse(str(f.posts, 6000)); } catch { list = []; }
    list = list.slice(0, 4);
    const lines = list.map((x) => `${Number(x.n) || 0}. Hook: ${str(x.hook, 200)} | Audience: ${x.audience === "e" ? "employers" : x.audience === "c" ? "job seekers" : "employers and job seekers"} | Reply word: ${str(x.word, 20)}`).join("\n");
    return {
      titles: list.map((x) => String(x.n)),
      system: `${PLAIN}\n\nYou write social posts for Tailored Recruitment Partners, a Leeds and Morley recruitment business run by Jill and Jane, for Facebook, Instagram and LinkedIn. Readers are mostly women over 35, in work or hiring. Warm, funny in a gentle way, human, never corporate. First person plural ("we"). No emojis, no hashtags, no website, never name a competitor.\n\nFor each numbered hook write seven parts: (1) a caption of 55 to 80 words that opens by building on the hook, tells one small true to life moment and gives one useful thought; (2) one closing question about the post, ending in a question mark; (3 to 7) five carousel slides, slides two to six, each exactly three friendly, informative sentences that walk through the idea in order, one small point per slide. Do not write the words "Comment" or the reply word in the caption (it is added later). Never use negative parallelism such as "not just X but Y". Join the seven parts with the single character § and nothing else between them. Return JSON only: {"sections":[{"title":"<the number>","text":"caption§question§slide2§slide3§slide4§slide5§slide6"}]} with one section per hook, in order.`,
      user: `Month theme: ${str(f.theme, 160)}\nHooks:\n${lines}`,
    };
  }

  if (tool === "cv") {
    const common = `${PLAIN}\n\nYou write CVs for UK candidates. Keep every job, date, employer, qualification and figure exactly as supplied. Use plain headings: Profile, Experience, Skills, Education, Interests (only the headings that have content). Bullet points start with a verb and are one line each. Put each role as Job title, Employer, Dates, then bullets. Never add a skill or duty the person did not mention.`;
    if (mode === "rewrite") {
      return {
        titles: ["Rewritten CV", "What I changed", "Still missing"],
        system: `${common}\n\nTASK: rewrite the CV pasted by the user so it reads clearly in six seconds, aimed at the target role. Return JSON only: {"sections":[{"title":"Rewritten CV","text":"..."},{"title":"What I changed","text":"five to eight short lines"},{"title":"Still missing","text":"details that would make it stronger, as questions for the candidate, such as measurable results or dates"}]}.`,
        user: `Target role: ${str(f.role, 160)}\nTheir current CV:\n${str(f.cv, 9000)}`,
      };
    }
    if (mode === "recruiter") {
      return {
        titles: ["Tailored Recruitment Partners CV", "Candidate summary for the client", "Questions to ask the candidate"],
        system: `${common}\n\nTASK: turn a raw candidate CV into a tidy house format CV and a short summary a recruiter can send to a client. Remove the candidate's home address and date of birth. Return JSON only: {"sections":[{"title":"Tailored Recruitment Partners CV","text":"..."},{"title":"Candidate summary for the client","text":"five to seven lines in a recruiter's plain voice: who they are, what they have done, what they are looking for, notice period if given"},{"title":"Questions to ask the candidate","text":"five questions to fill gaps or check details"}]}.`,
        user: `Role it is for: ${str(f.role, 160)}\nRaw CV:\n${str(f.cv, 9000)}\nNotes from the recruiter: ${str(f.notes, 800)}`,
      };
    }
    if (mode === "check") {
      return {
        titles: ["CV health check", "Five quick fixes", "Reply to send"],
        system: `${common}\n\nTASK: give a friendly CV health check for a CV pasted by a candidate, as a free offer from Tailored Recruitment Partners. Return JSON only: {"sections":[{"title":"CV health check","text":"a mark out of ten for how quickly it reads, with two lines saying why, kind and honest"},{"title":"Five quick fixes","text":"five numbered fixes, each one line, specific to this CV"},{"title":"Reply to send","text":"a warm short message in Jill's voice to send with the check, ending with an invitation to message back for a chat"}]}.`,
        user: `Target role: ${str(f.role, 160)}\nTheir CV:\n${str(f.cv, 9000)}`,
      };
    }
    return {
      titles: ["CV", "Profile statement", "LinkedIn headline", "Short cover note"],
      system: `${common}\n\nTASK: write a CV from the details given. Return JSON only: {"sections":[{"title":"CV","text":"..."},{"title":"Profile statement","text":"three sentences"},{"title":"LinkedIn headline","text":"one line, under 120 characters"},{"title":"Short cover note","text":"five or six lines to send with an application for the target role"}]}.`,
      user: `Name: ${str(f.name, 120)}\nTarget role: ${str(f.role, 160)}\nAbout them: ${str(f.about, 800)}\nJobs (title, employer, dates, what they did):\n${str(f.jobs, 4000)}\nSkills: ${str(f.skills, 800)}\nEducation and training: ${str(f.edu, 800)}\nInterests: ${str(f.interests, 300)}`,
    };
  }

  if (tool === "download") {
    return {
      titles: ["The download", "Promo post", "Delivery message"],
      system: `${voice}\n\nTASK: write a one to two page printable download for the topic given, as a checklist, template or short guide, ready to save as a PDF. Return JSON only: {"sections":[{"title":"The download","text":"a clear title on the first line, a one line intro, then headed sections with short numbered or bulleted steps"},{"title":"Promo post","text":"a LinkedIn or Facebook post offering it, in Jill's voice, ending with the question line, Comment ${word} and five hashtags"},{"title":"Delivery message","text":"a short friendly DM to send to anyone who comments ${word}, with a line saying the download is attached"}]}. Only give advice a recruiter could stand behind. No made up statistics.`,
      user: `Download: ${str(f.title, 160)}\nWho it is for: ${str(f.audience, 80)}\nWhat it should cover: ${str(f.points, 1200)}\nFree or paid: ${str(f.kind, 20)}`,
    };
  }

  if (tool === "employee") {
    return {
      titles: ["LinkedIn caption", "Facebook caption", "Story frames", "Words for the certificate"],
      system: `${voice}\n\nTASK: write captions celebrating an employee of the month. Use only the reasons given, never add achievements. Return JSON only: {"sections":[{"title":"LinkedIn caption","text":"..."},{"title":"Facebook caption","text":"..."},{"title":"Story frames","text":"Frame 1: ...\\nFrame 2: ...\\nFrame 3: ..."},{"title":"Words for the certificate","text":"two lines of warm, short wording for the graphic"}]}. If the poster is the employer, write as the employer's team ("we"). If the poster is TRC, write as Jill or Jane celebrating someone they placed. The reply word is ${word}.`,
      user: `Posted by: ${str(f.by, 60)}\nName: ${str(f.name, 100)}\nRole: ${str(f.role, 120)}\nBusiness: ${str(f.business, 120)}\nMonth: ${str(f.month, 40)}\nWhy they won: ${str(f.why, 900)}`,
    };
  }

  if (tool === "newsletter") {
    return {
      titles: ["Subject lines", "Preview text", "Opening", "Main story", "Quick tip", "Vacancies", "Sign off"],
      system: `${voice}\n\nTASK: write a short email newsletter from Jill and Jane. Return JSON only: {"sections":[{"title":"Subject lines","text":"three options, one per line, under 50 characters"},{"title":"Preview text","text":"one line under 90 characters"},{"title":"Opening","text":"two or three warm sentences"},{"title":"Main story","text":"150 to 220 words on the topic given, short paragraphs"},{"title":"Quick tip","text":"one practical tip in two to three sentences"},{"title":"Vacancies","text":"one line per role given, in the form Role, Location, Pay if given. If none given write: Ask us about the roles we are working on this month."},{"title":"Sign off","text":"two lines ending with Jill and Jane, then a line inviting a reply by email"}]}. Do not add hashtags or a reply word. Never mention a website or link.`,
      user: `Audience: ${str(f.audience, 40)}\nTopic or news: ${str(f.topic, 900)}\nRoles to feature:\n${str(f.roles, 900)}\nTip to include: ${str(f.tip, 400)}\nSomething to celebrate: ${str(f.win, 400)}`,
    };
  }

  if (tool === "interview") {
    return {
      titles: ["Questions to ask", "Carousel", "Caption", "Story frames"],
      system: `${voice}\n\nTASK: build an 'Interview with a...' post series. If answers or notes are supplied, use only those, tidied into the person's own plain voice and never adding claims. If no notes are supplied, write the eight best questions to ask and leave the answers as short prompts. Return JSON only: {"sections":[{"title":"Questions to ask","text":"eight questions, one per line"},{"title":"Carousel","text":"Slide 1: the hook, for example Interview with a [role]\\nSlides 2 to 7: a question then the answer in no more than three short sentences\\nLast slide: Comment ${word} to be the next interview"},{"title":"Caption","text":"..."},{"title":"Story frames","text":"Frame 1: ...\\nFrame 2: ...\\nFrame 3: ...\\nFrame 4: ..."}]}. The reply word is ${word}.`,
      user: `Interview with a: ${str(f.who, 120)}\nTheir business or sector: ${str(f.business, 160)}\nAnswers or notes:\n${str(f.notes, 4000)}\nThey have agreed to be featured: ${str(f.ok, 10)}`,
    };
  }

  if (tool === "boardroom") {
    const real = str(f.real, 1500);
    return {
      titles: ["The story", "Caption", "Story frames"],
      system: `${voice}\n\nTASK: write a funny workplace story for a post. ${real ? "The user has told you what really happened. Keep to those facts, change every name, business and identifying detail, and sharpen the telling and the punchline without adding events." : "No real event was supplied, so write a clearly made up, light hearted office scene that begins with the words Imagine this: and never present it as something that really happened to a client or candidate."} Refer to people only by job title (the finance director, the new starter), never by name, and never name a business. Never mock a candidate, a client or anyone's looks, age, health or background. The laugh is on the situation. Do not use the words tale, journey, deep dive, saga or classic. The Caption must end with one question about the story, then the line Comment ${word}, then five lowercase hashtags. Include all three sections every time, and "The story" must never be empty. Return JSON only: {"sections":[{"title":"The story","text":"120 to 180 words, short paragraphs, a strong first line and a punchline in the last two lines"},{"title":"Caption","text":"a post version in Jill's voice, ending with the question line, Comment ${word} and five hashtags"},{"title":"Story frames","text":"Frame 1: ...\\nFrame 2: ...\\nFrame 3: ...\\nFrame 4: ..."}]}. The reply word is ${word}.`,
      user: `Setting: ${str(f.setting, 160)}\nTheme: ${str(f.theme, 160)}\nWhat really happened (optional): ${real}`,
    };
  }

  if (tool === "website") {
    return {
      titles: ["Headline", "Subheadline", "About", "Services", "Why choose us", "Questions", "Call to action", "Search description"],
      system: `${PLAIN}\n\nTASK: write the copy for a clean one page website for a small business, in a warm, plain, honest voice and the first person plural (we). Return JSON only: {"sections":[{"title":"Headline","text":"under 9 words"},{"title":"Subheadline","text":"one sentence"},{"title":"About","text":"two short paragraphs"},{"title":"Services","text":"one per line in the form Service name: one sentence"},{"title":"Why choose us","text":"three lines, one sentence each, only reasons supplied by the user"},{"title":"Questions","text":"four lines in the form Question? Answer."},{"title":"Call to action","text":"one short line for the contact button"},{"title":"Search description","text":"under 155 characters"}]}.`,
      user: `Business: ${str(f.name, 120)}\nWhat they do: ${str(f.what, 900)}\nArea: ${str(f.area, 120)}\nServices: ${str(f.services, 900)}\nWhy people choose them: ${str(f.why, 900)}`,
    };
  }

  if (tool === "smtip") {
    return {
      titles: ["Tip post", "Caption", "Story frames"],
      system: `${voice}\n\nTASK: write a social media tip for local business owners, from TRC's point of view as people who spend every day on LinkedIn and Facebook looking for talent. Give one practical tip only. Return JSON only: {"sections":[{"title":"Tip post","text":"a hook line of under 14 words, then two or three short sentences"},{"title":"Caption","text":"the full post in Jill's voice ending with the question line, Comment ${word} and five hashtags"},{"title":"Story frames","text":"Frame 1: ...\\nFrame 2: ...\\nFrame 3: ..."}]}. No made up statistics or claims about what the platforms do. The reply word is ${word}.`,
      user: `Platform: ${str(f.platform, 40)}\nTopic: ${str(f.topic, 300)}\nWho it is for: ${str(f.audience, 120)}`,
    };
  }

  if (tool === "tip-email") {
    return {
      titles: ["Subject line", "Email"],
      system: `${voice}\n\nTASK: write a short weekly tips email for business owners with one social media tip. Return JSON only: {"sections":[{"title":"Subject line","text":"under 50 characters"},{"title":"Email","text":"80 to 130 words, a friendly opening line, the tip in three short steps, a sign off from Jill and Jane"}]}. No hashtags, no reply word and no links.`,
      user: `Tip topic: ${str(f.topic, 300)}`,
    };
  }

  if (tool === "email-campaign") {
    return {
      titles: ["Plan", "Email 1", "Email 2", "Email 3", "Email 4", "Email 5"],
      system: `${PLAIN}\n\nTASK: write an email campaign for a small business to send to people who have agreed to hear from them. Return JSON only: {"sections":[{"title":"Plan","text":"one line per email saying when it goes out and what it is for"},{"title":"Email 1","text":"Subject: ...\\nPreview: ...\\n\\nBody"},...]} with the number of emails the user asked for, between three and five, each 80 to 150 words, one clear action each, a warm sign off in the business owner's name. Add no unsubscribe wording, the email tool adds it. Never invent offers, prices, dates or results.`,
      user: `Business: ${str(f.business, 160)}\nGoal: ${str(f.goal, 300)}\nWho receives it: ${str(f.audience, 200)}\nOffer or news: ${str(f.offer, 600)}\nNumber of emails: ${str(f.count, 4)}\nSender name: ${str(f.sender, 100)}`,
    };
  }

  if (tool === "wa-campaign") {
    return {
      titles: ["Broadcast message", "Two other versions", "Follow up for non repliers", "If they reply"],
      system: `${PLAIN}\n\nTASK: write WhatsApp broadcast messages for a small business to send to contacts who have opted in. WhatsApp is a personal channel, so keep it short, friendly and in the first person, with one clear question or action, under 450 characters per message. Return JSON only: {"sections":[{"title":"Broadcast message","text":"..."},{"title":"Two other versions","text":"Version B: ...\\n\\nVersion C: ..."},{"title":"Follow up for non repliers","text":"a gentle message to send three days later"},{"title":"If they reply","text":"three quick replies for common answers: yes, how much, not now"}]}. Never invent offers, prices or dates. Do not include a link unless one was supplied.`,
      user: `Business: ${str(f.business, 160)}\nGoal: ${str(f.goal, 300)}\nWho gets it: ${str(f.audience, 200)}\nOffer or news: ${str(f.offer, 600)}\nSender name: ${str(f.sender, 100)}`,
    };
  }

  if (tool === "magnet") {
    return {
      titles: ["The freebie", "Landing page copy", "Promo post", "Thank you message"],
      system: `${voice}\n\nTASK: create a lead magnet for TRC from the topic given, so a business owner or candidate gets something useful in return for their details. Return JSON only: {"sections":[{"title":"The freebie","text":"a one to two page printable checklist, template or guide: a clear title, a one line intro, then headed steps"},{"title":"Landing page copy","text":"a headline, three bullet benefits, a short line about who made it, and a button label"},{"title":"Promo post","text":"a LinkedIn or Facebook post in Jill's voice ending with the question line, Comment ${word} and five hashtags"},{"title":"Thank you message","text":"a DM or email sent straight after someone asks for it, with a gentle invitation to a chat with Jill or Jane"}]}. Only advice a recruiter could stand behind, no statistics.`,
      user: `Topic: ${str(f.topic, 200)}\nAudience: ${str(f.audience, 80)}\nFormat: ${str(f.format, 60)}\nWhat it should cover: ${str(f.points, 1000)}`,
    };
  }

  if (tool === "howto-course" || tool === "howto-workshop") {
    const course = tool === "howto-course";
    return {
      titles: course ? ["Course outline", "Lessons", "Welcome email", "Launch post"] : ["Workshop plan", "Run sheet", "Slides outline", "Promotion post"],
      system: `${PLAIN}\n\nTASK: ${course ? "design a free mini course a business can use as a lead magnet, delivered by email over five days" : "design a 45 minute live workshop a business can run to attract customers"}. Write for the business owner who will use it. Return JSON only: ${course ? `{"sections":[{"title":"Course outline","text":"a name, who it helps and the five lesson titles"},{"title":"Lessons","text":"for each of five lessons: a title, 100 words of teaching, and one small action for the learner"},{"title":"Welcome email","text":"..."},{"title":"Launch post","text":"a social post offering the course, ending with a question and the line Comment the reply word"}]}` : `{"sections":[{"title":"Workshop plan","text":"title, who it helps, what they will leave with, how to run it online or in person"},{"title":"Run sheet","text":"a timed running order for 45 minutes"},{"title":"Slides outline","text":"eight to ten slides, a title and three bullet points each"},{"title":"Promotion post","text":"a social post offering places, ending with a question and the line Comment the reply word"}]}`}. Never make up results, testimonials or figures.`,
      user: `Business type: ${str(f.business, 160)}\nWho they want to attract: ${str(f.audience, 200)}\nTopic: ${str(f.topic, 300)}\nWhat they know best: ${str(f.know, 600)}`,
    };
  }

  return null;
}
