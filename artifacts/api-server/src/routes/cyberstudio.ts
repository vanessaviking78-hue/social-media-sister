import { Router, type IRouter, type Request, type Response } from "express";
import { openai } from "@workspace/integrations-openai-ai-server";
import { clientProfileContextByPreset } from "./client-profiles";
import { captionVoice } from "./caption-generator";
import { HOUSE_VOICE } from "../lib/houseRules";

// CYBERSTUDIO: writes the hook shortlist (by category) and then the 7 slide copy plus the caption for each approved hook.

const router: IRouter = Router();

const CATEGORIES = ["educational", "funny", "stoic", "treatment", "clinician"] as const;
type Category = (typeof CATEGORIES)[number];

const clean = (t: string) => String(t ?? "").replace(/(\d)[–—](\d)/g, "$1-$2").replace(/\s*[—–]\s*/g, ", ").replace(/,\s*,/g, ",").replace(/\p{Extended_Pictographic}/gu, "").replace(/[ \t]+\n/g, "\n").trim();

const CATEGORY_BRIEF: Record<Category, string> = {
  educational: "EDUCATIONAL: a genuinely useful, friendly fact, tip or myth put right that a woman over 35 would save or share. Compliance safe, no claims.",
  funny: "FUNNY: warm observational humour she has lived (mirror moments, getting ready, ageing, being a woman who juggles everything). Written in the clinic's own personality. If the voice is professional only, make it light and wry instead of jokey.",
  stoic: "STOIC: calm, grounded wisdom for women about confidence, ageing well, self-worth, not carrying everyone else's stuff, small daily choices. Warm and wise, never preachy, no quotes from named people.",
  treatment: "TREATMENT: about one named treatment from the list given, fun and positive, curiosity first. Use the treatment name in plain words. No guaranteed results, no medical claims.",
  clinician: "CLINICIAN: about the clinician herself, drawn ONLY from the client details provided (their story, personality, likes, how they work, why they do it). ALWAYS written in the first person (I, my, me), never she, her or the clinic's name. Never invent a fact. If there is nothing true to use, return fewer of these.",
};

const HOOK_RULES = `HOOK RULES
- Every hook is scroll stopping, fun and positive. It makes her smile, nod or want to read on. No doom, no fear, no shaming, no "you're doing it wrong".
- 8 to 18 words, one thought, plain spoken like a friend, never salesy. UK spelling. No emojis. No em dashes or en dashes.
- Never use negative parallelism (no "it's not X, it's Y", "not just X", "less X more Y"). State the positive thing.
- Never mention Botox, anti-wrinkle, wrinkles, lines, prescription medicines, needles, injectables or a website.
- No tea, cuppa or biscuit jokes. No "Tuesday" gags. No "Tag a friend".
- No invented statistics, results or client numbers. Never name a framework or person.
- Do not repeat or lightly reword any hook in the AVOID list.`;

async function ask(system: string, user: string, maxTokens: number): Promise<any> {
  const completion = await openai.chat.completions.create({
    model: "gpt-4o",
    messages: [{ role: "system", content: system }, { role: "user", content: user }],
    temperature: 0.95,
    max_tokens: maxTokens,
    response_format: { type: "json_object" },
  });
  const raw = completion.choices[0]?.message?.content ?? "{}";
  try { return JSON.parse(raw); } catch { return {}; }
}

router.post("/cyberstudio/hooks", async (req: Request, res: Response) => {
  try {
    const b = req.body as { presetId?: number; clientName?: string; area?: string; treatments?: string[]; avoid?: string[]; mix?: Partial<Record<Category, number>>; extra?: number };
    const clientName = String(b.clientName ?? "").trim();
    if (!clientName) { res.status(400).json({ error: "Client is required" }); return; }
    const mix = b.mix ?? {};
    const want = (c: Category) => Math.max(0, Math.min(30, Math.round(((Number(mix[c]) || 0) * 2) + (Number(b.extra) || 0))));
    const treatments = (b.treatments ?? []).filter(Boolean).slice(0, 30);
    const profile = await clientProfileContextByPreset(b.presetId);
    const voice = captionVoice(clientName, HOUSE_VOICE);
    const system = `You write scroll stopping Instagram carousel hooks for ${clientName}, an aesthetics clinic${b.area ? ` in ${b.area}` : ""}. Write in the first person as the clinician.

VOICE: ${voice.tonePrompt}${profile}

${HOOK_RULES}

CATEGORIES (write exactly the number asked for each, no more):
${CATEGORIES.map((c) => `- ${CATEGORY_BRIEF[c]}`).join("\n")}

TREATMENTS THIS CLIENT OFFERS: ${treatments.length ? treatments.join(", ") : "none listed, so write general treatment hooks about a skin or face treatment without naming a prescription product"}.
For treatment hooks, spread across different treatments and return the treatment name exactly as listed in the "treatment" field.

AVOID (already used): ${(b.avoid ?? []).slice(-120).join(" | ") || "none"}

Return JSON only: {"hooks":[{"category":"educational|funny|stoic|treatment|clinician","treatment":"name or empty","text":"the hook"}],"note":"one short line if you had to write fewer clinician hooks because there was little to go on, otherwise empty"}`;
    const counts = CATEGORIES.map((c) => `${c}: ${want(c)}`).join(", ");
    const out = await ask(system, `Write the hooks now. Counts: ${counts}.`, 4000);
    const hooks = (Array.isArray(out.hooks) ? out.hooks : [])
      .filter((h: any) => h && CATEGORIES.includes(h.category) && typeof h.text === "string" && h.text.trim())
      .map((h: any, i: number) => ({ id: `h${Date.now()}-${i}`, category: h.category as Category, treatment: String(h.treatment ?? "").trim(), text: clean(h.text) }));
    res.json({ hooks, note: typeof out.note === "string" ? clean(out.note) : "" });
  } catch (err: unknown) {
    req.log?.error({ err }, "cyberstudio: hooks error");
    res.status(500).json({ error: err instanceof Error ? err.message : "The hooks would not write" });
  }
});

