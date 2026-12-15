// Reels on Wheels caption writer: one house voice, a reply word, a closing question,
// and exactly five hashtags. Clinic captions use the clinic's area; Social Media Sister
// captions use aesthetic marketing tags instead.
import { openai } from "@workspace/integrations-openai-ai-server";

export type CaptionBrand = "clinic" | "sms";

export type CaptionInput = {
  transcript: string;
  brand: CaptionBrand;
  area?: string; // required for clinics, e.g. "Leeds"
  replyWord?: string;
  businessName?: string;
};

const EMOJI = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu;

export function cleanText(t: string): string {
  return t
    .replace(EMOJI, "")
    .replace(/[—–]/g, ",")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

const SMS_TAGS = ["#AestheticMarketing", "#AestheticClinicMarketing", "#AestheticNurse", "#ClinicOwner", "#SocialMediaForClinics"];

export function areaTags(area: string): string[] {
  const a = area.replace(/[^A-Za-z0-9]/g, "");
  if (!a) return [];
  return [`#${a}`, `#${a}Beauty`, `#${a}Aesthetics`, `#${a}Mums`, `#${a}Skincare`];
}

export function normaliseTags(tags: string[], brand: CaptionBrand, area: string): string[] {
  const fallback = brand === "sms" ? SMS_TAGS : areaTags(area);
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of [...tags, ...fallback]) {
    const t = "#" + String(raw).replace(/[^A-Za-z0-9]/g, "");
    if (t.length < 3 || seen.has(t.toLowerCase())) continue;
    seen.add(t.toLowerCase());
    out.push(t);
    if (out.length === 5) break;
  }
  return out;
}

export function buildPrompt(i: CaptionInput): string {
  const word = (i.replyWord || "INFO").toUpperCase().replace(/[^A-Z0-9]/g, "") || "INFO";
  const voice =
    i.brand === "sms"
      ? "Write as a social media manager for the aesthetics industry (Social Media Sister), never as a clinician."
      : `Write in the clinic's first person, as the clinician${i.businessName ? ` at ${i.businessName}` : ""}.`;
  const tagRule =
    i.brand === "sms"
      ? "Use five aesthetic marketing hashtags, not area tags."
      : `Use five hashtags that all relate to the area "${i.area}", mixing the area with beauty or mums themes (for example ${i.area}Beauty, ${i.area}Mums).`;
  return [
    voice,
    "Turn the transcript of a short talking-to-camera reel into an Instagram caption.",
    "House voice: professional with humour and personality, caring, warm and affable. Humanise it so it sounds like a real person typing, in UK English.",
    "Hook line first. Then two to four short paragraphs. Educational points should be fun, never textbook.",
    `Include a line telling people to Comment ${word} (use exactly that reply word). Never mention a website or a link.`,
    "End the body with one engaging question that relates to the post, then stop. The hashtags are returned separately.",
    "Never use emojis, em dashes, or the words fluff or faff. Never use negative parallelism (the 'not X, but Y' and 'it isn't X, it's Y' patterns). No biscuit, tea or Tuesday jokes. Never mention Botox, anti-wrinkle or prescription medicines.",
    "Do not use phrases like 'here's the thing', 'let's dive in', 'game changer' or 'in today's world'.",
    tagRule,
    'Return JSON only: {"caption": string, "hashtags": [five strings]}.',
    `Transcript:\n${i.transcript.slice(0, 6000)}`,
  ].join("\n");
}

export async function writeCaption(i: CaptionInput): Promise<{ caption: string; hashtags: string[]; full: string }> {
  const brand = i.brand;
  const area = (i.area || "").trim();
  const completion = await openai.chat.completions.create({
    model: "gpt-4o",
    temperature: 0.85,
    response_format: { type: "json_object" },
    messages: [{ role: "user", content: buildPrompt(i) }],
  });
  let parsed: { caption?: string; hashtags?: string[] } = {};
  try {
    parsed = JSON.parse(completion.choices[0]?.message?.content || "{}");
  } catch {
    /* fall through to the empty case */
  }
  const caption = cleanText(parsed.caption || "");
  if (!caption) throw new Error("The caption came back empty");
  const hashtags = normaliseTags(Array.isArray(parsed.hashtags) ? parsed.hashtags : [], brand, area);
  return { caption, hashtags, full: `${caption}\n\n${hashtags.join(" ")}` };
}