type Item = { id: string; category: Category; hook: string; treatment?: string };

router.post("/cyberstudio/write", async (req: Request, res: Response) => {
  try {
    const b = req.body as { presetId?: number; clientName?: string; area?: string; items?: Item[] };
    const clientName = String(b.clientName ?? "").trim();
    const items = (b.items ?? []).slice(0, 5);
    if (!clientName || !items.length) { res.status(400).json({ error: "Client and items are required" }); return; }
    const area = String(b.area ?? "").replace(/[\r\n]+/g, " ").trim().slice(0, 120);
    const profile = await clientProfileContextByPreset(b.presetId);
    const voice = captionVoice(clientName, HOUSE_VOICE);
    const system = `You write Instagram carousel copy for ${clientName}, an aesthetics clinic${area ? ` in ${area}` : ""}. First person, as the clinician.

VOICE: ${voice.tonePrompt}${profile}

${voice.rules}

THE 7 SLIDE CAROUSEL. Slide 1 is the hook (already written). You write slides 2 to 6 and the caption.
- Slides 2 to 6 are each 3 to 4 friendly, informative sentences, about 45 to 70 words, over a photo, so every slide has plenty to read.
- Slide 2 the relatable moment. Slide 3 the useful thing or what it actually is. Slide 4 what it feels like or how it works in real life. Slide 5 the myth or worry, put gently right. Slide 6 who it suits and what happens next.
- Match the post category: educational (teach), funny (light and human), stoic (calm wisdom), treatment (about that treatment, curiosity first), clinician (always first person: I, my, me, never she or her or the clinician's name; only facts from the client details, never invent).
- Slide 7 is the CTA. For a treatment post it is added for you. For every other category write "cta": one unique closing line, 6 to 12 words, inviting a comment. Never "tag a friend".
- Each post gets a "replyWord": for treatment posts the treatment name in capitals; otherwise one short capital word that suits the post.
- The caption: 3 to 5 short sentences about the post, then "Comment REPLYWORD for more info" on its own line (for non treatment posts use a natural line such as "Comment REPLYWORD and I will send you..." only if it makes sense, otherwise "Comment REPLYWORD" ), then ONE closing question that relates to the post, then a final line of exactly 5 lowercase hashtags based on ${area || "the clinic's area"} plus beauty or mums themes.
- Never mention Botox, anti-wrinkle, prescription medicines, a website or a link. No emojis. No dashes as punctuation. No negative parallelism. No guarantees.

Return JSON only: {"posts":[{"id":"","slides":["slide2","slide3","slide4","slide5","slide6"],"cta":"","replyWord":"","caption":""}]}`;
    const user = `Write the carousels for these posts:\n${items.map((i) => `id ${i.id} | category ${i.category}${i.treatment ? ` | treatment ${i.treatment}` : ""} | hook: ${i.hook}`).join("\n")}`;
    const out = await ask(system, user, 4200);
    const posts = (Array.isArray(out.posts) ? out.posts : []).map((p: any) => {
      const src = items.find((i) => i.id === p.id);
      const slides = (Array.isArray(p.slides) ? p.slides : []).map((s: unknown) => clean(String(s))).slice(0, 5);
      const replyWord = src?.category === "treatment" && src.treatment ? src.treatment.toUpperCase() : clean(String(p.replyWord ?? "INFO")).toUpperCase().replace(/[^A-Z0-9 ]/g, "").trim() || "INFO";
      const cta = src?.category === "treatment" && src.treatment ? `Comment ${src.treatment.toUpperCase()} for more info` : clean(String(p.cta ?? `Comment ${replyWord} and tell me more`));
      return { id: String(p.id), slides, cta, replyWord, caption: clean(String(p.caption ?? "")) };
    }).filter((p: any) => p.slides.length >= 5);
    res.json({ posts });
  } catch (err: unknown) {
    req.log?.error({ err }, "cyberstudio: write error");
    res.status(500).json({ error: err instanceof Error ? err.message : "The carousels would not write" });
  }
});

export default router;
