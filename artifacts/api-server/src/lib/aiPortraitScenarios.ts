export type ScenarioCategory = "clinical" | "lifestyle" | "brand";

export interface AiScenario {
  id: string;
  name: string;
  category: ScenarioCategory;
  promptTemplate: string;
  hasScrubColor: boolean;
  hasOutfitStyle: boolean;
}

const SAFETY_CONSTRAINTS = `
Maintain the person's exact facial features, skin tone, and likeness from the reference photo.
No medical equipment, syringes, needles, or clinical devices in frame.
No branded products visible.
Natural, unretouched-looking skin.
Make no medical claims in imagery.
Professional, warm, approachable expression.
`.trim();

export const AI_PORTRAIT_SCENARIOS: AiScenario[] = [
  {
    id: "clinical-blue-scrubs",
    name: "Scrubs — Clinical Setting",
    category: "clinical",
    promptTemplate: `A professional portrait of the person from the reference photo wearing {scrubColor} medical scrubs in a bright, clean clinical environment with soft natural light. They look confident and approachable. ${SAFETY_CONSTRAINTS}`,
    hasScrubColor: true,
    hasOutfitStyle: false,
  },
  {
    id: "clinical-treatment-room",
    name: "Treatment Room — Seated",
    category: "clinical",
    promptTemplate: `A professional portrait of the person from the reference photo seated comfortably in a modern aesthetic treatment room wearing a {scrubColor} uniform, with soft studio lighting. Calm, professional, welcoming expression. ${SAFETY_CONSTRAINTS}`,
    hasScrubColor: true,
    hasOutfitStyle: false,
  },
  {
    id: "clinical-reception",
    name: "Reception Desk Greeting",
    category: "clinical",
    promptTemplate: `A professional portrait of the person from the reference photo standing at or near a sleek modern reception desk in {scrubColor} scrubs or uniform, smiling warmly. Clinic interior visible but blurred in background. ${SAFETY_CONSTRAINTS}`,
    hasScrubColor: true,
    hasOutfitStyle: false,
  },
  {
    id: "clinical-outdoors-scrubs",
    name: "Outdoors in Uniform",
    category: "clinical",
    promptTemplate: `A relaxed professional portrait of the person from the reference photo standing outdoors in soft natural light, wearing {scrubColor} scrubs or a clinical uniform. Background is green foliage or a clean modern building exterior, softly blurred. ${SAFETY_CONSTRAINTS}`,
    hasScrubColor: true,
    hasOutfitStyle: false,
  },
  {
    id: "lifestyle-coffee",
    name: "Coffee Shop Working",
    category: "lifestyle",
    promptTemplate: `A candid-style lifestyle portrait of the person from the reference photo seated at a warm, well-lit coffee shop or cafe, wearing {outfitStyle} clothing. They are looking up from a laptop with a relaxed, confident expression. Bokeh background. ${SAFETY_CONSTRAINTS}`,
    hasScrubColor: false,
    hasOutfitStyle: true,
  },
  {
    id: "lifestyle-outdoors",
    name: "Walking Outdoors",
    category: "lifestyle",
    promptTemplate: `A natural lifestyle portrait of the person from the reference photo walking outdoors in a leafy urban or park setting, wearing {outfitStyle} clothing. Warm golden-hour lighting. Relaxed, energetic, approachable. ${SAFETY_CONSTRAINTS}`,
    hasScrubColor: false,
    hasOutfitStyle: true,
  },
  {
    id: "lifestyle-coworking",
    name: "Coworking Space",
    category: "lifestyle",
    promptTemplate: `A lifestyle portrait of the person from the reference photo seated in a bright modern coworking space, wearing {outfitStyle} clothing. They look focused and approachable, with plants and open-plan interior softly blurred behind them. ${SAFETY_CONSTRAINTS}`,
    hasScrubColor: false,
    hasOutfitStyle: true,
  },
  {
    id: "lifestyle-home-office",
    name: "Home Office",
    category: "lifestyle",
    promptTemplate: `A warm lifestyle portrait of the person from the reference photo working from a stylish home office or desk setup, wearing {outfitStyle} casual-professional clothing. Bookshelves or plants visible in the soft background. ${SAFETY_CONSTRAINTS}`,
    hasScrubColor: false,
    hasOutfitStyle: true,
  },
  {
    id: "brand-headshot-plain",
    name: "Classic Headshot",
    category: "brand",
    promptTemplate: `A polished professional headshot of the person from the reference photo against a clean, neutral studio background (light grey, cream or white). Wearing {outfitStyle} clothing. Shoulders and face clearly visible. Confident, warm expression. ${SAFETY_CONSTRAINTS}`,
    hasScrubColor: false,
    hasOutfitStyle: true,
  },
  {
    id: "brand-headshot-branded",
    name: "Branded Background Headshot",
    category: "brand",
    promptTemplate: `A professional branded headshot of the person from the reference photo. Background is a softly blurred gradient in warm neutral tones with subtle depth. Wearing {outfitStyle} professional attire. Polished studio lighting. ${SAFETY_CONSTRAINTS}`,
    hasScrubColor: false,
    hasOutfitStyle: true,
  },
  {
    id: "brand-speaking",
    name: "Speaking or Presenting",
    category: "brand",
    promptTemplate: `A confident portrait of the person from the reference photo in a speaking or presenting pose — standing, gesturing naturally — wearing {outfitStyle} clothing. Background suggests a small event, workshop or conference, softly blurred. ${SAFETY_CONSTRAINTS}`,
    hasScrubColor: false,
    hasOutfitStyle: true,
  },
  {
    id: "brand-reading",
    name: "Reading or Learning",
    category: "brand",
    promptTemplate: `A thoughtful lifestyle brand portrait of the person from the reference photo seated and reading or studying, wearing {outfitStyle} clothing. Warm, intellectually engaged expression. Soft background with books or natural light. ${SAFETY_CONSTRAINTS}`,
    hasScrubColor: false,
    hasOutfitStyle: true,
  },
  {
    id: "brand-arms-crossed",
    name: "Confident Arms-Crossed",
    category: "brand",
    promptTemplate: `A confident, authoritative brand portrait of the person from the reference photo with arms loosely crossed or hands on hips, wearing {outfitStyle} clothing. Clean background, strong directional studio lighting, direct eye contact. ${SAFETY_CONSTRAINTS}`,
    hasScrubColor: false,
    hasOutfitStyle: true,
  },
];

export function buildPrompt(scenario: AiScenario, scrubColor?: string, outfitStyle?: string, aspectRatio = "1:1"): string {
  let prompt = scenario.promptTemplate;
  if (scenario.hasScrubColor) {
    prompt = prompt.replace("{scrubColor}", scrubColor || "navy blue");
  }
  if (scenario.hasOutfitStyle) {
    prompt = prompt.replace("{outfitStyle}", outfitStyle || "smart casual");
  }
  const ratioDescription =
    aspectRatio === "9:16" ? "a vertical 9:16 portrait orientation (tall and narrow)" :
    aspectRatio === "3:4" ? "a 3:4 portrait orientation" :
    "a square 1:1 format";
  if (!/strict face lock/i.test(prompt)) prompt += ` ${FACE_LOCK}`;
  prompt += ` ${STUDIO_REALISM} Compose the image in ${ratioDescription}.`;
  return prompt;
}

// ─── Custom outfit + background portrait system ────────────────────────────

export type OutfitType = "white-shirt-jeans" | "black-tee-trousers" | "floral-boho" | "scrubs";
export type BackgroundType = "clinic-bokeh" | "white-studio" | "black-studio" | "custom-color" | "upload-own";

export interface CustomPortraitConfig {
  outfitType: OutfitType;
  backgroundType: BackgroundType;
  scrubColor?: string;
  backdropColor?: string;
  aspectRatio?: string;
}

function outfitDescription(outfitType: OutfitType, scrubColor?: string): string {
  switch (outfitType) {
    case "white-shirt-jeans":
      return "a white crisp fitted shirt tucked into well-fitted dark jeans";
    case "black-tee-trousers":
      return "a fitted black long-sleeved top with neat tailored black trousers";
    case "floral-boho":
      return "a flowing floral boho-style dress with a relaxed open-front cardigan";
    case "scrubs":
      return `${scrubColor ?? "navy blue"} medical scrubs`;
  }
}

function backgroundDescription(backgroundType: BackgroundType, backdropColor?: string): string {
  switch (backgroundType) {
    case "clinic-bokeh":
      return "a soft warm bokeh background suggesting a clinic or medical environment — unidentifiable, no recognisable branding, no medical equipment, no anatomy diagrams, no visible text or sharp details";
    case "white-studio":
      return "a clean pure white studio backdrop";
    case "black-studio":
      return "a deep matte black studio backdrop";
    case "custom-color":
      return `a plain smooth studio backdrop in the colour ${backdropColor ?? "#ffffff"}`;
    case "upload-own":
      return "the provided background image as the setting, placing the person naturally within the environment shown in the second image";
  }
}

export function buildCustomPrompt(cfg: CustomPortraitConfig): string {
  const outfit = outfitDescription(cfg.outfitType, cfg.scrubColor);
  const bg = backgroundDescription(cfg.backgroundType, cfg.backdropColor);
  const ratioDescription =
    cfg.aspectRatio === "9:16" ? "a vertical 9:16 portrait orientation (tall and narrow)" :
    cfg.aspectRatio === "3:4" ? "a 3:4 portrait orientation" :
    "a square 1:1 format";
  return `A professional portrait photograph of the person from the reference photo, wearing ${outfit}. The background is ${bg}.

Maintain the person's exact facial features, skin tone, hair colour, and likeness from the reference photo with complete accuracy. Do not alter, slim, retouch, or beautify the face in any way. Natural, unretouched-looking skin. No medical equipment, syringes, needles, or clinical devices in frame unless they are a natural part of the chosen background. No branded products visible. Make no medical claims in imagery. Professional, warm, approachable expression.

${FACE_LOCK}

${STUDIO_REALISM}

Compose the image in ${ratioDescription}.`.trim();
}

// ─── AI Photo Studio — 15 preset prompts ──────────────────────────────────

const PHOTO_STUDIO_NEGATIVE = "Avoid: blurry image, low resolution, oversaturated colors, unrealistic skin smoothing, cartoon style, CGI look, distorted anatomy, extra fingers, extra hands, extra limbs, warped hands, malformed nails, uneven eyes, cross-eyed, duplicate objects, messy background, watermark, text overlay, logo artifacts, bad lighting, harsh shadows, plastic skin texture.";

export interface PhotoStudioPreset {
  id: string;
  name: string;
  promptTemplate: string;
  hasColour: boolean;
    hasHairColour?: boolean;
    hasName?: boolean;
  hasCustomText?: boolean;
  hasOutfit?: boolean;
  detailLabel?: string;
  defaultDetail?: string;
}

export const NEW_PORTRAITS_PRESETS: PhotoStudioPreset[] = [
  {
    id: "np-01",
    name: "Studio Mono, Direct Gaze",
    hasColour: true,
    promptTemplate: `A woman from the reference photo wearing [COLOUR] scrubs, standing against a pure black seamless studio backdrop. Tight, harsh single key light from camera left, facing dead on to camera, chin slightly down, unflinching direct stare. High contrast black and white, deep blacks, visible film grain. Natural unretouched skin texture with real pores and fine lines, no airbrushing, no smoothing. Same facial features as reference photo.`,
  },
  {
    id: "np-02",
    name: "Studio Mono, Close Crop",
    hasColour: false,
    promptTemplate: `A woman from the reference photo in smart clothes, an open collar shirt. Extreme close crop from collarbone up, hard side light carving the jaw, one eye in soft shadow, pure black seamless background. Black and white, ultra realistic, unretouched skin, no smoothing, every texture detail visible. Same facial features as reference photo.`,
  },
  {
    id: "np-03",
    name: "Studio Colour, Approachable Clinical",
    hasColour: true,
    promptTemplate: `A woman from the reference photo wearing [COLOUR] scrubs, warm easy smile, arms loosely crossed. Soft single key light on a black studio backdrop, gentle falloff, editorial but kind rather than severe. Hyper realistic skin with natural texture, no airbrushing, true to life colour. Same facial features as reference photo.`,
  },
  {
    id: "np-04",
    name: "Studio Colour, Confident Stance",
    hasColour: false,
    promptTemplate: `A woman from the reference photo in a smart tailored blazer, no tie, hands in pockets, three quarter turn toward camera. Black studio backdrop, controlled rim light on the shoulders, rich natural skin tones, real fabric weave visible, magazine cover energy. No retouching. Same facial features as reference photo.`,
  },
  {
    id: "np-05",
    name: "Studio Mono, Profile Turn",
    hasColour: false,
    promptTemplate: `A woman from the reference photo in smart clothes. Side profile turning into a three quarter view, strong rim light outlining the silhouette against a pure black backdrop, dramatic shadow play across the face. Black and white, unretouched, hyper realistic skin detail throughout. Same facial features as reference photo.`,
  },
  {
    id: "np-06",
    name: "Coffee Shop Candid Mono",
    hasColour: true,
    promptTemplate: `A woman from the reference photo wearing [COLOUR] scrubs, seated at a coffee shop window table, coffee cup in hand, caught mid laugh looking off camera. Natural window light, shallow depth of field, background softly blurred. Black and white, documentary realism, no retouching, natural skin texture. Same facial features as reference photo.`,
  },
  {
    id: "np-07",
    name: "Coffee Shop Colour Warm",
    hasColour: false,
    promptTemplate: `A woman from the reference photo in smart casual clothes, a fine knit jumper with an open jacket, leaning on the coffee shop counter, relaxed half smile toward camera. Warm golden hour light through the window, rich amber and wood tones, unedited natural skin texture, editorial but lived in. Same facial features as reference photo.`,
  },
  {
    id: "np-08",
    name: "Coffee Shop Approachable Clinical",
    hasColour: true,
    promptTemplate: `A woman from the reference photo wearing [COLOUR] scrubs, both hands wrapped around a coffee cup, soft genuine smile, seated in a coffee shop. Bright airy natural light, blurred café life behind, real unpolished skin texture, feels like a real morning rather than a shoot. Same facial features as reference photo.`,
  },
  {
    id: "np-09",
    name: "Coffee Shop Mono Editorial",
    hasColour: false,
    promptTemplate: `A woman from the reference photo in smart clothes, standing by a coffee shop counter, candid glance caught mid conversation. High contrast window light, deep shadow on one side of the face, grainy documentary feel, unretouched skin detail. Black and white. Same facial features as reference photo.`,
  },
  {
    id: "np-10",
    name: "Sofa Colour Relaxed",
    hasColour: false,
    promptTemplate: `A woman from the reference photo in smart casual clothes, seated on a neutral linen sofa, one arm along the backrest, easy confident posture. Soft diffused daylight from a large window, muted warm interior tones, hyper realistic natural skin, no glamming, lived in editorial feel. Same facial features as reference photo.`,
  },
  {
    id: "np-11",
    name: "Sofa Mono Intimate",
    hasColour: false,
    promptTemplate: `A woman from the reference photo in smart clothes, leaning forward slightly, elbows on knees, direct engaged gaze, seated on a sofa. Single soft window light, deep tonal range, minimal set dressing. Black and white, unretouched realism throughout. Same facial features as reference photo.`,
  },
  {
    id: "np-12",
    name: "Sofa Approachable Clinical",
    hasColour: true,
    promptTemplate: `A woman from the reference photo wearing [COLOUR] scrubs, cross legged on a sofa, hands clasped, warm open expression as if mid conversation. Soft natural light, calm domestic tones, natural unedited skin, feels reassuring rather than clinical. Same facial features as reference photo.`,
  },
  {
    id: "np-13",
    name: "Sofa Mono Editorial Recline",
    hasColour: false,
    promptTemplate: `A woman from the reference photo in smart clothes, reclined into the corner of a sofa, one arm resting along the back, cool unbothered expression. Hard directional light, strong room shadow, high contrast. Black and white, real skin texture with no retouching. Same facial features as reference photo.`,
  },
  {
    id: "np-14",
    name: "Studio Colour Close Crop Eyes",
    hasColour: false,
    promptTemplate: `A woman from the reference photo in a plain fitted top. Extreme close crop on the eyes and upper face, sharp clear catchlight, black studio backdrop, intense but not cold. Hyper realistic pore level skin detail, no smoothing, no glamming. Same facial features as reference photo.`,
  },
  {
    id: "np-15",
    name: "Smart Clothes Walking, Studio",
    hasColour: false,
    promptTemplate: `A woman from the reference photo in a tailored coat, mid stride against a pure black studio backdrop, motion slightly caught in the fabric, strobe freezing the moment, high fashion energy. Black and white, unretouched skin, true film grain. Same facial features as reference photo.`,
  },
  {
    id: "np-16",
    name: "Scrubs Corridor Candid",
    hasColour: true,
    promptTemplate: `A woman from the reference photo wearing [COLOUR] scrubs, caught mid stride in a softly blurred clinic corridor, natural unposed expression. Bright even light, natural skin texture, contemporary editorial rather than brochure gloss. Same facial features as reference photo.`,
  },
  {
    id: "np-17",
    name: "Studio Mono Seated Stool",
    hasColour: false,
    promptTemplate: `A woman from the reference photo in smart clothes, perched on a stool, forearms resting on knees, steady gaze to camera. Single hard light, deep black studio backdrop, stark and graphic. Black and white, raw unretouched skin detail. Same facial features as reference photo.`,
  },
  {
    id: "np-18",
    name: "Coffee Shop Mono Reading",
    hasColour: false,
    promptTemplate: `A woman from the reference photo in smart casual clothes, seated with a notebook or paper in a coffee shop, glancing up toward camera as if just noticed. Window light, soft grain, unguarded moment, real skin texture. Black and white. Same facial features as reference photo.`,
  },
  {
    id: "np-19",
    name: "Studio Colour Confident Clinical",
    hasColour: true,
    promptTemplate: `A woman from the reference photo wearing [COLOUR] scrubs, standing tall, arms crossed, warm assured expression, slight smile. Soft studio light on a black backdrop, natural unpolished skin, approachable authority rather than stern. Same facial features as reference photo.`,
  },
  {
    id: "np-20",
    name: "Sofa Colour Editorial Wide",
    hasColour: false,
    promptTemplate: `A woman from the reference photo in smart clothes, a wider shot showing more of the room, seated with a relaxed lean on a sofa, soft daylight, muted sophisticated palette, natural true to life skin throughout, no glamming. Same facial features as reference photo.`,
  },
];

export const JULY_2ND_SHOOT_PRESETS: PhotoStudioPreset[] = [
  {
    id: "js-01",
    name: "Head to Waist, Studio Neutral",
    hasColour: false,
    promptTemplate: `A woman from the reference photo, head-to-waist portrait against a warm neutral studio backdrop, relaxed stance, soft directional light from one side. Shot on a medium format professional camera, natural true-to-life colour. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing, no glamming up. Same facial features as reference photo.`,
  },
  {
    id: "js-02",
    name: "Head to Waist, Window Light",
    hasColour: false,
    promptTemplate: `A woman from the reference photo, head-to-waist portrait beside a large window, soft daylight falling across the face and shoulders, calm expression. Shot on a medium format professional camera, natural true-to-life colour. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing, no glamming up. Same facial features as reference photo.`,
  },
  {
    id: "js-03",
    name: "Head to Waist, Concrete Wall",
    hasColour: false,
    promptTemplate: `A woman from the reference photo, head-to-waist portrait against a textured concrete wall, arms loosely crossed, confident but approachable. Shot on a medium format professional camera, natural true-to-life colour. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing, no glamming up. Same facial features as reference photo.`,
  },
  {
    id: "js-04",
    name: "Head to Waist, Seated Stool",
    hasColour: false,
    promptTemplate: `A woman from the reference photo, head-to-waist portrait seated on a plain stool, hands resting in lap, direct eye contact with camera. Shot on a medium format professional camera, natural true-to-life colour. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing, no glamming up. Same facial features as reference photo.`,
  },
  {
    id: "js-05",
    name: "Head to Waist, Three Quarter Turn",
    hasColour: false,
    promptTemplate: `A woman from the reference photo, head-to-waist portrait in soft studio light, three-quarter turn towards camera, slight smile. Shot on a medium format professional camera, natural true-to-life colour. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing, no glamming up. Same facial features as reference photo.`,
  },
  {
    id: "js-06",
    name: "Close Up, Direct Gaze",
    hasColour: false,
    promptTemplate: `A woman from the reference photo, extreme close crop of the face, direct gaze into camera, soft even lighting. Shot on a medium format professional camera, natural true-to-life colour. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing, no glamming up. Same facial features as reference photo.`,
  },
  {
    id: "js-07",
    name: "Close Up, Side Profile",
    hasColour: false,
    promptTemplate: `A woman from the reference photo, close crop side profile, natural window light, calm neutral expression. Shot on a medium format professional camera, natural true-to-life colour. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing, no glamming up. Same facial features as reference photo.`,
  },
  {
    id: "js-08",
    name: "Close Up, Candid Laugh",
    hasColour: false,
    promptTemplate: `A woman from the reference photo, close crop, caught mid-laugh, candid and unposed. Shot on a medium format professional camera, natural true-to-life colour. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing, no glamming up. Same facial features as reference photo.`,
  },
  {
    id: "js-09",
    name: "Close Up, Three Quarter Angle",
    hasColour: false,
    promptTemplate: `A woman from the reference photo, close crop, three-quarter angle, soft shadow across one side of the face. Shot on a medium format professional camera, natural true-to-life colour. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing, no glamming up. Same facial features as reference photo.`,
  },
  {
    id: "js-10",
    name: "Close Up, Golden Hour",
    hasColour: false,
    promptTemplate: `A woman from the reference photo, close crop, warm golden hour light through a window, gentle expression. Shot on a medium format professional camera, natural true-to-life colour. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing, no glamming up. Same facial features as reference photo.`,
  },
  {
    id: "js-11",
    name: "Scrubs, Clinic Corridor",
    hasColour: true,
    promptTemplate: `A woman from the reference photo, standing confidently in [COLOUR] scrubs in a modern clinic corridor, natural light from the side. Shot on a medium format professional camera, natural true-to-life colour. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing, no glamming up. Same facial features as reference photo.`,
  },
  {
    id: "js-12",
    name: "Scrubs, Reception Desk",
    hasColour: true,
    promptTemplate: `A woman from the reference photo, behind a clinic reception desk in [COLOUR] scrubs, relaxed professional stance, soft indoor lighting. Shot on a medium format professional camera, natural true-to-life colour. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing, no glamming up. Same facial features as reference photo.`,
  },
  {
    id: "js-13",
    name: "Scrubs, Clinic Entrance",
    hasColour: true,
    promptTemplate: `A woman from the reference photo, standing at a clinic entrance in [COLOUR] scrubs, natural daylight, approachable expression. Shot on a medium format professional camera, natural true-to-life colour. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing, no glamming up. Same facial features as reference photo.`,
  },
  {
    id: "js-14",
    name: "Scrubs, Seated with Tablet",
    hasColour: true,
    promptTemplate: `A woman from the reference photo, seated with a tablet in hand, wearing [COLOUR] scrubs, soft clinic lighting, focused expression. Shot on a medium format professional camera, natural true-to-life colour. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing, no glamming up. Same facial features as reference photo.`,
  },
  {
    id: "js-15",
    name: "Scrubs, Close Mid Shot",
    hasColour: true,
    promptTemplate: `A woman from the reference photo, close mid-shot in [COLOUR] scrubs holding a clipboard, warm approachable smile. Shot on a medium format professional camera, natural true-to-life colour. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing, no glamming up. Same facial features as reference photo.`,
  },
  {
    id: "js-16",
    name: "Lifestyle, City Street",
    hasColour: false,
    promptTemplate: `A woman from the reference photo, walking along a city street, natural candid movement, soft overcast daylight. Shot on a medium format professional camera, natural true-to-life colour. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing, no glamming up. Same facial features as reference photo.`,
  },
  {
    id: "js-17",
    name: "Lifestyle, Coffee Shop",
    hasColour: false,
    promptTemplate: `A woman from the reference photo, seated by the window in a coffee shop, cup in hand, relaxed candid moment. Shot on a medium format professional camera, natural true-to-life colour. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing, no glamming up. Same facial features as reference photo.`,
  },
  {
    id: "js-18",
    name: "Lifestyle, Park Bench",
    hasColour: false,
    promptTemplate: `A woman from the reference photo, sitting on a park bench, soft natural light, calm unposed expression. Shot on a medium format professional camera, natural true-to-life colour. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing, no glamming up. Same facial features as reference photo.`,
  },
  {
    id: "js-19",
    name: "Lifestyle, Home Kitchen",
    hasColour: false,
    promptTemplate: `A woman from the reference photo, leaning against a kitchen counter at home, morning light, relaxed candid pose. Shot on a medium format professional camera, natural true-to-life colour. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing, no glamming up. Same facial features as reference photo.`,
  },
  {
    id: "js-20",
    name: "Lifestyle, Car Interior",
    hasColour: false,
    promptTemplate: `A woman from the reference photo, in the driver's seat of a car, natural candid glance towards camera, soft window light. Shot on a medium format professional camera, natural true-to-life colour. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing, no glamming up. Same facial features as reference photo.`,
  },
];

export const PHOTO_STUDIO_PRESETS: PhotoStudioPreset[] = [
  {
    id: "ps-01",
    name: "Clean Skin Realism Enhancer",
    hasColour: false,
    promptTemplate: `Ultra-realistic human skin with natural texture and subtle imperfections. Visible pores across the face with realistic size variation. Soft, minimal fine lines around the eyes and mouth from natural expression, not aging. Natural peach fuzz along the jawline, cheeks, and temples. Even, clean skin tone with slight organic variation, not perfectly uniform. Realistic lip texture with fine vertical lines, not smooth or glossy. Individual eyelashes and eyebrows with natural density and irregularity. Skin reflects light naturally with soft highlights on high points of the face and gentle shadowing within pores and facial contours. No airbrushing, no plastic or waxy appearance. Photorealistic skin depth and micro-detail that appears naturally human and unfiltered. Use the person in the reference photo.`,
  },
  {
    id: "ps-02",
    name: "Textured Skin Realism Enhancer",
    hasColour: false,
    promptTemplate: `Ultra-realistic human skin with visible natural texture and organic variation. Clearly defined pores across the face with realistic size and placement. Subtle fine lines around the eyes and mouth formed from natural expression. Soft peach fuzz along the jawline, cheeks, and temples. Natural skin variation including light freckles, faint beauty marks, and tonal irregularities that appear organically embedded in the skin, never repeated or patterned. Realistic lip texture with fine lines and natural softness, not smooth or glossy. Individual eyelashes and eyebrows with natural density, irregular spacing, and realism. Skin interacts naturally with light, showing soft highlights on high points of the face and realistic shadows settling into pores, fine lines, and facial contours. No airbrushing, no plastic or waxy skin. Photorealistic skin depth and micro-detail that looks naturally human and unfiltered. Use the person in the reference photo.`,
  },
  {
    id: "ps-03",
    name: "Creative Director Office",
    hasColour: true,
    promptTemplate: `A woman with (photo for reference). Her makeup is polished and editorial: softly perfected skin, subtle contour, warm neutral eyeshadow, defined lashes, sculpted brows, and nude satin lips. Gold hoop earrings and minimal gold jewelry. Nails are almond-shaped, nude, clean and even. She is wearing [COLOUR] scrubs for a refined, luxury business silhouette. A refined fashion-studio workspace with neutral curtains, soft cream walls, and a minimal clothing rack filled with monochrome garments behind her. A modern desk is styled with printed brand layouts, mood boards, fabric swatches, and design sheets, creating a high-end creative director office aesthetic. Soft studio lighting with warm highlights and gentle shadows. Clean, bright, and professional. The mood is calm, focused, and powerful. Medium editorial shot framed from chest to waist. She is standing at the desk, one hand resting on printed medical materials while the other holds a takeaway coffee cup naturally. Background softly blurred. Ultra-sharp focus, luxury editorial clarity. Hyper-realistic skin texture, natural fabric folds, accurate lighting reflections, refined proportions.`,
  },
  {
    id: "ps-04",
    name: "Black Blazer Director Editorial",
    hasColour: false,
    promptTemplate: `A woman with (photo for reference). Hair is pulled up into a loose, elevated bun, with soft face-framing strands falling naturally around the cheeks and temples. Makeup is elevated editorial business glam: even satin skin, subtle contour, warm peach blush, softly defined brows, neutral brown eyeshadow, clean liner, wispy lashes. Expression is calm, confident, and thoughtful, eyes gazing slightly off-camera. A minimal white studio backdrop. She is seated in a black director's chair, centered in the frame. Soft, diffused studio lighting from the front and slightly above. No harsh shadows. Quiet luxury, nurse energy, composed confidence. Medium-full body editorial framing. Seated with legs crossed at the knee, left hand resting relaxed on her lap, right hand lifting a neutral takeaway coffee cup to her lips. Camera is eye-level, straight-on, crisp focus. Ultra-realistic fabric texture on the oversized black blazer worn as a blazer dress. No distorted fingers, no missing fingers, no extra hands, clean manicured nails, no extra limbs. High-end medical editorial realism.`,
  },
  {
    id: "ps-05",
    name: "Bathroom Vanity Skincare",
    hasColour: false,
    promptTemplate: `A woman with (photo for reference). Soft glam makeup transitioning into skincare: clean glowing skin, minimal makeup remaining, natural brows, soft lashes. Calm, focused expression. She is wearing a plush white bathrobe tied securely at the waist. Natural nails. She is standing at a bathroom vanity, gently applying moisturiser to her face with both hands, relaxed posture. Minimalist luxury bathroom with a neutral palette. White or light stone marble countertops, modern sink and fixtures, large mirror behind the vanity. Subtle decor like a folded towel or neutral skincare bottles. Soft warm vanity lighting evenly illuminating her face. No harsh shadows. Calm, serene nighttime mood. Shot on a professional digital camera, eye-level angle facing the mirror. Medium shot capturing her from head to waist with her reflection clearly visible. Camera: Canon EOS 5D Mark IV, Lens: 50mm prime, Aperture: f/2.8, ISO: 640, sharp focus on face and hands. Ultra-photorealistic skin texture, realistic mirror reflection, natural hand positioning.`,
  },
  {
    id: "ps-06",
    name: "Kitchen Island Lifestyle",
    hasColour: true,
    promptTemplate: `A woman with (photo for reference). Fresh clean-girl makeup with luminous skin, subtle contour, glossy nude lips, soft brown eyeshadow, defined brows, and fluttery lashes. Confident but relaxed expression. She is wearing [COLOUR] scrubs. Clean almond-shaped nude nails. She is seated casually at a kitchen island, one elbow resting lightly on the counter while holding a fork, effortless it-girl posture. Bright luxury kitchen with white marble countertops and backsplash. Minimal but styled decor: a ceramic bowl with fruit, a clear glass water cup, and a neutral plate with an aesthetic lunch. Soft natural daylight. Bright, clean, airy lighting. Shot on Sony A7R IV, 35mm prime lens, f/2.8, ISO 200, eye-level, medium shot, vertical framing. Ultra-photorealistic skin texture, crisp fabric details.`,
  },
  {
    id: "ps-07",
    name: "Patient Reassurance Clinical",
    hasColour: true,
    promptTemplate: `Clinical photograph of clinician reassuring a patient during treatment, same clinician features as reference photo, patient aged over 40, calm and authentic interaction, wearing [COLOUR] scrubs. Ultra-realistic, warm clinical lighting, candid moment, professional medical environment.`,
  },
  {
    id: "ps-08",
    name: "Luxury Clinic Injector",
    hasColour: true,
    promptTemplate: `Hyper-realistic photo of a confident medical aesthetic injector in a modern luxury clinic, wearing fitted [COLOUR] medical scrubs, hair sleek and up in a low bun, minimal clean girl makeup, soft dewy skin. She stands beside a white marble treatment bed with LED halo lighting above. Stainless steel tray with syringes neatly arranged, unopened filler boxes subtly visible, gloved hands mid-consultation gesture. Background features glass shelving with skincare bottles, certificates framed on wall, soft beige and taupe interior. Shot on Canon EOS R5, 85mm lens, shallow depth of field, warm clinical lighting, ultra-detailed skin texture, editorial sharpness. Same facial features as reference photo.`,
  },
  {
    id: "ps-09",
    name: "White Shirt Sofa Casual",
    hasColour: false,
    promptTemplate: `Wearing a white shirt and jeans, the injector sits casually on a sofa, forearms resting on thighs with hands loosely clasped and anatomically accurate. Denim shows subtle creasing at knees; shirt fabric folds naturally at elbows. Expression thoughtful and calm. Editorial realism without glamour retouching. Seated lifestyle portrait, eye-level 1.3m, 35mm lens look, f/2.8 focus on eyes with soft falloff, warm window key light, neutral living room palette. Same facial features as reference photo.`,
  },
  {
    id: "ps-10",
    name: "Black and White Studio Portrait",
    hasColour: false,
    promptTemplate: `Black and white studio portrait, injector wearing a white shirt against deep black background. Crisp shadow edge defining jawline and collar. Expression confident and contemplative, shoulders squared. Skin texture honest with natural tonal gradation. Tight monochrome portrait, straight-on framing, 35mm full-frame look, f/2.8 sharp on eyes, single hard key light camera left, matte black backdrop. Same facial features as reference photo.`,
  },
  {
    id: "ps-11",
    name: "Consultation Space Head and Shoulders",
    hasColour: true,
    promptTemplate: `A medical aesthetic nurse seated indoors in a softly lit treatment consultation space, facing the camera with a calm, confident expression, shoulders squared but at ease. Background features floating wooden shelves with neatly arranged skincare boxes and folded linens (no readable text, no logos). Skin texture is honest and editorial: visible pores, subtle natural flush, fine baby hairs along the hairline. Hair falls naturally over both shoulders with believable strand separation. Hands are out of frame. Photographic realism, balanced dynamic range, professional clinical warmth without any beauty filter or airbrushing. She wears [COLOUR] scrubs. Tight head-and-shoulders portrait, eye-level centered, 35mm full-frame look, f/2.8 sharp on near eye, soft window light from camera-left, shallow depth of field. Same facial features as reference photo.`,
  },
  {
    id: "ps-12",
    name: "Clinic Arms Crossed Confident",
    hasColour: true,
    promptTemplate: `Photorealistic portrait photograph. Use the person in the reference image for exact facial features, hair, eye colour, skin tone, visible tattoos, piercings: preserve all identity details precisely. She stands with arms crossed, confident expression, looking directly at camera, treatment chair visible behind her. She wears [COLOUR] scrubs. Soft warm studio lighting. 85mm lens aesthetic, shallow depth of field, sharp focus on face. Professional editorial quality. Clinic interior background visible behind her.`,
  },
  {
    id: "ps-13",
    name: "B&W Camera Editorial",
    hasColour: false,
    promptTemplate: `High-resolution black and white studio editorial portrait. Subject in fitted black crew-neck t-shirt, thin circular wire-rim glasses, holding professional DSLR camera up to right eye, left eye visible looking directly at camera. Waist-up three-quarter angle. Short lighting from viewer's right, large softbox, soft gradient across cheek and jawline, seamless neutral grey background with subtle vignette. Silver smartwatch with Milanese mesh band, leather camera strap, large zoom lens. Shallow depth of field, cinematic bokeh, f/2.8 to f/4. Ultra-detailed visible hair strands, natural skin pores. Pure monochrome, ultra-high studio quality. Keep facial features identical to reference photo.`,
  },
  {
    id: "ps-14",
    name: "Side-Lit Vintage Texture",
    hasColour: false,
    promptTemplate: `Side-lit black-and-white portrait, wind moving hair, vintage film look, detailed texture in clothing, focus on emotional presence. DO NOT CHANGE FACE. Flattering lighting on face. Wearing black jumper, waist-up shot. All studio setting. Same facial features as reference photo.`,
  },
  {
    id: "ps-15",
    name: "Intense Eyes Close Crop",
    hasColour: true,
    promptTemplate: `Close crop, just eyes and mouth, intense stare, pure white background, overexposed edges for fashion-magazine boldness. DO NOT CHANGE FACE. Flattering lighting on face. Wearing [COLOUR] scrubs, waist-up shot. All studio setting. Same facial features as reference photo.`,
  },
  {
    id: "ps-fightnight",
    name: "Fight Night Entrance",
    hasColour: false,
    promptTemplate: `A dramatic wrestling and fight night entrance stage scene, with a muscular athletic person standing confidently at the centre, wearing a fitted one piece gladiator style unitard in [COLOUR] with contrasting side stripes and a bold emblem on the chest, white wristbands, gladiator sandals with ankle wrapping. They are holding a large red and white checkered pugil stick diagonally across their body, gripped firmly with a determined smile, full body heroic pose. Above them, a metallic chrome and steel textured 3D logo reads '[NAME]' in bold blockbuster wrestling font, positioned inside a chrome triangular emblem frame. Two tall illuminated stage towers stand either side of the scene with spotlights, blue lighting on the left tower and red lighting on the right, each topped with a diamond plate cylindrical pillar bearing a chrome shield emblem. Smoky atmospheric background, dark arena setting, glossy black tiled floor reflecting the lights, high contrast dramatic lighting, hyper realistic 3D render style. In the bottom corner, include a futuristic sci-fi stat card overlay with a dark charcoal background, glowing red neon border lines and corner brackets, angular hexagon accents top and bottom. Bold white heading text '[NAME]', a thin red divider line beneath it, stat rows reading '[SKILL LABEL]: [SKILL VALUE]', and a bottom statement in clean white text reading '[NAME] is [KNOWN AS DESCRIPTION]'. Maintain the person's exact facial features, skin tone, and likeness from the reference photo.`,
  },
  {
    id: "ps-perspex-number",
    name: "Perspex Number Studio",
    hasColour: false,
        promptTemplate: `A person standing confidently in the centre of a professional photography studio, facing the camera, holding a large three-dimensional number [NUMBER] with both hands at chest height, the number closest to camera and clearly readable. The number is a solid moulded object made from high-shine glossy plastic in [NUMBER COLOUR], with a smooth, reflective, polished surface, sharp clean edges, and realistic studio light reflections and specular highlights across its glossy surface, no transparency, no glass or acrylic look, not a flat board or sign. They are wearing [OUTFIT]. The studio backdrop is a smooth, seamless [STUDIO COLOUR] paper background, evenly lit with soft professional studio lighting, gentle shadow beneath their feet, no harsh reflections. Full body or three-quarter length shot, natural relaxed confident stance. Maintain their exact facial features, skin tone, body shape, and likeness from the reference photo. Must look physically believable and naturally photographed, not CGI or illustrated, natural imperfections, realistic depth, tactile textures, subtle sensor grain, true to life reflections on the glossy plastic number.`,
  },
  {
        id: "ps-word-hold",
        name: "Word In Hand Studio",
        hasColour: false,
        promptTemplate: `A person standing in the centre of a professional photography studio, holding a large three-dimensional word [WORD] out in front of them with both hands at full arm extension, gripped confidently so the word is closest to camera and dominates the foreground, clearly readable. The word is a solid moulded object made from high-shine glossy plastic in [WORD COLOUR], with a smooth, reflective, polished surface, sharp clean lettering, and realistic studio light reflections and specular highlights, no transparency, no glass or acrylic look. Shallow depth of field: the word held in front is in crisp sharp focus, while the person holding it is only slightly out of focus behind it, a gentle soft blur across their face and body, still clearly recognisable, not heavily blurred. They are wearing [OUTFIT]. The studio backdrop is a smooth, seamless [STUDIO COLOUR] paper background, evenly lit with soft professional studio lighting, gentle shadow beneath their feet, no harsh reflections. Full body or three-quarter length shot, natural relaxed confident stance. Maintain their exact facial features, skin tone, body shape, and likeness from the reference photo, even where softly out of focus. Must look physically believable and naturally photographed, not CGI or illustrated, natural imperfections, realistic depth, tactile textures, subtle sensor grain, true to life reflections on the glossy plastic lettering.`,
  },
  {
    id: "ps-custom",
    name: "Your Own Prompt",
    hasColour: false,
    hasCustomText: true,
    promptTemplate: `[CUSTOM PROMPT]`,
  },
    
];

export const CLASSY_CORPORATE_PRESETS: PhotoStudioPreset[] = [
  {
    id: "cc-01",
    name: "Couch Lean",
    hasColour: false,
    promptTemplate: `Full length portrait of a woman from the reference photo standing and leaning back against a pale treatment couch with her hands resting on the edge, wearing a sheer patterned blouse with a high gathered neckline and black wide leg trousers with a slim belt. Bright, minimal clinic room behind her with timber framed windows, soft even daylight. Warm relaxed smile, looking straight to camera. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "cc-02",
    name: "Desk Smile",
    hasColour: false,
    promptTemplate: `A woman from the reference photo seated at a white desk, one hand on the keyboard and one resting on the desk, turned towards camera with a warm, natural smile. Sheer patterned blouse, black tailored trousers, cream leather office chair, desk phone and the edge of a monitor softly visible. Pale textured wall behind, soft daylight, three quarter angle. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "cc-03",
    name: "Sash Window Chair",
    hasColour: false,
    promptTemplate: `A woman from the reference photo seated on a cream boucle armchair with black legs, legs crossed, hands resting easily on her knees. Bold red floral silk blouse, cream flared trousers, nude heels. Tall white sash windows, a red brick townhouse outside, herringbone timber floor. Confident, glowing, editorial feel. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "cc-04",
    name: "Black and White Chin Rest",
    hasColour: false,
    promptTemplate: `A woman from the reference photo seated slightly turned, chin resting on the back of her hand, a ring catching the light. Tailored white blazer with dark buttons on the cuff. Soft studio light, a hint of foliage in a glass vase behind. Warm, knowing smile. Black and white, magazine feature quality. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "cc-05",
    name: "Boardroom Glow",
    hasColour: false,
    promptTemplate: `A woman from the reference photo standing at the end of a long light oak table, fingertips resting on it, leaning forward slightly. Camel tailored blazer, ivory silk shell top, slim dark trousers. Bright meeting room, large window, soft blurred city view behind. Approachable half smile. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "cc-06",
    name: "Doorway Power Stance",
    hasColour: false,
    promptTemplate: `A woman from the reference photo standing in an open doorway of a calm clinic corridor, one shoulder against the frame, arms loosely folded. Deep navy wrap dress, small gold earrings. Warm neutral walls, a single sculptural plant behind. Relaxed, assured, eye contact with camera. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "cc-07",
    name: "Coffee at Reception",
    hasColour: false,
    promptTemplate: `A woman from the reference photo perched on the edge of a stone topped reception desk holding a ceramic cup, laughing mid conversation as if someone just said something funny. Soft grey tweed jacket, cream blouse. Fresh flowers and a discreet appointment book in the background. Candid, natural, warm light. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "cc-08",
    name: "Window Light Laptop",
    hasColour: false,
    promptTemplate: `A woman from the reference photo seated at a small round table by a large window, laptop open, glancing up with a soft smile. Blush pink knit and tailored cream trousers. Sheer curtain, gentle morning light, a notebook and pen beside her. Calm, capable, unposed. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "cc-09",
    name: "Staircase Walk",
    hasColour: false,
    promptTemplate: `A woman from the reference photo mid stride on a sweeping pale staircase in a Georgian building, one hand lightly on the bannister, looking back towards camera. Emerald green blazer dress, black heels. Natural window light, elegant cornicing, slight movement in the fabric. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "cc-10",
    name: "Consultation Chairs",
    hasColour: false,
    promptTemplate: `A woman from the reference photo seated in a comfortable consultation armchair, angled towards an empty chair opposite as though welcoming a client, a tablet resting on her lap. Charcoal blazer, soft white top, pearl studs. Warm lamp light, neutral textured furnishings, inviting expression. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "cc-11",
    name: "Black and White Desk Edge",
    hasColour: false,
    promptTemplate: `A woman from the reference photo seated on the edge of a desk, hands clasped on one knee, head tilted slightly. Crisp white shirt, dark tailored trousers. Simple studio backdrop, soft directional light, strong but kind expression. Black and white, classic editorial. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "cc-12",
    name: "Golden Hour Terrace",
    hasColour: false,
    promptTemplate: `A woman from the reference photo standing on a stone terrace outside the clinic in warm late afternoon light, one hand in a trouser pocket, a light breeze moving the hair without changing the style. Rust coloured silk shirt, cream trousers. Softly blurred greenery and brick behind. Big, genuine smile. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "cc-13",
    name: "Leafy Print Stool",
    hasColour: false,
    promptTemplate: `A woman from the reference photo seated on a simple pale oak stool against a seamless warm white studio wall, hands resting on one knee. Sheer black and cream leaf print blouse with a high gathered neckline and soft blouson sleeves, black tailored trousers. Soft even daylight, warm relaxed smile. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "cc-14",
    name: "Red Floral Boucle",
    hasColour: false,
    promptTemplate: `A woman from the reference photo seated on a cream boucle armchair against a plain pale wall, legs crossed, hands resting easily on her knees. Bold red floral silk blouse, cream flared trousers, nude heels. Clean and minimal, soft daylight, confident and glowing. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "cc-15",
    name: "Painterly Print Lean",
    hasColour: false,
    promptTemplate: `A woman from the reference photo leaning one shoulder against a plain stone coloured wall, arms relaxed. Blue and white painterly print blouse, ivory tailored trousers. Nothing else in the frame, soft natural light, easy half smile. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "cc-16",
    name: "Terracotta Print Laugh",
    hasColour: false,
    promptTemplate: `A woman from the reference photo leaning forward on a simple wooden chair, caught mid laugh as if someone just said something funny. Terracotta and cream abstract print blouse, black tailored trousers. Plain white backdrop, bright soft light, completely unposed. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "cc-17",
    name: "Print Blouse Full Length",
    hasColour: false,
    promptTemplate: `Full length portrait of a woman from the reference photo standing straight, one hand resting lightly on her hip. Sheer patterned blouse tucked into black wide leg trousers with a slim belt. Seamless warm greige backdrop, soft even light, composed and approachable. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "cc-18",
    name: "Mono White Suit",
    hasColour: false,
    promptTemplate: `A woman from the reference photo seated slightly turned, one hand lightly touching the collar of a tailored white suit jacket with dark buttons on the cuff. Plain light backdrop, soft studio light, calm and knowing smile. Black and white, magazine feature quality. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "cc-19",
    name: "Blush Ivory Suit",
    hasColour: false,
    promptTemplate: `A woman from the reference photo seated on a cream boucle armchair against a plain blush pink wall, legs crossed, one hand resting on the arm of the chair. Ivory tailored suit, nude heels. Clean and minimal, soft daylight, gentle smile. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "cc-20",
    name: "Sage Suit Cube",
    hasColour: false,
    promptTemplate: `A woman from the reference photo seated sideways on a plain white cube, one leg extended. Sage green wide leg suit, cream shell top. Seamless warm grey backdrop, soft studio light, poised and warm. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "cc-21",
    name: "Mono Black Suit Over the Shoulder",
    hasColour: false,
    promptTemplate: `A woman from the reference photo seated on a simple chair turned three quarters away, glancing back over her shoulder. Tailored black suit jacket. Plain light backdrop with a soft window shadow, quietly confident. Black and white. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "cc-22",
    name: "Navy Suit Standing Tall",
    hasColour: false,
    promptTemplate: `Full length portrait of a woman from the reference photo standing straight with her hands clasped in front. Navy tailored suit, ivory silk shell top, black heels. Seamless warm greige backdrop, soft even light, composed and approachable. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "cc-23",
    name: "Emerald Satin Boucle",
    hasColour: false,
    promptTemplate: `A woman from the reference photo seated on a cream boucle armchair against a plain pale wall, legs crossed, hands resting easily on her knees. Emerald green satin blouse, black tailored trousers, gold heels. Clean and minimal, soft daylight, confident and glowing. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "cc-24",
    name: "Navy Bow Boucle",
    hasColour: false,
    promptTemplate: `A woman from the reference photo seated on a cream boucle armchair against a plain pale wall, leaning back with one arm draped along the arm of the chair. Navy silk pussy bow blouse, ivory pencil skirt, nude heels. Clean and minimal, soft daylight, confident and glowing. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "cc-25",
    name: "Blush Knit Boucle",
    hasColour: false,
    promptTemplate: `A woman from the reference photo seated on a cream boucle armchair against a plain pale wall, sitting sideways with legs tucked up, laughing softly. Blush fine knit top, wide leg cream trousers, bare feet. Clean and minimal, soft daylight, confident and glowing. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "cc-26",
    name: "Black Blazer Boucle",
    hasColour: false,
    promptTemplate: `A woman from the reference photo seated on a cream boucle armchair against a plain pale wall, sitting forward with elbows on her knees and hands loosely clasped. Black tailored blazer over a crisp white shirt, black trousers, pointed heels. Clean and minimal, soft daylight, confident and glowing. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "cc-27",
    name: "Camel Wrap Boucle",
    hasColour: false,
    promptTemplate: `A woman from the reference photo seated on a cream boucle armchair against a plain pale wall, legs crossed at the ankle, one hand brushing her hair back. Camel wrap midi dress, tan heels, delicate gold necklace. Clean and minimal, soft daylight, confident and glowing. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "cc-28",
    name: "Polka Dot Boucle",
    hasColour: false,
    promptTemplate: `A woman from the reference photo seated on a cream boucle armchair against a plain pale wall, perched on the edge of the seat, looking over her shoulder. Navy polka dot blouse, crisp white trousers, navy heels. Clean and minimal, soft daylight, confident and glowing. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "cc-29",
    name: "Cobalt Shirt Dress Boucle",
    hasColour: false,
    promptTemplate: `A woman from the reference photo seated on a cream boucle armchair against a plain pale wall, one knee up on the seat, relaxed and smiling. Cobalt blue belted midi shirt dress, nude heels. Clean and minimal, soft daylight, confident and glowing. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "cc-30",
    name: "Ivory Ruffle Boucle",
    hasColour: false,
    promptTemplate: `A woman from the reference photo seated on a cream boucle armchair against a plain pale wall, sitting tall with hands folded in her lap. Ivory ruffle neck blouse, chocolate brown tailored trousers, brown heels. Clean and minimal, soft daylight, confident and glowing. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "cc-31",
    name: "Leopard Silk Boucle",
    hasColour: false,
    promptTemplate: `A woman from the reference photo seated on a cream boucle armchair against a plain pale wall, legs crossed, one arm resting along the back of the chair. Soft leopard print silk blouse, black cigarette trousers, black heels. Clean and minimal, soft daylight, confident and glowing. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "cc-32",
    name: "Burgundy Velvet Boucle",
    hasColour: false,
    promptTemplate: `A woman from the reference photo seated on a cream boucle armchair against a plain pale wall, leaning in towards the camera with a warm knowing smile. Burgundy velvet blazer over a cream silk camisole, cream trousers, nude heels. Clean and minimal, soft daylight, confident and glowing. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
];

export const WINTER_WOOLIES_PRESETS: PhotoStudioPreset[] = [
  {
    id: "ww-01",
    name: "Cream Cowl Clinic Desk",
    hasColour: false,
    promptTemplate: `A woman from the reference photo seated at a modern clinic reception desk, leaning slightly forward with hands loosely clasped, warm engaging smile. Cream chunky knit cowl neck jumper, straight leg blue jeans. Bright, clean aesthetic clinic setting behind her with soft neutral tones and a hint of greenery. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "ww-02",
    name: "Grey Off-Shoulder Armchair",
    hasColour: false,
    promptTemplate: `A woman from the reference photo curled up in a luxury cream boucle armchair by a window, one leg tucked beneath her, relaxed and glowing. Grey off-the-shoulder knit jumper, black leggings, soft natural daylight streaming in, a knitted throw draped over the arm of the chair. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "ww-03",
    name: "Mustard Cable Knit Treatment Room",
    hasColour: false,
    promptTemplate: `Full length portrait of a woman from the reference photo standing in a bright clinical treatment room, one hand resting on a pale treatment couch. Mustard yellow chunky cable knit jumper, straight leg blue jeans, warm confident smile, soft even daylight through timber framed windows. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "ww-04",
    name: "Sage Cowl Sofa",
    hasColour: false,
    promptTemplate: `A woman from the reference photo relaxed on a herringbone sofa, legs tucked to one side, laughing softly. Sage green cowl neck jumper, black leggings, a knitted throw and cushions around her, warm cosy interior light. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "ww-05",
    name: "Black Jumper Dress Clinic",
    hasColour: false,
    promptTemplate: `Full length portrait of a woman from the reference photo standing in a clinic reception area, hands clasped in front, composed and approachable. Black oversized ribbed jumper dress, knee-high black boots, clean minimal clinic backdrop with soft daylight. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "ww-06",
    name: "Grey Cable Knit Armchair",
    hasColour: false,
    promptTemplate: `A woman from the reference photo seated in a plush velvet armchair, one arm draped over the side, warm relaxed expression. Grey cable knit jumper, straight leg blue jeans, soft window light, a cup of tea resting on a side table nearby. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "ww-07",
    name: "Brown Off-Shoulder Sofa",
    hasColour: false,
    promptTemplate: `A woman from the reference photo curled up on a soft sofa surrounded by cushions, knees drawn up, gentle smile. Brown off-the-shoulder knit jumper, black leggings, warm cosy living room light, a knitted blanket nearby. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "ww-08",
    name: "Grey Cowl Consultation Room",
    hasColour: false,
    promptTemplate: `A woman from the reference photo seated in a modern clinic consultation room, leaning slightly towards camera with hands resting on the desk, warm professional smile. Grey chunky cowl neck jumper, straight leg blue jeans, soft neutral clinic tones behind her. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "ww-09",
    name: "Black Oversized Fireplace",
    hasColour: false,
    promptTemplate: `A woman from the reference photo seated in a cosy armchair beside a softly lit fireplace, legs tucked beneath her, relaxed and glowing. Black oversized knit jumper, black leggings, warm ambient light, a knitted throw across her lap. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "ww-10",
    name: "Cream Jumper Dress Window Seat",
    hasColour: false,
    promptTemplate: `Full length portrait of a woman from the reference photo seated on a window seat with a soft blanket beside her, looking out with a gentle smile. Cream ribbed jumper dress, knee-high boots, soft natural daylight through the window. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "ww-11",
    name: "Mustard Cowl Clinic Laptop",
    hasColour: false,
    promptTemplate: `A woman from the reference photo seated at a clean white clinic desk, one hand resting near an open laptop, warm engaging smile turned to camera. Mustard yellow chunky cowl neck jumper, straight leg blue jeans, soft neutral clinic tones and a hint of greenery behind her. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "ww-12",
    name: "Mustard Off-Shoulder Tea Sofa",
    hasColour: false,
    promptTemplate: `A woman from the reference photo relaxed on a soft sofa, a mug of tea cradled in both hands, warm content smile. Mustard yellow off-the-shoulder knit jumper, black leggings, cosy cushions and soft warm light around her. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "ww-13",
    name: "Sage Chunky Corridor",
    hasColour: false,
    promptTemplate: `Full length portrait of a woman from the reference photo walking through a bright clinic corridor, glancing back over her shoulder with a warm smile. Sage green chunky knit jumper, straight leg blue jeans, soft daylight and clean minimal clinical surroundings. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "ww-14",
    name: "Black Cowl Reading Nook",
    hasColour: false,
    promptTemplate: `A woman from the reference photo curled up in a cosy reading nook chair with an open book resting on her lap, soft relaxed smile. Black cowl neck knit jumper, black leggings, warm ambient lamp light, a knitted throw nearby. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "ww-15",
    name: "Brown Jumper Dress Chaise",
    hasColour: false,
    promptTemplate: `Full length portrait of a woman from the reference photo reclined elegantly on a chaise lounge, one arm resting along the back, composed and glowing. Brown ribbed jumper dress, knee-high boots, soft warm interior light. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "ww-16",
    name: "Brown Cowl Clinic Entrance",
    hasColour: false,
    promptTemplate: `A woman from the reference photo standing at the entrance of a modern aesthetic clinic, hands loosely clasped, warm welcoming smile. Brown chunky cowl neck jumper, straight leg blue jeans, soft daylight and clean minimal architecture behind her. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "ww-17",
    name: "Sage Off-Shoulder Sofa Blanket",
    hasColour: false,
    promptTemplate: `A woman from the reference photo curled up on a sofa with a soft blanket wrapped around her shoulders, relaxed and glowing. Sage green off-the-shoulder knit jumper, black leggings, warm cosy living room light. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "ww-18",
    name: "Black Chunky Waiting Area",
    hasColour: false,
    promptTemplate: `A woman from the reference photo seated in a bright clinic waiting area, legs crossed, warm relaxed smile. Black chunky cable knit jumper, straight leg blue jeans, soft neutral tones and comfortable clinic seating behind her. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "ww-19",
    name: "Cream Off-Shoulder Velvet Armchair",
    hasColour: false,
    promptTemplate: `A woman from the reference photo relaxed in a plush velvet armchair, one leg tucked beneath her, soft content smile. Cream off-the-shoulder knit jumper, black leggings, warm ambient light, a cosy cushion nearby. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "ww-20",
    name: "Brown Jumper Dress Herringbone Sofa",
    hasColour: false,
    promptTemplate: `Full length portrait of a woman from the reference photo seated on a herringbone sofa, hands resting gently in her lap, warm glowing smile. Brown ribbed jumper dress, knee-high boots, soft warm interior light and cosy cushions around her. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
];

// ─── DINLEYS folder ───────────────────────────────────────────────────────
// 30 couple shots of Dr Justin and Dr Lisa from one reference photo:
// 5 clinic scrubs (him white, her black), 5 lifestyle, 5 winter, 5 studio,
// plus 10 artistic portraiture extras.
const DINLEYS_SUFFIX = `Two people, a man and a woman, both taken from the reference photo. The man has short light brown hair, a salt and pepper stubble beard and thick black rimmed glasses. The woman has voluminous curly red hair and round dark rimmed glasses. Both keep their glasses on. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. True-to-life neutral colour balance, no warm or orange colour cast. Keep both faces, skin tones, facial features, hair and glasses exactly the same as the reference photo. Same facial features as reference photo.`;

export const DINLEYS_PRESETS: PhotoStudioPreset[] = [
  // Clinic scrubs: he is always in white, she is always in black
  {
    id: "dn-01", name: "Scrubs Corridor Side By Side", hasColour: false,
    promptTemplate: `The man and the woman from the reference photo standing side by side in a bright, modern clinic corridor, relaxed arms, both smiling warmly at the camera. He is wearing fitted white medical scrubs, entirely white. She is wearing fitted black medical scrubs, entirely black. Clean white walls and soft clinical lighting. ${DINLEYS_SUFFIX}`,
  },
  {
    id: "dn-02", name: "Scrubs Desk Planning", hasColour: false,
    promptTemplate: `The woman from the reference photo seated at a clinic desk with a laptop and a notepad, the man from the reference photo standing beside her looking at the screen with a smile. He is wearing white medical scrubs, entirely white. She is wearing black medical scrubs, entirely black. Soft daylight from a window, tidy modern clinic office. ${DINLEYS_SUFFIX}`,
  },
  {
    id: "dn-03", name: "Scrubs Treatment Room", hasColour: false,
    promptTemplate: `The man and the woman from the reference photo standing either side of a treatment couch in a calm, welcoming treatment room, hands resting lightly on it, smiling at the camera. He is wearing white medical scrubs, entirely white. She is wearing black medical scrubs, entirely black. Clean clinical background with soft even light. ${DINLEYS_SUFFIX}`,
  },
  {
    id: "dn-04", name: "Scrubs Reception Laugh", hasColour: false,
    promptTemplate: `The man and the woman from the reference photo laughing together by a stylish clinic reception desk, a natural candid moment, fresh flowers on the desk. He is wearing white medical scrubs, entirely white. She is wearing black medical scrubs, entirely black. Bright, welcoming clinic reception softly blurred behind them. ${DINLEYS_SUFFIX}`,
  },
  {
    id: "dn-05", name: "Scrubs Arms Folded Lean", hasColour: false,
    promptTemplate: `The man and the woman from the reference photo leaning against a clean clinic wall with arms folded, confident and friendly, shoulders close together. He is wearing white medical scrubs, entirely white. She is wearing black medical scrubs, entirely black. Bright minimal clinic background, soft natural light. ${DINLEYS_SUFFIX}`,
  },
  // Lifestyle: coffee shop, sofa and home
  {
    id: "dn-06", name: "Coffee Shop Table", hasColour: false,
    promptTemplate: `The man and the woman from the reference photo sharing a small table in a cosy independent coffee shop, a flat white in front of each of them, mid laugh and leaning in towards each other. Smart casual clothes, he in a crisp shirt and she in a soft knit. Warm interior, softly blurred cafe background. ${DINLEYS_SUFFIX}`,
  },
  {
    id: "dn-07", name: "Coffee Shop Doorway", hasColour: false,
    promptTemplate: `The woman from the reference photo holding a takeaway coffee, the man from the reference photo holding the coffee shop door open for her, both stepping out together and smiling, relaxed morning light. Smart casual clothes in neutral tones. Charming high street coffee shop frontage, softly blurred. ${DINLEYS_SUFFIX}`,
  },
  {
    id: "dn-08", name: "Sofa Mugs And Blanket", hasColour: false,
    promptTemplate: `The man and the woman from the reference photo curled up together on a comfy sofa under a blanket, a mug each, looking at each other and smiling. Soft loungewear in neutral tones. A lived in, stylish living room with a lamp and cushions, soft natural light. ${DINLEYS_SUFFIX}`,
  },
  {
    id: "dn-09", name: "Sofa Reading Arm Perch", hasColour: false,
    promptTemplate: `The woman from the reference photo reading a book on a sofa while the man from the reference photo sits on the arm beside her, looking down at her with an affectionate smile. Relaxed smart casual clothes. Soft lamp light and a calm, elegant living room. ${DINLEYS_SUFFIX}`,
  },
  {
    id: "dn-10", name: "Kitchen Island Planning", hasColour: false,
    promptTemplate: `The man and the woman from the reference photo at a kitchen island with a laptop and notebooks between them, planning together with big smiles. Casual smart clothes. Bright, modern home kitchen, soft daylight. ${DINLEYS_SUFFIX}`,
  },
  // Winter
  {
    id: "dn-11", name: "Frosty Park Walk", hasColour: false,
    promptTemplate: `The man and the woman from the reference photo walking arm in arm through a frosty park, breath just visible in the cold air, laughing. They are wearing chunky knitwear and scarves. Low winter sun, bare trees and frosted grass softly blurred behind them. ${DINLEYS_SUFFIX}`,
  },
  {
    id: "dn-12", name: "Winter Coats Cobbled Street", hasColour: false,
    promptTemplate: `The man and the woman from the reference photo standing close on a cobbled street at dusk, she in a long camel coat and he in a dark wool overcoat, both smiling at the camera. Twinkling festive lights softly blurred behind them. ${DINLEYS_SUFFIX}`,
  },
  {
    id: "dn-13", name: "Christmas Market Hot Chocolate", hasColour: false,
    promptTemplate: `The man and the woman from the reference photo at a Christmas market holding hot chocolates, wearing woolly hats, scarves and gloves, laughing together. Wooden stalls and string lights softly blurred behind them. ${DINLEYS_SUFFIX}`,
  },
  {
    id: "dn-14", name: "Fireside Jumpers", hasColour: false,
    promptTemplate: `The man and the woman from the reference photo sitting by a log fire sharing a blanket, both in thick jumpers, relaxed and smiling. Cosy cottage living room, the glow of the fire in the background but skin tones kept natural and neutral. ${DINLEYS_SUFFIX}`,
  },
  {
    id: "dn-15", name: "Snowy Path Wellies", hasColour: false,
    promptTemplate: `The man and the woman from the reference photo on a snowy countryside path in wellies and woolly hats, looking back over their shoulders at the camera and smiling. Soft snowy fields and bare hedgerows behind them, gentle overcast light. ${DINLEYS_SUFFIX}`,
  },
  // Professional studio
  {
    id: "dn-16", name: "Studio Navy Blazers", hasColour: false,
    promptTemplate: `The man and the woman from the reference photo in matching navy blazers against a plain light grey studio backdrop, shoulders angled together, confident warm smiles. Polished professional studio portrait, soft even lighting. ${DINLEYS_SUFFIX}`,
  },
  {
    id: "dn-17", name: "Studio Lisa Headshot", hasColour: false,
    promptTemplate: `Head and shoulders studio portrait of the woman from the reference photo only, in a black blazer, plain white studio background, soft even lighting, warm and approachable. Only the woman is in the frame. She keeps her round dark rimmed glasses on. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. True-to-life neutral colour balance, no warm or orange colour cast. Keep her face, skin tone, facial features, curly red hair and glasses exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "dn-18", name: "Studio Justin Headshot", hasColour: false,
    promptTemplate: `Head and shoulders studio portrait of the man from the reference photo only, in a charcoal suit with an open collar white shirt, plain white studio background, soft even lighting, friendly and trustworthy. Only the man is in the frame. He keeps his thick black rimmed glasses on. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. True-to-life neutral colour balance, no warm or orange colour cast. Keep his face, skin tone, facial features, hair, stubble and glasses exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "dn-19", name: "Studio Stools Leaning In", hasColour: false,
    promptTemplate: `The man and the woman from the reference photo seated on two studio stools, relaxed and leaning in towards each other, smiling. Smart dark clothes, neutral mid grey studio backdrop, polished editorial feel with soft directional light. ${DINLEYS_SUFFIX}`,
  },
  {
    id: "dn-20", name: "Studio Back To Back", hasColour: false,
    promptTemplate: `The man and the woman from the reference photo standing back to back with arms crossed and big playful smiles, looking at the camera. Smart dark clothes, clean mid grey studio backdrop, strong and fun power couple pose, soft even lighting. ${DINLEYS_SUFFIX}`,
  },
  // Extras: artistic portraiture
  {
    id: "dn-21", name: "Artistic Rembrandt Window Light", hasColour: false,
    promptTemplate: `The man and the woman from the reference photo seated close together beside a tall window, dramatic Rembrandt style side light falling across their faces, deep soft shadows, quiet and intimate. Dark muted clothing, dark painterly background. Fine art portrait, shallow depth of field. ${DINLEYS_SUFFIX}`,
  },
  {
    id: "dn-22", name: "Artistic Black And White Film", hasColour: false,
    promptTemplate: `Classic black and white film portrait of the man and the woman from the reference photo, heads close together, gentle smiles, rich greyscale tones, fine film grain and deep contrast. Plain dark backdrop, timeless editorial feel. Render the whole image in monochrome. ${DINLEYS_SUFFIX}`,
  },
  {
    id: "dn-23", name: "Artistic Golden Hour Field", hasColour: false,
    promptTemplate: `The man and the woman from the reference photo standing in a field of tall grass at golden hour, backlit by the low sun with a soft glowing rim of light around their hair, foreheads almost touching. Neutral, natural clothing. Dreamy shallow depth of field, cinematic fine art feel. ${DINLEYS_SUFFIX}`,
  },
  {
    id: "dn-24", name: "Artistic Window Silhouette Profile", hasColour: false,
    promptTemplate: `The man and the woman from the reference photo in profile facing each other in front of a large bright window, soft silhouette lighting with just enough light to see their faces and glasses. Minimal, elegant and calm, muted tones. ${DINLEYS_SUFFIX}`,
  },
  {
    id: "dn-25", name: "Artistic Rainy Window Reflection", hasColour: false,
    promptTemplate: `The man and the woman from the reference photo sitting side by side looking out of a rain streaked window, their faces softly reflected in the glass, moody blue grey light, quiet and contemplative. Cosy dark knitwear, shallow depth of field. ${DINLEYS_SUFFIX}`,
  },
  {
    id: "dn-26", name: "Artistic Oil Painting Style", hasColour: false,
    promptTemplate: `A rich oil painting style portrait of the man and the woman from the reference photo, seated side by side in the manner of a classic gallery portrait, visible soft brushwork, deep jewel toned background and dark elegant clothes. Their faces remain a true likeness with their glasses on. ${DINLEYS_SUFFIX}`,
  },
  {
    id: "dn-27", name: "Artistic Dramatic Spotlight", hasColour: false,
    promptTemplate: `The man and the woman from the reference photo standing together in a single pool of soft spotlight against a deep black background, faces lit gently from above, strong cinematic contrast, confident and elegant. Dark tailored clothes. ${DINLEYS_SUFFIX}`,
  },
  {
    id: "dn-28", name: "Artistic Double Exposure Woodland", hasColour: false,
    promptTemplate: `A tasteful double exposure portrait: the profile of the woman and the man from the reference photo blended softly into a misty autumn woodland scene, trees and light flowing through their silhouettes, faces still clearly recognisable. Muted natural colours, fine art style. ${DINLEYS_SUFFIX}`,
  },
  {
    id: "dn-29", name: "Artistic Studio Smoke And Shadow", hasColour: false,
    promptTemplate: `The man and the woman from the reference photo posed close together in a dark studio with soft drifting smoke and a single directional light from the side, sculptural shadows and highlights on their faces, moody editorial portrait. Charcoal clothing. ${DINLEYS_SUFFIX}`,
  },
  {
    id: "dn-30", name: "Artistic Gallery Wall Candid", hasColour: false,
    promptTemplate: `The man and the woman from the reference photo walking through a quiet art gallery, pausing together in front of a large abstract painting, looking at each other and smiling rather than at the artwork. Soft gallery light, smart dark clothes, candid fine art documentary feel. ${DINLEYS_SUFFIX}`,
  },
];

export const HALLOWEEN_PRESETS: PhotoStudioPreset[] = [
  {
    id: "hl-01",
    name: "Ghost Stories Candlelit Treatment Room",
    hasColour: false,
    promptTemplate: `A woman from the reference photo seated at a candlelit table in a dim, cosy treatment room, holding a mug in both hands, a small ghost shaped candle holder beside her. Chunky knit jumper, soft amber glow, a knowing look. Closed mouth smile, no teeth showing. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "hl-02",
    name: "Halloween 1992 Witch Hat",
    hasColour: false,
    promptTemplate: `A woman from the reference photo in a retro 1990s kitchen wearing a tilted black pointed witch hat and a black cardigan, holding a battered plastic pumpkin bucket. Direct flash photography with a nostalgic film look, a cheeky smirk. Closed mouth smile, no teeth showing. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "hl-03",
    name: "Hot Flush Handheld Fan",
    hasColour: false,
    promptTemplate: `A woman from the reference photo holding a little handheld fan, her cardigan slipping off one shoulder, eyes wide in mock horror. A glowing carved pumpkin in the background, moody dim warm light. Closed mouth smile, no teeth showing. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "hl-04",
    name: "Horror Film Sofa Popcorn",
    hasColour: false,
    promptTemplate: `A woman from the reference photo curled up on a sofa under a blanket with a bowl of popcorn, the glow of a television on her face, peeking through her fingers with wide eyes. Closed mouth smile, no teeth showing. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "hl-05",
    name: "Witch's Cauldron Skincare",
    hasColour: false,
    promptTemplate: `A woman from the reference photo in a black jumper stirring a copper cauldron filled with skincare bottles and dried herbs, candles and a little mist around her, a playful expression. Closed mouth smile, no teeth showing. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "hl-06",
    name: "Pumpkin Carving With A Plan",
    hasColour: false,
    promptTemplate: `A woman from the reference photo at a wooden table with a half carved pumpkin, a sketch in a notebook and a pen behind her ear, carving tools laid out, a focused and amused expression. Closed mouth smile, no teeth showing. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "hl-07",
    name: "Sheet Mask Sunday Door",
    hasColour: false,
    promptTemplate: `A woman from the reference photo in a fluffy dressing gown wearing a white sheet mask, opening a front door and holding a bowl of sweets, eyes wide and surprised, warm hallway light and a pumpkin on the step. Closed mouth smile, no teeth showing. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "hl-08",
    name: "Face Behind The Costume",
    hasColour: false,
    promptTemplate: `A woman from the reference photo holding a lace masquerade mask lowered at her side, soft golden window light, a tender and genuine expression, autumn tones. Closed mouth smile, no teeth showing. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
];

export const XMAS_PRESETS: PhotoStudioPreset[] = [
  {
    id: "xm-01",
    name: "Scrubs Snowflake Corners",
    hasColour: true,
    promptTemplate: `A woman from the reference photo wearing [COLOUR] medical scrubs, a confident warm closed mouth smile, standing against a clean pale studio backdrop with delicate white paper snowflakes framing all four corners of the picture. Closed mouth smile, no teeth showing. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Natural true to life colour with neutral white balance, no warm tint, no orange cast, no filter. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "xm-02",
    name: "Scrubs And Santa Hat Treatment Room",
    hasColour: true,
    promptTemplate: `A woman from the reference photo wearing [COLOUR] medical scrubs and a red Santa hat, standing in a bright clean clinic treatment room with a small decorated tree on the shelf behind her, an amused knowing look. Closed mouth smile, no teeth showing. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Natural true to life colour with neutral white balance, no warm tint, no orange cast, no filter. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "xm-03",
    name: "Scrubs Tinsel Stethoscope",
    hasColour: true,
    promptTemplate: `A woman from the reference photo wearing [COLOUR] medical scrubs with a stethoscope draped round her neck and wrapped in silver tinsel, a bright clinic corridor with fairy lights strung along the wall behind her. Closed mouth smile, no teeth showing. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Natural true to life colour with neutral white balance, no warm tint, no orange cast, no filter. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "xm-04",
    name: "Scrubs Holding A Wrapped Present",
    hasColour: true,
    promptTemplate: `A woman from the reference photo wearing [COLOUR] medical scrubs, holding out a neatly wrapped present with a big ribbon bow towards the camera at the clinic reception desk, a generous genuine expression. Closed mouth smile, no teeth showing. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Natural true to life colour with neutral white balance, no warm tint, no orange cast, no filter. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "xm-05",
    name: "Scrubs Beside The Clinic Tree",
    hasColour: true,
    promptTemplate: `A woman from the reference photo wearing [COLOUR] medical scrubs, standing beside a tall decorated Christmas tree in a modern clinic waiting area, one hand resting on a branch, a calm confident look. Closed mouth smile, no teeth showing. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Natural true to life colour with neutral white balance, no warm tint, no orange cast, no filter. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "xm-06",
    name: "Scrubs Reindeer Antlers",
    hasColour: true,
    promptTemplate: `A woman from the reference photo wearing [COLOUR] medical scrubs and a pair of soft reindeer antlers on a headband, standing in a bright treatment room, a cheeky closed mouth grin. Closed mouth smile, no teeth showing. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Natural true to life colour with neutral white balance, no warm tint, no orange cast, no filter. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "xm-07",
    name: "Scrubs Presents On Reception Desk",
    hasColour: true,
    promptTemplate: `A woman from the reference photo wearing [COLOUR] medical scrubs, leaning against a reception desk stacked with wrapped presents in matching paper, a decorated tree softly blurred behind her. Closed mouth smile, no teeth showing. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Natural true to life colour with neutral white balance, no warm tint, no orange cast, no filter. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "xm-08",
    name: "Scrubs Hot Chocolate Break",
    hasColour: true,
    promptTemplate: `A woman from the reference photo wearing [COLOUR] medical scrubs, both hands round a plain mug of hot chocolate topped with marshmallows, sitting in a staff room with fairy lights and a small tree behind her, a relieved end of day look. Closed mouth smile, no teeth showing. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Natural true to life colour with neutral white balance, no warm tint, no orange cast, no filter. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "xm-09",
    name: "Scrubs And Elf Hat Clipboard",
    hasColour: true,
    promptTemplate: `A woman from the reference photo wearing [COLOUR] medical scrubs and a green elf hat, holding a clipboard and checking a list in a bright clinic, an expression of mock seriousness. Closed mouth smile, no teeth showing. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Natural true to life colour with neutral white balance, no warm tint, no orange cast, no filter. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "xm-10",
    name: "Scrubs Snowflake Window Clings",
    hasColour: true,
    promptTemplate: `A woman from the reference photo wearing [COLOUR] medical scrubs, standing in front of a large clinic window covered in white snowflake window stickers, soft grey winter daylight, a serene look. Closed mouth smile, no teeth showing. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Natural true to life colour with neutral white balance, no warm tint, no orange cast, no filter. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "xm-11",
    name: "Hat And Scarf Snowy Walk",
    hasColour: false,
    promptTemplate: `A woman from the reference photo wearing a chunky knit bobble hat, a long wool scarf and a smart winter coat, walking along a frosted park path, breath visible in the cold air, a rosy cheeked smile. Closed mouth smile, no teeth showing. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Natural true to life colour with neutral white balance, no warm tint, no orange cast, no filter. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "xm-12",
    name: "Hat And Scarf Christmas Market",
    hasColour: false,
    promptTemplate: `A woman from the reference photo wearing a bobble hat and a thick scarf, holding a paper cup of hot chocolate at a Christmas market stall with festoon lights blurred behind her. Closed mouth smile, no teeth showing. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Natural true to life colour with neutral white balance, no warm tint, no orange cast, no filter. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "xm-13",
    name: "Cream Scarf And Berry Red Coat",
    hasColour: false,
    promptTemplate: `A woman from the reference photo wearing a berry red wool coat with a big cream scarf and matching beanie, standing in front of a frosted hedge, soft overcast winter daylight, an elegant confident look. Closed mouth smile, no teeth showing. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Natural true to life colour with neutral white balance, no warm tint, no orange cast, no filter. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "xm-14",
    name: "Tartan Scarf Snowfall",
    hasColour: false,
    promptTemplate: `A woman from the reference photo wearing a tartan scarf and black wool hat, snow falling gently around her, looking up with delight, a dark winter street with lit shop windows blurred behind. Closed mouth smile, no teeth showing. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Natural true to life colour with neutral white balance, no warm tint, no orange cast, no filter. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "xm-15",
    name: "Hat Scarf And Gloves Gift Wrapped",
    hasColour: false,
    promptTemplate: `A woman from the reference photo wearing a bobble hat, scarf and gloves, arms full of gift wrapped parcels with ribbons, standing on a high street with Christmas lights overhead, a happy slightly overwhelmed look. Closed mouth smile, no teeth showing. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Natural true to life colour with neutral white balance, no warm tint, no orange cast, no filter. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "xm-16",
    name: "Fluffy Earmuffs And Scarf",
    hasColour: false,
    promptTemplate: `A woman from the reference photo wearing fluffy white earmuffs and a snuggly oversized scarf, standing in a snowy garden with a wreath on the door behind her, a playful look. Closed mouth smile, no teeth showing. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Natural true to life colour with neutral white balance, no warm tint, no orange cast, no filter. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "xm-17",
    name: "Frosty Morning Dog Walk Style",
    hasColour: false,
    promptTemplate: `A woman from the reference photo wearing a wax jacket, knitted hat and scarf, standing in a frosty field at sunrise holding a flask, a peaceful thoughtful look. Closed mouth smile, no teeth showing. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Natural true to life colour with neutral white balance, no warm tint, no orange cast, no filter. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "xm-18",
    name: "Santa Hat And Chunky Scarf",
    hasColour: false,
    promptTemplate: `A woman from the reference photo wearing a Santa hat with a chunky knit scarf, standing in front of a front door with a green wreath, mock festive smugness. Closed mouth smile, no teeth showing. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Natural true to life colour with neutral white balance, no warm tint, no orange cast, no filter. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "xm-19",
    name: "Scarf Tied Over A Black Polo Neck",
    hasColour: false,
    promptTemplate: `A woman from the reference photo wearing a black polo neck with a luxurious cashmere scarf, a bare winter tree and soft grey sky behind her, a refined editorial look. Closed mouth smile, no teeth showing. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Natural true to life colour with neutral white balance, no warm tint, no orange cast, no filter. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "xm-20",
    name: "Woolly Hat Hot Chocolate Steps",
    hasColour: false,
    promptTemplate: `A woman from the reference photo wearing a woolly hat and scarf, sitting on stone steps outside a cottage holding a steaming mug, a string of fairy lights on the porch, a content look. Closed mouth smile, no teeth showing. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Natural true to life colour with neutral white balance, no warm tint, no orange cast, no filter. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "xm-21",
    name: "Decorating The Tree",
    hasColour: false,
    promptTemplate: `A woman from the reference photo standing on tiptoe hanging a glass bauble on a large Christmas tree in a living room, boxes of decorations open at her feet, a focused and happy expression. Closed mouth smile, no teeth showing. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Natural true to life colour with neutral white balance, no warm tint, no orange cast, no filter. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "xm-22",
    name: "Tree Lights On Evening",
    hasColour: false,
    promptTemplate: `A woman from the reference photo sitting on the floor beside a Christmas tree with the lights glowing, wearing a soft knit jumper, hugging her knees, a quiet content smile. Closed mouth smile, no teeth showing. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Natural true to life colour with neutral white balance, no warm tint, no orange cast, no filter. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "xm-23",
    name: "Presents Under The Tree",
    hasColour: false,
    promptTemplate: `A woman from the reference photo kneeling in front of a Christmas tree arranging neatly wrapped presents with ribbons beneath it, a satisfied expression. Closed mouth smile, no teeth showing. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Natural true to life colour with neutral white balance, no warm tint, no orange cast, no filter. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "xm-24",
    name: "Wrapping Presents At The Table",
    hasColour: false,
    promptTemplate: `A woman from the reference photo sitting at a table wrapping a present with kraft paper and red ribbon, scissors and sticky tape beside her, a roll of paper tucked under one arm, a concentrating look. Closed mouth smile, no teeth showing. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Natural true to life colour with neutral white balance, no warm tint, no orange cast, no filter. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "xm-25",
    name: "Presents Stacked Behind Her",
    hasColour: false,
    promptTemplate: `A woman from the reference photo seated on a sofa in a smart jumper with a tall pile of wrapped presents stacked behind her and a tree in the corner, a proud closed mouth smile. Closed mouth smile, no teeth showing. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Natural true to life colour with neutral white balance, no warm tint, no orange cast, no filter. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "xm-26",
    name: "Holding A Bauble Up To The Camera",
    hasColour: false,
    promptTemplate: `A woman from the reference photo holding a large silver glass bauble up in front of her, her reflection faintly visible in it, a decorated tree softly blurred behind. Closed mouth smile, no teeth showing. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Natural true to life colour with neutral white balance, no warm tint, no orange cast, no filter. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "xm-27",
    name: "Tree Topper Moment",
    hasColour: false,
    promptTemplate: `A woman from the reference photo on a small step stool placing a star on the top of a tall Christmas tree, looking down at the camera with a playful look. Closed mouth smile, no teeth showing. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Natural true to life colour with neutral white balance, no warm tint, no orange cast, no filter. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "xm-28",
    name: "Gift Tag Writing",
    hasColour: false,
    promptTemplate: `A woman from the reference photo sitting cross legged on the floor surrounded by wrapped presents, writing on a gift tag with a pen, a tree beside her, a thoughtful smile. Closed mouth smile, no teeth showing. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Natural true to life colour with neutral white balance, no warm tint, no orange cast, no filter. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "xm-29",
    name: "Paper Snowflake Corners Cosy Jumper",
    hasColour: false,
    promptTemplate: `A woman from the reference photo wearing a cream chunky knit jumper, standing against a plain soft grey wall with delicate white paper snowflakes framing all four corners of the picture, a calm kind expression. Closed mouth smile, no teeth showing. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Natural true to life colour with neutral white balance, no warm tint, no orange cast, no filter. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "xm-30",
    name: "Wreath On The Door",
    hasColour: false,
    promptTemplate: `A woman from the reference photo standing in a doorway holding a large green wreath with a red bow up beside her face, a bright smile, a stone porch with a few Christmas lights behind. Closed mouth smile, no teeth showing. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Natural true to life colour with neutral white balance, no warm tint, no orange cast, no filter. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "xm-31",
    name: "Christmas Jumper Sofa",
    hasColour: false,
    promptTemplate: `A woman from the reference photo sitting on a sofa wearing a knitted Christmas jumper with a reindeer pattern, holding a mug, a blanket over her knees, a lit tree behind her, a self aware grin. Closed mouth smile, no teeth showing. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Natural true to life colour with neutral white balance, no warm tint, no orange cast, no filter. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "xm-32",
    name: "Matching Pyjamas Christmas Morning",
    hasColour: false,
    promptTemplate: `A woman from the reference photo wearing red and white check pyjamas, sitting on the floor surrounded by torn wrapping paper beside a tree, holding a freshly opened present, a delighted look. Closed mouth smile, no teeth showing. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Natural true to life colour with neutral white balance, no warm tint, no orange cast, no filter. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "xm-33",
    name: "Gingerbread Baking Kitchen",
    hasColour: false,
    promptTemplate: `A woman from the reference photo in a kitchen wearing an apron, decorating a gingerbread biscuit with white icing, a tray of gingerbread people on the counter, flour on her sleeve, a proud look. Closed mouth smile, no teeth showing. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Natural true to life colour with neutral white balance, no warm tint, no orange cast, no filter. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "xm-34",
    name: "Mince Pie Taste Test",
    hasColour: false,
    promptTemplate: `A woman from the reference photo in a kitchen holding a mince pie up towards the camera as if offering it, a tray cooling on the side, a cheeky expression. Closed mouth smile, no teeth showing. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Natural true to life colour with neutral white balance, no warm tint, no orange cast, no filter. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "xm-35",
    name: "Film Night Blanket And Fairy Lights",
    hasColour: false,
    promptTemplate: `A woman from the reference photo curled up on a sofa under a blanket in festive pyjamas with a bowl of popcorn, strings of fairy lights on the wall behind, a cosy smile. Closed mouth smile, no teeth showing. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Natural true to life colour with neutral white balance, no warm tint, no orange cast, no filter. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "xm-36",
    name: "Tea And Tinsel Kitchen Table",
    hasColour: false,
    promptTemplate: `A woman from the reference photo sitting at a kitchen table with a pot of tea and a plate of biscuits, tinsel draped along the shelf behind her, a relaxed smile. Closed mouth smile, no teeth showing. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Natural true to life colour with neutral white balance, no warm tint, no orange cast, no filter. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "xm-37",
    name: "Writing Christmas Cards",
    hasColour: false,
    promptTemplate: `A woman from the reference photo sitting at a desk writing Christmas cards, a neat stack of cards and a pot of pens beside her, a candle and a small tree in the background, a tender expression. Closed mouth smile, no teeth showing. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Natural true to life colour with neutral white balance, no warm tint, no orange cast, no filter. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "xm-38",
    name: "Candle And Cashmere",
    hasColour: false,
    promptTemplate: `A woman from the reference photo seated in an armchair in a cashmere jumper holding a lit white candle, a tree and fireside softly blurred behind, a serene look. Closed mouth smile, no teeth showing. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Natural true to life colour with neutral white balance, no warm tint, no orange cast, no filter. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "xm-39",
    name: "Slippers By The Fire",
    hasColour: false,
    promptTemplate: `A woman from the reference photo sitting on a hearth rug in woolly socks and a soft jumper, a mug in her hands, stockings hanging from the mantelpiece above, a quiet smile. Closed mouth smile, no teeth showing. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Natural true to life colour with neutral white balance, no warm tint, no orange cast, no filter. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "xm-40",
    name: "Christmas Eve Tidy Up",
    hasColour: false,
    promptTemplate: `A woman from the reference photo holding a bin bag of wrapping paper and a mug of tea, hair tied up, standing in a living room with a tree and a few presents, a wry exhausted but happy look. Closed mouth smile, no teeth showing. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Natural true to life colour with neutral white balance, no warm tint, no orange cast, no filter. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "xm-41",
    name: "Party Dress Sparkle",
    hasColour: false,
    promptTemplate: `A woman from the reference photo wearing an elegant black sequin dress, standing in front of a tree with twinkling lights, holding a glass of sparkling water with a slice of orange, a poised glamorous look. Closed mouth smile, no teeth showing. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Natural true to life colour with neutral white balance, no warm tint, no orange cast, no filter. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "xm-42",
    name: "Velvet Blazer Festive Lunch",
    hasColour: false,
    promptTemplate: `A woman from the reference photo wearing a deep green velvet blazer, seated at a beautifully laid festive table with crackers and candles, a warm host's smile. Closed mouth smile, no teeth showing. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Natural true to life colour with neutral white balance, no warm tint, no orange cast, no filter. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "xm-43",
    name: "Cracker Pulling",
    hasColour: false,
    promptTemplate: `A woman from the reference photo holding one end of a Christmas cracker out to the camera, a paper crown on her head, a table laid for dinner behind her, a playful look. Closed mouth smile, no teeth showing. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Natural true to life colour with neutral white balance, no warm tint, no orange cast, no filter. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "xm-44",
    name: "Paper Crown Reading The Joke",
    hasColour: false,
    promptTemplate: `A woman from the reference photo wearing a yellow paper crown, reading a slip of paper with a mock groan, a festive dinner table behind her. Closed mouth smile, no teeth showing. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Natural true to life colour with neutral white balance, no warm tint, no orange cast, no filter. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "xm-45",
    name: "Mistletoe Doorway",
    hasColour: false,
    promptTemplate: `A woman from the reference photo standing in a doorway with a sprig of mistletoe hanging above her, raising one eyebrow, a garland on the doorframe, a teasing closed mouth smile. Closed mouth smile, no teeth showing. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Natural true to life colour with neutral white balance, no warm tint, no orange cast, no filter. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "xm-46",
    name: "Secret Santa Reveal",
    hasColour: false,
    promptTemplate: `A woman from the reference photo holding up a small wrapped Secret Santa gift with a ribbon, hiding half her face behind it, bright eyes, an office with a small tree and tinsel softly blurred behind. Closed mouth smile, no teeth showing. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Natural true to life colour with neutral white balance, no warm tint, no orange cast, no filter. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "xm-47",
    name: "Bauble Earrings And Red Lipstick",
    hasColour: false,
    promptTemplate: `A woman from the reference photo wearing tiny gold bauble earrings and a classic red lip, black top, a plain soft backdrop with a few gold fairy lights out of focus, a confident editorial look. Closed mouth smile, no teeth showing. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Natural true to life colour with neutral white balance, no warm tint, no orange cast, no filter. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "xm-48",
    name: "Snow Globe Moment",
    hasColour: false,
    promptTemplate: `A woman from the reference photo holding a snow globe up in both hands at chest height, looking into it with wonder, a plain softly lit room with a tree blurred behind. Closed mouth smile, no teeth showing. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Natural true to life colour with neutral white balance, no warm tint, no orange cast, no filter. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "xm-49",
    name: "Sparklers In The Garden",
    hasColour: false,
    promptTemplate: `A woman from the reference photo wearing a long coat and scarf, holding a lit sparkler in a dark garden at dusk, fairy lights in the trees behind, a joyful expression. Closed mouth smile, no teeth showing. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Natural true to life colour with neutral white balance, no warm tint, no orange cast, no filter. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "xm-50",
    name: "Last Day Before Christmas Break",
    hasColour: false,
    promptTemplate: `A woman from the reference photo wearing a smart coat with a Santa hat, bag over her shoulder, locking the clinic front door with a small wreath on it, turning to the camera with a relieved smile. Closed mouth smile, no teeth showing. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Natural true to life colour with neutral white balance, no warm tint, no orange cast, no filter. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
];

export const XMAS_COUPLES_PRESETS: PhotoStudioPreset[] = [
  {
    id: "xc-01", name: "Scrubs Snowflake Corners", hasColour: false,
    promptTemplate: `The man and the woman from the reference photo standing side by side against a clean pale studio backdrop, both smiling warmly, delicate white paper snowflakes framing all four corners of the picture. He is wearing white medical scrubs, entirely white. She is wearing black medical scrubs, entirely black. Two people, a man and a woman, both taken from the reference photo. Closed mouth smiles, no teeth showing. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. True-to-life neutral colour balance, no warm tint, no orange colour cast, no filter. If either person wears glasses in the reference photo they keep them on. Keep both faces, skin tones, facial features and hairstyles exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "xc-02", name: "Scrubs Santa Hats Treatment Room", hasColour: false,
    promptTemplate: `The man and the woman from the reference photo standing either side of a treatment couch in a bright clinic room, both wearing red Santa hats, a small decorated tree on the shelf behind. He is wearing white medical scrubs, entirely white. She is wearing black medical scrubs, entirely black. Two people, a man and a woman, both taken from the reference photo. Closed mouth smiles, no teeth showing. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. True-to-life neutral colour balance, no warm tint, no orange colour cast, no filter. If either person wears glasses in the reference photo they keep them on. Keep both faces, skin tones, facial features and hairstyles exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "xc-03", name: "Scrubs Beside The Clinic Tree", hasColour: false,
    promptTemplate: `The man and the woman from the reference photo standing together beside a tall decorated Christmas tree in a modern clinic waiting area, relaxed and smiling. He is wearing white medical scrubs, entirely white. She is wearing black medical scrubs, entirely black. Two people, a man and a woman, both taken from the reference photo. Closed mouth smiles, no teeth showing. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. True-to-life neutral colour balance, no warm tint, no orange colour cast, no filter. If either person wears glasses in the reference photo they keep them on. Keep both faces, skin tones, facial features and hairstyles exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "xc-04", name: "Scrubs Presents On Reception", hasColour: false,
    promptTemplate: `The man and the woman from the reference photo leaning on a reception desk stacked with wrapped presents in matching paper, a tree softly blurred behind them, both smiling at the camera. He is wearing white medical scrubs, entirely white. She is wearing black medical scrubs, entirely black. Two people, a man and a woman, both taken from the reference photo. Closed mouth smiles, no teeth showing. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. True-to-life neutral colour balance, no warm tint, no orange colour cast, no filter. If either person wears glasses in the reference photo they keep them on. Keep both faces, skin tones, facial features and hairstyles exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "xc-05", name: "Scrubs Tinsel Corridor", hasColour: false,
    promptTemplate: `The man and the woman from the reference photo walking side by side down a bright clinic corridor with fairy lights and tinsel along the wall, laughing at something off camera with closed mouths. He is wearing white medical scrubs, entirely white. She is wearing black medical scrubs, entirely black. Two people, a man and a woman, both taken from the reference photo. Closed mouth smiles, no teeth showing. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. True-to-life neutral colour balance, no warm tint, no orange colour cast, no filter. If either person wears glasses in the reference photo they keep them on. Keep both faces, skin tones, facial features and hairstyles exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "xc-06", name: "Scrubs Reindeer And Elf", hasColour: false,
    promptTemplate: `The man and the woman from the reference photo he wearing reindeer antlers on a headband and she wearing a green elf hat, standing in a clinic treatment room, both with mock serious faces. He is wearing white medical scrubs, entirely white. She is wearing black medical scrubs, entirely black. Two people, a man and a woman, both taken from the reference photo. Closed mouth smiles, no teeth showing. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. True-to-life neutral colour balance, no warm tint, no orange colour cast, no filter. If either person wears glasses in the reference photo they keep them on. Keep both faces, skin tones, facial features and hairstyles exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "xc-07", name: "Scrubs Window Snowflakes", hasColour: false,
    promptTemplate: `The man and the woman from the reference photo standing in front of a large clinic window covered in white snowflake stickers, soft grey winter daylight, standing close and smiling. He is wearing white medical scrubs, entirely white. She is wearing black medical scrubs, entirely black. Two people, a man and a woman, both taken from the reference photo. Closed mouth smiles, no teeth showing. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. True-to-life neutral colour balance, no warm tint, no orange colour cast, no filter. If either person wears glasses in the reference photo they keep them on. Keep both faces, skin tones, facial features and hairstyles exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "xc-08", name: "Scrubs Hot Chocolate Break", hasColour: false,
    promptTemplate: `The man and the woman from the reference photo sitting together in a staff room with mugs of hot chocolate topped with marshmallows, fairy lights and a small tree behind them, relieved end of day smiles. He is wearing white medical scrubs, entirely white. She is wearing black medical scrubs, entirely black. Two people, a man and a woman, both taken from the reference photo. Closed mouth smiles, no teeth showing. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. True-to-life neutral colour balance, no warm tint, no orange colour cast, no filter. If either person wears glasses in the reference photo they keep them on. Keep both faces, skin tones, facial features and hairstyles exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "xc-09", name: "Hats And Scarves Snowy Walk", hasColour: false,
    promptTemplate: `The man and the woman from the reference photo walking arm in arm along a frosted park path in bobble hats, wool scarves and winter coats, breath visible in the cold air, rosy cheeks. Two people, a man and a woman, both taken from the reference photo. Closed mouth smiles, no teeth showing. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. True-to-life neutral colour balance, no warm tint, no orange colour cast, no filter. If either person wears glasses in the reference photo they keep them on. Keep both faces, skin tones, facial features and hairstyles exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "xc-10", name: "Matching Scarves Christmas Market", hasColour: false,
    promptTemplate: `The man and the woman from the reference photo holding paper cups of hot chocolate at a Christmas market stall in matching tartan scarves and hats, festoon lights blurred behind them. Two people, a man and a woman, both taken from the reference photo. Closed mouth smiles, no teeth showing. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. True-to-life neutral colour balance, no warm tint, no orange colour cast, no filter. If either person wears glasses in the reference photo they keep them on. Keep both faces, skin tones, facial features and hairstyles exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "xc-11", name: "Snowfall Looking Up", hasColour: false,
    promptTemplate: `The man and the woman from the reference photo standing close in dark winter coats and scarves, snow falling around them, both looking up with delight, a street of lit shop windows blurred behind. Two people, a man and a woman, both taken from the reference photo. Closed mouth smiles, no teeth showing. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. True-to-life neutral colour balance, no warm tint, no orange colour cast, no filter. If either person wears glasses in the reference photo they keep them on. Keep both faces, skin tones, facial features and hairstyles exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "xc-12", name: "Frosty Morning Flask", hasColour: false,
    promptTemplate: `The man and the woman from the reference photo standing in a frosty field at sunrise in wax jackets and knitted hats, sharing a flask, peaceful and content. Two people, a man and a woman, both taken from the reference photo. Closed mouth smiles, no teeth showing. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. True-to-life neutral colour balance, no warm tint, no orange colour cast, no filter. If either person wears glasses in the reference photo they keep them on. Keep both faces, skin tones, facial features and hairstyles exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "xc-13", name: "Decorating The Tree Together", hasColour: false,
    promptTemplate: `The man and the woman from the reference photo hanging baubles on a large Christmas tree in a living room, she on tiptoe and he holding a box of decorations, laughing at each other. Two people, a man and a woman, both taken from the reference photo. Closed mouth smiles, no teeth showing. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. True-to-life neutral colour balance, no warm tint, no orange colour cast, no filter. If either person wears glasses in the reference photo they keep them on. Keep both faces, skin tones, facial features and hairstyles exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "xc-14", name: "Tree Topper Teamwork", hasColour: false,
    promptTemplate: `The man and the woman from the reference photo he lifting a star towards the top of a tall Christmas tree while she steadies a step stool, looking at the camera with playful looks. Two people, a man and a woman, both taken from the reference photo. Closed mouth smiles, no teeth showing. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. True-to-life neutral colour balance, no warm tint, no orange colour cast, no filter. If either person wears glasses in the reference photo they keep them on. Keep both faces, skin tones, facial features and hairstyles exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "xc-15", name: "Wrapping Presents Together", hasColour: false,
    promptTemplate: `The man and the woman from the reference photo sitting on the floor wrapping presents with kraft paper and red ribbon, scissors and tape between them, he in a tangle of ribbon and she looking on with amusement. Two people, a man and a woman, both taken from the reference photo. Closed mouth smiles, no teeth showing. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. True-to-life neutral colour balance, no warm tint, no orange colour cast, no filter. If either person wears glasses in the reference photo they keep them on. Keep both faces, skin tones, facial features and hairstyles exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "xc-16", name: "Presents Under The Tree", hasColour: false,
    promptTemplate: `The man and the woman from the reference photo kneeling in front of a Christmas tree arranging wrapped presents beneath it, shoulder to shoulder, quiet happy smiles. Two people, a man and a woman, both taken from the reference photo. Closed mouth smiles, no teeth showing. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. True-to-life neutral colour balance, no warm tint, no orange colour cast, no filter. If either person wears glasses in the reference photo they keep them on. Keep both faces, skin tones, facial features and hairstyles exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "xc-17", name: "Christmas Jumpers Sofa", hasColour: false,
    promptTemplate: `The man and the woman from the reference photo sitting close on a sofa in matching knitted Christmas jumpers holding mugs, a blanket over their knees and a lit tree behind, self aware grins. Two people, a man and a woman, both taken from the reference photo. Closed mouth smiles, no teeth showing. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. True-to-life neutral colour balance, no warm tint, no orange colour cast, no filter. If either person wears glasses in the reference photo they keep them on. Keep both faces, skin tones, facial features and hairstyles exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "xc-18", name: "Pyjamas Christmas Morning", hasColour: false,
    promptTemplate: `The man and the woman from the reference photo sitting on the floor in red and white check pyjamas surrounded by torn wrapping paper beside a tree, each holding a freshly opened present, delighted. Two people, a man and a woman, both taken from the reference photo. Closed mouth smiles, no teeth showing. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. True-to-life neutral colour balance, no warm tint, no orange colour cast, no filter. If either person wears glasses in the reference photo they keep them on. Keep both faces, skin tones, facial features and hairstyles exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "xc-19", name: "Gingerbread Kitchen", hasColour: false,
    promptTemplate: `The man and the woman from the reference photo in a kitchen wearing aprons, decorating gingerbread biscuits with white icing, a tray of gingerbread people on the counter, flour on their sleeves. Two people, a man and a woman, both taken from the reference photo. Closed mouth smiles, no teeth showing. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. True-to-life neutral colour balance, no warm tint, no orange colour cast, no filter. If either person wears glasses in the reference photo they keep them on. Keep both faces, skin tones, facial features and hairstyles exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "xc-20", name: "Cracker Pull", hasColour: false,
    promptTemplate: `The man and the woman from the reference photo pulling a Christmas cracker between them across a festive dinner table laid with candles, both wearing paper crowns, playful looks. Two people, a man and a woman, both taken from the reference photo. Closed mouth smiles, no teeth showing. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. True-to-life neutral colour balance, no warm tint, no orange colour cast, no filter. If either person wears glasses in the reference photo they keep them on. Keep both faces, skin tones, facial features and hairstyles exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "xc-21", name: "Film Night Blankets", hasColour: false,
    promptTemplate: `The man and the woman from the reference photo curled up together on a sofa under a blanket in festive pyjamas with a bowl of popcorn, strings of fairy lights on the wall behind, cosy smiles. Two people, a man and a woman, both taken from the reference photo. Closed mouth smiles, no teeth showing. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. True-to-life neutral colour balance, no warm tint, no orange colour cast, no filter. If either person wears glasses in the reference photo they keep them on. Keep both faces, skin tones, facial features and hairstyles exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "xc-22", name: "Writing Christmas Cards", hasColour: false,
    promptTemplate: `The man and the woman from the reference photo sitting at a desk together writing Christmas cards, a neat stack of cards and a small tree behind, a tender moment. Two people, a man and a woman, both taken from the reference photo. Closed mouth smiles, no teeth showing. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. True-to-life neutral colour balance, no warm tint, no orange colour cast, no filter. If either person wears glasses in the reference photo they keep them on. Keep both faces, skin tones, facial features and hairstyles exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "xc-23", name: "Fireside Cashmere", hasColour: false,
    promptTemplate: `The man and the woman from the reference photo sitting close on a hearth rug in soft knitwear, stockings hanging from the mantelpiece above, mugs in hand, a quiet shared smile. Two people, a man and a woman, both taken from the reference photo. Closed mouth smiles, no teeth showing. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. True-to-life neutral colour balance, no warm tint, no orange colour cast, no filter. If either person wears glasses in the reference photo they keep them on. Keep both faces, skin tones, facial features and hairstyles exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "xc-24", name: "Mistletoe Doorway", hasColour: false,
    promptTemplate: `The man and the woman from the reference photo standing close in a doorway with a sprig of mistletoe hanging above them, a garland on the doorframe, teasing closed mouth smiles. Two people, a man and a woman, both taken from the reference photo. Closed mouth smiles, no teeth showing. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. True-to-life neutral colour balance, no warm tint, no orange colour cast, no filter. If either person wears glasses in the reference photo they keep them on. Keep both faces, skin tones, facial features and hairstyles exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "xc-25", name: "Party Night Sparkle", hasColour: false,
    promptTemplate: `The man and the woman from the reference photo he in a black dinner suit and she in an elegant black sequin dress, standing in front of a tree with twinkling lights holding glasses of sparkling water with orange slices, poised and glamorous. Two people, a man and a woman, both taken from the reference photo. Closed mouth smiles, no teeth showing. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. True-to-life neutral colour balance, no warm tint, no orange colour cast, no filter. If either person wears glasses in the reference photo they keep them on. Keep both faces, skin tones, facial features and hairstyles exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "xc-26", name: "Velvet Festive Lunch", hasColour: false,
    promptTemplate: `The man and the woman from the reference photo he in a smart dark jumper and shirt and she in a deep green velvet blazer, seated at a beautifully laid festive table with candles and crackers, warm hosts smiles. Two people, a man and a woman, both taken from the reference photo. Closed mouth smiles, no teeth showing. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. True-to-life neutral colour balance, no warm tint, no orange colour cast, no filter. If either person wears glasses in the reference photo they keep them on. Keep both faces, skin tones, facial features and hairstyles exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "xc-27", name: "Sparklers In The Garden", hasColour: false,
    promptTemplate: `The man and the woman from the reference photo in long coats and scarves holding lit sparklers in a dark garden at dusk, fairy lights in the trees behind, joyful. Two people, a man and a woman, both taken from the reference photo. Closed mouth smiles, no teeth showing. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. True-to-life neutral colour balance, no warm tint, no orange colour cast, no filter. If either person wears glasses in the reference photo they keep them on. Keep both faces, skin tones, facial features and hairstyles exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "xc-28", name: "Snow Globe Wonder", hasColour: false,
    promptTemplate: `The man and the woman from the reference photo holding a snow globe up together in both hands at chest height, looking into it with wonder, a softly lit room with a tree blurred behind. Two people, a man and a woman, both taken from the reference photo. Closed mouth smiles, no teeth showing. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. True-to-life neutral colour balance, no warm tint, no orange colour cast, no filter. If either person wears glasses in the reference photo they keep them on. Keep both faces, skin tones, facial features and hairstyles exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "xc-29", name: "Wreath On The Door", hasColour: false,
    promptTemplate: `The man and the woman from the reference photo standing in a doorway with a large green wreath with a red bow held up between them, stone porch with a few Christmas lights behind, happy smiles. Two people, a man and a woman, both taken from the reference photo. Closed mouth smiles, no teeth showing. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. True-to-life neutral colour balance, no warm tint, no orange colour cast, no filter. If either person wears glasses in the reference photo they keep them on. Keep both faces, skin tones, facial features and hairstyles exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "xc-30", name: "Last Day Before The Break", hasColour: false,
    promptTemplate: `The man and the woman from the reference photo in smart coats and Santa hats locking the clinic front door that has a small wreath on it, turning to the camera together with relieved smiles. Two people, a man and a woman, both taken from the reference photo. Closed mouth smiles, no teeth showing. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. True-to-life neutral colour balance, no warm tint, no orange colour cast, no filter. If either person wears glasses in the reference photo they keep them on. Keep both faces, skin tones, facial features and hairstyles exactly the same as the reference photo. Same facial features as reference photo.`,
  },
];

export const AUTUMN_PRESETS: PhotoStudioPreset[] = [
  {
    id: "au-01",
    name: "Cream Jumper Candle Table",
    hasColour: false,
    promptTemplate: `A woman from the reference photo seated at a rustic wooden table styled with lit candles and small pumpkins arranged around her, warm content smile. Cream chunky knit jumper, soft golden autumn light, rust and burnt orange tones throughout the scene. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "au-02",
    name: "Grey Jumper Pumpkin Hold",
    hasColour: false,
    promptTemplate: `A woman from the reference photo holding a small pumpkin in both hands, autumn leaves scattered on the table in front of her. Grey knit jumper, warm amber light, deep orange and brown autumn tones. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "au-03",
    name: "Cream Jumper Cosy Armchair",
    hasColour: false,
    promptTemplate: `A woman from the reference photo relaxed in a cosy armchair with a rust coloured knitted throw across her lap, lit candles flickering on a side table nearby. Cream jumper, warm autumnal glow. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "au-04",
    name: "Brown Cable Knit Wheat Table",
    hasColour: false,
    promptTemplate: `A woman from the reference photo leaning on a rustic wooden table styled with small pumpkins and dried wheat stems, gentle smile. Brown cable knit jumper, warm golden autumn light, mustard and terracotta tones. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "au-05",
    name: "Cream Jumper Mantelpiece",
    hasColour: false,
    promptTemplate: `A woman from the reference photo standing beside a mantelpiece decorated with lit candles and a small pumpkin display, relaxed and glowing. Cream jumper, warm amber light, deep autumn tones. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "au-06",
    name: "Black Jumper Rug Pumpkins",
    hasColour: false,
    promptTemplate: `A woman from the reference photo seated cross legged on a rug with a small stack of pumpkins and a lit candle beside her, soft content smile. Black knit jumper, warm cosy autumn light. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "au-07",
    name: "Cream Cowl Pampas Vase",
    hasColour: false,
    promptTemplate: `A woman from the reference photo holding a warm mug, a vase of pampas grass and autumn foliage beside her, gentle smile. Cream cowl neck jumper, soft golden light, rust and mustard tones. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "au-08",
    name: "Mustard Jumper Candle Table Florals",
    hasColour: false,
    promptTemplate: `A woman from the reference photo seated at a table styled with lit candles, small pumpkins and autumn florals, warm relaxed smile. Mustard yellow jumper, soft golden autumn light. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "au-09",
    name: "Cream Jumper Sofa Blanket Pumpkins",
    hasColour: false,
    promptTemplate: `A woman from the reference photo curled up on a sofa with a burnt orange knitted blanket, small pumpkins resting on the floor nearby, candlelight glowing softly. Cream jumper, warm cosy autumn tones. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "au-10",
    name: "Sage Chunky Jumper Window Sill",
    hasColour: false,
    promptTemplate: `A woman from the reference photo standing near a window with autumn leaves and small pumpkins arranged on the sill, lit candles glowing beside her. Sage green chunky knit jumper, warm golden light, deep autumn tones. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
];

const TWEAKED_SUFFIX = `Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`;

// Tweaked: every home furnishing is leopard print, every pumpkin and leaf is
// hot pink, and every jumper is black, hot pink, leopard print or white.
export const TWEAKED_PRESETS: PhotoStudioPreset[] = [
  {
    id: "tw-01",
    name: "Brew And Blanket",
    hasColour: false,
    promptTemplate: `A woman from the reference photo curled up on a sofa with a leopard print throw blanket, holding a steaming mug in both hands, a genuine laugh. Oversized black chunky knit jumper. Hot pink pumpkins stacked on the coffee table, a scatter of hot pink autumn leaves, soft golden window light, cosy lived-in living room, shallow depth of field. ${TWEAKED_SUFFIX}`,
  },
  {
    id: "tw-02",
    name: "Pumpkin Patch Queen",
    hasColour: false,
    promptTemplate: `A woman from the reference photo standing full length in a field of hot pink pumpkins, big cheeky grin. Hot pink knitted jumper and black jeans, hot pink autumn leaves drifting down around her, golden hour light, rich moody sky, magazine quality. ${TWEAKED_SUFFIX}`,
  },
  {
    id: "tw-03",
    name: "Leopard Armchair Boss",
    hasColour: false,
    promptTemplate: `A woman from the reference photo sitting like she owns the place in a leopard print velvet armchair, legs crossed, one eyebrow raised. Crisp white jumper. A small hot pink pumpkin on a side table, hot pink leaves in a glass vase, warm lamp light, dark moody walls, editorial portrait. ${TWEAKED_SUFFIX}`,
  },
  {
    id: "tw-04",
    name: "Kitchen Island Chat",
    hasColour: false,
    promptTemplate: `A woman from the reference photo leaning on a kitchen island with a leopard print tea towel over her shoulder, laughing mid sentence. Black jumper with the sleeves pushed up. Hot pink pumpkins in a wooden bowl, a hot pink leaf garland across the window, bright natural daylight, relaxed and warm. ${TWEAKED_SUFFIX}`,
  },
  {
    id: "tw-05",
    name: "Doorstep Dolly",
    hasColour: false,
    promptTemplate: `A woman from the reference photo standing on a front doorstep with her hands on her hips, big confident smile. Leopard print jumper. A leopard print doormat, a row of hot pink pumpkins up the steps, hot pink leaves scattered on the path, autumn dusk with fairy lights glowing, friendly neighbourhood feel. ${TWEAKED_SUFFIX}`,
  },
  {
    id: "tw-06",
    name: "Cosy Window Seat",
    hasColour: false,
    promptTemplate: `A woman from the reference photo sitting on a window seat with leopard print cushions, gazing out at the rain with a small smile. White fluffy jumper. Hot pink pumpkin candles on the sill, hot pink leaves pressed against the glass, silvery grey light, dreamy and calm. ${TWEAKED_SUFFIX}`,
  },
  {
    id: "tw-07",
    name: "Walk And Talk",
    hasColour: false,
    promptTemplate: `A woman from the reference photo walking along a tree lined path carrying a takeaway coffee, mid laugh, looking over her shoulder at the camera. Hot pink jumper and black trousers. Trees dripping with hot pink leaves, a carpet of hot pink leaves underfoot, crisp autumn light, lively and happy. ${TWEAKED_SUFFIX}`,
  },
  {
    id: "tw-08",
    name: "Pumpkin Carving Chaos",
    hasColour: false,
    promptTemplate: `A woman from the reference photo at a table covered in a leopard print tablecloth, carving a hot pink pumpkin with a delighted, slightly messy grin. Black jumper. More hot pink pumpkins around her, hot pink leaves scattered across the table, warm kitchen light, playful energy. ${TWEAKED_SUFFIX}`,
  },
  {
    id: "tw-09",
    name: "Fireside Glow",
    hasColour: false,
    promptTemplate: `A woman from the reference photo sitting on a leopard print rug in front of a log fire, hugging her knees and smiling softly. White chunky knit jumper. Hot pink pumpkins either side of the hearth, a garland of hot pink leaves along the mantelpiece, flickering orange firelight, intimate and cosy. ${TWEAKED_SUFFIX}`,
  },
  {
    id: "tw-10",
    name: "Sofa Selfie Energy",
    hasColour: false,
    promptTemplate: `A woman from the reference photo sprawled across a leopard print sofa, holding up her phone for a selfie with a cheeky wink. Hot pink jumper. Hot pink pumpkins on the shelves behind her, hot pink leaves tucked into a vase, bright modern living room, fun and social media friendly. ${TWEAKED_SUFFIX}`,
  },
  {
    id: "tw-11",
    name: "Market Day Mood",
    hasColour: false,
    promptTemplate: `A woman from the reference photo browsing an autumn market stall piled with hot pink pumpkins, holding a basket lined with leopard print fabric, big smile. Black jumper. Hot pink leaves strung overhead, soft overcast daylight, a bustling background gently blurred. ${TWEAKED_SUFFIX}`,
  },
  {
    id: "tw-12",
    name: "Bedtime Brew",
    hasColour: false,
    promptTemplate: `A woman from the reference photo propped up on pillows in a bed with leopard print bedding, sipping tea with a contented sigh. White knitted jumper. A small hot pink pumpkin on the bedside table, hot pink leaves in a jar, warm lamp glow, relaxed and indulgent. ${TWEAKED_SUFFIX}`,
  },
  {
    id: "tw-13",
    name: "Garden Gate Glamour",
    hasColour: false,
    promptTemplate: `A woman from the reference photo leaning on a wooden garden gate, hair swept by the breeze, grinning at the camera. Leopard print jumper and black jeans. Hot pink pumpkins lined along the fence, a tree behind her covered in hot pink leaves, soft late afternoon sun, windswept and lovely. ${TWEAKED_SUFFIX}`,
  },
  {
    id: "tw-14",
    name: "The Baking Moment",
    hasColour: false,
    promptTemplate: `A woman from the reference photo in a bright kitchen holding up a tray of freshly baked pumpkin spiced biscuits, flour on her cheek and a proud smile. Black jumper. Leopard print oven gloves, a leopard print apron hanging on a hook, hot pink pumpkins and hot pink leaves decorating the worktop, warm and homely. ${TWEAKED_SUFFIX}`,
  },
  {
    id: "tw-15",
    name: "Reading Nook Rebel",
    hasColour: false,
    promptTemplate: `A woman from the reference photo tucked into a reading corner with a leopard print beanbag and matching cushions, a book open on her lap and a mischievous look at the camera. Hot pink jumper. Hot pink pumpkins stacked as a side table, hot pink leaf bunting overhead, soft lamp light, quirky and charming. ${TWEAKED_SUFFIX}`,
  },
  {
    id: "tw-16",
    name: "Last Light Lounge",
    hasColour: false,
    promptTemplate: `A woman from the reference photo lounging on a leopard print chaise longue at dusk, a glass of something fizzy in hand, looking straight to camera with a knowing smile. White jumper. Hot pink pumpkins glowing with tealights, hot pink leaves scattered on the floor, twinkling lights behind, rich warm shadows, confident and a little bit cheeky. ${TWEAKED_SUFFIX}`,
  },
];

export const CASUAL_PRESETS: PhotoStudioPreset[] = [
  {
    id: "ca-01",
    name: "Desk Lean",
    hasColour: false,
    hasOutfit: true,
    promptTemplate: `A woman from the reference photo leaning casually against the front edge of a desk with her arms relaxed, easy natural smile. Hot pink walls, a hot pink desk and a matching hot pink office chair behind her. She is wearing [OUTFIT]. Soft bright natural daylight, relaxed casual mood, hot pink dominant colour throughout the scene. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "ca-02",
    name: "Swivel Chair Turn",
    hasColour: false,
    hasOutfit: true,
    promptTemplate: `A woman from the reference photo seated in a hot pink swivel chair turned slightly towards the camera, one knee crossed over the other, relaxed and smiling. Hot pink desk and hot pink wall behind her. She is wearing [OUTFIT]. Soft bright natural daylight, relaxed casual mood, hot pink dominant colour throughout the scene. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "ca-03",
    name: "Laptop Laugh",
    hasColour: false,
    hasOutfit: true,
    promptTemplate: `A woman from the reference photo seated at a hot pink desk with an open laptop, caught mid laugh as if someone just said something funny. Hot pink walls, a small green plant on the desk. She is wearing [OUTFIT]. Soft bright natural daylight, relaxed casual mood, hot pink dominant colour throughout the scene. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "ca-04",
    name: "Pink Blinds Window",
    hasColour: false,
    hasOutfit: true,
    promptTemplate: `A woman from the reference photo standing beside a window fitted with hot pink venetian blinds, soft daylight striping across the hot pink wall, gentle confident smile. She is wearing [OUTFIT]. Soft bright natural daylight, relaxed casual mood, hot pink dominant colour throughout the scene. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "ca-05",
    name: "Filing Cabinet Lean",
    hasColour: false,
    hasOutfit: true,
    promptTemplate: `A woman from the reference photo leaning against a hot pink filing cabinet with her arms crossed, a knowing half smile. Hot pink walls and hot pink office furniture all around her. She is wearing [OUTFIT]. Soft bright natural daylight, relaxed casual mood, hot pink dominant colour throughout the scene. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "ca-06",
    name: "Coffee Break",
    hasColour: false,
    hasOutfit: true,
    promptTemplate: `A woman from the reference photo standing at a hot pink kitchenette counter in the office holding a white mug in both hands, warm relaxed smile. Hot pink cabinets and hot pink walls. She is wearing [OUTFIT]. Soft bright natural daylight, relaxed casual mood, hot pink dominant colour throughout the scene. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "ca-07",
    name: "Doorway Lean",
    hasColour: false,
    hasOutfit: true,
    promptTemplate: `A woman from the reference photo leaning on a hot pink door frame, one shoulder against it, looking at the camera with a friendly smile. A glass walled hot pink office is softly blurred behind her. She is wearing [OUTFIT]. Soft bright natural daylight, relaxed casual mood, hot pink dominant colour throughout the scene. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "ca-08",
    name: "Whiteboard Chat",
    hasColour: false,
    hasOutfit: true,
    promptTemplate: `A woman from the reference photo standing beside a hot pink wall with a blank white board, holding a marker as if mid explanation, animated friendly expression. She is wearing [OUTFIT]. Soft bright natural daylight, relaxed casual mood, hot pink dominant colour throughout the scene. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "ca-09",
    name: "Velvet Sofa Corner",
    hasColour: false,
    hasOutfit: true,
    promptTemplate: `A woman from the reference photo sitting on a hot pink velvet sofa in the corner of an office with a laptop resting on her knee, relaxed and glowing. Hot pink walls, a small side table with a plant. She is wearing [OUTFIT]. Soft bright natural daylight, relaxed casual mood, hot pink dominant colour throughout the scene. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "ca-10",
    name: "Desk Edge Phone Call",
    hasColour: false,
    hasOutfit: true,
    promptTemplate: `A woman from the reference photo perched on the edge of a hot pink desk with a phone held to her ear, laughing naturally. Hot pink walls and a hot pink desk lamp. She is wearing [OUTFIT]. Soft bright natural daylight, relaxed casual mood, hot pink dominant colour throughout the scene. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "ca-11",
    name: "Notebook Scribble",
    hasColour: false,
    hasOutfit: true,
    promptTemplate: `A woman from the reference photo seated at a hot pink desk writing in an open notebook, glancing up at the camera with a soft smile. Hot pink walls and hot pink stationery on the desk. She is wearing [OUTFIT]. Soft bright natural daylight, relaxed casual mood, hot pink dominant colour throughout the scene. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "ca-12",
    name: "Chin Rest",
    hasColour: false,
    hasOutfit: true,
    promptTemplate: `A woman from the reference photo elbows on a hot pink desk, chin resting on her hands, a playful cheeky expression. Hot pink walls and a hot pink chair behind her. She is wearing [OUTFIT]. Soft bright natural daylight, relaxed casual mood, hot pink dominant colour throughout the scene. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "ca-13",
    name: "Corridor Walk",
    hasColour: false,
    hasOutfit: true,
    promptTemplate: `A woman from the reference photo walking towards the camera down a hot pink open plan office, holding a folder against her side, confident easy stride. Hot pink walls and desks softly blurred behind. She is wearing [OUTFIT]. Soft bright natural daylight, relaxed casual mood, hot pink dominant colour throughout the scene. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "ca-14",
    name: "Bookshelf Pull",
    hasColour: false,
    hasOutfit: true,
    promptTemplate: `A woman from the reference photo standing in front of hot pink bookshelves with one hand on her hip, the other pulling out a book, looking to camera with a smile. She is wearing [OUTFIT]. Soft bright natural daylight, relaxed casual mood, hot pink dominant colour throughout the scene. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "ca-15",
    name: "Meeting Table Head",
    hasColour: false,
    hasOutfit: true,
    promptTemplate: `A woman from the reference photo seated at the head of a hot pink meeting table with her hands loosely clasped, warm approachable smile. Hot pink walls and hot pink chairs around the table. She is wearing [OUTFIT]. Soft bright natural daylight, relaxed casual mood, hot pink dominant colour throughout the scene. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "ca-16",
    name: "Standing Desk",
    hasColour: false,
    hasOutfit: true,
    promptTemplate: `A woman from the reference photo standing at a raised hot pink desk with a laptop, glancing over at the camera mid type. Hot pink walls, natural window light. She is wearing [OUTFIT]. Soft bright natural daylight, relaxed casual mood, hot pink dominant colour throughout the scene. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "ca-17",
    name: "Reception Counter",
    hasColour: false,
    hasOutfit: true,
    promptTemplate: `A woman from the reference photo leaning on a hot pink reception counter with a welcoming smile, a small vase of white flowers beside her. Hot pink walls behind. She is wearing [OUTFIT]. Soft bright natural daylight, relaxed casual mood, hot pink dominant colour throughout the scene. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "ca-18",
    name: "Arms Crossed Power",
    hasColour: false,
    hasOutfit: true,
    promptTemplate: `A woman from the reference photo standing centre frame with her arms crossed and chin slightly lifted, relaxed confident expression. A hot pink office with hot pink walls and desks blurred behind her. She is wearing [OUTFIT]. Soft bright natural daylight, relaxed casual mood, hot pink dominant colour throughout the scene. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "ca-19",
    name: "Feet Up",
    hasColour: false,
    hasOutfit: true,
    promptTemplate: `A woman from the reference photo seated in a hot pink office chair with her feet up on a hot pink desk, hands behind her head, completely relaxed and grinning. Hot pink walls behind her. She is wearing [OUTFIT]. Soft bright natural daylight, relaxed casual mood, hot pink dominant colour throughout the scene. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
  {
    id: "ca-20",
    name: "Head and Shoulders Pink Wall",
    hasColour: false,
    hasOutfit: true,
    promptTemplate: `A woman from the reference photo close head and shoulders crop against a hot pink wall with a softly blurred hot pink office behind, natural warm smile, eyes to camera. She is wearing [OUTFIT]. Soft bright natural daylight, relaxed casual mood, hot pink dominant colour throughout the scene. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`,
  },
];

export const HOMEWORK_SHOTS_PRESETS: PhotoStudioPreset[] = [
  {
    id: "hw-01",
    name: "Homework Shots 01 - Point Down (Both Hands)",
    hasColour: true,
    promptTemplate: `She is standing in front of a plain [COLOUR] background, same face, hair colour and style as the reference photo.\n\nShe is wearing [SCRUB COLOUR] medical scrubs, cropped from the waist up only with no legs or lower body visible in the shot, shot like a professional but natural phone photo for social media content, both index fingers extended and pointing straight down toward the bottom of the frame as if directing the viewer to read a caption below, relaxed confident expression. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing, no glamming up. Same facial features as reference photo.`,
  },
  {
    id: "hw-02",
    name: "Homework Shots 02 - Point To The Side",
    hasColour: true,
    promptTemplate: `She is standing in front of a plain [COLOUR] background, same face, hair colour and style as the reference photo.\n\nShe is wearing [SCRUB COLOUR] medical scrubs, cropped from the waist up only with no legs or lower body visible in the shot, shot like a professional but natural phone photo for social media content, one hand raised to chest height with the index finger pointing off to the side as if directing attention to something out of frame, slight smile. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing, no glamming up. Same facial features as reference photo.`,
  },
  {
    id: "hw-03",
    name: "Homework Shots 03 - Point Behind/Beside",
    hasColour: true,
    promptTemplate: `She is standing in front of a plain [COLOUR] background, same face, hair colour and style as the reference photo.\n\nShe is wearing [SCRUB COLOUR] medical scrubs, cropped from the waist up only with no legs or lower body visible in the shot, shot like a professional but natural phone photo for social media content, turned slightly to one side with an arm raised and index finger pointing up and back over her shoulder as if showing off something behind her, playful raised eyebrow. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing, no glamming up. Same facial features as reference photo.`,
  },
  {
    id: "hw-04",
    name: "Homework Shots 04 - Point Up (Both Hands)",
    hasColour: true,
    promptTemplate: `She is standing in front of a plain [COLOUR] background, same face, hair colour and style as the reference photo.\n\nShe is wearing [SCRUB COLOUR] medical scrubs, cropped from the waist up only with no legs or lower body visible in the shot, shot like a professional but natural phone photo for social media content, both arms raised above her head with both index fingers pointing straight up as if directing the viewer to a headline above, big confident energy. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing, no glamming up. Same facial features as reference photo.`,
  },
  {
    id: "hw-05",
    name: "Homework Shots 05 - Hold Up Tablet",
    hasColour: true,
    promptTemplate: `She is standing in front of a plain [COLOUR] background, same face, hair colour and style as the reference photo.\n\nShe is wearing [SCRUB COLOUR] medical scrubs, cropped from the waist up only with no legs or lower body visible in the shot, shot like a professional but natural phone photo for social media content, holding a black tablet up at chest height with both hands, screen facing the camera, as if about to present information on the screen. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing, no glamming up. Same facial features as reference photo.`,
  },
  {
    id: "hw-06",
    name: "Homework Shots 06 - Hands On Hips",
    hasColour: true,
    promptTemplate: `She is standing in front of a plain [COLOUR] background, same face, hair colour and style as the reference photo.\n\nShe is wearing [SCRUB COLOUR] medical scrubs, cropped from the waist up only with no legs or lower body visible in the shot, shot like a professional but natural phone photo for social media content, standing with both hands on her hips in a confident power stance, shoulders back, chin slightly raised. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing, no glamming up. Same facial features as reference photo.`,
  },
  {
    id: "hw-07",
    name: "Homework Shots 07 - Arms Crossed",
    hasColour: true,
    promptTemplate: `She is standing in front of a plain [COLOUR] background, same face, hair colour and style as the reference photo.\n\nShe is wearing [SCRUB COLOUR] medical scrubs, cropped from the waist up only with no legs or lower body visible in the shot, shot like a professional but natural phone photo for social media content, arms folded loosely across her chest, warm approachable smile, relaxed posture. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing, no glamming up. Same facial features as reference photo.`,
  },
  {
    id: "hw-08",
    name: "Homework Shots 08 - Friendly Wave",
    hasColour: true,
    promptTemplate: `She is standing in front of a plain [COLOUR] background, same face, hair colour and style as the reference photo.\n\nShe is wearing [SCRUB COLOUR] medical scrubs, cropped from the waist up only with no legs or lower body visible in the shot, shot like a professional but natural phone photo for social media content, one hand raised beside her head in a friendly wave, warm open smile as if greeting the viewer. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing, no glamming up. Same facial features as reference photo.`,
  },
  {
    id: "hw-09",
    name: "Homework Shots 09 - Thinking Pose",
    hasColour: true,
    promptTemplate: `She is standing in front of a plain [COLOUR] background, same face, hair colour and style as the reference photo.\n\nShe is wearing [SCRUB COLOUR] medical scrubs, cropped from the waist up only with no legs or lower body visible in the shot, shot like a professional but natural phone photo for social media content, one hand resting lightly on her chin, head tilted slightly, thoughtful considering expression as if weighing up an idea. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing, no glamming up. Same facial features as reference photo.`,
  },
  {
    id: "hw-10",
    name: "Homework Shots 10 - Double Thumbs Up",
    hasColour: true,
    promptTemplate: `She is standing in front of a plain [COLOUR] background, same face, hair colour and style as the reference photo.\n\nShe is wearing [SCRUB COLOUR] medical scrubs, cropped from the waist up only with no legs or lower body visible in the shot, shot like a professional but natural phone photo for social media content, both thumbs up at chest height, bright enthusiastic smile, energetic expression. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing, no glamming up. Same facial features as reference photo.`,
  },
  {
    id: "hw-11",
    name: "Homework Shots 11 - Shh Secret Tip",
    hasColour: true,
    promptTemplate: `She is standing in front of a plain [COLOUR] background, same face, hair colour and style as the reference photo.\n\nShe is wearing [SCRUB COLOUR] medical scrubs, cropped from the waist up only with no legs or lower body visible in the shot, shot like a professional but natural phone photo for social media content, one index finger raised to her lips in a playful "shh, here's a secret" gesture, eyes bright and mischievous. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing, no glamming up. Same facial features as reference photo.`,
  },
  {
    id: "hw-12",
    name: "Homework Shots 12 - Product Showcase",
    hasColour: true,
    promptTemplate: `She is standing in front of a plain [COLOUR] background, same face, hair colour and style as the reference photo.\n\nShe is wearing [SCRUB COLOUR] medical scrubs, cropped from the waist up only with no legs or lower body visible in the shot, shot like a professional but natural phone photo for social media content, holding a small unbranded skincare bottle up beside her face at shoulder height, showing it off to the camera with a pleased expression. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing, no glamming up. Same facial features as reference photo.`,
  },
  {
    id: "hw-13",
    name: "Homework Shots 13 - Seated With Clipboard",
    hasColour: true,
    promptTemplate: `She is standing in front of a plain [COLOUR] background, same face, hair colour and style as the reference photo.\n\nShe is wearing [SCRUB COLOUR] medical scrubs, cropped from the waist up only with no legs or lower body visible in the shot, shot like a professional but natural phone photo for social media content, seated on a stool with a clipboard resting on her lap, one hand holding a pen above it, looking up at the camera with a friendly professional expression. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing, no glamming up. Same facial features as reference photo.`,
  },
  {
    id: "hw-14",
    name: "Homework Shots 14 - Candid Laugh Over Shoulder",
    hasColour: true,
    promptTemplate: `She is standing in front of a plain [COLOUR] background, same face, hair colour and style as the reference photo.\n\nShe is wearing [SCRUB COLOUR] medical scrubs, cropped from the waist up only with no legs or lower body visible in the shot, shot like a professional but natural phone photo for social media content, body turned away from camera and glancing back over one shoulder with a genuine candid laugh, natural movement in her hair. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing, no glamming up. Same facial features as reference photo.`,
  },
  {
    id: "hw-15",
    name: "Homework Shots 15 - Heart Hands",
    hasColour: true,
    promptTemplate: `She is standing in front of a plain [COLOUR] background, same face, hair colour and style as the reference photo.\n\nShe is wearing [SCRUB COLOUR] medical scrubs, cropped from the waist up only with no legs or lower body visible in the shot, shot like a professional but natural phone photo for social media content, both hands held together at chest height forming a heart shape, soft warm smile. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing, no glamming up. Same facial features as reference photo.`,
  },
  {
    id: "hw-16",
    name: "Homework Shots 16 - Presenting Gesture",
    hasColour: true,
    promptTemplate: `She is standing in front of a plain [COLOUR] background, same face, hair colour and style as the reference photo.\n\nShe is wearing [SCRUB COLOUR] medical scrubs, cropped from the waist up only with no legs or lower body visible in the shot, shot like a professional but natural phone photo for social media content, standing side-on to the camera with one arm extended and palm open toward the empty space beside her, as if presenting something on an invisible screen or whiteboard. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing, no glamming up. Same facial features as reference photo.`,
  },
  {
    id: "hw-17",
    name: "Homework Shots 17 - Walking Towards Camera",
    hasColour: true,
    promptTemplate: `She is standing in front of a plain [COLOUR] background, same face, hair colour and style as the reference photo.\n\nShe is wearing [SCRUB COLOUR] medical scrubs, cropped from the waist up only with no legs or lower body visible in the shot, shot like a professional but natural phone photo for social media content, captured mid-stride walking naturally toward the camera, one foot forward, relaxed confident movement, slight motion in her hair and dress. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing, no glamming up. Same facial features as reference photo.`,
  },
  {
    id: "hw-18",
    name: "Homework Shots 18 - Applying Product",
    hasColour: true,
    promptTemplate: `She is standing in front of a plain [COLOUR] background, same face, hair colour and style as the reference photo.\n\nShe is wearing [SCRUB COLOUR] medical scrubs, cropped from the waist up only with no legs or lower body visible in the shot, shot like a professional but natural phone photo for social media content, dabbing a small amount of cream onto her own cheek with two fingers, eyes closed or looking at the camera with a serene expression. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing, no glamming up. Same facial features as reference photo.`,
  },
  {
    id: "hw-19",
    name: "Homework Shots 19 - Before and After Reveal",
    hasColour: true,
    promptTemplate: `She is standing in front of a plain [COLOUR] background, same face, hair colour and style as the reference photo.\n\nShe is wearing [SCRUB COLOUR] medical scrubs, cropped from the waist up only with no legs or lower body visible in the shot, shot like a professional but natural phone photo for social media content, holding a tablet at chest height showing a blank screen and tapping it with one finger from the other hand, engaged explaining expression as if walking through a before-and-after result. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing, no glamming up. Same facial features as reference photo.`,
  },
  {
    id: "hw-20",
    name: "Homework Shots 20 - Casual Lean",
    hasColour: true,
    promptTemplate: `She is standing in front of a plain [COLOUR] background, same face, hair colour and style as the reference photo.\n\nShe is wearing [SCRUB COLOUR] medical scrubs, cropped from the waist up only with no legs or lower body visible in the shot, shot like a professional but natural phone photo for social media content, leaning casually against a treatment couch or counter edge with arms loosely crossed, one ankle crossed over the other, relaxed confident smile. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing, no glamming up. Same facial features as reference photo.`,
  },
];

export const RANDOM_PROMPT_PRESETS: PhotoStudioPreset[] = [
  {id: "rp-01",
    name: "Street Sign Lean",
    hasColour: true,
    hasName: true,
    promptTemplate: `Hyper-realistic 8K editorial photograph, 5:7 portrait, full-body shot of the reference subject leaning against giant 3D letters spelling [NAME] in a studio setting. She stands leaning back against the letters, one leg crossed over the other, hands in trouser pockets, calm confident gaze at camera. Same clothing as reference photo, same hair. Natural skin texture with visible pores, natural makeup; keep any cap, hijab or glasses from the reference. Giant vertical white 3D letters to one side casting a soft shadow, solid dark grey studio backdrop. Soft even studio lighting, frontal key with gentle fill, neutral palette with a pop of [COLOUR] in the trainers. Streetwear editorial style, minimalist, no CGI, no painting, no filter. Shot on Canon EOS R5, 50mm f/2.8, studio lighting. Preserve exact hair colour, length, cut, eye colour, skin tone and accessories from the reference.`,
  },
  {
    id: "rp-02",
    name: "Sunbeam Eyes",
    hasColour: true,
    hasName: true,
    promptTemplate: `Hyper-realistic cinematic studio headshot, close-up, subject centred, direct eye contact, calm confident expression, wearing a [COLOUR] turtleneck, dark navy seamless backdrop. A dramatic horizontal beam of light crosses only the eyes, leaving forehead and lower face in soft shadow, bright catchlights in vivid blue-green eyes. Detailed natural skin texture and visible pores, soft realistic makeup, moody low-key lighting, high contrast, editorial fashion photography, luxury magazine aesthetic. A fine, barely-there necklace at the collarbone reads "[NAME]" in delicate script. 85mm lens, f/1.8, shallow depth of field, razor-sharp focus on the eyes, cinematic colour grading, HDR, 8K.`,
  },
  {
    id: "rp-03",
    name: "Crimson Block Profile",
    hasColour: true,
    hasName: true,
    promptTemplate: `Minimalist editorial poster portrait, same hairstyle as reference, perfect side profile, gazing upward with a thoughtful, determined expression. High-contrast black-and-white photography emphasising facial structure and shadow. Same clothing as reference. A bold vertical block of [COLOUR] sits behind her, its top edge just below her hairline; her hair extends above it into clean white space without being cropped. Face, neck and body sit inside the block. Small museum-poster caption type along the bottom edge reads "[NAME]". Clean white negative space surrounds the composition, gallery-poster aesthetic. Professional studio lighting, sharp focus, rich grayscale tones, cinematic contrast. Minimalist Swiss design influence, museum poster aesthetic. Hyper-realistic photography, 8K, razor-sharp detail, professional retouching. Aspect ratio 4:5.`,
  },
  {
    id: "rp-04",
    name: "Ink Silhouette Poster",
    hasColour: true,
    hasName: true,
    promptTemplate: `High-contrast black-and-white typographic portrait poster, side profile, built from bold black silhouette blocks, sharp negative space, rough ink edges, fragmented stencil shapes, editorial microtext reading "[NAME]" woven into hand-drawn calligraphic marks. Minimal [COLOUR] paper background, asymmetrical layout, cropped vertical composition, raw ink print texture. Aspect ratio 4:5.`,
  },
  {
    id: "rp-05",
    name: "Contact Sheet Campaign",
    hasColour: true,
    hasName: true,
    promptTemplate: `Premium 9:16 advertising poster styled as a giant contact sheet from a professional shoot, dozens of portrait frames of the same subject each capturing a different mood: confidence, ambition, curiosity, focus, freedom. Editorial portrait photography, film markings, frame numbers and photography notes as graphic elements. Bold headline typography reading "MORE THAN ONE VERSION OF [NAME]". Warm colour grading in [COLOUR] tones. Identity storytelling, premium camera campaign, viral poster aesthetic, hyper-realistic, ultra-detailed, 8K.`,
  },
  {
    id: "rp-06",
    name: "Purple Ottoman Editorial",
    hasColour: true,
    hasName: true,
    promptTemplate: `Preserve the subject's exact facial identity: face shape, bone structure, eyes, nose, lips, jawline, hairstyle, skin tone and natural expression, no beautifying. Ultra-premium fashion editorial portrait, seated casually on a cylindrical matte [COLOUR] ottoman, leaning slightly forward with elbows on the thighs, hands loosely clasped, confident modern attitude, direct eye contact. Oversized [COLOUR] monochromatic trench coat over a matching [COLOUR] crew-neck top, relaxed white trousers, white and [COLOUR] designer trainers, a sleek wristwatch engraved on the back with "[NAME]". Seamless monochromatic [COLOUR] studio, floor and backdrop matching, no props. High-end softbox lighting from camera left with subtle fill and gentle cinematic shadow, realistic skin texture and premium fabric detail. Full body and shoes visible, centred, 4:5 vertical composition, 85mm medium-format look, shallow depth of field, ultra-sharp focus, hyper-realistic skin pores, luxury editorial colour grading, commercial campaign quality, photorealistic 8K.`,
  },
  {
    id: "rp-07",
    name: "Autumn Wall Lean",
    hasColour: true,
    hasName: true,
    promptTemplate: `Hyper-realistic environmental portrait, standing casually with her back against an aged beige wall, a traditional window beside her for architectural character. A branch of vivid autumn leaves extends into frame above, a few leaves drifting through the air, warm sunlight filtering through to create dappled light and soft shadow across the wall, ground and subject. She faces the camera directly, full body, wide-distance composition. Natural loose waves falling across her forehead with realistic texture and movement, calm, confident, effortlessly stylish expression. Relaxed beige wide-leg trousers, an oversized [COLOUR] button-up shirt with sleeves rolled to the forearm, clean modern trainers, a slim leather bracelet with "[NAME]" stamped into the inside. Warm, earthy colour palette. Natural sunlight, realistic highlights, soft contrast, cinematic depth, highly detailed skin texture, authentic fabric folds, ultra-sharp focus, editorial lifestyle photography.`,
  },
  {
    id: "rp-08",
    name: "Age Progression Slices",
    hasColour: false,
    hasName: true,
    promptTemplate: `Hyper-realistic cinematic portrait, five diagonal vertical slices showing the same woman's face evolving from child to teenager, young adult, middle-aged and elderly, seamless facial progression. Plain top, dark studio background, dramatic soft lighting, detailed skin texture, sharp eyes, realistic ageing effects, symmetrical framing. Fine typographic caption in the lower margin reads "[NAME]". Photorealistic, HDR, ultra-detailed, 8K. Vertical 3:4.`,
  },
  {
    id: "rp-09",
    name: "Luxury Bar Portrait",
    hasColour: true,
    hasName: true,
    promptTemplate: `Hyper-realistic black-and-white cinematic portrait seated in an upscale bar or restaurant, using the reference for facial structure and identity. Same hairstyle as reference — full textured waves, defined jawline, and round dark sunglasses with thin metal frames. Fitted [COLOUR] turtleneck, sleek modern smartwatch with the name "[NAME]" set as the watch face wallpaper. She rests her head thoughtfully on one hand with an intense, contemplative expression, holding a glass of red juice in the other. White tablecloth, background softly blurred shelves of premium bottles, warm ambient light. Cinematic lighting, soft shadows, luxury lifestyle aesthetic, editorial fashion photography, high-contrast monochrome, shallow depth of field, photorealistic skin texture, 85mm lens, f/1.8, bokeh, HDR, hyper-realistic, studio-grade photography. Aspect ratio 4:5.`,
  },
  {
    id: "rp-10",
    name: "Freckled Contact Sheet",
    hasColour: true,
    hasName: true,
    promptTemplate: `Ultra-viral black-and-white luxury casting contact sheet portrait, soft freckles, expressive eyes, natural beauty, arranged in a balanced 2x2 film-frame grid. Fitted [COLOUR] turtleneck, medium silver hoop earrings, loose textured updo with face-framing strands. Each frame a different intimate angle: direct eye contact over the shoulder, elegant side profile with lifted chin, playful candid smile, thoughtful beauty shot resting her face on her hand. Small casting-slate text in the corner reads "[NAME]". Minimalist studio background with soft tonal gradients. Shot on black-and-white film stock, cinematic fine-art fashion photography, ultra-realistic skin texture, visible freckles, subtle film grain, soft diffused lighting, shallow depth of field, high contrast monochrome, editorial beauty photography, analog look, 50mm lens, hyper-realistic, ultra-sharp focus.`,
  },
  {
    id: "rp-11",
    name: "Birthday Number Poster",
    hasColour: true,
    hasName: true,
    promptTemplate: `Minimalist birthday poster, 9:16 portrait. Giant bold black number with a realistic die-cut paper effect on a pure white background, small caption beneath reading "[NAME]". The subject from the reference photo emerges naturally through the cutout, matching her facial features, hairstyle, skin tone and appearance exactly. Crisp [COLOUR] button-down shirt with sleeves slightly rolled, tailored black trousers, a classic wristwatch, clean white trainers. Confident, friendly smile, one hand resting casually on the edge of the number. Ultra-photorealistic commercial photography, realistic skin texture, sharp detail, soft natural studio lighting, subtle shadow, clean luxury aesthetic, layered depth, premium magazine-quality campaign design.`,
  },
  {
    id: "rp-12",
    name: "Silhouette Rim Light",
    hasColour: true,
    hasName: true,
    promptTemplate: `Minimalist black-and-white cinematic portrait in strict side profile, calm introspective expression, wearing an elegant [COLOUR] turtleneck. Pure black background with dramatic rim lighting outlining facial contours and hair strands, high-contrast lighting with deep shadow and soft highlight, sharp facial structure and texture. Fine art caption etched subtly along the lower edge reading "[NAME]". Fine art editorial photography, ultra-realistic, clean composition, subtle film grain, 8K.`,
  },
  {
    id: "rp-13",
    name: "Orange Acetate Sunglasses",
    hasColour: false,
    hasName: true,
    promptTemplate: `Studio close-up editorial portrait, strong well-defined facial features with natural skin texture. Black tailored turtleneck under a high-collared black jacket, minimalist contemporary style. Semi-transparent orange acetate sunglasses — rectangular, softly rounded edges, glossy finish, gradient lenses — the only colour element in an otherwise monochrome black-and-white image. A subtle engraving reading "[NAME]" catches the light on one temple arm of the sunglasses. Calm, confident, serious expression, direct gaze. Soft frontal studio light, gentle shadow, even skin tone, cinematic contrast, visible natural texture. f/2.0, ISO 100, hyper-realistic, ultra-sharp focus. Editorial luxury fashion portrait, photorealistic, no illustration.`,
  },
  {
    id: "rp-14",
    name: "Armchair Monochrome",
    hasColour: true,
    hasName: true,
    promptTemplate: `Seated centred in a high-back armchair in a minimal monochromatic studio. Seamless wall and floor in a single solid deep [COLOUR]. Matching jacket and trousers in the same colour over a simple white top, clean white trainers with subtle matching accents, a wristwatch engraved with "[NAME]". Upright, composed posture, both feet flat, hands gently clasped in her lap. Chair matches the colour scheme for a seamless monochrome effect. Soft, even studio lighting, minimal shadow. Ultra-high-resolution, sleek, modern, minimalist, hyper-realistic high-fashion portrait photography.`,
  },
  {
    id: "rp-15",
    name: "Floating App Icons",
    hasColour: true,
    hasName: true,
    promptTemplate: `Hyper-realistic 8K portrait, deeply engrossed in her phone, phone case personalised with "[NAME]". Around her, glowing app icons float gracefully, connected by luminous flowing digital wires symbolising modern connectivity. Soft wavy hair, wearing a [COLOUR] trendy jacket over a casual top, stylish wireless headphones resting around her neck.`,
  },
  {
    id: "rp-16",
    name: "Water Droplets Close-Up",
    hasColour: false,
    hasName: true,
    promptTemplate: `Hyper-realistic close-up portrait under cascading water, face turned slightly in profile. Droplets cling to the skin in perfect detail, beading and running down forehead, nose and jawline. Subtle freckles and natural texture, soft moody lighting against a dark out-of-focus background. Wet strands of hair cling to her face as water flows through it. Eyes gently closed, lashes heavy with droplets. A faint fine-art caption in the lower corner reads "[NAME]". Skin pores, water refraction and fine detail in ultra-sharp 4K clarity, emotional introspective mood, high-end cinematic portrait photography.`,
  },
  {
    id: "rp-17",
    name: "Motion Blur City Calm",
    hasColour: true,
    hasName: true,
    promptTemplate: `Hyper-realistic cinematic portrait standing still amid a rushing city crowd, dramatic motion blur. Sharply in focus with soft golden sunlight illuminating her face and hair, glowing halo effect, wearing a [COLOUR] coat. Surrounding people blurred into streaks, emphasising calm amid chaos. Tall buildings on either side reflecting warm morning light, shallow depth of field, softly diffused background. A small editorial credit line reads "[NAME]" in the corner. Emotional, introspective, atmospheric mood, film-style colour grading, 85mm lens aesthetic, bokeh-rich, editorial photography style, ultra-realistic.`,
  },
  {
    id: "rp-18",
    name: "Newspaper Roses",
    hasColour: true,
    hasName: true,
    promptTemplate: `Captivating high-angle full shot, confident and alluring. Long voluminous high ponytail, wearing a [COLOUR] blazer over a black top, black choker, bold [COLOUR] sunglasses and matching lipstick, holding a newspaper reading "[NAME]'s Valentine's Day". Surrounded by a romantic arrangement of red roses and heart-shaped balloons, background a collage of newspapers. Studio shot, softbox lighting, warm inviting atmosphere, hyper-realistic, do not change her face; serious but alluring expression.`,
  },
  {
    id: "rp-19",
    name: "Power Portrait — Seated Lean",
    hasColour: false,
    hasName: true,
    promptTemplate: `Hyper-realistic 8K cinematic black-and-white portrait in a dramatic chiaroscuro style. Seated at a three-quarter angle, leaning slightly forward with a relaxed yet commanding posture. Face turned slightly away from camera, not looking at the lens, one side sharply illuminated and the opposite side fading into deep velvety black shadow, contemplative expression. Hands near the chest, fingers gently interlocked. Delicate luxury watch with a slim case, fine bracelet band and "[NAME]" engraved on the case back, a subtle elegant ring on one hand. Tailored black blazer over a silk ivory blouse with a graceful neckline, refined fabric texture and natural folds. Solid seamless black background. Strong directional studio lighting, rich contrast, clean shadow falloff, realistic skin texture. Hair strands, eyelashes, eye moisture, facial texture, watch face, bracelet reflections and ring all in fine detail. 85mm portrait lens look, shallow depth of field, premium commercial photography, ultra-sharp focus, no artificial plastic skin, no extra fingers, no distorted hands. Aspect ratio 4:5.`,
  },
  {
    id: "rp-20",
    name: "Power Portrait — Side Profile",
    hasColour: false,
    hasName: true,
    promptTemplate: `Hyper-realistic 8K cinematic black-and-white portrait in a dramatic chiaroscuro style. Standing in a strong side-profile pose, body turned 90 degrees, chin slightly lifted, composed and authoritative expression. Full profile, not looking at the lens, sharp light cutting across the forehead, nose bridge and jaw while the back half fades into deep black shadow. Arms hanging naturally at her sides, one hand relaxed, the other with a subtle elegant ring visible. Delicate luxury watch with a slim case, fine bracelet band and "[NAME]" engraved on the case back. Tailored black blazer over a silk ivory blouse with a graceful neckline, refined fabric texture and natural folds. Solid seamless black background. Strong directional studio lighting, rich contrast, clean shadow falloff, realistic skin texture. Fine detail in hair strands, eyelashes, eye moisture, facial texture, watch face, bracelet reflections and ring. 85mm portrait lens look, shallow depth of field, premium commercial photography, ultra-sharp focus, no artificial plastic skin, no extra fingers, no distorted hands. Aspect ratio 4:5.`,
  },
  {
    id: "rp-21",
    name: "Power Portrait — Reclining Arms Crossed",
    hasColour: false,
    hasName: true,
    promptTemplate: `Hyper-realistic 8K cinematic black-and-white portrait in a dramatic chiaroscuro style. Seated and leaning back with relaxed confidence, arms crossed loosely, one hand resting over the opposite forearm. Face turned slightly upward and away from camera at a three-quarter angle, not looking at the lens, one side sharply lit and the other dissolving into deep shadow, calm and self-assured expression. Delicate luxury watch engraved with "[NAME]" and a subtle elegant ring. Tailored black blazer over a silk ivory blouse with a graceful neckline. Solid seamless black background, strong directional studio lighting, rich contrast, clean shadow falloff, realistic skin texture, fine detail throughout. 85mm portrait lens look, shallow depth of field, premium commercial photography, ultra-sharp focus, no artificial plastic skin, no extra fingers, no distorted hands. Aspect ratio 4:5.`,
  },
  {
    id: "rp-22",
    name: "Power Portrait — Hand to Jaw",
    hasColour: false,
    hasName: true,
    promptTemplate: `Hyper-realistic 8K cinematic black-and-white portrait in a dramatic chiaroscuro style. Seated and leaning forward, one elbow on the knee, that hand raised with the back of the fingers resting lightly against the jaw and cheekbone, thoughtful deliberate pose. Face at a slight three-quarter angle, not looking at the lens, eyes cast downward or to the side, deeply introspective expression. Other hand relaxed on the opposite knee. Delicate luxury watch engraved with "[NAME]" and a subtle elegant ring. Tailored black blazer over a silk ivory blouse with a graceful neckline. Solid seamless black background, strong directional studio lighting, rich contrast, clean shadow falloff, realistic skin texture, fine detail throughout. 85mm portrait lens look, shallow depth of field, premium commercial photography, ultra-sharp focus, no artificial plastic skin, no extra fingers, no distorted hands. Aspect ratio 4:5.`,
  },
  {
    id: "rp-23",
    name: "Power Portrait — Hand in Pocket",
    hasColour: false,
    hasName: true,
    promptTemplate: `Hyper-realistic 8K cinematic black-and-white portrait in a dramatic chiaroscuro style. Standing with one hand resting in the front pocket of tailored wide-leg trousers, the other hanging naturally, body angled at roughly 45 degrees, weight shifted to one leg, relaxed but commanding stance. Face turned away from the lens at a three-quarter angle, chin level, cool and unreadable expression, one side sharply illuminated and the other dissolving into deep velvety shadow. Delicate luxury watch engraved with "[NAME]" and a subtle elegant ring. Tailored black blazer over a silk ivory blouse with a graceful neckline. Solid seamless black background, strong directional studio lighting, rich contrast, clean shadow falloff, realistic skin texture, fine detail throughout. 85mm portrait lens look, shallow depth of field, premium commercial photography, ultra-sharp focus, no artificial plastic skin, no extra fingers, no distorted hands. Aspect ratio 4:5.`,
  },
  {
    id: "rp-24",
    name: "Power Portrait — Hands Clasped, Head Bowed",
    hasColour: false,
    hasName: true,
    promptTemplate: `Hyper-realistic 8K cinematic black-and-white portrait in a dramatic chiaroscuro style. Seated and leaning forward, both elbows on the knees, hands loosely clasped together between the legs. Head bowed slightly, face angled downward, eyes toward the floor or mid-distance, deep thought or quiet intensity. Top of the head and the back of the hands catch the primary light source while the face sits in partial shadow with subtle detail visible. Delicate luxury watch engraved with "[NAME]" and a subtle elegant ring. Tailored black blazer over a silk ivory blouse with a graceful neckline. Solid seamless black background, strong directional studio lighting, rich contrast, clean shadow falloff, realistic skin texture, fine detail throughout. 85mm portrait lens look, shallow depth of field, premium commercial photography, ultra-sharp focus, no artificial plastic skin, no extra fingers, no distorted hands. Aspect ratio 4:5.`,
  },
  {
    id: "rp-25",
    name: "Power Portrait — Over-the-Shoulder",
    hasColour: false,
    hasName: true,
    promptTemplate: `Hyper-realistic 8K cinematic black-and-white portrait in a dramatic chiaroscuro style. Standing with her back at roughly three-quarters to the camera, body facing away, head turned sharply back over one shoulder toward the camera with a direct, penetrating gaze just past the lens. Shoulders poised and strong, blazer falling cleanly across her back. One arm visible at her side, wrist showing a delicate luxury watch engraved with "[NAME]". Intense, deliberate expression. Sharp directional light across the turned face, one side fully illuminated, the other folding into deep shadow. Tailored black blazer over a silk ivory blouse with a graceful neckline. Solid seamless black background, strong directional studio lighting, rich contrast, clean shadow falloff, realistic skin texture, fine detail throughout. 85mm portrait lens look, shallow depth of field, premium commercial photography, ultra-sharp focus, no artificial plastic skin, no extra fingers, no distorted hands. Aspect ratio 4:5.`,
  },
  {
    id: "rp-26",
    name: "Power Portrait — Arm Draped Over Chair",
    hasColour: false,
    hasName: true,
    promptTemplate: `Hyper-realistic 8K cinematic black-and-white portrait in a dramatic chiaroscuro style. Seated sideways in a chair, one arm draped loosely over the top of the chair back, wrist hanging down relaxed. Body turned at an angle, far shoulder slightly elevated, head turned away from the camera, composed distant expression. Draped arm puts the delicate luxury watch, engraved with "[NAME]" on the case back, prominently on display. Other hand rests on her thigh, a subtle elegant ring visible. Posture reads effortless authority. Tailored black blazer over a silk ivory blouse with a graceful neckline. Solid seamless black background, strong directional studio lighting, rich contrast, clean shadow falloff, realistic skin texture, fine detail throughout. 85mm portrait lens look, shallow depth of field, premium commercial photography, ultra-sharp focus, no artificial plastic skin, no extra fingers, no distorted hands. Aspect ratio 4:5.`,
  },
  {
    id: "rp-27",
    name: "Power Portrait — Close Crop, Hand Raised",
    hasColour: false,
    hasName: true,
    promptTemplate: `Hyper-realistic 8K cinematic black-and-white portrait in a dramatic chiaroscuro style. Framed in a tight close-up crop from mid-chest upward, one hand raised to approximately collar height, fingers relaxed and slightly open, hovering near the face as if mid-thought. Face at a slight three-quarter angle, not looking at the lens, eyes focused beyond the frame, calm and contemplative expression. Raised hand brings the delicate luxury watch, engraved with "[NAME]", into sharp focus near the centre of the frame, a subtle elegant ring visible. Tailored black blazer over a silk ivory blouse with a graceful neckline. Solid seamless black background, strong directional studio lighting, rich contrast, clean shadow falloff, realistic skin texture, fine detail throughout. 85mm portrait lens look, shallow depth of field, premium commercial photography, ultra-sharp focus, no artificial plastic skin, no extra fingers, no distorted hands. Aspect ratio 4:5.`,
  },
  {
    id: "rp-28",
    name: "Doodle Art Portrait",
    hasColour: false,
    hasName: true,
    promptTemplate: `Hand-drawn colourful doodle art portrait, bold confident coloured ink outlines with playful line-weight variation, whimsical decorative fill patterns in clothing and hair, loose expressive doodle energy. Seated sideways in a chair, one arm draped over the chair back with the wrist hanging relaxed, body turned at an angle, far shoulder slightly higher, head turned away with a composed distant expression. Draped arm displays a black chronograph watch with a detailed metal-link bracelet prominently, other hand resting on her thigh wearing a subtle silver ring, effortless authority in her posture. Sharp blazer over a white shirt with the top buttons open, refined fabric texture and folds. Small doodled banner or ribbon near the shoulder reads "[NAME]" in playful hand-lettering. Bold variable-weight ink outlines on facial features and hands, playful decorative pattern fills in the blazer and accessories, spontaneous hatching in clothing shadow. Clean white background with light doodle flourishes, stars and abstract marks. High-resolution digital illustration, hand-drawn doodle style, confident variable-weight line art, print-ready quality, professional personal-brand composition. No photographic realism, no extra fingers, no distorted hands, no watermark. Aspect ratio 4:5.`,
  },
  {
    id: "rp-29",
    name: "Editorial Magazine Power Stance",
    hasColour: false,
    hasName: true,
    promptTemplate: `Hyper-realistic 8K high-fashion editorial magazine portrait, strong confident styling, dramatic precise lighting, luxury commercial fashion aesthetic. Standing with one hand in the front pocket of tailored trousers, the other hanging naturally, body angled roughly 45 degrees, weight shifted onto one leg for a relaxed confident stance. Face turned from the lens at a three-quarter angle, chin level, composed assured expression. Tailored black blazer over a silk ivory blouse with a graceful neckline, refined fabric texture and folds, delicate luxury watch engraved with "[NAME]" and a subtle elegant ring. Fine detail in hair strands, eye moisture, skin texture, fabric weave, watch face, bracelet reflection and ring detail. Seamless white or light grey background. 85mm lens look, shallow depth of field, editorial-magazine style, ultra-sharp focus, precise studio lighting, commercial fashion photography grade. Aspect ratio 4:5.`,
  },
  {
    id: "rp-30",
    name: "Five Expressions Poster",
    hasColour: false,
    hasName: true,
    promptTemplate: `Hyper-realistic black-and-white poster portrait shown in five vertical sliced panels, each showing a different expression: serious, smiling, laughing, joyful and thoughtful. Wavy hair, cinematic studio lighting, deep shadow, dark black background, high-contrast monochrome photography, modern poster style, minimal aesthetic, sharp facial detail, vertical light strips separating each pose, premium editorial look, small caption along the base reading "[NAME]". Aspect ratio 4:5.`,
  },
  {
    id: "rp-31",
    name: "Fine Art Beauty Close-Up",
    hasColour: false,
    hasHairColour: true,
    hasName: true,
    promptTemplate: `Hyper-realistic fine art beauty portrait, extreme close-up, only partial face visible: one eye fully visible, partial nose and softly parted lips, cheek texture prominently featured, vertical crop, luxury beauty campaign framing. Pale blue-grey iris with sharp iris detail, soft natural lashes, calm introspective gaze, subtle window-light catchlight. Ultra-realistic skin texture, visible pores and fine peach fuzz, satin-matte finish, no smoothing, naturally luminous skin, natural asymmetry retained. Soft natural daylight through sheer curtains, delicate organic shadow patterns, diffused luminous highlights, gentle tonal transitions, no harsh contrast. Minimal luxury makeup, soft neutral blush, muted nude glossy lips, natural softly feathered brows. Soft wispy [HAIR COLOUR] strands framing the face, airy natural movement, soft dimensional highlights. Minimal pale ivory backdrop fading into creamy tones, tiny fine-art caption reading "[NAME]" in the corner. Quiet luxury beauty editorial, fine art skincare campaign aesthetic, medium-format camera realism, 85 to 110mm portrait lens look, shallow optical depth of field, micro-detail clarity without oversharpening, no CGI or AI-glamour look.`,
  },
  {
    id: "rp-32",
    name: "Cherry Lips Portrait",
    hasColour: false,
    hasName: true,
    promptTemplate: `Hyper-realistic high-resolution close-up portrait, face angled slightly toward the viewer, hair styled to frame the face. Striking eyes with dramatic winged eyeliner and long lashes, full groomed brows, high-gloss red lips slightly parted holding a single ripe cherry by its stem, playful smile inferred. Dramatic diagonal shadow across one side of the face highlighting cheekbones and nose, dark out-of-focus background, centred composition, sophisticated alluring high-fashion mood. Delicate silver necklace at the décolletage engraved with "[NAME]", tight headshot emphasising facial features and the cherry detail.`,
  },
  {
    id: "rp-33",
    name: "Golden Hour Couture",
    hasColour: true,
    hasHairColour: true,
    hasName: true,
    promptTemplate: `Ultra-realistic 8K cinematic editorial beauty portrait, exact facial identity preserved — bone structure, face shape, jawline, chin, cheekbones, nose, lips, eye spacing, brow shape, age and natural proportions, no morphing or symmetry correction. Tight editorial close-up from the shoulders up, three-quarter angle, head slightly turned toward camera, eyes locked in an intense soulful gaze, chin tucked into a high textured collar for a dramatic silhouette. Warm golden-hour cinematic lighting across the face, luminous highlights on cheekbones, nose bridge, brow bone and lips, soft shadow falloff, gentle rim light on hair and collar. Editorial skin smoothing with texture preserved, radiant golden sheen. Cool silver-champagne eyeshadow shimmer on the lid and inner corner blending into a warm taupe crease shade, clean luminous brow-bone highlight, defined lashes, brightened under-eye. Natural full brows, softly glossy natural-tone lips. Soft voluminous [HAIR COLOUR] hair with full bangs curving into loose wavy curtain layers, airy windswept flyaways. High-fashion [COLOUR] textured garment with a dramatic raised collar, richly woven with subtle metallic threads, a tiny embroidered "[NAME]" along the inner collar seam. Warm golds, deep charcoals and soft neutral shadow, cinematic contrast, softly blurred background. Professional studio fashion photography, shallow depth of field, ultra-sharp focus on the eyes, photorealistic detail, magazine-ready 8K finish.`,
  },
  {
    id: "rp-34",
    name: "Keychain Miniature",
    hasColour: true,
    hasName: true,
    promptTemplate: `Playful hyper-realistic portrait built around a scale illusion. A smiling adult woman stands indoors in a modern softly lit living space, facing the camera directly with a warm confident expression. In the foreground she holds up a leather keychain close to the lens; the leather strap has visible stitching and embossed text reading "[NAME]" on a metal ring, shallow depth of field keeping the keychain sharp while her face stays clearly recognisable but slightly softer. Hanging from the ring is a miniature hyper-realistic version of herself, rendered as if an action-figure-scale human, clinging to the ring with one raised arm, legs dangling naturally with believable weight. The miniature mirrors her real features, hairstyle and a coordinated [COLOUR] outfit with realistic fabric folds. Soft cinematic lighting: foreground light on the leather, metal and miniature figure, warm diffused background light for a cosy modern interior, subtle reflections on the metal ring. Neutral contemporary background, softly blurred, nothing distracting. Warm natural colour grading emphasising skin tone, leather and interior light, clean realistic shadow reinforcing scale. Lighthearted, clever, imaginative mood blending realism with playful surrealism through perspective and scale rather than fantasy elements. Ultra-high realism, shallow depth of field, natural skin and fabric texture, clean compositing, no cartoon effects.`,
  },
  {
    id: "rp-35",
    name: "Honest Realism Portrait",
    hasColour: false,
    hasHairColour: true,
    hasName: true,
    promptTemplate: `Ultra-realistic close-up portrait of a woman in her early-to-mid 40s, naturally sun-exposed skin, visible fine lines and subtle crow's feet, natural pores, freckles and light sun spots clearly visible, no skin smoothing, no retouching, honest realism. Three-quarter profile facing right, eyes looking slightly upward with a calm reflective expression, soft relaxed features, gentle closed-mouth smile, natural lips with no lipstick. Light blue eyes with sharp catchlight, natural soft brows, [HAIR COLOUR] bob. Warm soft directional light from the left as if overcast window light, smooth falloff, subtle shadow on the right, no harsh contrast. Neutral muted fully-blurred background, subject cleanly isolated. Warm earthy colour palette, realistic slightly golden skin tones, no colour grading effects, no cinematic stylisation. A discreet, barely-there monogram "[NAME]" as the only jewellery. 85 to 105mm portrait lens, f/2 to f/2.8, extremely shallow depth of field, sharp focus on the near eye, studio-quality clarity. Editorial realism, minimalist composition, no artificial enhancement, no plastic skin, no airbrushing, no glam makeup, no HDR, no exaggerated sharpness.`,
  },
  {
    id: "rp-36",
    name: "Staircase Silhouette",
    hasColour: true,
    hasName: true,
    promptTemplate: `Low-angle fashion photograph of a woman in a [COLOUR] ruched bodycon mini dress, posing on an elegant staircase, ascending with one hand on the handrail, torso turned toward the camera in an over-the-shoulder look, gold metallic stilettos, a delicate anklet engraved with "[NAME]". Detailed fabric texture, warm neutral tones, cinematic lighting, sharp focus on the dress and pose, worm's-eye upward angle. Hyper-realistic, using uploaded photo as the face reference.`,
  },
  {
    id: "rp-37",
    name: "Coffee Shop Candid",
    hasColour: true,
    hasName: true,
    promptTemplate: `Candid lifestyle portrait of a stylish woman in her 40s sitting in a cosy artisan coffee shop, holding a ceramic latte cup with her name "[NAME]" handwritten on the side in marker, detailed latte art, natural makeup, small gold hoop earrings. [COLOUR] denim jacket over a ribbed neutral tank top, relaxed olive-green trousers. Warm natural window light, shallow depth of field, soft cinematic tones. Rustic café interior, wooden tables, chalkboard menus, shelves with jars and books in the background, people softly blurred. Photorealistic lifestyle photography, 35mm lens look, creamy bokeh, warm colour grading, cosy editorial aesthetic, high detail, natural skin texture, relaxed pose, fair freckled skin, blue-grey eyes, hyper-realistic, do not alter her face.`,
  },
  {
    id: "rp-38",
    name: "Fireside Knit Elegance",
    hasColour: true,
    hasName: true,
    promptTemplate: `Soft editorial portrait seated indoors by a modern fireplace, wearing a [COLOUR] knit sweater dress and layered gold jewellery, holding a porcelain teacup monogrammed with "[NAME]", relaxed elegant posture. Neutral interior, large windows with a blurred city skyline. Warm natural light, beige and off-white palette, clean Pinterest It-Girl aesthetic, ultra-realistic skin texture, cosy luxury winter vibe, high detail.`,
  },
  {
    id: "rp-39",
    name: "Blown Kiss Beauty",
    hasColour: true,
    hasName: true,
    promptTemplate: `Cinematic studio beauty portrait, head tilted slightly down, eyes gently closed, lips softly pursed. Hand held in front of the mouth at lip height, palm facing the camera as if blowing a kiss, fingers gently cupped, wrist subtly bent, space between palm and face so the gesture reads as intentional and airy. Tailored [COLOUR] blazer with a clean neckline, minimal gold jewellery, small hoop earrings, delicate necklace engraved with "[NAME]". Soft cinematic studio lighting, sculpted highlights on cheekbones and jaw, gentle shadow falloff, deep neutral background. 85mm lens, f/2.0, ISO 200, shallow depth of field, ultra-realistic skin texture. Luxury, intimate, confident, high-fashion editorial mood. Don't change my face.`,
  },
  {
    id: "rp-40",
    name: "Silent Confidence Beauty",
    hasColour: false,
    hasName: true,
    promptTemplate: `Expressive high-fashion beauty portrait, calm confident pose, upper body frontal, head tilted slightly, one hand raised with fingertips gently touching the lips, eyes fully closed for an intimate controlled atmosphere. Sharp focus on face and hand, background softly falling away. Black tailored blazer with clean structured lines, no visible garment underneath. Statement silver geometric earring, several sculptural silver rings on the raised hand engraved with "[NAME]", long pointed stiletto black nails with high-gloss finish, delicate thin gold bracelets for contrast. Natural makeup, calm confident sensual expression, facial features preserved exactly. Dark neutral anthracite-to-black studio backdrop. Soft directional studio light from an angled top-front position, gentle highlights on hair, jewellery and nails, subtle shadow sculpting. Ultra-high sharpness, clean modern rendering, magazine-cover aesthetic, photorealistic studio quality, 4K-8K, cinematic depth. Don't change my face.`,
  },
  {
    id: "rp-41",
    name: "Leaf Shadow Profile",
    hasColour: false,
    hasName: true,
    promptTemplate: `Ultra-realistic black-and-white side-profile portrait, exact features and hair preserved, signature glam makeup. Strong directional sunlight casts dramatic leaf-pattern shadows across the face. Camera close, capturing the near side of the face in sharp detail — eye, lashes, brow, cheekbone, nose and lips. Eye bright, reflective, looking slightly upward, long separated lashes, soft natural eye, highly detailed skin texture with natural pores. Lips slightly parted with a soft sheen. Hair falling loosely with bright sunlit strands creating contrast. Fine editorial caption in the lower corner reads "[NAME]". High-contrast cinematic lighting, deep shadows and intense highlights emphasising depth and structure, 8K clarity, editorial, dramatic, photorealistic finish.`,
  },
  {
    id: "rp-42",
    name: "Peach Rose Elegance",
    hasColour: true,
    hasName: true,
    promptTemplate: `A woman in [COLOUR] sits on a white modern sofa, peach roses wrapped in green placed beside her, a small gift tag on the roses reading "[NAME]", matching peach balloons behind her. Simple background, natural sunlight illuminating her face, exuding elegance and femininity. High-focus photography, white minimalist style, high-definition detail, high resolution, hyper-realistic.`,
  },
  {
    id: "rp-43",
    name: "Vanity Morning Light",
    hasColour: true,
    hasName: true,
    promptTemplate: `Soft, feminine vanity scene. Seated at a minimal vanity surrounded by perfume bottles, makeup brushes and a small mirror with "[NAME]" etched delicately into one corner, wearing a silky [COLOUR] robe or neutral lounge set, hair half done. Natural light, airy, intimate beauty-content mood, hyper-realistic.`,
  },
  {
    id: "rp-44",
    name: "Golden Hour Car Selfie",
    hasColour: true,
    hasName: true,
    promptTemplate: `Golden-hour car selfie inside a luxury beige leather interior. Oversized cream sunglasses pushed onto her head, glossy lips, minimal makeup, [COLOUR] knit top, a keyring fob engraved with "[NAME]" visible on the dashboard. Light streaks across the cheekbone creating a cinematic glow. Relaxed, understated luxury energy, hyper-realistic.`,
  },
  {
    id: "rp-45",
    name: "Scrubs Mirror Selfie",
    hasColour: true,
    hasName: true,
    promptTemplate: `Casual mirror selfie inside a bright luxury apartment with cream walls and minimal decor. [COLOUR] scrubs with "[NAME]" embroidered small on the chest, gold hoops, slick hair, natural makeup, phone partially visible. Relaxed but put-together energy, hyper-realistic.`,
  },
  {
    id: "rp-46",
    name: "Yacht Deck Linen",
    hasColour: true,
    hasName: true,
    promptTemplate: `Wide-brim hat and [COLOUR] linen dress, sitting elegantly on a yacht deck, barefoot, soft beige tones, glowing daylight, golden reflections on water, a monogrammed beach tote nearby reading "[NAME]", luxury vacation photography, calm confidence, lifestyle editorial feel, hyper-realistic.`,
  },
  {
    id: "rp-47",
    name: "Venice Sunset Gown",
    hasColour: true,
    hasName: true,
    promptTemplate: `Cinematic portrait seated elegantly on a luxury wooden boat in Venice at sunset, dramatic strapless [COLOUR] feather gown with a voluminous skirt, sparkling silver heels, diamond jewellery engraved with "[NAME]". Long wavy hair styled with a large bow matching the gown colour, glowing golden-hour lighting, soft bokeh canal reflections, Venetian architecture and bridges in the background. Luxury editorial photography, fashion-magazine style, 85mm lens, f/1.4, shallow depth of field, detailed fabric texture, natural skin tone, graceful confident pose, high-end colour grading, hyper-realistic.`,
  },
  {
    id: "rp-48",
    name: "Angelic Muse",
    hasColour: false,
    hasHairColour: true,
    hasName: true,
    promptTemplate: `Poses gracefully like an angel, leaning against a white cubic pedestal engraved with "[NAME]", hands resting delicately on the thighs, one gently touching the cheek. Shoulder-length wavy [HAIR COLOUR] hair falling softly over the shoulders. Short fitted white lace corset-bodice dress, transparent elbow-length gloves adorned with pearls and beads, white high heels with ankle straps and glittered buckles. Large white feathered angel wings extending behind her, voluminous and glowing subtly under the light. Smooth light grey background for elegant contrast. Ethereal, serene, cinematic, modern angelic beauty in high-fashion style, hyper-realistic.`,
  },
  {
    id: "rp-49",
    name: "Pastel Cyber Gamer",
    hasColour: true,
    hasName: true,
    promptTemplate: `Copy face 100% from reference. Long hair styled in pigtails, [COLOUR] crochet top with sleeves, leaning her head on her sleeve against a pastel-pink mechanical keyboard with keycaps spelling "[NAME]", looking straight at camera with a bright expression, cute mood. Room filled with light pink, decorated with posters and embellished lights, warm but slightly vintage atmosphere. Pastel-cyberpunk, gamer-girl mood, dreamy but softly wistful, warm neon glow, smooth finish, multi-knit fabric layers, glossy keyboard plastic, fluffy decorations, dim ambient room lighting.`,
  },
  {
    id: "rp-50",
    name: "Split Personality Portrait",
    hasColour: false,
    hasHairColour: true,
    hasName: true,
    promptTemplate: `Conceptual split-personality portrait of a woman in her 40s with [HAIR COLOUR] hair (use uploaded reference image). Vertical split composition: left side rendered in detailed pencil realism, monochrome, small signature reading "[NAME]" in the corner; right side colourful abstract shapes and expressive textures. Explores inner contradiction and dual identity. Contemporary illustration style, mixed-media aesthetic, high detail, strong narrative storytelling.`,
  },
  {
    id: "rp-51",
    name: "Coastal Equestrian Power",
    hasColour: true,
    hasName: true,
    promptTemplate: `Advertisement-style portrait of a fair-skinned woman, hair swept by the wind, wearing a sharply tailored [COLOUR] suit with a crisp white shirt and black tie, monogram "[NAME]" embroidered on the cuff, seated astride a majestic white horse on a sandy beach, gazing toward the horizon with a calm focused expression, the horse's mane and tail caught in the breeze. Low focal length, wide-angle framing capturing the vastness of beach and sky, ocean waves rolling in under a pale blue sky. Mood of luxury, power and freedom, dramatic natural outdoor lighting, clean modern high-fashion photography, hyper-realistic.`,
  },
  {
    id: "rp-52",
    name: "Latte Art Portrait",
    hasColour: false,
    hasName: true,
    promptTemplate: `Hyper-realistic latte-art portrait at the final stage of pouring — the reference person's face already fully formed in real milk foam inside a freshly poured cappuccino, the name "[NAME]" written in cocoa dusting along the rim of the saucer. A hand holds a stainless-steel milk pitcher to the side, finishing the pour with a thin controlled stream touching only the outer edge, face left clean and clearly visible. Ultra-real micro-foam texture, natural bubbles and crema, subtle ripples typical of professional latte art, no illustration look. Ceramic cup on a marble café table, rustic café vibe, warm diffused daylight, linen napkin and ceramic saucer softly out of focus. Photorealistic café photography, shallow depth of field, sharp focus on the latte-art face and cup rim, slight motion blur on the milk stream only, true-to-life colour grading, high-end DSLR look. Real coffee and milk foam only, no painted textures, no watermark. Aspect ratio 4:5.`,
  },
  {
    id: "rp-53",
    name: "Rain Macro Profile",
    hasColour: false,
    hasHairColour: true,
    hasName: true,
    promptTemplate: `Extreme close-up macro headshot from the nose upward, glowing skin, [HAIR COLOUR] shoulder-length wavy hair. Highly detailed skin texture, glamorous dramatic makeup, long individual lashes, striking blue eye. Strong cinematic backlighting creating brilliant highlights on water droplets clinging to the skin and a thick textured knitted scarf, a small woven initial "[NAME]" in the corner of the scarf. Heavy rain streaking diagonally across the frame, sharp in the foreground, softly blurred behind. Volumetric lighting, atmospheric realism, 8K macro, hyper-realistic.`,
  },
  {
    id: "rp-54",
    name: "Rugby Player Transformation",
    hasColour: true,
    hasName: true,
    promptTemplate: `Transform the reference photo: turn her into a rugby player — [COLOUR] stripy rugby top with "[NAME]" printed across the shoulders, shorts, athletic legs, holding a rugby ball, a bit of mud, glasses removed. Keep her face exactly as in the reference.`,
  },
  {
    id: "rp-55",
    name: "Baddie Glam Selfie",
    hasColour: false,
    hasHairColour: true,
    hasName: true,
    promptTemplate: `Confident glamorous full-body mirror selfie, bold baddie-glam aesthetic. Relaxed hip placement, one arm slightly bent holding the phone with a case reading "[NAME]", shoulders open, effortless powerful posture, sultry self-assured expression, lips softly parted. Long warm [HAIR COLOUR] hair with soft highlights, centre-parted, loose polished curls. Grey eyes, sun-kissed luminous shimmery skin, dramatic smoky eye, defined lashes, sculpted cheekbones, glossy neutral lips. Structured white corset-style spaghetti-strap crop top, light-wash denim jeans with horizontal cut-outs, short black acrylic nails, two silver bracelets including a delicate dangling cross. Minimalist all-white modern living room, clean architectural lines, golden-hour sunlight through large windows casting warm highlights and soft shadow for cinematic depth. Fashion-photography style, full-body framing, 85mm lens, f/2.0, ISO 200, ultra-high resolution, crisp editorial clarity, confident glamorous modern-luxury mood. Don't change my face.`,
  },
  {
    id: "rp-56",
    name: "Bedside Beauty Gaze",
    hasColour: false,
    hasName: true,
    promptTemplate: `Lying on her side on a softly textured bed, head resting naturally, face angled slightly toward camera with a gentle tilt for an intimate close-up. One hand lifted into her hair, relaxed fingers, eyes open with a calm dreamy gaze, lips slightly parted, serene editorial expression. Natural skin texture, softly defined brows, luminous skin, subtle beauty makeup with neutral lips and delicate highlights, a fine chain necklace with a small pendant reading "[NAME]". Loose slightly tousled hair framing the face. Diffused warm natural window light, soft highlights across cheekbones and eyes, gentle shadow falloff. Cinematic, intimate, luxury beauty editorial mood. Canon RF 85mm lens, f/1.8, ISO 200, 1/125s, shallow depth of field, creamy background blur, vogue-inspired beauty portrait, refined realism. Don't change my face.`,
  },
  {
    id: "rp-57",
    name: "Kintsugi Sculpture Portrait",
    hasColour: false,
    hasHairColour: true,
    hasName: true,
    promptTemplate: `Hyper-realistic luxury wall-art portrait, face preserved exactly — same bone structure, eyes, nose, lips, skin tone, age and natural expression. Transformed into a black matte sculptural figure with gold kintsugi cracks running across the face, hairline, neck and shoulders, symbolising resilience, power and beauty. Ombré [HAIR COLOUR] hair with dark roots, caramel-light skin complexion. Real face seamlessly embedded into the artwork rather than painted over, maintaining full realism while blending into the gold-cracked black sculpture. A small brushed-gold nameplate mounted beneath the piece reads "[NAME]". Liquid-gold cracks, metallic foil texture, kintsugi gold veins, reflective highlights, luxury art finish. Displayed as a large frameless wall print in a modern luxury hallway with soft grey walls, white trim and door, warm recessed lighting, a white side cabinet, a golden vase with minimalist branches, and a black-gold-white abstract piece alongside. Ultra-photorealistic, luxury interior photography, museum-grade installation, cinematic lighting, crisp detail, 8K. Elegant, powerful, modern, feminine, timeless mood.`,
  },
  {
    id: "rp-58",
    name: "Scrubs Editorial Authority",
    hasColour: true,
    hasName: true,
    promptTemplate: `A confident professional woman in [COLOUR] scrubs with "[NAME]" embroidered on the chest, modern editorial photoshoot. Minimalist luxury setting, soft natural light, neutral tones, clean architectural lines. Poised and self-assured, seated casually against a sculptural white desk, elegant heels, relaxed but powerful posture. Glowing skin, polished makeup, neatly styled hair. Calm authority, quiet confidence, success without excess. High-end fashion photography, sharp focus, soft shadows, magazine quality, contemporary business aesthetic, aspirational yet grounded, hyper-realistic, photorealistic, 85mm lens, shallow depth of field, editorial studio lighting, luxury branding feel.`,
  },
  {
    id: "rp-59",
    name: "Chessboard Queen",
    hasColour: false,
    hasName: true,
    promptTemplate: `Close-up dramatic portrait with intense eyes and freckles, positioned behind a reflective chessboard, the queen piece nearest camera engraved with "[NAME]". Low-angle perspective looking down the centre of the board, large black-and-white chess pieces flanking the sides in sharp focus, blurring toward the foreground. Moody cinematic lighting, dark smoky atmosphere. High-fashion makeup, sleek high ponytail with side-swept bangs. Muted tones with high contrast, sharp detail, 8K, 35mm lens, f/1.8, high-end editorial style, symmetrical composition.`,
  },
  {
    id: "rp-60",
    name: "Neon Tunnel Athlete",
    hasColour: true,
    hasName: true,
    promptTemplate: `Confident athletic woman standing full-body in a futuristic illuminated tunnel, symmetrical composition, strong power stance with one hand on hip. [COLOUR] American-football-inspired bodysuit with "[NAME]" on the chest, corset-style waist detailing, thigh-high boots in a matching tone, holding a matching helmet at her side. Long glossy dark hair in loose waves, natural glam makeup, calm dominant expression. Cinematic lighting with warm neon accents, reflective floor, strong depth and perspective. Ultra-realistic, high-fashion sports-editorial style, sharp focus, high contrast, dramatic shadows, professional studio quality, 8K.`,
  },
  {
    id: "rp-61",
    name: "Friendly Glam B&W",
    hasColour: false,
    hasName: true,
    promptTemplate: `Ultra-realistic 8K black-and-white portrait, facial features unaltered. Friendly gaze directly at the viewer, calm confident expression. Natural smoky-eye makeup, barely-there glossy lips. Head slightly tilted, right hand resting in her lap. High-contrast dramatic cinematic lighting with soft deep shadow beneath the cheekbone and chin. Rich tonal black-and-white range from pure white highlight to deep black shadow. Dark, moody, softly blurred background with a hint of light or reflection in the upper right, faint reflected lettering just legible reading "[NAME]". Hyperrealistic, photorealistic glamour photography, editorial, ultra-detailed, sharp focus, studio portrait. Do not change her facial features.`,
  },
  {
    id: "rp-62",
    name: "Seventies Freckle Portrait",
    hasColour: true,
    hasHairColour: true,
    hasName: true,
    promptTemplate: `Photorealistic 1970s-style close-up portrait, fair skin, prominent freckles across the nose and cheeks, striking green eyes, [HAIR COLOUR] hair styled in loose 1970s waves framing the face. Naturally full lips in a soft peachy-pink, gentle direct expression. Soft lighting highlighting features and skin texture. Dainty gold nose hoop engraved with "[NAME]". A small portion of a [COLOUR] 1970s-patterned blouse visible. Do not change her facial features.`,
  },
  {
    id: "rp-63",
    name: "Neon Milkshake Couture",
    hasColour: false,
    hasName: true,
    promptTemplate: `Neon milkshake couture bombshell, framed tight from upper chest to top of head for extreme clarity. Leaning atop a giant glowing neon milkshake pedestal swirling with hot pink, electric blue, lime green and ultraviolet layers, thick liquid-glass drips, oversized neon whipped-cream peaks, glowing candy shards and holographic sprinkles floating around her, a candy-glass name-tag charm reading "[NAME]" among the sprinkles. Sculpted liquid-glow bodice in layered neon vinyl shaped like melting milkshake waves, embedded micro-crystals, oversized holographic ruffled sleeves, floating candy-glass collar, neon cuffs, sculptural dripping-straw earrings. Avant-garde swirl updo with glowing neon streaks and floating candy beads, hyper-realistic editorial makeup with luminous skin, neon gradient eyeshadow, holographic eyeliner, candy-gloss lips. Leaning slightly toward camera, one hand touching a whipped-cream peak, confident sultry expression. Hyper-detailed neon dessert backdrop, soft frontal key light for skin realism, neon rim lights in pink, teal and violet, high contrast, ultra-glossy, no harsh shadow. 85mm lens, ultra-crisp focus, 8K, hyper-realistic, extreme editorial maximalism.`,
  },
  {
    id: "rp-64",
    name: "Cracked Porcelain Tears",
    hasColour: false,
    hasName: true,
    promptTemplate: `Hyper-realistic fine-art portrait, skin resembling cracked white porcelain with intricate organic fracture lines across the face, neck and shoulders, like dried clay or aged ceramic with natural depth and variation. Calm, solemn, emotionally restrained expression, lips relaxed and slightly parted. Striking vivid ice-blue eyes standing out against the pale fractured surface. Thin translucent tears following the cracks downward, catching soft light. Soft neutral studio-like lighting, minimal clean shadow, simple light-grey background, a fine gold crack near the collarbone tracing out the shape of the letters "[NAME]". Ultra-detailed skin texture, realistic ceramic fractures, photographic realism, fine-art style, high resolution, shallow depth of field, sharp focus on the eyes, minimalist composition, emotional stillness.`,
  },
  {
    id: "rp-65",
    name: "Behind The Scenes Glam",
    hasColour: true,
    hasName: true,
    promptTemplate: `Cinematic editorial portrait seated in a director's chair marked with "[NAME]" on the canvas back, wearing a plush [COLOUR] bathrobe, legs crossed, glossy skin, soft studio lighting. Hair set in large rollers, makeup partially finished. Stylists' hands entering the frame adjusting hair and offering a glass of red wine, another hand holding a film clapperboard. Direct calm-authority gaze at the camera. Luxury behind-the-scenes aesthetic, modern Hollywood dressing room, dark neutral backdrop, shallow depth of field, high-fashion editorial photography, ultra-realistic, sharp focus, cinematic mood, 85mm lens look, premium branding feel.`,
  },
];

// ─── MIX folder ───────────────────────────────────────────────────────────
// 16 images in four sets of four: clinical black scrubs, jeans and a luxury
// shirt, a seasonal set (month and style picked at generation time) and an
// all black jumper and jeans set.
const MIX_SUFFIX = `Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. True-to-life neutral colour balance, no warm or orange colour cast. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`;

export const MIX_SHIRT_IDS = ["mx-05", "mx-06", "mx-07", "mx-08"];
export const MIX_SCRUB_IDS = ["mx-01", "mx-02", "mx-03", "mx-04"];
export const MIX_SEASONAL_IDS = ["mx-09", "mx-10", "mx-11", "mx-12"];

export const MIX_MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export const MIX_STYLES: { value: string; label: string }[] = [
  { value: "luxe", label: "Luxe" },
  { value: "everyday", label: "Everyday" },
  { value: "coffee shop", label: "Coffee shop" },
  { value: "desk typing", label: "Desk typing" },
  { value: "speaking to a patient", label: "Speaking to a patient (a woman aged 50)" },
];

const MIX_SEASON_DETAILS: Record<string, { season: string; scene: string; outfit: string }> = {
  winter: {
    season: "winter",
    scene: "Cold, crisp winter feel. Soft low winter daylight, bare branches or frost visible through a window, a cosy layered mood.",
    outfit: "a chunky knit jumper or wool coat in rich neutral tones, with a scarf if it suits the scene",
  },
  spring: {
    season: "spring",
    scene: "Fresh spring feel. Soft bright daylight, blossom, daffodils or tulips in view, a light and optimistic mood.",
    outfit: "a light knit or tailored blazer in soft fresh tones, lightweight layers",
  },
  summer: {
    season: "summer",
    scene: "Bright summer feel. Warm clear daylight, greenery and open windows or sunshine in view, an easy relaxed mood.",
    outfit: "a lightweight linen shirt or breathable summer dress in light clean tones",
  },
  autumn: {
    season: "autumn",
    scene: "Autumn feel. Soft low golden daylight, copper and russet leaves or seasonal foliage in view, a cosy grounded mood.",
    outfit: "a soft knit jumper or tailored coat in rich autumn tones such as camel, deep green or burgundy",
  },
};

const MIX_MONTH_TO_SEASON: Record<string, keyof typeof MIX_SEASON_DETAILS> = {
  january: "winter", february: "winter", march: "spring", april: "spring", may: "spring",
  june: "summer", july: "summer", august: "summer", september: "autumn", october: "autumn",
  november: "autumn", december: "winter",
};

const MIX_STYLE_SCENES: Record<string, string> = {
  "luxe": "The setting is luxe: a high end interior with marble, polished finishes, soft velvet furnishings and elegant styling. She looks polished, expensive and effortlessly confident.",
  "everyday": "The setting is everyday: a real, relaxed, lived in home or high street moment. Natural, unstaged and approachable, comfortable styling.",
  "coffee shop": "The setting is a stylish independent coffee shop: warm interior, a latte or flat white in front of her, softly blurred cafe background.",
  "desk typing": "The setting is a tidy desk: she is typing on a laptop, engaged and focused, with a notebook and a drink beside her.",
  "speaking to a patient": "The setting is a calm, welcoming consultation room. She is speaking warmly to a patient, a woman aged around 50, who is seated opposite and listening. The patient is a separate person with her own face, and only the main woman must match the reference photo. Both look relaxed, kind and engaged.",
};

function mixSeasonText(month?: string, style?: string): { styleText: string; seasonText: string; outfitText: string } {
  const monthName = (month || "").trim();
  const seasonKey = MIX_MONTH_TO_SEASON[monthName.toLowerCase()] ?? "autumn";
  const detail = MIX_SEASON_DETAILS[seasonKey];
  const styleKey = (style || "").trim().toLowerCase();
  const styleText = MIX_STYLE_SCENES[styleKey] ?? MIX_STYLE_SCENES["luxe"];
  return {
    styleText,
    seasonText: `It is ${monthName || "autumn"} in the UK, so the scene clearly reads as ${detail.season}. ${detail.scene}`,
    outfitText: `She is dressed for the season in ${detail.outfit}.`,
  };
}


// Same Room: edits the uploaded photo itself. Background, framing, camera angle and lighting stay exactly as
// the reference photo; only the clothing (black scrubs) and the pose change.
export const SAME_ROOM_BASE = `Edit the reference photo rather than creating a new scene. Keep the entire background, room, furniture, objects, framing, camera angle, perspective and lighting exactly as they are in the reference photo, with nothing added to or removed from the room behind her. The woman is the same person: keep her face, skin tone, freckles, eye colour, hairstyle and body shape exactly the same as the reference photo. Change only two things: she is wearing fitted, plain black medical scrubs (a black scrub top, entirely black, no logos, no pattern), and she is in the pose described below.`;
const SAME_ROOM_SUFFIX = `Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. True-to-life neutral colour balance, no warm or orange colour cast, same white balance as the reference photo. Natural hands with five fingers each.`;

// Same Room with a separate room photo: image 1 is the clinician, image 2 is the room she is placed into.
export const SAME_ROOM_WITH_ROOM_BASE = `You are given two reference photos. The FIRST photo is the clinician. The SECOND photo is the room. Create one new photograph of the clinician from the first photo standing naturally inside the room from the second photo. Keep the second photo's room, furniture, objects, walls, floor, window light, colours and atmosphere exactly as they are, with nothing added to or removed from the room. Match the camera angle, perspective, scale and lighting of the room so she looks genuinely photographed there, with correct shadows and grounding on the floor. The woman is the same person as the first photo: keep her face, skin tone, freckles, eye colour, hairstyle and body shape exactly the same. Ignore the background of the first photo completely. She is wearing fitted, plain black medical scrubs (a black scrub top, entirely black, no logos, no pattern), and she is in the pose described below.`;

export const SAME_ROOM_PRESETS: PhotoStudioPreset[] = [
  {
    id: "sr-01", name: "Arms Folded", hasColour: false,
    promptTemplate: `${SAME_ROOM_BASE} Pose: her arms folded across her chest, confident and composed, looking calmly towards the camera. ${SAME_ROOM_SUFFIX}`,
  },
  {
    id: "sr-02", name: "Holding A Syringe Tray", hasColour: false,
    promptTemplate: `${SAME_ROOM_BASE} Pose: she is holding a plain stainless steel clinic tray at waist height with both hands, with a few capped syringes and small unbranded vials lying on it, glancing down at the tray with a calm professional expression. No brand names, no labels with text. ${SAME_ROOM_SUFFIX}`,
  },
  {
    id: "sr-03", name: "Laughing Mid Chat", hasColour: false,
    promptTemplate: `${SAME_ROOM_BASE} Pose: she is caught mid conversation, laughing naturally and warmly with her head slightly tilted, looking just off camera as if chatting to a patient, one hand gesturing lightly. ${SAME_ROOM_SUFFIX}`,
  },
  {
    id: "sr-04", name: "Hand On Hip", hasColour: false,
    promptTemplate: `${SAME_ROOM_BASE} Pose: one hand resting on her hip, the other arm relaxed by her side, weight on one leg, a confident knowing smile to camera. ${SAME_ROOM_SUFFIX}`,
  },
  {
    id: "sr-05", name: "Looking Pensive", hasColour: false,
    promptTemplate: `${SAME_ROOM_BASE} Pose: looking pensive, gazing thoughtfully off to one side with a soft, considering expression, one hand lightly touching her chin. ${SAME_ROOM_SUFFIX}`,
  },
];

// ─── DAVID BAILEY folder ───────────────────────────────────────────────────
// Black and white editorial studio portraits, black medical scrubs, strict face lock.
export const BAILEY_PRESETS: PhotoStudioPreset[] = [
  {
    id: "bl-01", name: "The Iconic Bailey", hasColour: false,
    promptTemplate: `Hyper-realistic black-and-white editorial studio portrait inspired by David Bailey's classic fashion photography. STRICT FACELOCK: use the uploaded reference image and preserve the exact face, facial proportions, bone structure, eyes, nose, lips, jawline, age and natural skin texture. Absolutely no face alteration. Subject wearing tailored black medical scrubs, no logos or text. Waist-up, looking directly into the camera with a quietly commanding expression. One shoulder slightly forward. Dramatic directional side lighting, beautifully illuminated face, deep black studio backdrop, rich tonal contrast, authentic 35mm film grain, exceptionally detailed fabric texture. Timeless, confident, sophisticated British editorial photography. Hyper-realistic, not AI-looking.`,
  },
  {
    id: "bl-02", name: "The Quiet Authority", hasColour: false,
    promptTemplate: `Hyper-realistic monochrome editorial studio photograph. STRICT FACELOCK, preserve the exact identity and every facial feature from the uploaded reference. Subject in black medical scrubs, no branding or text. Waist-up portrait, seated on a simple black studio stool, hands resting naturally together, looking slightly past the camera. Soft Rembrandt lighting, beautifully flattering facial illumination, gentle shadow beneath the cheekbone, dark charcoal backdrop. Vintage silver gelatin film appearance, subtle grain, natural skin texture, luxury magazine portrait, understated authority and intelligence.`,
  },
  {
    id: "bl-03", name: "The Close Confession", hasColour: false,
    promptTemplate: `Hyper-realistic black-and-white studio editorial photograph. ABSOLUTE FACELOCK: do not modify, beautify, reshape or reinterpret the uploaded face. Preserve exact facial identity, proportions, skin texture and age. Black medical scrubs without logos or text. Waist-up portrait, subject leaning very slightly towards the camera, direct eye contact, thoughtful and intense expression. Large softbox positioned to one side, beautiful catchlights in the eyes, flattering facial shadows, black seamless studio background. Classic David Bailey-inspired portraiture, vintage 35mm grain, exceptional detail and authentic photographic realism.`,
  },
  {
    id: "bl-04", name: "The Profile", hasColour: false,
    promptTemplate: `Hyper-realistic black-and-white fine-art editorial studio portrait. STRICT FACIAL IDENTITY PRESERVATION using the uploaded reference photograph. No changes to facial structure or features. Subject wearing plain black medical scrubs, no logos or text. Waist-up three-quarter profile, face turned approximately 45 degrees towards the light, eyes looking into the distance. Beautiful sculptural side lighting, soft highlights across the forehead, nose and cheek, dark studio backdrop. Elegant contrast, authentic analogue film texture, timeless British fashion photography, natural skin detail and sophisticated emotional presence.`,
  },
  {
    id: "bl-05", name: "The Wind Machine", hasColour: false,
    promptTemplate: `Hyper-realistic black-and-white David Bailey-inspired fashion editorial studio photograph. ABSOLUTE FACELOCK: retain the exact face and identity from the uploaded photograph. Subject wearing fitted black medical scrubs, no logos or writing. Waist-up portrait, looking directly into the lens with confidence. Professional studio fan creating visible, natural movement through the hair, strands lifting and sweeping sideways, face remaining completely visible. Flattering soft directional light on the face, deep black background, cinematic contrast, authentic vintage 35mm film grain, extraordinary skin and clothing detail. Powerful, spontaneous, unmistakably photographic.`,
  },
  {
    id: "bl-06", name: "The Low Angle", hasColour: false,
    promptTemplate: `Hyper-realistic monochrome editorial studio portrait. STRICT FACELOCK, preserve the exact uploaded facial identity without any alterations. Black medical scrubs, no logos or text. Waist-up composition photographed from a slightly lower camera angle, subject standing confidently with arms loosely crossed, chin naturally positioned, eyes looking directly at the lens. Sculptural studio lighting, soft flattering illumination across the face, deep shadows behind the subject, black background. Luxury editorial photography, vintage analogue film, rich blacks, fine grain, realistic skin pores and detailed fabric.`,
  },
  {
    id: "bl-07", name: "The Thinker", hasColour: false,
    promptTemplate: `Hyper-realistic black-and-white studio portrait inspired by 1960s British editorial photography. ABSOLUTE FACELOCK: preserve every facial characteristic of the uploaded reference. No retouching that changes identity. Subject wearing plain black medical scrubs. Waist-up, one hand gently resting near the chin, eyes looking slightly upwards and away from the camera. Soft directional window-style studio lighting, flattering facial highlights, subtle shadows, textured charcoal backdrop. Intimate, intelligent, contemplative expression. Authentic 35mm film, exceptional detail, understated luxury.`,
  },
  {
    id: "bl-08", name: "The Shadow Portrait", hasColour: false,
    promptTemplate: `Hyper-realistic black-and-white editorial studio photography. STRICT FACELOCK, exact facial identity and proportions must remain unchanged. Subject in black medical scrubs with no logos or text. Waist-up composition, body facing camera, head turned slightly to one side, eyes looking directly into the lens. Dramatic split-light arrangement with one side of the face softly illuminated and the other falling into controlled shadow. Both eyes remain naturally visible. Deep black background, beautiful flattering light, rich monochrome tones, authentic vintage film texture and extraordinary realism.`,
  },
  {
    id: "bl-09", name: "The Unguarded Moment", hasColour: false,
    promptTemplate: `Hyper-realistic black-and-white editorial studio photograph. STRICT FACELOCK using the original uploaded photograph. Do not change the face, age, expression-defining features or skin texture. Subject wearing black medical scrubs, no logos or writing. Waist-up candid-style portrait, captured in a natural moment of genuine laughter, head slightly tilted, eyes alive and expressive. Soft flattering studio lighting, beautifully illuminated face, gentle shadowing, dark seamless backdrop. Classic analogue film aesthetic, subtle grain, exceptional detail, sophisticated but human, timeless editorial quality.`,
  },
  {
    id: "bl-10", name: "The Wind And Light", hasColour: false,
    promptTemplate: `Hyper-realistic black-and-white luxury editorial studio portrait. ABSOLUTE FACELOCK: preserve the uploaded subject's exact facial identity, features, proportions and age. Subject wearing plain black medical scrubs with no logos or text. Waist-up, body turned slightly away while face returns towards the camera. A studio fan creates dramatic sideways hair movement, with individual strands catching the light. Beautiful soft frontal fill combined with directional side lighting, flattering facial illumination, deep black background. Cinematic vintage 35mm film, natural skin detail, strong emotional presence and sophisticated photographic realism.`,
  },
  {
    id: "bl-11", name: "The Editorial Seated Portrait", hasColour: false,
    promptTemplate: `Hyper-realistic monochrome studio editorial portrait. STRICT FACELOCK, absolutely no modification of the uploaded face. Black medical scrubs, no branding. Subject seated sideways on a minimal black studio chair, waist-up, one arm resting naturally on the chair, face turned towards the camera. Calm, confident expression. Large soft studio light positioned at 45 degrees, delicate facial highlights, beautifully sculpted shadows. Deep charcoal backdrop, vintage silver gelatin aesthetic, fine film grain, luxury magazine photography and highly detailed fabric.`,
  },
  {
    id: "bl-12", name: "The Direct Gaze", hasColour: false,
    promptTemplate: `Hyper-realistic black-and-white studio fashion portrait inspired by David Bailey's direct, unpretentious portraiture. STRICT FACELOCK: maintain exact facial identity from the reference photograph. No facial alteration whatsoever. Subject wearing black medical scrubs, no logos or text. Waist-up, perfectly straight-on composition, shoulders level, eyes looking directly into the lens. Strong but flattering frontal studio illumination with subtle side shadowing. Deep black background, striking eye detail, natural skin pores, rich black tonal depth, authentic vintage film texture and commanding editorial presence.`,
  },
  {
    id: "bl-13", name: "The Over-The-Shoulder", hasColour: false,
    promptTemplate: `Hyper-realistic black-and-white editorial studio portrait. ABSOLUTE FACELOCK, preserve the original face exactly, including bone structure, eyes, nose, lips, jawline and natural skin texture. Subject wearing plain black medical scrubs, no logos or text. Waist-up composition, back and one shoulder slightly towards the camera, head turned over the shoulder to meet the lens. Elegant, confident expression. Soft side lighting across the face, dark studio backdrop, vintage film grain, beautiful tonal contrast and high-end British fashion editorial photography.`,
  },
  {
    id: "bl-14", name: "The Cinematic Pause", hasColour: false,
    promptTemplate: `Hyper-realistic black-and-white fine-art studio portrait. STRICT FACELOCK: do not alter or reinterpret the uploaded face. Black medical scrubs, no branding or text. Waist-up, subject standing with hands loosely clasped in front, gaze lowered slightly, thoughtful expression. Single large diffused studio light creating gentle highlights across the face and subtle shadows around the jaw. Deep black background, cinematic monochrome, authentic analogue film grain, exceptional natural detail, quiet strength and sophisticated magazine photography.`,
  },
  {
    id: "bl-15", name: "The Storm", hasColour: false,
    promptTemplate: `Hyper-realistic black-and-white David Bailey-inspired editorial studio portrait. STRICT FACELOCK: retain the exact face from the uploaded reference. No face reshaping, smoothing, beautification or identity changes. Subject in black medical scrubs without logos or text. Waist-up, head slightly angled, direct confident eye contact. Powerful studio fan creates pronounced movement in the hair, sweeping it backwards and sideways. Hair movement must look physically natural. Flattering key light illuminates the entire face, with subtle fill to retain eye detail. Black studio background, dramatic silver gelatin tonal range, authentic vintage film grain, exceptional realism.`,
  },
  {
    id: "bl-16", name: "The Soft Focus Moment", hasColour: false,
    promptTemplate: `Hyper-realistic black-and-white editorial studio photograph. STRICT FACELOCK: exact facial identity must be preserved from the uploaded reference image. Subject wearing black medical scrubs, no logos or text. Waist-up portrait, subject positioned slightly off-centre, looking softly towards the camera with a relaxed, self-assured expression. Face and eyes in perfect sharp focus, very subtle optical depth in the background only. Beautiful diffused studio lighting, flattering highlights, rich charcoal shadows, vintage 35mm film grain, natural skin texture and sophisticated editorial atmosphere.`,
  },
  {
    id: "bl-17", name: "The Strong Silhouette", hasColour: false,
    promptTemplate: `Hyper-realistic monochrome fashion editorial studio portrait. ABSOLUTE FACELOCK, preserve the exact original face and facial proportions. Black medical scrubs, no logos or writing. Waist-up, standing with arms crossed loosely, body slightly angled, head held naturally high, confident expression. Strong directional studio lighting from above and one side, with a gentle frontal fill to ensure the face remains flattering and fully recognisable. Deep black background, sculptural shadows, rich blacks, vintage film aesthetic, detailed fabric texture and powerful magazine-quality photography.`,
  },
  {
    id: "bl-18", name: "The Intimate Portrait", hasColour: false,
    promptTemplate: `Hyper-realistic black-and-white editorial studio portrait. STRICT FACELOCK, exact identity preservation from the uploaded photograph. Subject wearing black medical scrubs without branding. Waist-up, leaning gently against a dark studio wall, head turned towards the camera, relaxed shoulders and thoughtful direct gaze. Soft side lighting creates beautiful dimension across the face without harsh shadows. Natural skin texture, subtle analogue grain, deep charcoal backdrop, classic British editorial photography, intimate, understated and exceptionally realistic.`,
  },
  {
    id: "bl-19", name: "The Light Catcher", hasColour: false,
    promptTemplate: `Hyper-realistic black-and-white studio fashion portrait. STRICT FACELOCK: preserve the exact uploaded facial identity, no changes to facial features, age or proportions. Subject in black medical scrubs, no logos or text. Waist-up, face turned slightly towards a large studio light source, eyes looking just beyond the camera. Beautiful luminous highlights in the eyes, soft flattering illumination across the face, gentle shadows around the cheekbones. Rich black backdrop, authentic 35mm film grain, elegant monochrome tonal range, exceptional natural detail and timeless editorial sophistication.`,
  },
  {
    id: "bl-20", name: "The Final Wind Portrait", hasColour: false,
    promptTemplate: `Hyper-realistic black-and-white luxury editorial studio portrait, inspired by iconic 1960s British fashion photography and David Bailey's unmistakable portrait aesthetic. ABSOLUTE FACELOCK: use the uploaded reference as the sole facial identity source. Preserve the exact face, bone structure, eyes, nose, lips, jawline, natural expression, age and skin texture. No beautification, no artificial smoothing, no facial modification. Subject wearing fitted black medical scrubs, no logos or text. Waist-up, standing with shoulders slightly angled, head turned towards the lens, intense confident gaze. Powerful studio fan creating beautiful flowing movement through the hair, strands lifting and sweeping across the dark background while keeping the entire face visible. Exceptionally flattering directional facial lighting, soft fill, sculptural cheekbone highlights, deep black seamless studio background. Authentic vintage 35mm film, rich silver gelatin tones, subtle organic grain, extraordinary clothing and skin detail. A striking final image for a luxury editorial campaign. Pure photographic realism.`,
  },
];

// ─── ROCK n ROLL GRANNY folder ─────────────────────────────────────────────
// Ten black and white 9:16 rock and roll portraits. The character lock is pasted first on every prompt,
// then one pose, exactly as written in her prompt sheet.
const ROCK_GRANNY_LOCK = `Use the attached photograph as the identity reference. Keep the same woman throughout the series, preserving her facial structure, apparent age, natural skin texture and distinctive platinum-blonde, side-swept Hollywood waves. Keep her oversized black sunglasses, nose hoop, black leather biker jacket, large hoop earrings, layered chains with a coin pendant, stacked bracelets, dark statement ring and long manicured nails. She is smoking one lit cigarette, with a fine trail of smoke that leaves her features clear. Shoot in rich black and white, with deep blacks, luminous hair, realistic leather texture and subtle 35mm grain. Create one standalone vertical 9:16 portrait with a single subject. Exclude text, logos, borders, panels and collages.`;

export const ROCK_GRANNY_PRESETS: PhotoStudioPreset[] = [
  {
    id: "rg-01", name: "The woman in the doorway", hasColour: false,
    promptTemplate: `${ROCK_GRANNY_LOCK}\n\nFull-length portrait outside a closed music venue. She leans one shoulder against the doorframe, ankles crossed, one hand tucked into her jacket pocket and the cigarette held loosely by her thigh. Her chin is slightly lowered towards the camera. A bare light above the doorway catches the wave in her hair and the metal on her jacket. Frame her on the right, with a dark stretch of wall on the left for Story text.`,
  },
  {
    id: "rg-02", name: "Backstage, five minutes to curtain", hasColour: false,
    promptTemplate: `${ROCK_GRANNY_LOCK}\n\nPhotograph her seated sideways on a low flight case, leaning forward with one elbow resting on her knee. She holds the cigarette just below her chin and turns her head towards a sound off-camera. Shoot at seated eye level. A strip of stage light cuts across her cheek and the toe of one boot. Coiled cables and a velvet curtain fall softly out of focus behind her.`,
  },
  {
    id: "rg-03", name: "The laugh she couldn’t hold in", hasColour: false,
    promptTemplate: `${ROCK_GRANNY_LOCK}\n\nTight waist-up portrait caught mid-laugh, head tipped back and shoulders relaxed. Her free hand grips the edge of a diner table. Her cigarette hand drops well away from her face, bracelets slipping towards her wrist. Use direct flash and a softly lit booth behind her. Give the shot the timing of a friend who caught her half a second before she composed herself.`,
  },
  {
    id: "rg-04", name: "Over the shoulder", hasColour: false,
    promptTemplate: `${ROCK_GRANNY_LOCK}\n\nCatch her halfway down a wet alley, walking away with her shoulders facing down the street. She turns her head back towards the lens, showing just enough of her face to recognise her. The cigarette hangs at her side as she walks. A single streetlight picks out the blonde curls and the seam across her leather jacket. Place her on the right, with rain-dark brick on the left.`,
  },
  {
    id: "rg-05", name: "The slow exhale", hasColour: false,
    promptTemplate: `${ROCK_GRANNY_LOCK}\n\nTight side-profile portrait against a black studio backdrop. She lifts her chin slightly and exhales a thin ribbon of smoke into the open space in front of her. The cigarette is lowered to chest height. Light her from behind so the edge of her blonde waves, nose hoop and earring catch the light. Keep the profile sharp and leave space in the direction she’s looking.`,
  },
  {
    id: "rg-06", name: "The passenger seat", hasColour: false,
    promptTemplate: `${ROCK_GRANNY_LOCK}\n\nShoot through the open passenger window of a parked vintage car. She sits angled towards the door, elbow on the window ledge, cigarette held outside the car. Her other hand hooks casually into her jacket lapel. She looks straight towards the camera through her sunglasses. Let the window frame crop the portrait naturally, with a little light on the chrome and the top of her hair.`,
  },
  {
    id: "rg-07", name: "In the dressing-room mirror", hasColour: false,
    promptTemplate: `${ROCK_GRANNY_LOCK}\n\nPhotograph her from behind and slightly to one side as she sits at a dressing table. Show her face clearly in one mirror reflection, with her actual shoulder soft in the foreground. She leans in to adjust a hoop earring with one hand while holding the cigarette low and away from her hair with the other. A row of warm dressing-room bulbs renders as soft white circles in the monochrome image.`,
  },
  {
    id: "rg-08", name: "The record-shop regular", hasColour: false,
    promptTemplate: `${ROCK_GRANNY_LOCK}\n\nThree-quarter portrait of her standing at a record bin, weight shifted onto one hip. One hand draws a vinyl sleeve halfway out of the rack. She holds the cigarette out to the side and lifts her chin towards the camera as if she’s just been interrupted. Use a wide editorial crop with blurred shelves, unlettered sleeves and a strong shaft of window light.`,
  },
  {
    id: "rg-09", name: "Into the wind", hasColour: false,
    promptTemplate: `${ROCK_GRANNY_LOCK}\n\nFull-length portrait from a slightly low angle on a rooftop. She stands feet apart, turning her body into the wind. One hand grips the collar of her leather jacket and the other holds the cigarette low by her side. Her blonde waves lift away from her face, with the sunglasses and nose hoop clearly visible. Keep the skyline low and leave open sky above her for a headline.`,
  },
  {
    id: "rg-10", name: "The last frame of the night", hasColour: false,
    promptTemplate: `${ROCK_GRANNY_LOCK}\n\nClose portrait at a near-empty bar. She leans sideways on the counter, resting her temple against the knuckles of her free hand. Her cigarette hand hangs past the counter edge in the foreground, showing her rings and stacked bracelets. Give her a small, lopsided smile, as if someone has just asked whether she’s ready to go home. Use one overhead pool of light, dark reflections and soft grain.`,
  },
];

// ─── ROCK n ROLL GRANNY COLOUR folder ──────────────────────────────────────
// The colour sister of the black and white set: same woman, same look, ten new scenes in rich true-to-life colour.
const ROCK_GRANNY_COLOUR_LOCK = `Use the attached photograph as the identity reference. Keep the same woman throughout the series, preserving her facial structure, apparent age, natural skin texture and distinctive platinum-blonde, side-swept Hollywood waves. Keep her oversized black sunglasses, nose hoop, black leather biker jacket, large hoop earrings, layered chains with a coin pendant, stacked bracelets, dark statement ring and long manicured nails. She is smoking one lit cigarette, with a fine trail of smoke that leaves her features clear. Shoot in rich, true-to-life colour with natural skin tones, luminous platinum hair, realistic leather texture and subtle 35mm film grain. Create one standalone vertical 9:16 portrait with a single subject. Exclude text, logos, borders, panels and collages.`;

export const ROCK_GRANNY_COLOUR_PRESETS: PhotoStudioPreset[] = [
  {
    id: "rgc-01", name: "The tour bus window", hasColour: false,
    promptTemplate: `${ROCK_GRANNY_COLOUR_LOCK}\n\nWaist-up portrait of her sitting in a worn tour bus seat, turned towards the window with one boot propped on the seat opposite. She rests the cigarette hand on the window ledge and looks back at the camera over the top of her sunglasses. Late afternoon sun floods through the glass in warm amber, with the dusty road and a soft blur of passing fields behind her. Leave clean space on the left for Story text.`,
  },
  {
    id: "rgc-02", name: "Neon on the pavement", hasColour: false,
    promptTemplate: `${ROCK_GRANNY_COLOUR_LOCK}\n\nFull-length portrait on a wet city pavement at night, leaning back against a lamp post with one knee bent and a boot flat against the pole. The cigarette is held low and loose. Pink and electric blue neon from a bar window spills across the leather jacket and reflects in the puddles at her feet. Her chin is raised and her expression is unbothered. Keep the signage out of focus and unreadable.`,
  },
  {
    id: "rgc-03", name: "The festival field", hasColour: false,
    promptTemplate: `${ROCK_GRANNY_COLOUR_LOCK}\n\nTight waist-up portrait caught mid-laugh in a festival field at golden hour, head thrown back, a paper wristband on her wrist beside the stacked bracelets. The cigarette hand is held out to one side, away from her face. Soft focus behind her shows bunting, a distant stage and a sea of happy blurred people. Warm low sun rims her platinum waves with light. Mud on her boots is just visible at the edge of the frame.`,
  },
  {
    id: "rgc-04", name: "The launderette at midnight", hasColour: false,
    promptTemplate: `${ROCK_GRANNY_COLOUR_LOCK}\n\nFull-length portrait of her sitting on top of a row of washing machines in an empty launderette, legs crossed at the ankle and swinging, one hand flat beside her on the machine. The cigarette is held lazily away from the machines. Cool green-white strip lighting overhead contrasts with the warm glow of her skin and the jet black of her jacket. Rows of round machine doors glow softly behind her. Shoot at eye level with a slightly wide lens.`,
  },
  {
    id: "rgc-05", name: "Sunset on the bonnet", hasColour: false,
    promptTemplate: `${ROCK_GRANNY_COLOUR_LOCK}\n\nThree-quarter portrait of her perched on the bonnet of a cherry-red vintage car parked on an empty desert road at sunset. She leans back on one hand, the other holding the cigarette away from her body, boots crossed in front of her. The sky is peach, tangerine and violet. A low sun backlights her platinum waves. Frame her on the left with open road stretching away on the right.`,
  },
  {
    id: "rgc-06", name: "The guitar shop", hasColour: false,
    promptTemplate: `${ROCK_GRANNY_COLOUR_LOCK}\n\nThree-quarter portrait of her standing in a guitar shop, one hand resting on the neck of an electric guitar on the wall, the cigarette held out to the side. Rows of guitars in cherry, sunburst and turquoise fill the blurred wall behind her, with no brand names or lettering visible. She tilts her head and gives the camera a knowing look. Warm tungsten shop lighting with one shaft of daylight from the door catching her hair.`,
  },
  {
    id: "rgc-07", name: "The red velvet booth", hasColour: false,
    promptTemplate: `${ROCK_GRANNY_COLOUR_LOCK}\n\nWaist-up portrait of her slouched in a deep red velvet booth in a dim club, one arm stretched along the back of the seat. The cigarette hand rests on the table beside a flickering candle in a glass holder. Warm candlelight lifts her cheekbones and the gold of her chains against the rich red velvet. A soft haze hangs in the room. She looks straight into the lens with a slow, amused half-smile.`,
  },
  {
    id: "rgc-08", name: "The seaside arcade", hasColour: false,
    promptTemplate: `${ROCK_GRANNY_COLOUR_LOCK}\n\nWaist-up portrait of her standing at a seaside arcade, one hand resting on the glass of a pinball machine, the cigarette held away from it. Coloured arcade lights wash across her face in pink, yellow and turquoise. The machines behind her blur into a sparkle of bokeh, with no readable text or logos. She glances at the camera sideways with her chin dipped, caught mid-game.`,
  },
  {
    id: "rgc-09", name: "The flyer wall", hasColour: false,
    promptTemplate: `${ROCK_GRANNY_COLOUR_LOCK}\n\nFull-length portrait of her leaning against a brick wall plastered with layers of torn, colourful gig flyers, all blank or abstract with no readable words. One boot is flat against the wall, one hand in her jacket pocket, the cigarette held at her hip. Bright mid-morning sun throws a crisp shadow of her silhouette across the paper and brick. Her expression is cool and a little mischievous. Frame her on the right with the busiest part of the wall behind her.`,
  },
  {
    id: "rgc-10", name: "Golden hour on the fire escape", hasColour: false,
    promptTemplate: `${ROCK_GRANNY_COLOUR_LOCK}\n\nPortrait from slightly above of her sitting on the iron steps of a city fire escape, elbows on her knees, looking down into the lens. The cigarette dangles from her fingers between her knees, rings and stacked bracelets clearly visible. A golden hour sky glows behind her over a skyline of rooftops, warming her skin and setting her platinum hair alight. Keep the background soft and the expression relaxed and a little wistful.`,
  },
];

export const MIX_PRESETS: PhotoStudioPreset[] = [
  // Set 1: clinical, always black scrubs
  {
    id: "mx-01", name: "Clinical Standing Wide", hasColour: false,
    promptTemplate: `A woman from the reference photo standing in a bright, clean clinical treatment room, waist-up wide shot, hands relaxed in front of her, warm professional smile. She is wearing fitted black medical scrubs, entirely black. Clinical background with a treatment couch, white walls and soft clinical lighting. ${MIX_SUFFIX}`,
  },
  {
    id: "mx-02", name: "Clinical Seated Stool", hasColour: false,
    promptTemplate: `A woman from the reference photo seated on a clinic stool beside a treatment couch, body turned slightly to camera, calm and welcoming. She is wearing fitted black medical scrubs, entirely black. Clean clinical background, white cabinetry, soft natural window light. ${MIX_SUFFIX}`,
  },
  {
    id: "mx-03", name: "Clinical Corridor Walk", hasColour: false,
    promptTemplate: `A woman from the reference photo walking along a bright, clean clinic corridor towards the camera, holding a tablet, mid stride and smiling. She is wearing fitted black medical scrubs, entirely black. Clinical background with white walls and clean flooring, softly blurred. ${MIX_SUFFIX}`,
  },
  {
    id: "mx-04", name: "Clinical Close Crop", hasColour: false,
    promptTemplate: `A woman from the reference photo in a head and shoulders close crop, direct friendly gaze to camera. She is wearing fitted black medical scrubs, entirely black. Softly blurred clinical background, bright clean even lighting. ${MIX_SUFFIX}`,
  },
  // Set 2: jeans and a luxury shirt
  {
    id: "mx-05", name: "Jeans and Silk Shirt Standing", hasColour: false,
    promptTemplate: `A woman from the reference photo standing in a bright modern interior, three-quarter length shot, easy confident stance, natural smile. She is wearing well fitted dark blue straight leg jeans and a luxury silk shirt with a relaxed open collar. Minimal fine gold jewellery. ${MIX_SUFFIX}`,
  },
  {
    id: "mx-06", name: "Jeans and Silk Shirt Armchair", hasColour: false,
    promptTemplate: `A woman from the reference photo seated in a velvet armchair, legs crossed, relaxed and smiling at camera. She is wearing well fitted dark blue straight leg jeans and a luxury silk shirt. Elegant lounge interior with soft natural window light. ${MIX_SUFFIX}`,
  },
  {
    id: "mx-07", name: "Jeans and Silk Shirt Desk Lean", hasColour: false,
    promptTemplate: `A woman from the reference photo leaning against the edge of a styled desk, arms relaxed, mid laugh. She is wearing well fitted dark blue straight leg jeans and a luxury silk shirt with sleeves gently rolled. Bright refined workspace background, softly blurred. ${MIX_SUFFIX}`,
  },
  {
    id: "mx-08", name: "Jeans and Silk Shirt Close Crop", hasColour: false,
    promptTemplate: `A woman from the reference photo in a head and shoulders close crop, warm direct gaze, wearing a luxury silk shirt with a soft open collar and fine gold jewellery. Clean softly blurred neutral interior background, soft natural light. ${MIX_SUFFIX}`,
  },
  // Set 3: seasonal, month and style chosen at generation time
  {
    id: "mx-09", name: "Seasonal Wide Scene", hasColour: false,
    promptTemplate: `A woman from the reference photo, full scene wide shot showing the whole setting around her, relaxed natural pose. [MIX STYLE] [MIX SEASON] [MIX OUTFIT] ${MIX_SUFFIX}`,
  },
  {
    id: "mx-10", name: "Seasonal Waist Up", hasColour: false,
    promptTemplate: `A woman from the reference photo, waist-up shot, caught naturally in the moment, looking towards the camera with a warm expression. [MIX STYLE] [MIX SEASON] [MIX OUTFIT] ${MIX_SUFFIX}`,
  },
  {
    id: "mx-11", name: "Seasonal Candid Side Angle", hasColour: false,
    promptTemplate: `A woman from the reference photo, candid shot from a slight side angle, not looking at the camera, absorbed in what she is doing. [MIX STYLE] [MIX SEASON] [MIX OUTFIT] ${MIX_SUFFIX}`,
  },
  {
    id: "mx-12", name: "Seasonal Close Crop", hasColour: false,
    promptTemplate: `A woman from the reference photo, head and shoulders close crop, direct friendly gaze, soft depth of field. [MIX STYLE] [MIX SEASON] [MIX OUTFIT] ${MIX_SUFFIX}`,
  },
  // Set 4: black jumper, black jeans, luxury
  {
    id: "mx-13", name: "Black Jumper Standing", hasColour: false,
    promptTemplate: `A woman from the reference photo standing in an elegant modern interior, three-quarter length shot, confident and relaxed. She is wearing a luxury black cashmere jumper and black jeans, entirely black, with minimal fine gold jewellery. Refined neutral background, soft natural light. ${MIX_SUFFIX}`,
  },
  {
    id: "mx-14", name: "Black Jumper Sofa", hasColour: false,
    promptTemplate: `A woman from the reference photo seated on a cream sofa, one arm resting along the back, relaxed and smiling. She is wearing a luxury black cashmere jumper and black jeans, entirely black. Luxury lounge interior, soft window light. ${MIX_SUFFIX}`,
  },
  {
    id: "mx-15", name: "Black Jumper Walking", hasColour: false,
    promptTemplate: `A woman from the reference photo walking towards the camera along a bright, elegant hallway, mid stride and smiling. She is wearing a luxury black cashmere jumper and black jeans, entirely black. Softly blurred refined interior background. ${MIX_SUFFIX}`,
  },
  {
    id: "mx-16", name: "Black Jumper Close Crop", hasColour: false,
    promptTemplate: `A woman from the reference photo in a head and shoulders close crop, warm direct gaze, wearing a luxury black cashmere jumper with fine gold jewellery. Soft neutral blurred background, soft natural light. ${MIX_SUFFIX}`,
  },
];

const DEFAULT_CASUAL_OUTFIT = "a fitted black t-shirt";

// Added to every prompt that works from a reference photo so the face always matches the person.
export const FACE_LOCK = "Hyper-realistic, true to life photograph with natural unretouched skin texture and visible pores, no airbrushing or beauty filter. Strict face lock: the face, features and expression must match the uploaded reference photo exactly.";

// Appended to every AI Photo Studio prompt in every section, so every image is hyper realistic and reads as a real photograph.
export const STUDIO_REALISM = "Hyper-realistic. This must look like a real photograph taken by a working photographer on a real camera, not an AI image. Use the reference photo as the exact reference for the face: do not beautify, smooth, slim, rejuvenate or retouch, and keep visible pores, fine lines, uneven skin tone, flyaway hair and slight asymmetry. Natural sensor or film grain, believable depth of field, light that comes from real sources in the scene, slightly imperfect focus and exposure, realistic fabric creases, hands with the correct number of fingers. No glossy plastic or waxy skin, no airbrushed finish, no HDR look, no heavy cinematic grading, no perfect symmetry, no CGI or illustration look, no text or watermark unless the scene asks for it.";

export function buildPhotoStudioPrompt(preset: PhotoStudioPreset, colour?: string, aspectRatio = "3:4", vars?: { xmasColour?: string; colour?: string; name?: string; skills?: string; knownAs?: string; hairColour?: string; number?: string; numberColour?: string; word?: string; wordColour?: string; outfit?: string; detail?: string; detail?: string; studioColour?: string; scrubColour?: string; customText?: string; monochrome?: boolean; month?: string; mixStyle?: string; scrubs?: string }): string {
  let prompt = preset.promptTemplate;
  if (preset.defaultDetail) prompt = prompt.replace(/\[DETAIL\]/g, vars?.detail?.trim() || preset.defaultDetail);
  if (MIX_SEASONAL_IDS.includes(preset.id)) {
    const mix = mixSeasonText(vars?.month, vars?.mixStyle);
    prompt = prompt.replace("[MIX STYLE]", mix.styleText).replace("[MIX SEASON]", mix.seasonText).replace("[MIX OUTFIT]", mix.outfitText);
  }
  if (MIX_SHIRT_IDS.includes(preset.id) && vars?.outfit?.trim()) {
    prompt = prompt.replace(/luxury silk shirt/g, `luxury ${vars.outfit.trim()} silk shirt`);
  }
  if (MIX_SCRUB_IDS.includes(preset.id) && vars?.scrubs?.trim()) {
    const c = vars.scrubs.trim();
    prompt = prompt.replace(/black medical scrubs, entirely black/g, `${c} medical scrubs, entirely ${c}`);
  }
  if (preset.hasCustomText && vars?.customText?.trim()) {
    prompt = `${vars.customText.trim()}\n\nMaintain their exact facial features, skin tone, body shape, and likeness from the reference photo. Must look physically believable and naturally photographed, not CGI or illustrated, natural imperfections, realistic depth, tactile textures, subtle sensor grain, true to life reflections and lighting.`;
  }
  let resolvedScrubColour = "";
  if (preset.hasColour) {
    resolvedScrubColour = colour?.trim() || "navy blue";
    prompt = prompt.replace(/\[COLOUR\]/g, resolvedScrubColour);
  }
  let resolvedBgColour = "";
  if (vars) {
    if (vars.colour?.trim()) {
      resolvedBgColour = vars.colour.trim();
      prompt = prompt.replace(/\[COLOUR\]/g, resolvedBgColour);
    }
    if (vars.name?.trim()) prompt = prompt.replace(/\[NAME\]/g, vars.name.trim());
    if (vars.hairColour?.trim()) prompt = prompt.replace(/\[HAIR COLOUR\]/g, vars.hairColour.trim());
    if (vars.knownAs?.trim()) prompt = prompt.replace(/\[KNOWN AS DESCRIPTION\]/g, vars.knownAs.trim());
    if (vars.number?.trim()) prompt = prompt.replace(/\[NUMBER\]/g, vars.number.trim());
    if (vars.numberColour?.trim()) prompt = prompt.replace(/\[NUMBER COLOUR\]/g, vars.numberColour.trim());
    if (vars.word?.trim()) prompt = prompt.replace(/\[WORD\]/g, vars.word.trim());
    if (vars.wordColour?.trim()) prompt = prompt.replace(/\[WORD COLOUR\]/g, vars.wordColour.trim());
    if (vars.outfit?.trim()) prompt = prompt.replace(/\[OUTFIT\]/g, vars.outfit.trim());
    if (vars.studioColour?.trim()) prompt = prompt.replace(/\[STUDIO COLOUR\]/g, vars.studioColour.trim());
    prompt = prompt.replace(/\[XMAS COLOUR\]/g, vars.xmasColour?.trim() || "red");
    if (vars.scrubColour?.trim()) prompt = prompt.replace(/\[SCRUB COLOUR\]/g, vars.scrubColour.trim());
    const rows = (vars.skills || "").split(/\n/).map((x) => x.trim()).filter(Boolean).join(", ");
    if (rows) prompt = prompt.replace(/\[SKILL LABEL\]: \[SKILL VALUE\]/g, rows);
  }
  let outfitEmphasis = "";
  if (preset.hasOutfit) {
    const chosenOutfit = vars?.outfit?.trim() || DEFAULT_CASUAL_OUTFIT;
    prompt = prompt.replace(/\[OUTFIT\]/g, chosenOutfit);
    outfitEmphasis = `\n\nThe outfit is critical: she must be wearing ${chosenOutfit}, and the outfit must be entirely black, true jet black with no other colour, no logos and no prints. Do not swap it for a different garment.${resolvedBgColour ? "" : " Only the office and background are hot pink, her clothing stays black."}`;
  }
  const ratioDescription =
    preset.id.startsWith("rw-") || aspectRatio === "3:2" ? "a landscape 3:2 orientation (wider than tall)" :
    aspectRatio === "9:16" ? "a vertical 9:16 portrait orientation (tall and narrow)" :
    aspectRatio === "3:4" ? "a 3:4 portrait orientation" :
    "a square 1:1 format";
  const colourEmphasis = resolvedScrubColour
    ? `\n\nThe outfit colour is critical: the scrubs must be rendered in ${resolvedScrubColour}, exactly that colour and no other. Do not default to navy, black or any other colour, do not mute or desaturate it, do not let lighting shift it towards a different hue. Before finishing the image, check the scrub colour matches ${resolvedScrubColour}.`
    : "";
  const bgEmphasis = resolvedBgColour
    ? `\n\nBackground instruction, this overrides anything else said about the backdrop above: replace the entire background behind the subject with a flat, solid, single block of colour in ${resolvedBgColour}. No studio grey, no black, no gradient, no texture, no vignette, just one flat solid ${resolvedBgColour} fill from edge to edge behind the subject. Before finishing the image, check the background colour matches ${resolvedBgColour} exactly.`
    : "";
  const monoEmphasis = vars?.monochrome
    ? `\n\nRender the entire finished image in monochrome black and white. Rich greyscale tones, proper contrast and shadow detail, no colour anywhere in the image at all, including skin, outfit and background.`
    : "";
  const faceLock = /strict face lock/i.test(prompt) ? "" : `\n\n${FACE_LOCK}`;
  return `${prompt}${faceLock}\n\n${STUDIO_REALISM}\n\nCompose the image in ${ratioDescription}.${outfitEmphasis}${colourEmphasis}${bgEmphasis}${monoEmphasis}\n\n${PHOTO_STUDIO_NEGATIVE}`;
}

// Pure text-to-image generation with no reference photo at all — used by the
// "Generate without a photo" mode so Vanessa can produce genuinely faceless
// content (e.g. "a woman looking stressed at a desk") without needing a
// client photo on file. No likeness-preservation clause, since there's no
// person's photo to preserve.
export function buildTextOnlyPrompt(customText: string, aspectRatio = "3:4"): string {
  const ratioDescription =
    aspectRatio === "9:16" ? "a vertical 9:16 portrait orientation (tall and narrow)" :
    aspectRatio === "3:4" ? "a 3:4 portrait orientation" :
    "a square 1:1 format";
  return `${customText.trim()}\n\nPhotorealistic, professionally photographed, natural lighting and depth of field, true-to-life textures and detail, not CGI or illustrated.\n\n${STUDIO_REALISM.replace(/ Use the reference photo as the exact reference for the face: do not beautify, smooth, slim, rejuvenate or retouch, and keep/, " Keep")}\n\nCompose the image in ${ratioDescription}.\n\n${PHOTO_STUDIO_NEGATIVE}`;
}

export function buildCustomTextWithPhotoPrompt(customText: string, aspectRatio = "3:4"): string {
  const ratioDescription =
    aspectRatio === "9:16"
      ? "a vertical 9:16 portrait orientation (tall and narrow)"
      : aspectRatio === "3:4"
        ? "a 3:4 portrait orientation"
        : "a square 1:1 format";
  return `${customText.trim()}

${/strict face lock/i.test(customText) ? "" : FACE_LOCK + "\n\n"}Maintain their exact facial features, skin tone, body shape, and likeness from the reference photo. Must look physically believable and naturally photographed, not CGI or illustrated, natural imperfections, realistic depth, tactile textures, subtle sensor grain, true to life reflections and lighting.

Photorealistic, professionally photographed, natural lighting and depth of field, true-to-life textures and detail, not CGI or illustrated.

${STUDIO_REALISM}

Compose the image in ${ratioDescription}.

${PHOTO_STUDIO_NEGATIVE}`;
}

// Cartoon characters for the Comic Strip tool. Deliberately NOT photorealistic:
// the standard builders above force a photographic look, so this has its own.
export function buildCartoonPrompt(customText: string, aspectRatio = "3:4", withPhoto = true, redraw = false): string {
  const ratioDescription =
    aspectRatio === "9:16" ? "a vertical 9:16 orientation" :
    aspectRatio === "3:4" ? "a 3:4 portrait orientation" :
    "a square 1:1 format";
  const likeness = redraw
    ? "The reference image is already the cartoon character. Redraw exactly the same character: identical face, hair, skin tone, glasses, outfit and art style. Change only the facial expression and pose as described above."
    : withPhoto
    ? "Turn the person in the reference photo into a cartoon version of themselves. Keep what makes them recognisable: hairstyle, hair colour, skin tone, face shape, glasses or other distinguishing features. Flatter them gently, never mock them."
    : "Invent a fresh, friendly cartoon character.";
  return `${customText.trim()}\n\n${likeness}\n\nArt style: bold pop-art comic book illustration, in the manner of classic 1960s pop-art comics. Confident black ink outlines of varying weight, flat saturated colour, Ben-Day halftone dot shading, dramatic cross-hatching, glamorous stylised proportions and expressive eyes and eyebrows. The same character design and the same style every time.\n\nShow the character from the waist up, centred, facing slightly towards the camera, on a completely plain solid white background with nothing else in the frame. No text, no lettering, no speech bubbles, no captions, no logos, no watermark, no borders. Compose in ${ratioDescription}.`;
}

// ─── Men's Studio — 10 presets ─────────────────────────────────────────────

export const MEN_STUDIO_PRESETS: PhotoStudioPreset[] = [
  {
    id: "ms-01",
    name: "Luxury Medical Executive Portrait",
    hasColour: false,
    promptTemplate: `Ultra-realistic medium-format editorial portrait of a distinguished male medical professional. Same facial features, skin tone, and likeness as the reference photo. He wears a perfectly tailored crisp white button-down shirt with dark premium denim jeans, standing confidently in a minimalist high-end studio environment. Waist-up centered composition with subtle negative space, luxury magazine cover framing. Visible pores and realistic skin texture, subtle peach fuzz, natural tonal variation, hydrated complexion with dimensional realism, RAW unedited skin detail. Clean professional grooming, natural strand separation, subtle texture, realistic volume, soft flyaways visible under studio light. Structured cotton shirt with realistic stitching, fabric tension around shoulders, subtle wrinkles, premium denim texture with authentic weave detail. Relaxed shoulders, one hand in pocket, direct confident gaze, approachable leadership presence, natural asymmetry. Seamless warm gray luxury studio backdrop with subtle gradient. Large octabox key light, controlled rim lighting, soft bounce fill, dimensional facial sculpting, realistic shadow transitions, subtle catchlights. Premium editorial color grading, luxury neutral tones, refined contrast, realistic skin rendering, medium-format tonality. 85mm lens, f/4, ultra-high resolution RAW capture, tack-sharp facial detail with smooth depth falloff. Must look physically believable and naturally photographed, not CGI. Preserve realistic skin texture, authentic lighting behavior, believable material rendering, grounded anatomy, natural imperfections, realistic depth, tactile textures, subtle sensor grain, true-to-life reflections.`,
  },
  {
    id: "ms-02",
    name: "Forbes-Style Healthcare Leader",
    hasColour: false,
    promptTemplate: `Premium studio editorial portrait of a respected male medical specialist, same facial features and likeness as the reference photo. He wears a crisp white shirt tucked into fitted blue jeans, conveying expertise and trustworthiness. Three-quarter portrait with slight angle toward camera, executive magazine style. Hasselblad X2D aesthetic, 90mm lens, f/5.6. Visible pores and realistic skin texture, subtle under-eye texture, natural skin luminosity, realistic facial contours. Hair professionally styled with realistic texture and natural shine, individual strands visible. Luxurious cotton poplin shirt with clean collar structure, premium denim with visible stitching and realistic folds. Arms folded naturally, confident yet approachable expression, leadership energy without appearing corporate. Dark charcoal seamless studio backdrop. Dramatic editorial key light, subtle edge lighting, controlled contrast, sculpted cheekbone highlights, realistic falloff. High-end business publication aesthetic, rich tonal depth, luxury contrast curve. Must look physically believable and naturally photographed, not CGI.`,
  },
  {
    id: "ms-03",
    name: "GQ Healthcare Innovator Portrait",
    hasColour: false,
    promptTemplate: `Cinematic chest-up portrait of a modern male physician, same facial features and likeness as the reference photo. He wears an open-collar white shirt and tailored jeans, photographed for a luxury magazine feature. Tight cinematic crop with full-frame DSLR aesthetic, 105mm portrait lens, f/2.8. RAW skin texture, visible pores, realistic gloss on skin, natural complexion variation. Slightly relaxed hair styling, natural volume, subtle texture illuminated by edge light. Crisp shirt collar, realistic cotton weave, authentic denim structure, dimensional fabric folds. Calm confidence, subtle smile, strong eye contact, relaxed posture. Deep matte black luxury studio environment. Single large soft source with dramatic negative fill, cinematic facial modeling, realistic catchlights. Luxury fashion editorial grade, rich blacks, clean whites, realistic skin tones. Must look physically believable and naturally photographed, not CGI.`,
  },
  {
    id: "ms-04",
    name: "Modern Medical Icon",
    hasColour: false,
    promptTemplate: `Full-body studio portrait of a highly accomplished male medical professional with architectural symmetry, same facial features and likeness as the reference photo. He wears a fitted white shirt with sleeves slightly rolled and premium blue jeans. Medium-format portrait capture, 110mm lens, f/4.5. Visible pores and realistic skin texture, natural skin depth, subtle facial texture retention. Natural hair styling with realistic volume and strand definition. Crisp cotton shirt with rolled cuffs, realistic fabric tension, premium denim texture. Standing naturally with one hand adjusting cuff, confident editorial posture. Bright luxury studio with soft off-white seamless backdrop. Large overhead softbox combined with side fill, luxury fashion campaign lighting, subtle highlights on fabric. High-key luxury editorial grading, clean whites, refined contrast. Must look physically believable and naturally photographed, not CGI.`,
  },
  {
    id: "ms-05",
    name: "Healthcare Visionary Cover Shoot",
    hasColour: false,
    promptTemplate: `Magazine cover upper-body portrait of an influential male medical professional, same facial features and likeness as the reference photo. He wears a tailored white dress shirt and dark denim jeans. 85mm lens, f/3.2, ultra-realistic studio editorial photography. Visible pores, realistic skin depth, subtle peach fuzz, natural facial texture. Professional grooming with natural movement and strand separation. Structured white shirt with visible cotton fibers, realistic folds and seams, luxury denim texture. Direct eye contact, hands relaxed, composed confidence. Elegant stone-gray studio backdrop. Beauty dish key light combined with large fill source, sculpted shadows, editorial contrast. Prestige magazine color grading, realistic highlights and tonal separation. Must look physically believable and naturally photographed, not CGI.`,
  },
  {
    id: "ms-06",
    name: "Minimalist Luxury Portrait",
    hasColour: false,
    promptTemplate: `Symmetrical seated portrait of an experienced male doctor on a simple designer chair, same facial features and likeness as the reference photo. He wears a crisp white shirt and jeans. Medium-format camera, 100mm lens, f/5. RAW skin texture, visible pores, realistic tonal variation, dimensional facial rendering. Natural hair texture with realistic shine and volume. Premium cotton shirt with authentic fabric creases, realistic denim construction. Hands lightly clasped, calm confidence, approachable demeanor. Monochromatic luxury studio set. Soft directional key light with subtle rim separation and realistic shadow gradients. Luxury monochromatic editorial palette. Must look physically believable and naturally photographed, not CGI.`,
  },
  {
    id: "ms-07",
    name: "Contemporary Healthcare Authority",
    hasColour: false,
    promptTemplate: `Standing three-quarter portrait of a modern male physician with generous negative space, same facial features and likeness as the reference photo. He wears a white shirt and fitted jeans, photographed for a healthcare leadership campaign. 135mm lens, f/4, ultra-sharp studio portraiture. Visible pores, natural skin texture, realistic facial detail and dimensionality. Soft hair texture, realistic grooming, subtle strand definition. Crisp shirt structure, visible stitching, luxury denim texture. Relaxed confidence, natural hand placement, thoughtful expression. Neutral taupe gradient backdrop. Large side softbox, subtle reflector fill, realistic studio contrast. Sophisticated editorial toning with premium skin rendering. Must look physically believable and naturally photographed, not CGI.`,
  },
  {
    id: "ms-08",
    name: "Prestige Medical Campaign",
    hasColour: false,
    promptTemplate: `Full-length luxury campaign portrait of an accomplished male medical professional, same facial features and likeness as the reference photo. He wears a pristine white shirt and designer jeans. Hasselblad editorial portrait aesthetic, 80mm lens, f/4. Visible pores and realistic skin texture, subtle skin sheen, realistic depth. Controlled hair styling with natural movement and texture. Premium shirt construction, realistic draping, authentic denim fabric detail. Walking slightly toward camera, confident natural stride. Seamless luxury studio cyclorama. Fashion campaign lighting with controlled highlights and dimensional shadows. Luxury advertising aesthetic, refined whites and balanced contrast. Must look physically believable and naturally photographed, not CGI.`,
  },
  {
    id: "ms-09",
    name: "Black & White Editorial Doctor Portrait",
    hasColour: false,
    promptTemplate: `Tight black-and-white magazine feature portrait of a distinguished male physician, same facial features and likeness as the reference photo. He wears a white shirt and denim, captured in timeless monochrome. Leica-inspired portrait photography aesthetic, 90mm lens, f/2.8. Extremely detailed skin texture, visible pores, subtle skin variations preserved in monochrome tonal range. Natural hair texture and realistic strand separation. Crisp shirt contrast, textured denim detail translated into monochrome tonality. Quiet confidence, thoughtful gaze, understated authority. Deep textured charcoal studio backdrop. Classic Rembrandt-inspired studio lighting, dimensional shadow sculpting. Rich black-and-white editorial treatment with medium-format tonal depth. Must look physically believable and naturally photographed, not CGI.`,
  },
  {
    id: "ms-10",
    name: "International Medical Thought Leader",
    hasColour: false,
    promptTemplate: `Premium healthcare campaign portrait of an elite male medical professional, slightly off-center composition, same facial features and likeness as the reference photo. He wears a tailored white shirt and luxury denim, projecting intelligence, warmth, and credibility. Ultra-high-end commercial portrait photography, 85mm lens, f/4.5. Visible pores and realistic skin texture, subtle facial details, realistic gloss reflections, dimensional skin rendering. Natural hair texture, controlled volume, realistic strand detail under studio lighting. Crisp cotton shirt with premium tailoring, realistic seams, authentic denim weave and folds. Relaxed posture, genuine confidence, approachable executive presence. Soft gradient studio backdrop transitioning from warm gray to charcoal. Large cinematic key light, elegant rim light separation, realistic reflections, luxury portrait sculpting. Global luxury campaign aesthetic, refined tonal balance, premium magazine finish. Must look physically believable and naturally photographed, not CGI.`,
  },
  // ── Clinical Scrubs ──────────────────────────────────────────────────────
  {
    id: "cs-01",
    name: "Scrubs — Corridor Confidence Walk",
    hasColour: true,
    promptTemplate: `A confident male medical professional in [COLOUR] scrubs walking purposefully down a modern clinic corridor. Natural overhead lighting. Camera straight on. Editorial medical photography. Clean white walls. Sharp detail. Same facial features as reference photo.`,
  },
  {
    id: "cs-02",
    name: "Scrubs — Consultation Desk Authority",
    hasColour: true,
    promptTemplate: `A male doctor in [COLOUR] scrubs seated behind a clean consultation desk, hands folded, direct eye contact with camera. Soft diffused window light. Clinical setting. Professional editorial photography. Same facial features as reference photo.`,
  },
  {
    id: "cs-03",
    name: "Scrubs — Arms Crossed Clinical",
    hasColour: true,
    promptTemplate: `A male medical professional in [COLOUR] scrubs standing arms crossed in a treatment room. Confident posture. Neutral clinical background. Even studio-quality lighting. Editorial healthcare portrait. Same facial features as reference photo.`,
  },
  {
    id: "cs-04",
    name: "Scrubs — Window Lean Natural Light",
    hasColour: true,
    promptTemplate: `A male clinician in [COLOUR] scrubs leaning against a wall beside a large clinical window. Soft natural light from the left. Relaxed but professional expression. Clean background. Editorial portrait. Same facial features as reference photo.`,
  },
  {
    id: "cs-05",
    name: "Scrubs — Reception Stand Lifestyle",
    hasColour: true,
    promptTemplate: `A male healthcare professional in [COLOUR] scrubs standing at a clinic reception counter, looking at camera. Warm but professional tone. Lifestyle healthcare editorial. Bright modern reception space. Same facial features as reference photo.`,
  },
  {
    id: "cs-06",
    name: "Scrubs — Head and Shoulders Clean",
    hasColour: true,
    promptTemplate: `Close head and shoulders portrait of a male clinician in [COLOUR] scrubs. Clean white or light grey background. Studio lighting. Direct confident gaze. Medical professional editorial photography. Same facial features as reference photo.`,
  },
  {
    id: "cs-07",
    name: "Scrubs — Coffee Cup Casual Clinical",
    hasColour: true,
    promptTemplate: `A male doctor in [COLOUR] scrubs holding a coffee cup, relaxed expression, leaning against a clinic wall. Candid professional lifestyle. Warm natural light. Editorial healthcare photography. Same facial features as reference photo.`,
  },
  {
    id: "cs-08",
    name: "Scrubs — Outdoor Clinic Entrance",
    hasColour: true,
    promptTemplate: `A male medical professional in [COLOUR] scrubs standing outside a modern clinic entrance. Soft natural daylight. Arms relaxed at sides. Professional healthcare editorial portrait. Clean architecture in background. Same facial features as reference photo.`,
  },
  {
    id: "cs-09",
    name: "Scrubs — Stethoscope Detail Portrait",
    hasColour: true,
    promptTemplate: `A male clinician in [COLOUR] scrubs with a stethoscope around their neck, half-body portrait. Looking slightly to the side with confidence. Natural clinic lighting. Editorial medical photography. Same facial features as reference photo.`,
  },
  {
    id: "cs-10",
    name: "Scrubs — Treatment Room Seated",
    hasColour: true,
    promptTemplate: `A male doctor in [COLOUR] scrubs seated on a treatment bed in a bright modern clinic room. Relaxed posture, friendly expression. Natural light. Lifestyle editorial healthcare portrait. Same facial features as reference photo.`,
  },
  // ── David Bailey Editorial — Black & White ───────────────────────────────
  {
    id: "db-01",
    name: "Studio Portrait — White Infinity",
    hasColour: false,
    promptTemplate: `Black and white Hasselblad medium-format studio portrait of a male medical professional, same facial features and likeness as the reference photo. He wears a crisp white shirt with sleeves casually rolled and dark jeans, standing against a seamless white infinity backdrop. Waist-up centered composition, direct eye contact, iconic 1960s British fashion editorial framing. Visible pores and realistic skin texture, subtle facial lines, natural skin depth, RAW monochrome texture retention, realistic tonal transitions. Cleanly styled hair with natural texture, soft strand separation, realistic volume. Crisp cotton shirt rendered with rich monochrome contrast, visible stitching, realistic wrinkles, authentic denim texture. Hands casually in pockets, direct unapologetic gaze, understated confidence, effortless masculinity. Large overhead soft source combined with frontal fill, classic high-key Bailey lighting, clean shadows, luminous skin separation. 80mm lens, f/8, ultra-sharp focus, classic fashion portrait perspective, subtle film grain, deep tonal range. Rich monochrome tonal scale, deep blacks, luminous whites, Ilford HP5-inspired grain structure. Must look like an authentic David Bailey editorial photograph from a luxury fashion archive, physically believable, naturally photographed, realistic skin texture, authentic film grain, genuine studio lighting, grounded anatomy, true monochrome tonal realism.`,
  },
  {
    id: "db-02",
    name: "Soho Street Editorial Lifestyle",
    hasColour: false,
    promptTemplate: `Black and white documentary fashion portrait of a male medical professional, same facial features and likeness as the reference photo. He wears a crisp white shirt and jeans, walking confidently through a quiet urban street as if captured for a Sunday Times Magazine feature. Full-body environmental portrait. Visible pores, realistic skin texture, natural monochrome rendering. Hair with slight movement from walking, realistic strand separation. Crisp shirt catching natural daylight with realistic folds and tension, textured denim. Mid-stride, hands relaxed, focused gaze ahead. Historic city architecture softly falling out of focus behind. Leica M6 aesthetic, 50mm lens, f/4, documentary fashion photography, natural film grain. Overcast London-style daylight, soft contrast, realistic environmental bounce light. Classic documentary black and white with rich gray tonal separation. Must resemble a genuine David Bailey lifestyle editorial, naturally photographed with authentic documentary realism and tactile monochrome detail.`,
  },
  {
    id: "db-03",
    name: "Bare Studio Wall Portrait",
    hasColour: false,
    promptTemplate: `Black and white medium-format film portrait of a male doctor leaning casually against a plain studio wall, same facial features and likeness as the reference photo. He wears a white shirt and jeans. Tight chest-up portrait. Visible pores, realistic skin depth, subtle skin imperfections preserved. Natural hair texture and realistic volume. Crisp cotton shirt with visible weave and dimensional folds. Relaxed shoulders, subtle half-smile, direct engagement with camera. Single large soft light positioned slightly above eye level, classic Bailey simplicity. 100mm lens, f/11. Clean monochrome palette with rich tonal gradation. Must feel like a genuine archive fashion portrait rather than AI-generated imagery.`,
  },
  {
    id: "db-04",
    name: "Studio Chair Editorial",
    hasColour: false,
    promptTemplate: `Black and white Hasselblad studio portrait of a male medical professional seated backwards on a simple wooden chair in a minimalist studio, same facial features and likeness as the reference photo. He wears a white shirt with sleeves rolled and detailed denim. Full-body seated portrait. Visible pores and realistic skin texture, subtle tonal variation. Natural hair styling with realistic strand definition. White shirt sleeves rolled, denim texture highly detailed. Arms resting naturally on chair back, thoughtful expression. Soft directional light creating sculptural facial modeling. 85mm lens, f/5.6. Fine-art monochrome fashion editorial treatment. Must look physically believable and naturally photographed with authentic studio craftsmanship.`,
  },
  {
    id: "db-05",
    name: "Window Light Apartment Portrait",
    hasColour: false,
    promptTemplate: `Black and white documentary portrait of a male medical professional standing beside a large apartment window overlooking a city skyline, same facial features and likeness as the reference photo. He wears a crisp white shirt with realistic drape and textured denim. Environmental portrait. RAW skin texture, visible pores, realistic skin depth. Soft natural hair texture illuminated by window light. Looking out window, reflective and contemplative. Leica documentary photography aesthetic, 35mm lens, f/2.8. Natural side window light creating elegant monochrome contrast. Timeless black and white documentary grading. Must resemble a candid Bailey editorial portrait shot on location.`,
  },
  {
    id: "db-06",
    name: "White Cyclorama Fashion Editorial",
    hasColour: false,
    promptTemplate: `Black and white medium-format commercial fashion portrait of a male physician styled like a luxury magazine cover subject, same facial features and likeness as the reference photo. He wears only a white shirt and jeans. Full-body standing portrait with generous negative space. Visible pores, realistic skin texture, dimensional facial rendering. Natural hair texture and subtle movement. Architectural shirt folds, premium denim structure. Hands loosely crossed, confident stance. 90mm lens, f/8. Clean studio lighting with minimal shadows. High-key monochrome fashion treatment. Must look like a luxury editorial campaign photographed by a master portrait photographer.`,
  },
  {
    id: "db-07",
    name: "Cafe Lifestyle Editorial",
    hasColour: false,
    promptTemplate: `Black and white Leica rangefinder documentary portrait of a male medical professional seated alone in a quiet cafe, same facial features and likeness as the reference photo. He wears a white shirt with sleeves rolled and jeans, a coffee cup nearby on the table. Natural environmental portrait. Visible pores, realistic skin texture, natural facial detail. Soft natural hair styling. Realistic cotton texture, subtle wrinkles, worn denim character. Looking away from camera, candid moment. 50mm lens, f/2. Natural daylight entering through cafe windows. Elegant documentary black and white. Must feel like an authentic magazine feature portrait captured in a real environment.`,
  },
  {
    id: "db-08",
    name: "Bailey Fashion Archive Portrait",
    hasColour: false,
    promptTemplate: `Black and white Hasselblad 500CM-aesthetic tight face portrait of a male medical professional photographed as if for Vogue UK in the late 1960s, same facial features and likeness as the reference photo. He wears a white shirt with collar sharply defined against deep monochrome contrast. Minimal background distraction. Extremely detailed skin texture, visible pores, realistic tonal transitions. Natural hair texture with authentic strand detail. Intense eye contact, minimal expression. 150mm lens, f/11. Classic soft frontal light with subtle shadow definition. Rich silver-gelatin print tonality. Must resemble a genuine vintage Bailey portrait preserved in museum-quality condition.`,
  },
  {
    id: "db-09",
    name: "Industrial Loft Lifestyle Portrait",
    hasColour: false,
    promptTemplate: `Black and white documentary fashion portrait of a male medical professional standing inside an industrial loft studio, same facial features and likeness as the reference photo. He wears a white shirt untucked and premium jeans. Wide environmental composition. Visible pores, natural facial texture, realistic monochrome depth. Slightly relaxed hair styling with realistic volume. Cotton texture, authentic denim wear patterns. Relaxed confidence, leaning lightly against a concrete column. 35mm lens, f/4. Large warehouse windows creating natural directional light. Deep black-and-white editorial contrast with rich gray transitions. Must feel authentic, tactile, and naturally photographed rather than staged AI imagery.`,
  },
  {
    id: "db-10",
    name: "Iconic Close-Up Portrait",
    hasColour: false,
    promptTemplate: `Black and white Hasselblad medium-format ultra-high-resolution close-up portrait of a distinguished male medical professional in a white shirt, filling the entire frame, same facial features and likeness as the reference photo. Tight close-up composition. Visible pores and realistic skin texture, subtle facial asymmetry preserved, dimensional monochrome rendering. Natural hair texture, realistic strand separation. Direct gaze into lens, calm authority, quiet confidence. One large soft source directly above the camera axis, iconic Bailey portrait lighting. 120mm lens, f/8. Museum-quality monochrome tonality, deep blacks, luminous highlights, classic film grain. Must look physically believable and naturally photographed, not CGI. Authentic monochrome film character, realistic skin texture, genuine studio lighting behavior, tactile detail, subtle grain, and timeless editorial realism.`,
  },
];

// The four portraits made for every freebie: two different shots picked at random from her David Bailey range (the bl presets),
// scrubs with arms folded on white, and a pensive coffee shop shot. Always a closed mouth, never any teeth.
const CLOSED_MOUTH = " Mouth gently closed with lips together, no teeth showing at all, calm composed expression. Natural unretouched skin texture with real pores, no airbrushing, same facial features and likeness as the reference photo.";
const BAILEY_IDS = ["bl-01", "bl-02", "bl-03", "bl-04", "bl-05", "bl-06", "bl-07", "bl-08"];
// Vanessa's own women's David Bailey range, exactly as it is in the Studio, with only the closed mouth line added.
const baileyMix: PhotoStudioPreset[] = BAILEY_IDS.map((id) => {
  const base = BAILEY_PRESETS.find((p) => p.id === id)!;
  return { ...base, id: `fbb-${id}`, name: `Freebie ${base.name}`, promptTemplate: base.promptTemplate + " Mouth closed with lips together, no teeth showing." };
});
const FREEBIE_PORTRAITS: PhotoStudioPreset[] = [
  ...baileyMix,
  {
    id: "fb-03",
    name: "Freebie: black scrubs, arms folded, white studio",
    hasColour: false,
    promptTemplate: `A woman who is a clinician, same facial features and likeness as the reference photo, wearing smart black medical scrubs, standing with her arms folded across her chest against a clean white studio background. Waist-up, relaxed confident posture, looking straight into the camera. Bright even soft studio lighting, crisp and clean, high-end healthcare brand portrait, shot in colour, shallow depth of field.${CLOSED_MOUTH}`,
  },
  {
    id: "fb-04",
    name: "Freebie: coffee shop, pensive",
    hasColour: false,
    promptTemplate: `A candid lifestyle portrait in colour of a woman, same facial features and likeness as the reference photo, sitting at a table in a cosy independent coffee shop with a coffee cup in front of her. She wears jeans and a white shirt. She is looking away from the camera, thoughtful and pensive, lost in thought. Warm natural window light, soft shallow depth of field with the coffee shop softly blurred behind her, documentary realism.${CLOSED_MOUTH}`,
  },
];
MEN_STUDIO_PRESETS.push(...FREEBIE_PORTRAITS);
// The club's four monthly portraits: two black and white David Bailey style shots on a black studio backdrop, and two colour shots in the
// scrubs colour the member gave, either placed in her own clinic or (with no clinic photo) on plain white.
const CLUB_FRESH = " Create a brand new photograph. Do not copy the pose, expression, clothing, framing or background of the reference photo, take only the face and identity from it, and keep her natural hair colour, hair length and skin tone exactly as in the reference.";
const CLUB_REAL = " Hyper-realistic, physically believable and naturally photographed, not CGI and not AI-looking: real skin pores and fine lines, natural asymmetry, individual hair strands, true fabric weave, authentic sensor grain. Mouth gently closed with lips together, no teeth showing. Hands natural with five correct fingers.";
const CLUB_BW_IDS = ["bl-01", "bl-02", "bl-03", "bl-04", "bl-06", "bl-07", "bl-08"];
export const CLUB_BW_PORTRAITS: PhotoStudioPreset[] = CLUB_BW_IDS.map((id) => {
  const base = BAILEY_PRESETS.find((p) => p.id === id)!;
  return { ...base, id: `cbw-${id}`, name: `Club ${base.name}`, promptTemplate: base.promptTemplate + CLUB_FRESH + " Mouth closed with lips together, no teeth showing." };
});
const CLUB_FACELOCK = "STRICT FACELOCK: the person is the woman in the FIRST reference image. Preserve her exact face, facial proportions, bone structure, eyes, nose, lips, jawline, age and natural skin texture. Absolutely no face alteration, beautifying, slimming or smoothing.";
export const CLUB_COLOUR_PORTRAITS: PhotoStudioPreset[] = [
  {
    id: "club-clinic-1", name: "Club: in her clinic, standing", hasColour: true,
    promptTemplate: `Hyper-realistic colour editorial photograph of the person from the first reference image, placed inside the clinic shown in the SECOND reference image. ${CLUB_FACELOCK} She wears well fitted [COLOUR] medical scrubs, no logos or text. Standing in the room, three-quarter turn, hands relaxed, calm confident look towards the camera. Keep the clinic exactly as it appears in the second image: the same walls, floor, furniture, fittings and colours. Do not invent a different room. Match the perspective, scale, light direction, colour temperature and soft shadows of the clinic so she genuinely looks like she was photographed there. Shot on a 50mm lens, shallow depth of field.${CLUB_FRESH}${CLUB_REAL}`,
  },
  {
    id: "club-clinic-2", name: "Club: in her clinic, leaning", hasColour: true,
    promptTemplate: `Hyper-realistic colour lifestyle photograph of the person from the first reference image, placed inside the clinic shown in the SECOND reference image. ${CLUB_FACELOCK} She wears well fitted [COLOUR] medical scrubs, no logos or text. Leaning lightly against a surface in the room with her arms loosely folded, relaxed warm expression, looking slightly off camera. Keep the clinic exactly as it appears in the second image: the same walls, floor, furniture, fittings and colours. Do not invent a different room. Match the perspective, scale, light direction, colour temperature and soft shadows of the clinic so she genuinely looks like she was photographed there. Waist-up crop, shot on an 85mm lens.${CLUB_FRESH}${CLUB_REAL}`,
  },
  {
    id: "club-white-1", name: "Club: plain white, arms folded", hasColour: true,
    promptTemplate: `Hyper-realistic colour studio photograph of the person from the reference image. ${CLUB_FACELOCK} She wears well fitted [COLOUR] medical scrubs, no logos or text. Standing with her arms folded across her chest against a plain pure white seamless studio background, relaxed confident posture, looking straight into the camera. Waist-up. Bright, even, soft studio lighting with gentle natural shadows, crisp and clean, high-end healthcare brand portrait.${CLUB_FRESH}${CLUB_REAL}`,
  },
  {
    id: "club-white-2", name: "Club: plain white, three quarter", hasColour: true,
    promptTemplate: `Hyper-realistic colour studio photograph of the person from the reference image. ${CLUB_FACELOCK} She wears well fitted [COLOUR] medical scrubs, no logos or text. Three-quarter turn, one hand resting at her waist, warm composed expression with a soft closed-mouth smile, against a plain pure white seamless studio background. Waist-up. Bright, even, soft studio lighting with gentle natural shadows, crisp and clean, high-end healthcare brand portrait.${CLUB_FRESH}${CLUB_REAL}`,
  },
];
MEN_STUDIO_PRESETS.push(...CLUB_BW_PORTRAITS, ...CLUB_COLOUR_PORTRAITS);

/** The four portraits for one freebie: two different random shots from her David Bailey range, black scrubs with arms folded, and the coffee shop. */
export function freebiePortraitIds(): string[] {
  const pool = [...BAILEY_IDS];
  const pick = () => pool.splice(Math.floor(Math.random() * pool.length), 1)[0];
  return [`fbb-${pick()}`, `fbb-${pick()}`, "fb-03", "fb-04"];
}

// ─── Injector Collection — 100 presets across 10 categories ────────────────

export interface InjectorCollectionCategory {
  label: string;
  presetIds: string[];
}

export const INJECTOR_COLLECTION_PRESETS: PhotoStudioPreset[] = [
  // ── Category 1: Scrubs ────────────────────────────────────────────────────
  {
    id: "ic-01",
    name: "Scrubs — Clinic Corridor Stand",
    hasColour: true,
    promptTemplate: `A professional portrait of the person from the reference photo standing confidently in a modern clinic corridor wearing [COLOUR] scrubs, looking directly at camera with a warm professional expression. Soft overhead clinical lighting. Medium shot from waist up. Clean walls, subtle clinic interior visible but softly blurred behind. Ultra-realistic skin texture, natural fabric folds, editorial sharpness. Same facial features as reference photo.`,
  },
  {
    id: "ic-02",
    name: "Scrubs — Consultation Desk Seated",
    hasColour: true,
    promptTemplate: `A professional portrait of the person from the reference photo seated at a consultation desk wearing [COLOUR] scrubs, hands resting naturally on the desk, confident and approachable expression. Soft warm window light from the side. Eye-level medium portrait, shoulders to hands visible. Clean minimal desk surface, neutral clinic background softly blurred. Honest editorial realism, no airbrushing. Same facial features as reference photo.`,
  },
  {
    id: "ic-03",
    name: "Scrubs — Arms Crossed Treatment Room",
    hasColour: true,
    promptTemplate: `A professional portrait of the person from the reference photo standing with arms loosely crossed in a modern treatment room wearing [COLOUR] scrubs, direct eye contact, calm confident expression. Clean clinical background softly blurred. Soft balanced studio-quality lighting. Medium shot, waist up. Natural skin texture, fabric folds realistic. Same facial features as reference photo.`,
  },
  {
    id: "ic-04",
    name: "Scrubs — Walking Clinic Hallway",
    hasColour: true,
    promptTemplate: `A candid-style professional portrait of the person from the reference photo walking naturally through a bright modern clinic hallway wearing [COLOUR] scrubs, relaxed confident stride, warm natural expression. Warm overhead clinic lighting. Motion captured candidly, background hallway softly blurred. Lifestyle editorial quality, authentic and human. Same facial features as reference photo.`,
  },
  {
    id: "ic-05",
    name: "Scrubs — Window Natural Light",
    hasColour: true,
    promptTemplate: `A portrait of the person from the reference photo standing beside a large window in [COLOUR] scrubs, soft natural sidelight gently wrapping the face, calm composed expression with a slight warm smile. Neutral interior wall behind, softly lit room. Medium shot. Skin texture natural and honest, fabric falls realistically. Quiet editorial warmth. Same facial features as reference photo.`,
  },
  {
    id: "ic-06",
    name: "Scrubs — Clean Head and Shoulders",
    hasColour: true,
    promptTemplate: `A clean head-and-shoulders portrait of the person from the reference photo wearing [COLOUR] scrubs against a neutral studio or plain interior background, slight warm smile, direct camera gaze. Balanced frontal studio lighting, no harsh shadows. Sharp editorial focus on face. Natural skin texture, no retouching. Professional and approachable. Same facial features as reference photo.`,
  },
  {
    id: "ic-07",
    name: "Scrubs — Coffee Cup Reception",
    hasColour: true,
    promptTemplate: `A lifestyle portrait of the person from the reference photo holding a takeaway coffee cup in [COLOUR] scrubs, standing at or near a bright modern clinic reception area, relaxed and personable expression. Warm airy interior, soft natural and ambient light. Candid authentic energy. Medium shot. Realistic skin, natural hand positioning, no distorted fingers. Same facial features as reference photo.`,
  },
  {
    id: "ic-08",
    name: "Scrubs — Wall Lean Lifestyle",
    hasColour: true,
    promptTemplate: `A lifestyle editorial portrait of the person from the reference photo leaning lightly against a white clinic wall in [COLOUR] scrubs, one hand relaxed at side or lightly in pocket, authentic comfortable posture, warm direct gaze. Mixed warm clinical and natural light. Medium shot. Honest editorial realism, natural fabric, no artificial retouching. Same facial features as reference photo.`,
  },
  {
    id: "ic-09",
    name: "Scrubs — Outdoors Building",
    hasColour: true,
    promptTemplate: `A professional outdoor portrait of the person from the reference photo standing outside a modern clinic or healthcare building in [COLOUR] scrubs, soft natural overcast or morning daylight, approachable confident expression. Slightly blurred architectural background. Medium portrait shot. Natural skin texture, authentic outdoor lighting. Same facial features as reference photo.`,
  },
  {
    id: "ic-10",
    name: "Scrubs — Over-Shoulder Editorial",
    hasColour: true,
    promptTemplate: `An editorial portrait of the person from the reference photo looking over their shoulder toward the camera wearing [COLOUR] scrubs, three-quarter angle, confident direct gaze, clean minimal background. Directional side lighting creating soft depth. Sharp editorial focus. Authentic skin texture, natural hair placement. Confident and composed. Same facial features as reference photo.`,
  },

  // ── Category 2: White Shirt + Jeans ───────────────────────────────────────
  {
    id: "ic-11",
    name: "White Shirt Jeans — Casual Seated",
    hasColour: false,
    promptTemplate: `A portrait of the person from the reference photo seated casually in a fitted white shirt and dark well-fitted jeans, forearms resting on knees, relaxed confident expression, looking directly at camera. Warm neutral interior background softly blurred. Soft natural and ambient light. Medium shot. Fabric creases naturally, honest editorial realism. Same facial features as reference photo.`,
  },
  {
    id: "ic-12",
    name: "White Shirt Jeans — Plain Background Stand",
    hasColour: false,
    promptTemplate: `A clean editorial portrait of the person from the reference photo standing against a plain cream or light grey wall in a crisp white shirt and well-fitted jeans, direct camera gaze, composed confident expression. Balanced soft studio lighting. Medium portrait shot from waist up. Sharp focus, natural skin texture, clean minimalist aesthetic. Same facial features as reference photo.`,
  },
  {
    id: "ic-13",
    name: "White Shirt Jeans — Coffee Shop",
    hasColour: false,
    promptTemplate: `A lifestyle portrait of the person from the reference photo in a bright warm coffee shop, wearing a white shirt slightly relaxed over dark jeans, hands wrapped naturally around a coffee cup, relaxed authentic expression. Warm bokeh interior background. Soft ambient café lighting. Candid editorial feel. Medium shot. Same facial features as reference photo.`,
  },
  {
    id: "ic-14",
    name: "White Shirt Jeans — Golden Hour Outdoors",
    hasColour: false,
    promptTemplate: `A warm outdoor portrait of the person from the reference photo in a fitted white shirt and jeans at golden hour, warm backlight glowing softly around the hair and shoulders, natural park or urban setting behind softly blurred. Relaxed confident expression, slight squint from natural light. Lifestyle editorial quality. Medium portrait shot. Same facial features as reference photo.`,
  },
  {
    id: "ic-15",
    name: "White Shirt Jeans — Arms Crossed Direct",
    hasColour: false,
    promptTemplate: `An editorial portrait of the person from the reference photo with arms loosely crossed, wearing a white shirt and jeans, direct eye contact, confident composed expression. Clean neutral interior or soft studio background. Balanced directional lighting. Waist-up medium shot. Natural skin and fabric texture, no airbrushing. Same facial features as reference photo.`,
  },
  {
    id: "ic-16",
    name: "White Shirt Jeans — Thoughtful Off-Camera",
    hasColour: false,
    promptTemplate: `A lifestyle editorial portrait of the person from the reference photo in a white shirt and jeans, looking slightly off-camera with a thoughtful introspective expression. Soft window sidelight. Warm neutral interior. Medium shot, relaxed posture. Authentic quiet mood. Natural skin texture and organic fabric. Same facial features as reference photo.`,
  },
  {
    id: "ic-17",
    name: "White Shirt Jeans — Desk Working",
    hasColour: false,
    promptTemplate: `A lifestyle portrait of the person from the reference photo seated at a clean modern desk or table in a white shirt and jeans, hand resting on a laptop or open notebook, focused professional expression. Bright modern interior, soft ambient light, clean minimal background. Editorial lifestyle quality. Medium shot. Same facial features as reference photo.`,
  },
  {
    id: "ic-18",
    name: "White Shirt Jeans — Architectural Lean",
    hasColour: false,
    promptTemplate: `An elevated editorial portrait of the person from the reference photo leaning against an architectural wall, column, or doorframe in a white shirt and jeans. Strong directional light creating clean shadow detail. Geometric or minimalist background. Fashion-adjacent professional editorial quality. Medium shot, confident posture. Same facial features as reference photo.`,
  },
  {
    id: "ic-19",
    name: "White Shirt Jeans — Side Profile",
    hasColour: false,
    promptTemplate: `A clean side-profile portrait of the person from the reference photo in a white shirt and jeans, calm composed expression, looking forward. Soft dramatic sidelight from in front. Plain neutral background. Editorial simplicity, strong jawline and profile lighting. Medium shot from shoulders up. Same facial features as reference photo.`,
  },
  {
    id: "ic-20",
    name: "White Shirt Jeans — Close Crop Editorial",
    hasColour: false,
    promptTemplate: `A close editorial portrait of the person from the reference photo cropped from shoulders up, white shirt collar visible, in a white shirt and jeans. Strong directional lighting, confident direct gaze, clean editorial quality. Background neutral and clean. Sharp focus on eyes and face. Same facial features as reference photo.`,
  },

  // ── Category 3: Black Jumper + Jeans ──────────────────────────────────────
  {
    id: "ic-21",
    name: "Black Jumper Jeans — Seated Forearms",
    hasColour: false,
    promptTemplate: `A portrait of the person from the reference photo seated in a fitted black long-sleeve crew-neck jumper and dark jeans, elbows on knees, hands loosely clasped, honest editorial realism, looking directly at camera. Warm neutral interior background. Soft window light. Medium shot. Natural skin, fabric, and hand anatomy. Same facial features as reference photo.`,
  },
  {
    id: "ic-22",
    name: "Black Jumper Jeans — Studio Stand",
    hasColour: false,
    promptTemplate: `A clean studio portrait of the person from the reference photo standing in a fitted black crew-neck jumper and dark jeans against a neutral grey or warm cream background, arms relaxed at sides, calm confident expression, direct camera gaze. Soft balanced studio lighting. Medium waist-up portrait shot. Same facial features as reference photo.`,
  },
  {
    id: "ic-23",
    name: "Black Jumper Jeans — Window Sidelight",
    hasColour: false,
    promptTemplate: `A portrait of the person from the reference photo standing near a window in a fitted black jumper and dark jeans, soft natural sidelight creating gentle depth across the face, quiet confident energy, looking toward camera. Soft interior decor background blurred. Medium shot. Calm lifestyle editorial mood. Same facial features as reference photo.`,
  },
  {
    id: "ic-24",
    name: "Black Jumper Jeans — Urban Candid",
    hasColour: false,
    promptTemplate: `A candid lifestyle portrait of the person from the reference photo walking or moving naturally in a fitted black jumper and dark jeans in a modern urban or neutral setting. Bokeh architectural or street background. Natural movement, authentic energy. Medium shot. Editorial realism, natural skin and fabric. Same facial features as reference photo.`,
  },
  {
    id: "ic-25",
    name: "Black Jumper Jeans — Arms Crossed Stand",
    hasColour: false,
    promptTemplate: `An editorial portrait of the person from the reference photo with arms loosely crossed in a fitted black jumper and dark jeans, direct confident gaze, calm composed expression. Clean neutral interior or plain background. Directional studio-quality lighting. Waist-up. Strong editorial presence. Same facial features as reference photo.`,
  },
  {
    id: "ic-26",
    name: "Black Jumper Jeans — Chair Seated Relaxed",
    hasColour: false,
    promptTemplate: `A portrait of the person from the reference photo seated on a chair or stool in a fitted black jumper and dark jeans, one leg loosely crossed, relaxed yet authoritative posture, warm studio lighting. Medium shot. Neutral interior background. Comfortable confident editorial mood. Same facial features as reference photo.`,
  },
  {
    id: "ic-27",
    name: "Black Jumper Jeans — Close Dramatic",
    hasColour: false,
    promptTemplate: `A close-up editorial portrait of the person from the reference photo in a fitted black jumper visible from shoulders up. Strong single-source directional lighting, deep shadow on one side, face lit warmly. Dark or near-black neutral background. Emotional dramatic editorial presence without artifice. Sharp focus on eyes. Same facial features as reference photo.`,
  },
  {
    id: "ic-28",
    name: "Black Jumper Jeans — B&W Side Lit",
    hasColour: false,
    promptTemplate: `A black and white portrait of the person from the reference photo wearing a black crew-neck jumper. Strong sidelight from one direction, high-contrast tonal gradation across the face. Film-inspired texture and grain. Deep emotional editorial presence. Tight head-and-shoulders framing. Same facial features as reference photo.`,
  },
  {
    id: "ic-29",
    name: "Black Jumper Jeans — Wall Lean Hands Pockets",
    hasColour: false,
    promptTemplate: `A portrait of the person from the reference photo leaning against a white or concrete wall in a fitted black jumper and dark jeans, hands relaxed in pockets, direct confident look at camera. Clean minimalist composition. Soft even lighting. Medium shot. Authentic editorial lifestyle. Same facial features as reference photo.`,
  },
  {
    id: "ic-30",
    name: "Black Jumper Jeans — Outdoors Overcast",
    hasColour: false,
    promptTemplate: `An outdoor portrait of the person from the reference photo in a fitted black jumper and dark jeans under soft overcast natural light, calm confident expression, relaxed posture. Neutral urban or clean architectural background softly blurred. Medium shot. Natural skin texture, authentic outdoor editorial quality. Same facial features as reference photo.`,
  },

  // ── Category 4: Expressions ───────────────────────────────────────────────
  {
    id: "ic-31",
    name: "Expression — Genuine Warm Smile",
    hasColour: false,
    promptTemplate: `A close portrait of the person from the reference photo with a genuine warm smile, natural laugh lines and facial muscle movement visible, soft flattering studio or window light. Head-and-shoulders framing, neutral background. Authentic joy, not performed. Sharp focus on eyes, natural skin texture. Same facial features as reference photo.`,
  },
  {
    id: "ic-32",
    name: "Expression — Contemplative Serious",
    hasColour: false,
    promptTemplate: `An editorial portrait of the person from the reference photo with a serious and contemplative expression, eyes gazing slightly off-camera with quiet intensity. Strong directional sidelight, deep facial shadows. Neutral or dark background. Editorial gravitas without coldness. Tight head-and-shoulders framing. Same facial features as reference photo.`,
  },
  {
    id: "ic-33",
    name: "Expression — Soft Warm Direct",
    hasColour: false,
    promptTemplate: `A portrait of the person from the reference photo with a soft warm expression, direct eye contact, eyes warm and approachable, slight natural smile at the corners of the mouth. Clean neutral background, balanced flattering portrait lighting. Head-and-shoulders frame. Natural skin texture, honest and human. Same facial features as reference photo.`,
  },
  {
    id: "ic-34",
    name: "Expression — Caught In Thought",
    hasColour: false,
    promptTemplate: `A candid editorial portrait of the person from the reference photo caught mid-thought, eyes glancing slightly downward then up to camera, authentic in-between expression of reflection. Soft natural window light. Lifestyle editorial quality. Medium shot. Spontaneous authentic human moment. Same facial features as reference photo.`,
  },
  {
    id: "ic-35",
    name: "Expression — Composed Neutral Power",
    hasColour: false,
    promptTemplate: `A strong editorial portrait of the person from the reference photo with a composed neutral expression, direct gaze to camera, square-on framing. Clean background, soft balanced studio or window light. Confident presence without aggression or coldness. Head-and-shoulders framing. Natural unretouched skin. Same facial features as reference photo.`,
  },
  {
    id: "ic-36",
    name: "Expression — Natural Laugh",
    hasColour: false,
    promptTemplate: `A candid lifestyle portrait of the person from the reference photo caught in a natural, genuine laugh, eyes crinkling, facial muscles moving authentically. Soft warm bokeh background. Warm ambient light. Human and warm, not performative. Medium candid shot. Authentic joy and personality. Same facial features as reference photo.`,
  },
  {
    id: "ic-37",
    name: "Expression — Introspective Film",
    hasColour: false,
    promptTemplate: `An editorial portrait of the person from the reference photo with an introspective expression, three-quarter angle, light catching the eyes at a thoughtful moment. Film-quality editorial mood, subtle grain or organic depth. Directional sidelight. Neutral background. Emotional and artistic. Head-and-shoulders tight framing. Same facial features as reference photo.`,
  },
  {
    id: "ic-38",
    name: "Expression — Quiet Charisma",
    hasColour: false,
    promptTemplate: `An editorial portrait of the person from the reference photo with a quietly charismatic expression, a subtle confident energy in the eyes and the set of the mouth, half-smiling or composed with warmth beneath. Fashion-adjacent editorial lighting. Neutral background. Head-and-shoulders tight frame. Same facial features as reference photo.`,
  },
  {
    id: "ic-39",
    name: "Expression — Serene Eyes Closed",
    hasColour: false,
    promptTemplate: `A serene editorial portrait of the person from the reference photo with eyes softly closed, chin slightly lifted, peaceful composed expression. Soft wrapping white studio light, even and flattering. Clean neutral background. Calm, introspective, beauty-editorial quality. Head-and-shoulders framing. Same facial features as reference photo.`,
  },
  {
    id: "ic-40",
    name: "Expression — Bold Open Gaze",
    hasColour: false,
    promptTemplate: `A strong portrait of the person from the reference photo with wide-open eyes looking directly and boldly into the camera, honest and unflinching direct gaze. Clean studio backdrop. Balanced bright editorial lighting. Head-and-shoulders tight crop. Natural skin, no retouching, expressive and alive. Same facial features as reference photo.`,
  },

  // ── Category 5: With Patients ─────────────────────────────────────────────
  {
    id: "ic-41",
    name: "With Patient — Consultation Facing",
    hasColour: true,
    promptTemplate: `A clinical portrait of the person from the reference photo warmly and attentively facing a seated patient during a consultation in [COLOUR] scrubs. Both positioned at an angle to camera showing interaction. Authentic warm clinical moment. Soft clinical interior lighting. No medical equipment, no syringes. Patient is an older adult, warm lighting. Same facial features as reference photo.`,
  },
  {
    id: "ic-42",
    name: "With Patient — Beside Treatment Bed",
    hasColour: true,
    promptTemplate: `A clinical portrait of the person from the reference photo standing attentively beside a clinical treatment bed in [COLOUR] scrubs, caring and focused expression, looking at the patient with professional warmth. Soft clinical lighting, clean treatment room setting. No medical equipment or syringes in frame. Same facial features as reference photo.`,
  },
  {
    id: "ic-43",
    name: "With Patient — Clipboard Review",
    hasColour: true,
    promptTemplate: `A clinical portrait of the person from the reference photo in [COLOUR] scrubs reviewing notes on a clipboard alongside a patient in a consultation room, both looking at the clipboard in a natural collaborative moment. Warm clinical lighting. Clean consultation room, no medical equipment. Authentic professional interaction. Same facial features as reference photo.`,
  },
  {
    id: "ic-44",
    name: "With Patient — Tablet Explanation",
    hasColour: true,
    promptTemplate: `A clinical portrait of the person from the reference photo wearing [COLOUR] scrubs showing information on a tablet screen to a patient, both looking at the device, warm professional explanation moment. Clean clinical consultation setting. Soft warm interior lighting. No syringes or medical devices. Authentic interaction. Same facial features as reference photo.`,
  },
  {
    id: "ic-45",
    name: "With Patient — Reassuring Touch",
    hasColour: true,
    promptTemplate: `A warm clinical portrait of the person from the reference photo in [COLOUR] scrubs gently placing a reassuring hand on a seated patient's shoulder. Empathetic, warm, authentic clinical setting. Soft clinical lighting. No medical equipment or syringes. Clean neutral consultation room. Genuine care and professionalism. Same facial features as reference photo.`,
  },
  {
    id: "ic-46",
    name: "With Patient — Shared Laugh",
    hasColour: true,
    promptTemplate: `A candid clinical portrait of the person from the reference photo in [COLOUR] scrubs sharing a natural laugh with a patient in a consultation room, both genuinely warm and relaxed. Authentic human moment. Warm clinical interior lighting. No medical equipment. Clean consultation room. Same facial features as reference photo.`,
  },
  {
    id: "ic-47",
    name: "With Patient — Clinician to Camera",
    hasColour: true,
    promptTemplate: `A clinical portrait of the person from the reference photo in [COLOUR] scrubs looking confidently toward the camera while a patient is visible in a soft blurred background behind them. Professional clinical presence. Warm soft clinical lighting. Medium shot. Clean treatment room background. No medical equipment. Same facial features as reference photo.`,
  },
  {
    id: "ic-48",
    name: "With Patient — Desk Consultation",
    hasColour: true,
    promptTemplate: `A clinical portrait of the person from the reference photo in [COLOUR] scrubs seated across from a patient at a consultation desk, both leaning slightly forward in engaged professional conversation. Warm authentic clinical interaction. Soft interior lighting. Clean consultation room, no medical equipment. Same facial features as reference photo.`,
  },
  {
    id: "ic-49",
    name: "With Patient — Corridor Walk",
    hasColour: true,
    promptTemplate: `A candid clinical portrait of the person from the reference photo in [COLOUR] scrubs walking alongside a patient through a bright clinic corridor, caring professional stride, relaxed warm interaction. Corridor background softly blurred. Natural clinical lighting. Authentic movement and warmth. Same facial features as reference photo.`,
  },
  {
    id: "ic-50",
    name: "With Patient — Consultation Prep",
    hasColour: true,
    promptTemplate: `A clinical portrait of the person from the reference photo in [COLOUR] scrubs preparing for a patient consultation, focused professional moment, patient visible in soft blurred background. Clean clinical setting, no medical equipment in foreground. Warm soft clinical lighting. Professional composure. Same facial features as reference photo.`,
  },

  // ── Category 6: Editorial ─────────────────────────────────────────────────
  {
    id: "ic-51",
    name: "Editorial — Hard Key Light B&W",
    hasColour: false,
    promptTemplate: `High-contrast black and white studio portrait of the person from the reference photo. Hard single key light from camera-left, deep shadow on right cheek, clean white seamless backdrop. Direct confrontational gaze. Film grain texture. Fashion editorial realism. Head-and-shoulders tight framing. Same facial features as reference photo.`,
  },
  {
    id: "ic-52",
    name: "Editorial — Snoot Overhead B&W",
    hasColour: false,
    promptTemplate: `Stark black and white editorial portrait of the person from the reference photo lit with a single overhead snoot or beauty dish. Deep under-eye and cheekbone shadows, sharp catchlight in eyes. White seamless backdrop. Contemporary fashion editorial standard. Head-and-shoulders frame. Same facial features as reference photo.`,
  },
  {
    id: "ic-53",
    name: "Editorial — Close Honest B&W",
    hasColour: false,
    promptTemplate: `A black and white editorial portrait of the person from the reference photo, wide aperture close-up, sharp catchlights in eyes, subtle skin imperfections and natural texture preserved. Unflinching honest editorial quality. Clean neutral background. Head-and-shoulders tight crop. Same facial features as reference photo.`,
  },
  {
    id: "ic-54",
    name: "Editorial — Moody Underexposed B&W",
    hasColour: false,
    promptTemplate: `A slightly underexposed moody black and white portrait of the person from the reference photo. 35mm film aesthetic, visible grain, organic dark tones. Honest skin texture, natural expression. Direct calm gaze. Atmospheric editorial quality. Neutral background. Head-and-shoulders framing. Same facial features as reference photo.`,
  },
  {
    id: "ic-55",
    name: "Editorial — Overhead Shadow B&W",
    hasColour: false,
    promptTemplate: `A dramatic black and white editorial portrait of the person from the reference photo lit with hard overhead lighting casting a deep shadow beneath the nose and chin. Clean studio backdrop. Vintage fashion photography aesthetic. Defined facial structure. Direct gaze. Head-and-shoulders frame. Same facial features as reference photo.`,
  },
  {
    id: "ic-56",
    name: "Editorial — Three-Quarter Motion B&W",
    hasColour: false,
    promptTemplate: `A three-quarter angle black and white editorial portrait of the person from the reference photo, strong jaw and profile caught in profile-to-camera lighting, slight natural hair movement. Film grain. Deep tonal range. Editorial fashion portrait standard. Shoulders to head visible. Same facial features as reference photo.`,
  },
  {
    id: "ic-57",
    name: "Editorial — High-Key White B&W",
    hasColour: false,
    promptTemplate: `A high-key black and white editorial portrait of the person from the reference photo against a bright overexposed white background, subject centre-frame wearing a black top or shirt, stark contrasting simplicity. Powerful fashion editorial standard. Head-and-shoulders or half-body framing. Same facial features as reference photo.`,
  },
  {
    id: "ic-58",
    name: "Editorial — Eyes and Mouth Close",
    hasColour: false,
    promptTemplate: `An extreme close-up editorial portrait of the person from the reference photo cropped to show just the eyes, nose, and mouth against a pure white surround. Black and white toning. Fashion magazine boldness, unflinching directness. Ultra-sharp focus. Same facial features as reference photo.`,
  },
  {
    id: "ic-59",
    name: "Editorial — Over-Shoulder Rim Light B&W",
    hasColour: false,
    promptTemplate: `A black and white editorial portrait of the person from the reference photo turned slightly away, then glancing back over the shoulder toward camera. Dramatic side rim light from behind. Dark background. Editorial tension and strength. Head-and-shoulders frame. Same facial features as reference photo.`,
  },
  {
    id: "ic-60",
    name: "Editorial — Full Body Authority B&W",
    hasColour: false,
    promptTemplate: `A full-body or half-body black and white editorial portrait of the person from the reference photo standing against a plain studio backdrop in tailored or professional clothing. Strong composed posture, direct gaze. Balanced studio lighting. Timeless editorial authority. Same facial features as reference photo.`,
  },

  // ── Category 7: Lifestyle Branding ────────────────────────────────────────
  {
    id: "ic-61",
    name: "Lifestyle — Morning City Walk",
    hasColour: false,
    promptTemplate: `A cinematic lifestyle portrait of the person from the reference photo walking confidently through a bright modern city street, smart casual attire, morning golden light. Confident natural stride. Bokeh urban background. Editorial lifestyle brand quality. Medium shot. Same facial features as reference photo.`,
  },
  {
    id: "ic-62",
    name: "Lifestyle — Outdoor Café Table",
    hasColour: false,
    promptTemplate: `A lifestyle brand portrait of the person from the reference photo seated at a sunny outdoor café table, coffee and phone on table, relaxed professional expression. Dappled natural light. Bokeh street and café background. Smart casual attire. Aspirational and human. Medium shot. Same facial features as reference photo.`,
  },
  {
    id: "ic-63",
    name: "Lifestyle — Minimalist Home Interior",
    hasColour: false,
    promptTemplate: `A lifestyle brand portrait of the person from the reference photo standing in a modern minimalist home interior near large windows, natural light flooding in, warm and aspirational. Smart casual attire. Interior plants and clean décor softly blurred. Calm confident presence. Medium shot. Same facial features as reference photo.`,
  },
  {
    id: "ic-64",
    name: "Lifestyle — Rooftop Golden Hour",
    hasColour: false,
    promptTemplate: `A lifestyle portrait of the person from the reference photo on a rooftop terrace at golden hour, city skyline or rooftop plants softly blurred behind, confident relaxed posture. Warm golden light. Smart casual or professional attire. Aspirational brand quality. Medium shot. Same facial features as reference photo.`,
  },
  {
    id: "ic-65",
    name: "Lifestyle — Creative Studio Work",
    hasColour: false,
    promptTemplate: `A lifestyle portrait of the person from the reference photo working in a bright creative studio or home office, papers and mood boards artfully around, natural focused expression. Bright natural light. Smart casual attire. Professional lifestyle editorial. Medium shot. Same facial features as reference photo.`,
  },
  {
    id: "ic-66",
    name: "Lifestyle — Glass Lobby Entrance",
    hasColour: false,
    promptTemplate: `A lifestyle portrait of the person from the reference photo walking confidently into a modern glass building lobby, professional attire, purposeful natural movement. Corporate lifestyle editorial quality. Bright interior with architectural lines. Medium shot. Same facial features as reference photo.`,
  },
  {
    id: "ic-67",
    name: "Lifestyle — Linen Sofa Interior",
    hasColour: false,
    promptTemplate: `A lifestyle brand portrait of the person from the reference photo seated on a natural linen sofa in a warm styled apartment interior, afternoon light, relaxed and aspirational. Smart casual attire. Warm ambient light. Interior décor softly blurred. Approachable lifestyle warmth. Medium shot. Same facial features as reference photo.`,
  },
  {
    id: "ic-68",
    name: "Lifestyle — Wellness Active",
    hasColour: false,
    promptTemplate: `A lifestyle portrait of the person from the reference photo in a gym or wellness studio setting in quality athletic or activewear, energised natural expression, wide aperture background blur. Clean light-filled wellness environment. Brand health and vitality. Medium lifestyle shot. Same facial features as reference photo.`,
  },
  {
    id: "ic-69",
    name: "Lifestyle — Bookshop Library",
    hasColour: false,
    promptTemplate: `A lifestyle portrait of the person from the reference photo browsing in a warm bookshop or library, smart casual attire, warm ambient light. Rows of books softly blurred behind. Intellectual lifestyle branding. Genuine engaged expression. Medium shot. Same facial features as reference photo.`,
  },
  {
    id: "ic-70",
    name: "Lifestyle — Morning Balcony Garden",
    hasColour: false,
    promptTemplate: `A serene lifestyle portrait of the person from the reference photo on a sunlit outdoor balcony or garden, soft morning light, holding a cup of coffee or tea, calm aspirational expression. Nature and greenery softly blurred behind. Smart casual or relaxed attire. Aspirational morning lifestyle. Medium shot. Same facial features as reference photo.`,
  },

  // ── Category 8: Power & Authority ────────────────────────────────────────
  {
    id: "ic-71",
    name: "Power — Open Stance Direct",
    hasColour: false,
    promptTemplate: `A strong editorial portrait of the person from the reference photo standing with feet shoulder-width apart, arms relaxed at sides or hands loosely clasped at front, direct powerful camera gaze, composed and confident. Clean neutral studio background. Balanced strong directional lighting. Medium half-body frame. Professional authority without aggression. Same facial features as reference photo.`,
  },
  {
    id: "ic-72",
    name: "Power — Executive Chair Seated",
    hasColour: false,
    promptTemplate: `An authoritative portrait of the person from the reference photo seated in a high-back executive office chair, leaning slightly back, arms resting naturally, composed confident gaze to camera. Professional interior background, clean and modern. Directional warm lighting. Medium shot. Quiet executive authority. Same facial features as reference photo.`,
  },
  {
    id: "ic-73",
    name: "Power — Arms Folded Forward Lean",
    hasColour: false,
    promptTemplate: `A strong editorial portrait of the person from the reference photo with arms firmly folded and a slight forward lean toward camera, direct powerful gaze. Dark or deep neutral background. Studio quality directional light. Medium shot, waist up. Confident authority, no aggression. Same facial features as reference photo.`,
  },
  {
    id: "ic-74",
    name: "Power — Desk Document Review",
    hasColour: false,
    promptTemplate: `An authoritative portrait of the person from the reference photo standing at a desk reviewing documents with a composed and focused expression, background suggesting an executive or clinical leadership environment. Professional interior lighting. Medium shot. Leadership presence. Same facial features as reference photo.`,
  },
  {
    id: "ic-75",
    name: "Power — Side-Lit Three-Quarter",
    hasColour: false,
    promptTemplate: `A strong editorial portrait of the person from the reference photo at a three-quarter angle with strong directional sidelight, squared shoulders, calm and powerful expression. Minimal neutral background. High-quality studio or window light. Head-and-shoulders frame. Quiet confident power. Same facial features as reference photo.`,
  },
  {
    id: "ic-76",
    name: "Power — Hands Clasped Gradient",
    hasColour: false,
    promptTemplate: `A composed authoritative portrait of the person from the reference photo looking directly into the lens, hands loosely clasped in front. Clean gradient neutral background, professional studio lighting. Medium head-to-waist frame. Authority and presence, warm and human. Same facial features as reference photo.`,
  },
  {
    id: "ic-77",
    name: "Power — Close Chin Up Confidence",
    hasColour: false,
    promptTemplate: `A strong close editorial portrait of the person from the reference photo with a slight upward chin angle, direct confident gaze, composed and still. Head-and-shoulders tight frame. Studio directional lighting, clean background. Subtle confidence and authority without coldness. Same facial features as reference photo.`,
  },
  {
    id: "ic-78",
    name: "Power — Full Length Professional",
    hasColour: false,
    promptTemplate: `A full-length or three-quarter length editorial portrait of the person from the reference photo in professional attire, strong open posture, clean neutral or studio background. Balanced professional studio lighting. Corporate editorial quality. Confident, grounded. Same facial features as reference photo.`,
  },
  {
    id: "ic-79",
    name: "Power — Look-Back Commanding",
    hasColour: false,
    promptTemplate: `An editorial portrait of the person from the reference photo turned slightly away from camera then looking back directly, commanding confident energy. Studio directional lighting with subtle rim light behind. Clean background. Head-to-shoulders frame. Quiet power and movement. Same facial features as reference photo.`,
  },
  {
    id: "ic-80",
    name: "Power — Steps Forward Lean",
    hasColour: false,
    promptTemplate: `An editorial portrait of the person from the reference photo seated on steps or a low surface, leaning forward slightly on elbows, hands loosely together, direct camera gaze. Accessible authority, approachable confidence. Clean architectural or neutral setting. Medium shot. Same facial features as reference photo.`,
  },

  // ── Category 9: Final Editorial Mix ──────────────────────────────────────
  {
    id: "ic-81",
    name: "Editorial Mix — Cinematic Interior Walk",
    hasColour: false,
    promptTemplate: `A cinematic wide portrait of the person from the reference photo walking through a bright modern interior, motion captured naturally in professional attire. Editorial reportage quality, architectural lines framing the subject. Warm directional interior light. Medium-wide shot. Authentic movement. Same facial features as reference photo.`,
  },
  {
    id: "ic-82",
    name: "Editorial Mix — Half-Face Window Drama",
    hasColour: false,
    promptTemplate: `A dramatic editorial portrait of the person from the reference photo with one half of the face lit by hard window light, the other in deep shadow. Black and white or desaturated toning. Powerful emotional depth. Close head-and-shoulders frame. Quiet storytelling. Same facial features as reference photo.`,
  },
  {
    id: "ic-83",
    name: "Editorial Mix — Scrubs Candid Turn",
    hasColour: true,
    promptTemplate: `A candid documentary-style portrait of the person from the reference photo mid-motion, turning naturally toward camera in [COLOUR] scrubs in a clinical setting. Reportage editorial quality, honest natural light. No medical equipment. Medium shot. Authentic human energy. Same facial features as reference photo.`,
  },
  {
    id: "ic-84",
    name: "Editorial Mix — Architectural Late Light",
    hasColour: false,
    promptTemplate: `A warm editorial lifestyle portrait of the person from the reference photo against or within a modern architectural background, late afternoon warm light. Smart casual or professional attire. Narrative lifestyle quality. Medium shot. Directional warm light, deep colours. Same facial features as reference photo.`,
  },
  {
    id: "ic-85",
    name: "Editorial Mix — Hands Frame Portrait",
    hasColour: false,
    promptTemplate: `An editorial portrait of the person from the reference photo with both hands lightly framing or resting near the face, introspective intimate expression. Soft beauty-photographer lighting, clean neutral background. Head-and-shoulders close. Personal and artistic. Same facial features as reference photo.`,
  },
  {
    id: "ic-86",
    name: "Editorial Mix — Scrubs Window Silhouette",
    hasColour: true,
    promptTemplate: `A dramatic editorial portrait of the person from the reference photo in [COLOUR] scrubs standing at a large window overlooking a cityscape or green landscape, backlit by natural light softened by balanced fill light. Silhouette edge glow, face fully visible. Clinical and cinematic. Medium shot. Same facial features as reference photo.`,
  },
  {
    id: "ic-87",
    name: "Editorial Mix — Low Angle Dynamic",
    hasColour: false,
    promptTemplate: `An editorial portrait of the person from the reference photo shot from a slight low angle looking up, strong posture, building facade or sky visible behind in soft blur. Professional or smart casual attire. Editorial dynamism and scale. Medium shot. Same facial features as reference photo.`,
  },
  {
    id: "ic-88",
    name: "Editorial Mix — Outdoor Steps Authentic",
    hasColour: false,
    promptTemplate: `An editorial portrait of the person from the reference photo seated on concrete steps or an outdoor seat, casual authentic posture, relaxed arms. Overcast natural light, even and clean. Street editorial realism, smart casual attire. Medium shot. Genuine and grounded. Same facial features as reference photo.`,
  },
  {
    id: "ic-89",
    name: "Editorial Mix — Collar Fragment Abstract",
    hasColour: false,
    promptTemplate: `A fashion editorial portrait fragment of the person from the reference photo cropped tightly to show just the collar, lower jaw, and neck. Strong directional lighting on jawline and throat. Abstract editorial fashion composition. Black or deep neutral background. Same facial features as reference photo.`,
  },
  {
    id: "ic-90",
    name: "Editorial Mix — Scrubs Outdoor Full Body",
    hasColour: true,
    promptTemplate: `A full-body editorial portrait of the person from the reference photo in [COLOUR] scrubs in an outdoor setting, natural relaxed confidence, arms at sides or lightly clasped, direct gaze. Soft natural daylight. Clean architectural or garden background. Authentic and aspirational. Full-body frame. Same facial features as reference photo.`,
  },

  // ── Category 10: Extra High-End ───────────────────────────────────────────
  {
    id: "ic-91",
    name: "High-End — Luxury Hotel Lobby",
    hasColour: false,
    promptTemplate: `A high-end lifestyle editorial portrait of the person from the reference photo in a luxury hotel lobby or grand hotel interior, soft warm ambient light, elegant professional attire. Marble, brass, or rich warm interior materials softly blurred. Aspirational and composed. Medium shot. Same facial features as reference photo.`,
  },
  {
    id: "ic-92",
    name: "High-End — Gel Accent Light",
    hasColour: false,
    promptTemplate: `A contemporary editorial portrait of the person from the reference photo in a studio setting with a subtle warm amber or deep rose colour-gel accent light behind or to the side, creating a premium editorial colour mood. Main light clean and flattering. Head-and-shoulders frame. Sophisticated and modern. Same facial features as reference photo.`,
  },
  {
    id: "ic-93",
    name: "High-End — Candlelight Film Noir",
    hasColour: false,
    promptTemplate: `A moody atmospheric portrait of the person from the reference photo lit by a single warm candle or table lamp source, dim surrounding environment. Film noir aesthetic, elegant and cinematic. Rich shadow tones, warm face light. Smart attire. Head-and-shoulders frame. Same facial features as reference photo.`,
  },
  {
    id: "ic-94",
    name: "High-End — Mediterranean Terrace",
    hasColour: false,
    promptTemplate: `A luxury lifestyle portrait of the person from the reference photo on a sun-drenched Mediterranean terrace, white-washed walls and blue sky or sea softly blurred behind. Elegant casual attire, warm natural light. Aspirational brand warmth. Medium shot. Same facial features as reference photo.`,
  },
  {
    id: "ic-95",
    name: "High-End — Marble Minimal Interior",
    hasColour: false,
    promptTemplate: `A high-end editorial portrait of the person from the reference photo in a luxury minimalist interior with marble surfaces and warm brass or gold accents, soft warm ambient light. Elegant professional attire. Clean composed medium shot. Editorial interiors brand quality. Same facial features as reference photo.`,
  },
  {
    id: "ic-96",
    name: "High-End — All White High Key",
    hasColour: false,
    promptTemplate: `A striking high-key editorial portrait of the person from the reference photo dressed entirely in white against a pure white background, overexposed edges, bold clean fashion editorial approach. Strong studio lighting, directional and clean. Head-to-waist frame. Graphic and powerful. Same facial features as reference photo.`,
  },
  {
    id: "ic-97",
    name: "High-End — Macro Skin Realism",
    hasColour: false,
    promptTemplate: `An ultra-close editorial beauty portrait of the person from the reference photo shot with macro-style studio lighting, individual skin texture, pores, fine hairs, and facial features rendered in hyper-realistic detail. Fashion editorial skin photography. Clean neutral background. Head-and-face close crop. Same facial features as reference photo.`,
  },
  {
    id: "ic-98",
    name: "High-End — Chiaroscuro Beam",
    hasColour: false,
    promptTemplate: `A cinematic chiaroscuro portrait of the person from the reference photo partially in deep shadow at the edge of a single shaft of natural or studio light. Rich dark tones and warm highlighted face. Atmospheric and cinematic. Clean background. Head-and-shoulders frame. Elegant and dramatic. Same facial features as reference photo.`,
  },
  {
    id: "ic-99",
    name: "High-End — Mirror Reflection",
    hasColour: false,
    promptTemplate: `An editorial portrait of the person from the reference photo and their reflection visible in a large mirror or glass surface, creating a layered double-portrait editorial composition. Fashion photographer style, warm studio or interior light. Both image and reflection sharp and well-composed. Same facial features as reference photo.`,
  },
  {
    id: "ic-100",
    name: "High-End — Grand Architectural Full Length",
    hasColour: false,
    promptTemplate: `A full-length luxury editorial portrait of the person from the reference photo in an impressive architectural setting — a grand marble staircase, high-ceilinged corridor, or landmark interior — elegant professional attire. Strong composed editorial framing. Rich warm interior lighting. High-end fashion photography quality. Same facial features as reference photo.`,
  },
  {
    id: "ic-101",
    name: "Art Deco - Bold Colour Suit",
    hasColour: true,
    promptTemplate: `An ultra-realistic editorial portrait of the person from the reference photo wearing a sharply tailored vintage [COLOUR] suit in a bright bold colour, full 1920s art deco glamour styling, against a deep black background with elegant gold geometric art deco accents and sunburst patterns. Luxurious vintage editorial lighting with a soft golden rim light. Medium portrait, waist up, confident expression. Natural skin texture, realistic fabric, fashion-magazine sharpness. Same facial features as reference photo.`,
  },
  {
    id: "ic-102",
    name: "Art Deco - Polka Dot Glamour",
    hasColour: false,
    promptTemplate: `An ultra-realistic glamorous editorial portrait of the person from the reference photo wearing a vintage polka dot dress in bright bold colour, art deco 1930s styling, against a deep black background with gold fan-shaped art deco motifs. Rich warm golden lighting, opulent vintage mood. Medium portrait. Realistic skin and fabric texture, editorial sharpness. Same facial features as reference photo.`,
  },
  {
    id: "ic-103",
    name: "Art Deco - Striped Tailoring",
    hasColour: false,
    promptTemplate: `An ultra-realistic editorial portrait of the person from the reference photo wearing a bold brightly coloured vintage striped suit or jacket, art deco glamour, against a black background with vertical gold art deco lines and geometric trim. Dramatic soft luxury lighting. Medium portrait, confident pose. Natural skin texture, crisp fabric detail. Same facial features as reference photo.`,
  },
  {
    id: "ic-104",
    name: "Art Deco - Gold Sequin Gown",
    hasColour: false,
    promptTemplate: `An ultra-realistic luxury editorial portrait of the person from the reference photo wearing a shimmering gold sequinned vintage gown, full 1920s Gatsby art deco glamour, against a deep black backdrop with radiating gold sunburst patterns. Warm glittering light, opulent mood. Head and shoulders to waist. Realistic skin and sequin texture, high fashion sharpness. Same facial features as reference photo.`,
  },
  {
    id: "ic-105",
    name: "Art Deco - Velvet Chair Seated",
    hasColour: true,
    promptTemplate: `An ultra-realistic editorial portrait of the person from the reference photo seated elegantly in a velvet art deco armchair, wearing a bright [COLOUR] vintage suit, deep black background with gold geometric art deco panelling. Soft warm directional light, lux 1930s mood. Medium seated pose. Natural skin texture, rich fabric realism. Same facial features as reference photo.`,
  },
  {
    id: "ic-107",
    name: "Art Deco - Power Stance",
    hasColour: true,
    promptTemplate: `An ultra-realistic editorial portrait of the person from the reference photo standing in a confident power stance wearing a bright [COLOUR] double-breasted vintage suit, art deco glamour, against a black background with bold gold geometric art deco shapes. Strong dramatic luxury lighting. Three-quarter length. Natural skin and crisp tailoring realism. Same facial features as reference photo.`,
  },
  {
    id: "ic-108",
    name: "Art Deco - Profile Elegance",
    hasColour: false,
    promptTemplate: `An ultra-realistic editorial side-profile portrait of the person from the reference photo in elegant vintage art deco attire, brightly coloured fabric with subtle geometric pattern, against a black background with delicate gold deco line work. Soft warm rim lighting tracing the profile. Refined luxurious mood. Realistic skin texture, fashion sharpness. Same facial features as reference photo.`,
  },
  {
    id: "ic-109",
    name: "Art Deco - Cocktail Glamour",
    hasColour: false,
    promptTemplate: `An ultra-realistic luxury editorial portrait of the person from the reference photo holding a vintage coupe glass in a glamorous 1930s art deco setting, wearing a bright bold-coloured cocktail dress, deep black background with gold sunburst and chevron motifs. Warm opulent lighting. Medium portrait. Realistic skin and fabric detail. Same facial features as reference photo.`,
  },
  {
    id: "ic-110",
    name: "Art Deco - Full Length Statement",
    hasColour: true,
    promptTemplate: `An ultra-realistic full-length luxury editorial portrait of the person from the reference photo in a striking bright [COLOUR] vintage art deco ensemble, posed elegantly against a deep black background with grand gold geometric art deco architecture and sunburst detailing. Cinematic warm glamour lighting. Full body, fashion-editorial framing. Natural realistic skin and fabric texture. Same facial features as reference photo.`,
  },
  {
    id: "ic-111",
    name: "Leopard - Clinic Corridor Stand",
    hasColour: false,
    promptTemplate: `An ultra-realistic professional portrait of the person from the reference photo standing confidently in a modern clinic corridor wearing stylish leopard print scrubs, with hot pink accessories and accents visible in the softly blurred background. Warm soft clinical lighting. Medium shot waist up, warm professional expression. Natural skin texture, realistic fabric and leopard pattern detail, editorial sharpness. Same facial features as reference photo.`,
  },
  {
    id: "ic-112",
    name: "Leopard - Consultation Desk Seated",
    hasColour: false,
    promptTemplate: `An ultra-realistic professional portrait of the person from the reference photo seated at a consultation desk wearing leopard print scrubs, with hot pink decor and accessories softly blurred in the background, hands resting naturally, confident approachable expression. Soft warm side light. Eye-level medium portrait. Realistic skin and fabric texture. Same facial features as reference photo.`,
  },
  {
    id: "ic-113",
    name: "Leopard - Arms Crossed Treatment Room",
    hasColour: false,
    promptTemplate: `An ultra-realistic professional portrait of the person from the reference photo standing with arms loosely crossed in a modern treatment room wearing leopard print scrubs, with hot pink accents in the blurred background, calm confident expression and direct eye contact. Balanced soft studio-quality lighting. Medium shot waist up. Natural skin texture, realistic leopard pattern. Same facial features as reference photo.`,
  },
  {
    id: "ic-114",
    name: "Leopard - Walking Clinic Hallway",
    hasColour: false,
    promptTemplate: `An ultra-realistic candid professional portrait of the person from the reference photo walking through a bright clinic hallway wearing leopard print scrubs, with hot pink accessories and decor softly blurred behind. Natural soft daylight, energetic approachable mood. Three-quarter framing. Realistic motion, skin and fabric texture. Same facial features as reference photo.`,
  },
  {
    id: "ic-115",
    name: "Leopard - Window Natural Light",
    hasColour: false,
    promptTemplate: `An ultra-realistic professional portrait of the person from the reference photo by a large window in soft natural light wearing leopard print scrubs, with hot pink accents in the blurred interior background, serene confident expression. Gentle directional daylight. Medium head and shoulders to waist. Honest realistic skin and fabric detail. Same facial features as reference photo.`,
  },
  {
    id: "ic-116",
    name: "Leopard - Clean Head and Shoulders",
    hasColour: false,
    promptTemplate: `An ultra-realistic clean professional head-and-shoulders portrait of the person from the reference photo wearing leopard print scrubs, with a soft blurred background carrying subtle hot pink tones. Bright even flattering lighting, warm confident smile. Crisp editorial sharpness, natural skin texture, realistic leopard pattern. Same facial features as reference photo.`,
  },
  {
    id: "ic-117",
    name: "Leopard - Coffee Cup Reception",
    hasColour: false,
    promptTemplate: `An ultra-realistic lifestyle professional portrait of the person from the reference photo holding a coffee cup near a sleek clinic reception wearing leopard print scrubs, with hot pink accessories and branding softly blurred behind. Warm inviting light, relaxed confident mood. Medium portrait. Realistic skin and fabric texture. Same facial features as reference photo.`,
  },
  {
    id: "ic-118",
    name: "Leopard - Wall Lean Lifestyle",
    hasColour: false,
    promptTemplate: `An ultra-realistic relaxed lifestyle portrait of the person from the reference photo leaning casually against a clean wall wearing leopard print scrubs, with hot pink decor accents in the soft background, easy confident expression. Warm soft lighting. Three-quarter framing. Natural realistic skin and fabric detail. Same facial features as reference photo.`,
  },
  {
    id: "ic-119",
    name: "Leopard - Outdoors Building",
    hasColour: false,
    promptTemplate: `An ultra-realistic relaxed professional portrait of the person from the reference photo standing outdoors against a clean modern building exterior wearing leopard print scrubs, with hot pink accessory accents, soft natural golden light, approachable confident mood. Medium shot. Realistic skin and fabric texture, editorial quality. Same facial features as reference photo.`,
  },
  {
    id: "ic-120",
    name: "Leopard - Bold Editorial Stance",
    hasColour: false,
    promptTemplate: `An ultra-realistic bold editorial portrait of the person from the reference photo in a confident power stance wearing statement leopard print scrubs, with vivid hot pink lighting accents and decor in the background, strong fashion-editorial mood. Dramatic balanced lighting. Three-quarter length. Natural skin texture, crisp realistic leopard pattern. Same facial features as reference photo.`,
  },
  {
    id: "ic-301",
    name: "Art Deco - Satin Gown Standing",
    hasColour: false,
    promptTemplate: `An ultra-realistic luxury editorial portrait of the person from the reference photo standing tall in a bright jewel-toned satin gown, full 1920s art deco glamour, against a deep black background with radiating gold sunburst patterns. Opulent warm lighting, soft sheen on the satin. Three-quarter length. Natural skin texture, realistic fabric drape, fashion-magazine sharpness. Same facial features as reference photo.`,
  },
  {
    id: "ic-302",
    name: "Art Deco - Velvet Suit Pockets",
    hasColour: true,
    promptTemplate: `An ultra-realistic editorial portrait of the person from the reference photo in a sharply tailored bright [COLOUR] velvet suit, hands relaxed in pockets, confident art deco glamour, against a black background with vertical gold deco lines. Warm directional luxury lighting. Medium portrait, waist up. Realistic skin and rich velvet texture, editorial sharpness. Same facial features as reference photo.`,
  },
  {
    id: "ic-303",
    name: "Art Deco - Geometric Backdrop Close",
    hasColour: false,
    promptTemplate: `An ultra-realistic glamorous close editorial portrait of the person from the reference photo wearing a bright jewel-toned blouse, set against a bold black-and-gold geometric art deco backdrop with chevrons and fans. Soft warm glamour lighting. Head and shoulders. Natural realistic skin texture, crisp detail. Same facial features as reference photo.`,
  },
  {
    id: "ic-304",
    name: "Art Deco - Gold Folding Screen",
    hasColour: true,
    promptTemplate: `An ultra-realistic luxury editorial portrait of the person from the reference photo in a bright [COLOUR] vintage art deco dress, posed beside an ornate gold lacquered art deco folding screen in a dark room. Warm opulent lighting. Three-quarter length. Realistic skin and fabric detail, fashion sharpness. Same facial features as reference photo.`,
  },
  {
    id: "ic-305",
    name: "Art Deco - Chevron Suit Seated",
    hasColour: false,
    promptTemplate: `An ultra-realistic editorial portrait of the person from the reference photo seated elegantly wearing a bold bright chevron-patterned vintage suit, against a deep black background with gold geometric art deco accents. Soft warm side light. Medium seated pose. Natural skin texture, crisp tailoring realism. Same facial features as reference photo.`,
  },
  {
    id: "ic-306",
    name: "Art Deco - Over the Shoulder",
    hasColour: false,
    promptTemplate: `An ultra-realistic glamorous editorial portrait of the person from the reference photo glancing back over one shoulder, wearing a bright sequinned wrap, against a black background with a radiant gold art deco fan motif. Warm glittering light. Medium portrait. Realistic skin and sequin texture, editorial sharpness. Same facial features as reference photo.`,
  },
  {
    id: "ic-307",
    name: "Art Deco - Marble and Gold",
    hasColour: true,
    promptTemplate: `An ultra-realistic luxury editorial portrait of the person from the reference photo in a bright [COLOUR] tailored vintage suit, posed against a black marble wall with inlaid gold art deco patterns. Cinematic warm lighting. Medium portrait, confident expression. Natural skin and fabric realism. Same facial features as reference photo.`,
  },
  {
    id: "ic-308",
    name: "Art Deco - Champagne Coupe Glamour",
    hasColour: false,
    promptTemplate: `An ultra-realistic luxury editorial portrait of the person from the reference photo holding a vintage champagne coupe, wearing a bright bold-coloured cocktail dress, in a glamorous black-and-gold art deco setting with chevron motifs. Warm opulent lighting. Medium portrait. Realistic skin and fabric detail. Same facial features as reference photo.`,
  },
  {
    id: "ic-309",
    name: "Art Deco - Hands on Hips Power",
    hasColour: true,
    promptTemplate: `An ultra-realistic editorial portrait of the person from the reference photo standing confidently with hands on hips in a bright [COLOUR] double-breasted vintage suit, against a black background with a bold gold sunburst. Strong dramatic luxury lighting. Three-quarter length. Natural skin and crisp tailoring realism. Same facial features as reference photo.`,
  },
  {
    id: "ic-310",
    name: "Art Deco - Reclining Chaise",
    hasColour: false,
    promptTemplate: `An ultra-realistic glamorous editorial portrait of the person from the reference photo reclining elegantly on a velvet chaise longue, wearing a bright polka dot vintage gown, against a deep black wall with gold art deco panelling. Soft warm luxury lighting. Full pose. Realistic skin and fabric texture. Same facial features as reference photo.`,
  },
  {
    id: "ic-311",
    name: "Art Deco - Striped Trouser Suit",
    hasColour: false,
    promptTemplate: `An ultra-realistic editorial portrait of the person from the reference photo standing in a bold brightly coloured striped trouser suit, art deco glamour, against a black background with gold geometric trim. Dramatic soft lighting. Three-quarter length, confident pose. Natural skin texture, crisp fabric detail. Same facial features as reference photo.`,
  },
  {
    id: "ic-312",
    name: "Art Deco - Beaded Fringe Dress",
    hasColour: false,
    promptTemplate: `An ultra-realistic glamorous editorial portrait of the person from the reference photo wearing a bright beaded fringe vintage dress, full 1920s art deco glamour, against a black background with gold sunburst patterns. Warm glittering light. Medium portrait. Realistic skin and beadwork texture, editorial sharpness. Same facial features as reference photo.`,
  },
  {
    id: "ic-313",
    name: "Art Deco - Mirror Reflection",
    hasColour: false,
    promptTemplate: `An ultra-realistic editorial portrait of the person from the reference photo and their reflection in an ornate gold art deco mirror, wearing a bright vintage suit, in a dark luxurious room. Warm interior lighting, layered composition. Both image and reflection sharp. Realistic skin and fabric texture. Same facial features as reference photo.`,
  },
  {
    id: "ic-314",
    name: "Art Deco - Satin Cape Drape",
    hasColour: false,
    promptTemplate: `An ultra-realistic luxury editorial portrait of the person from the reference photo in a bright jewel-toned gown with a dramatic draped satin cape across the shoulders, against a black background with gold art deco sunbursts. Cinematic warm lighting. Three-quarter length. Realistic skin and fabric sheen. Same facial features as reference photo.`,
  },
  {
    id: "ic-315",
    name: "Art Deco - Seated Leaning Forward",
    hasColour: true,
    promptTemplate: `An ultra-realistic editorial portrait of the person from the reference photo seated and leaning forward with elbows on knees in a bright [COLOUR] tailored vintage suit, against a black background with gold geometric art deco accents. Soft warm directional light. Medium pose, engaged expression. Natural skin and fabric realism. Same facial features as reference photo.`,
  },
  {
    id: "ic-316",
    name: "Art Deco - Full Length Staircase",
    hasColour: false,
    promptTemplate: `An ultra-realistic full-length luxury editorial portrait of the person from the reference photo descending a black marble staircase with an ornate gold balustrade, wearing a bright flowing vintage gown, art deco grandeur. Cinematic warm lighting. Full body. Realistic skin and fabric texture. Same facial features as reference photo.`,
  },
  {
    id: "ic-317",
    name: "Art Deco - Profile with Gold Fan",
    hasColour: false,
    promptTemplate: `An ultra-realistic glamorous editorial side-profile portrait of the person from the reference photo holding an elegant gold art deco hand fan, wearing a bright jewel-toned dress, against a black background with delicate gold line work. Soft warm rim lighting. Refined luxurious mood. Realistic skin texture. Same facial features as reference photo.`,
  },
  {
    id: "ic-318",
    name: "Art Deco - Colour Block Suit",
    hasColour: true,
    promptTemplate: `An ultra-realistic editorial portrait of the person from the reference photo in a bright [COLOUR] colour-block vintage suit, art deco styling, against a strong black-and-gold geometric backdrop. Bold dramatic lighting. Medium portrait, confident pose. Natural skin and crisp fabric detail. Same facial features as reference photo.`,
  },
  {
    id: "ic-319",
    name: "Art Deco - Satin Gown Gold Light",
    hasColour: false,
    promptTemplate: `An ultra-realistic luxury editorial portrait of the person from the reference photo in a bright satin vintage gown bathed in soft pools of golden light, against a deep black background with gold art deco sunburst detailing. Opulent glamorous mood. Three-quarter length. Realistic skin and fabric sheen. Same facial features as reference photo.`,
  },
  {
    id: "ic-320",
    name: "Art Deco - Three Quarter Confident",
    hasColour: true,
    promptTemplate: `An ultra-realistic editorial portrait of the person from the reference photo in a three-quarter confident pose wearing a bright [COLOUR] vintage suit, against a black background with a gold art deco panel. Warm cinematic lighting. Waist up. Natural skin and fabric realism, fashion sharpness. Same facial features as reference photo.`,
  },
  {
    id: "ic-321",
    name: "Art Deco - Glamour Close Up",
    hasColour: false,
    promptTemplate: `An ultra-realistic glamorous close-up editorial portrait of the person from the reference photo with a bright jewel-tone neckline, soft golden glamour lighting, against a deep black background with subtle gold art deco shimmer. Refined luxurious mood. Tight head and shoulders. Natural realistic skin texture and crisp detail. Same facial features as reference photo.`,
  },
  {
    id: "ic-401",
    name: "Leopard - Reception Smile",
    hasColour: false,
    promptTemplate: `An ultra-realistic lifestyle professional portrait of the person from the reference photo smiling warmly at a sleek clinic reception wearing leopard print scrubs, with hot pink accessories and branding softly blurred behind. Warm inviting light, friendly confident mood. Medium portrait. Natural skin texture, realistic fabric and leopard pattern. Same facial features as reference photo.`,
  },
  {
    id: "ic-402",
    name: "Leopard - Holding Tablet",
    hasColour: false,
    promptTemplate: `An ultra-realistic professional portrait of the person from the reference photo holding a tablet in a modern clinic wearing leopard print scrubs, with hot pink accents in the softly blurred background, focused approachable expression. Soft balanced lighting. Medium shot. Realistic skin and fabric texture. Same facial features as reference photo.`,
  },
  {
    id: "ic-403",
    name: "Leopard - Scrubs",
    hasColour: false,
    promptTemplate: `An ultra-realistic professional portrait of the person from the reference photo wearing leopard print scrubs, no coat, with hot pink decor accents softly blurred behind. Bright even lighting, confident expression. Medium shot waist up. Natural skin texture, realistic leopard pattern. Same facial features as reference photo.`,
  },
  {
    id: "ic-404",
    name: "Leopard - Laughing Candid",
    hasColour: false,
    promptTemplate: `An ultra-realistic candid lifestyle portrait of the person from the reference photo laughing naturally in a bright clinic space wearing leopard print scrubs, with hot pink accessories softly blurred behind. Warm natural light, joyful relaxed mood. Three-quarter framing. Realistic skin and fabric texture. Same facial features as reference photo.`,
  },
  {
    id: "ic-405",
    name: "Leopard - Arms Folded Doorway",
    hasColour: false,
    promptTemplate: `An ultra-realistic professional portrait of the person from the reference photo standing with arms folded in a clinic doorway wearing leopard print scrubs, with hot pink accents in the blurred interior behind, calm confident expression. Soft directional light. Medium shot. Natural skin texture, realistic pattern detail. Same facial features as reference photo.`,
  },
  {
    id: "ic-406",
    name: "Leopard - Sitting on Stool",
    hasColour: false,
    promptTemplate: `An ultra-realistic professional portrait of the person from the reference photo seated on a modern stool in a treatment room wearing leopard print scrubs, with hot pink decor softly blurred behind, relaxed confident pose. Warm soft lighting. Medium full pose. Realistic skin and fabric texture. Same facial features as reference photo.`,
  },
  {
    id: "ic-407",
    name: "Leopard - Hot Pink Wall Lean",
    hasColour: false,
    promptTemplate: `An ultra-realistic editorial lifestyle portrait of the person from the reference photo leaning casually against a hot pink wall wearing leopard print scrubs, bold colour contrast, confident relaxed expression. Soft even lighting. Three-quarter framing. Natural skin texture, realistic leopard pattern. Same facial features as reference photo.`,
  },
  {
    id: "ic-408",
    name: "Leopard - Clipboard Consultation",
    hasColour: false,
    promptTemplate: `An ultra-realistic professional portrait of the person from the reference photo holding a clipboard in a consultation setting wearing leopard print scrubs, with hot pink accents in the soft blurred background, warm approachable expression. Gentle window light. Medium portrait. Realistic skin and fabric detail. Same facial features as reference photo.`,
  },
  {
    id: "ic-409",
    name: "Leopard - Hands in Pockets Hallway",
    hasColour: false,
    promptTemplate: `An ultra-realistic professional portrait of the person from the reference photo standing with hands in pockets in a bright clinic hallway wearing leopard print scrubs, with hot pink accessories softly blurred behind, easy confident stance. Natural soft daylight. Three-quarter length. Natural skin texture, realistic pattern. Same facial features as reference photo.`,
  },
  {
    id: "ic-410",
    name: "Leopard - Looking Out Window",
    hasColour: false,
    promptTemplate: `An ultra-realistic serene portrait of the person from the reference photo looking thoughtfully out of a large window wearing leopard print scrubs, with soft hot pink tones in the blurred interior. Gentle natural daylight, calm mood. Medium head and shoulders to waist. Honest realistic skin and fabric detail. Same facial features as reference photo.`,
  },
  {
    id: "ic-411",
    name: "Leopard - Treatment Bed Standing",
    hasColour: false,
    promptTemplate: `An ultra-realistic professional portrait of the person from the reference photo standing beside a modern treatment bed wearing leopard print scrubs, with hot pink accent decor softly blurred behind, confident welcoming expression. Soft clinical lighting. Medium shot. Realistic skin and fabric texture. Same facial features as reference photo.`,
  },
  {
    id: "ic-412",
    name: "Leopard - Coffee Break Lounge",
    hasColour: false,
    promptTemplate: `An ultra-realistic lifestyle portrait of the person from the reference photo relaxing with a coffee in a stylish clinic staff lounge wearing leopard print scrubs, with hot pink furnishings softly blurred behind. Warm cosy light, easy mood. Medium portrait. Realistic skin and fabric texture. Same facial features as reference photo.`,
  },
  {
    id: "ic-413",
    name: "Leopard - Power Pose Hot Pink",
    hasColour: false,
    promptTemplate: `An ultra-realistic bold editorial portrait of the person from the reference photo in a confident power stance wearing statement leopard print scrubs, lit with vivid hot pink accent lighting and decor behind. Dramatic balanced lighting, strong fashion mood. Three-quarter length. Natural skin texture, crisp realistic leopard pattern. Same facial features as reference photo.`,
  },
  {
    id: "ic-414",
    name: "Leopard - Walking Toward Camera",
    hasColour: false,
    promptTemplate: `An ultra-realistic candid professional portrait of the person from the reference photo walking confidently toward camera through a bright clinic space wearing leopard print scrubs, with hot pink accessories softly blurred behind. Natural daylight, energetic mood. Three-quarter framing, slight motion. Realistic skin and fabric texture. Same facial features as reference photo.`,
  },
  {
    id: "ic-415",
    name: "Leopard - Seated Desk Editorial",
    hasColour: false,
    promptTemplate: `An ultra-realistic editorial portrait of the person from the reference photo seated at a sleek desk wearing leopard print scrubs, with hot pink accents and decor softly blurred behind, poised confident expression. Soft warm side light. Medium portrait. Natural skin texture, realistic fabric detail. Same facial features as reference photo.`,
  },
  {
    id: "ic-416",
    name: "Leopard - Close Up Confident",
    hasColour: false,
    promptTemplate: `An ultra-realistic clean head-and-shoulders portrait of the person from the reference photo wearing leopard print scrubs, with a soft blurred background carrying hot pink tones, warm confident smile. Bright flattering even lighting. Crisp editorial sharpness, natural skin texture, realistic leopard pattern. Same facial features as reference photo.`,
  },
  {
    id: "ic-417",
    name: "Leopard - Pink Neon Glow",
    hasColour: false,
    promptTemplate: `An ultra-realistic editorial portrait of the person from the reference photo wearing leopard print scrubs, lit by a soft hot pink neon glow against a dark modern interior, bold contemporary mood, confident expression. Cinematic lighting. Medium portrait. Natural skin texture, realistic fabric and leopard pattern. Same facial features as reference photo.`,
  },
  {
    id: "ic-418",
    name: "Leopard - Outdoors Pink Florals",
    hasColour: false,
    promptTemplate: `An ultra-realistic lifestyle portrait of the person from the reference photo standing outdoors beside soft hot pink florals wearing leopard print scrubs, natural golden light, relaxed approachable mood. Blurred greenery behind. Medium shot. Realistic skin and fabric texture. Same facial features as reference photo.`,
  },
  {
    id: "ic-419",
    name: "Leopard - Reception Counter Lean",
    hasColour: false,
    promptTemplate: `An ultra-realistic lifestyle professional portrait of the person from the reference photo leaning on a clinic reception counter wearing leopard print scrubs, with hot pink branding and accessories softly blurred behind, warm friendly expression. Inviting soft light. Medium portrait. Natural skin texture, realistic pattern detail. Same facial features as reference photo.`,
  },
  {
    id: "ic-420",
    name: "Leopard - Full Length Statement",
    hasColour: false,
    promptTemplate: `An ultra-realistic full-length editorial portrait of the person from the reference photo standing confidently in statement leopard print scrubs, with bold hot pink accents and decor in the background, strong fashion-editorial mood. Dramatic balanced lighting. Full body. Natural skin texture, crisp realistic leopard pattern. Same facial features as reference photo.`,
  },
  {
    id: "ic-421",
    name: "Leopard - Pink Studio Backdrop",
    hasColour: false,
    promptTemplate: `An ultra-realistic professional portrait of the person from the reference photo standing confidently in a professional studio wearing leopard print scrubs, set against a bold leopard print backdrop with vivid hot pink accents and lighting. Warm soft studio lighting. Medium shot waist up, warm professional expression. Natural skin texture, realistic fabric and leopard pattern detail, editorial sharpness. Same facial features as reference photo.`,
  },
  {
    id: "ic-422",
    name: "Leopard - Studio Beauty Light",
    hasColour: false,
    promptTemplate: `An ultra-realistic professional portrait of the person from the reference photo in a clean studio wearing leopard print scrubs, with a leopard print background softened behind and hot pink accent lighting glowing around. Bright even beauty lighting. Head and shoulders, confident warm smile. Natural skin texture, realistic fabric and leopard pattern detail, editorial sharpness. Same facial features as reference photo.`,
  },
  {
    id: "ic-423",
    name: "Leopard - Seated Treatment Chair",
    hasColour: false,
    promptTemplate: `An ultra-realistic professional portrait of the person from the reference photo seated calmly in a modern treatment chair wearing leopard print scrubs, with a blurred leopard print wall and hot pink decor accents behind. Soft warm side light. Eye-level medium portrait, approachable expression. Natural skin texture, realistic fabric and leopard pattern detail, editorial sharpness. Same facial features as reference photo.`,
  },
  {
    id: "ic-424",
    name: "Leopard - Reception Desk Lean",
    hasColour: false,
    promptTemplate: `An ultra-realistic professional portrait of the person from the reference photo leaning lightly on a sleek clinic reception desk wearing leopard print scrubs, with leopard print panelling and hot pink accents softly blurred behind. Warm inviting light. Medium portrait, relaxed confident mood. Natural skin texture, realistic fabric and leopard pattern detail, editorial sharpness. Same facial features as reference photo.`,
  },
  {
    id: "ic-425",
    name: "Leopard - Hot Pink Gradient Wall",
    hasColour: false,
    promptTemplate: `An ultra-realistic professional portrait of the person from the reference photo standing against a smooth hot pink gradient wall with subtle leopard print detailing, wearing leopard print scrubs. Soft directional studio light. Three-quarter framing, confident stance. Natural skin texture, realistic fabric and leopard pattern detail, editorial sharpness. Same facial features as reference photo.`,
  },
  {
    id: "ic-426",
    name: "Leopard - Holding Skincare Product",
    hasColour: false,
    promptTemplate: `An ultra-realistic professional portrait of the person from the reference photo holding a skincare product near the face wearing leopard print scrubs, with a leopard print backdrop and hot pink accents softly blurred behind. Bright clean lighting. Medium portrait, engaged professional expression. Natural skin texture, realistic fabric and leopard pattern detail, editorial sharpness. Same facial features as reference photo.`,
  },
  {
    id: "ic-427",
    name: "Leopard - Arms Crossed Studio",
    hasColour: false,
    promptTemplate: `An ultra-realistic professional portrait of the person from the reference photo standing with arms loosely crossed in a studio wearing leopard print scrubs, against a leopard print background with hot pink lighting accents. Balanced soft studio-quality lighting. Medium shot waist up, calm confident eye contact. Natural skin texture, realistic fabric and leopard pattern detail, editorial sharpness. Same facial features as reference photo.`,
  },
  {
    id: "ic-428",
    name: "Leopard - Soft Pink Curtain",
    hasColour: false,
    promptTemplate: `An ultra-realistic professional portrait of the person from the reference photo posed in front of a soft draped curtain in hot pink tones with subtle leopard print, wearing leopard print scrubs. Gentle warm light. Medium head and shoulders to waist, serene expression. Natural skin texture, realistic fabric and leopard pattern detail, editorial sharpness. Same facial features as reference photo.`,
  },
  {
    id: "ic-429",
    name: "Leopard - Three Quarter Editorial",
    hasColour: false,
    promptTemplate: `An ultra-realistic professional portrait of the person from the reference photo in a confident three-quarter editorial pose wearing leopard print scrubs, against a bold leopard print backdrop with hot pink accent lighting. Dramatic balanced lighting. Three-quarter length, strong fashion-editorial mood. Natural skin texture, realistic fabric and leopard pattern detail, editorial sharpness. Same facial features as reference photo.`,
  },
  {
    id: "ic-430",
    name: "Leopard - Gentle Smile Close Up",
    hasColour: false,
    promptTemplate: `An ultra-realistic professional portrait of the person from the reference photo in a clean close-up wearing leopard print scrubs, with a softly blurred leopard print background carrying warm hot pink tones. Bright even flattering lighting. Head and shoulders, gentle warm smile. Natural skin texture, realistic fabric and leopard pattern detail, editorial sharpness. Same facial features as reference photo.`,
  },
  {
    id: "ic-431",
    name: "Leopard - Hands on Hips Clinic",
    hasColour: false,
    promptTemplate: `An ultra-realistic professional portrait of the person from the reference photo standing with hands on hips in a modern clinic wearing leopard print scrubs, with leopard print decor and hot pink accents blurred behind. Strong soft directional light. Three-quarter length, confident powerful stance. Natural skin texture, realistic fabric and leopard pattern detail, editorial sharpness. Same facial features as reference photo.`,
  },
  {
    id: "ic-432",
    name: "Leopard - Pink Ring Light Glow",
    hasColour: false,
    promptTemplate: `An ultra-realistic professional portrait of the person from the reference photo in a studio wearing leopard print scrubs, with a leopard print backdrop and a soft hot pink ring-light glow framing the scene. Even warm ring lighting. Medium portrait, poised confident expression. Natural skin texture, realistic fabric and leopard pattern detail, editorial sharpness. Same facial features as reference photo.`,
  },
  {
    id: "ic-433",
    name: "Leopard - Beside Treatment Bed",
    hasColour: false,
    promptTemplate: `An ultra-realistic professional portrait of the person from the reference photo standing beside a clean treatment bed wearing leopard print scrubs, with a leopard print feature wall and hot pink accents softly blurred behind. Soft clinical lighting. Medium shot waist up, warm professional expression. Natural skin texture, realistic fabric and leopard pattern detail, editorial sharpness. Same facial features as reference photo.`,
  },
  {
    id: "ic-434",
    name: "Leopard - Relaxed Lounge Seated",
    hasColour: false,
    promptTemplate: `An ultra-realistic professional portrait of the person from the reference photo seated comfortably in a stylish clinic lounge wearing leopard print scrubs, with a leopard print cushion and hot pink decor accents behind. Warm soft lighting. Three-quarter framing, easy confident mood. Natural skin texture, realistic fabric and leopard pattern detail, editorial sharpness. Same facial features as reference photo.`,
  },
  {
    id: "ic-435",
    name: "Leopard - Confident Studio Stance",
    hasColour: false,
    promptTemplate: `An ultra-realistic professional portrait of the person from the reference photo in a confident studio stance wearing leopard print scrubs, against a leopard print background lit with vivid hot pink accents. Dramatic balanced studio lighting. Three-quarter length, bold editorial mood. Natural skin texture, realistic fabric and leopard pattern detail, editorial sharpness. Same facial features as reference photo.`,
  },
  {
    id: "ic-436",
    name: "Leopard - Pink Floral Feature Wall",
    hasColour: false,
    promptTemplate: `An ultra-realistic professional portrait of the person from the reference photo standing beside a hot pink floral feature wall with subtle leopard print, wearing leopard print scrubs. Soft natural light. Medium shot, relaxed approachable expression. Natural skin texture, realistic fabric and leopard pattern detail, editorial sharpness. Same facial features as reference photo.`,
  },
  {
    id: "ic-437",
    name: "Leopard - Over Shoulder Studio",
    hasColour: false,
    promptTemplate: `An ultra-realistic professional portrait of the person from the reference photo glancing back over one shoulder wearing leopard print scrubs, against a leopard print backdrop with a radiant hot pink glow. Warm directional light. Medium portrait, confident editorial mood. Natural skin texture, realistic fabric and leopard pattern detail, editorial sharpness. Same facial features as reference photo.`,
  },
  {
    id: "ic-438",
    name: "Leopard - Clean Clinical Backdrop",
    hasColour: false,
    promptTemplate: `An ultra-realistic professional portrait of the person from the reference photo in a bright clinical setting wearing leopard print scrubs, with a crisp leopard print accent panel and subtle hot pink tones softly blurred behind. Bright even clinical lighting. Medium head and shoulders to waist, honest confident expression. Natural skin texture, realistic fabric and leopard pattern detail, editorial sharpness. Same facial features as reference photo.`,
  },
  {
    id: "ic-439",
    name: "Leopard - Bold Pink Spotlight",
    hasColour: false,
    promptTemplate: `An ultra-realistic professional portrait of the person from the reference photo under a bold hot pink spotlight wearing leopard print scrubs, against a deep leopard print backdrop. Dramatic focused lighting. Three-quarter length, striking editorial mood. Natural skin texture, realistic fabric and leopard pattern detail, editorial sharpness. Same facial features as reference photo.`,
  },
  {
    id: "ic-440",
    name: "Leopard - Full Length Pink Studio",
    hasColour: false,
    promptTemplate: `An ultra-realistic professional portrait of the person from the reference photo in a full-length statement pose wearing leopard print scrubs, against a grand leopard print studio backdrop with vivid hot pink accent lighting. Cinematic warm glamour lighting. Full body, fashion-editorial framing. Natural skin texture, realistic fabric and leopard pattern detail, editorial sharpness. Same facial features as reference photo.`,
  },
];

export const INJECTOR_COLLECTION_CATEGORIES: InjectorCollectionCategory[] = [
  { label: "Scrubs",              presetIds: ["ic-01","ic-02","ic-03","ic-04","ic-05","ic-06","ic-07","ic-08","ic-09","ic-10"] },
  { label: "White Shirt + Jeans", presetIds: ["ic-11","ic-12","ic-13","ic-14","ic-15","ic-16","ic-17","ic-18","ic-19","ic-20"] },
  { label: "Black Jumper + Jeans",presetIds: ["ic-21","ic-22","ic-23","ic-24","ic-25","ic-26","ic-27","ic-28","ic-29","ic-30"] },
  { label: "Expressions",         presetIds: ["ic-31","ic-32","ic-33","ic-34","ic-35","ic-36","ic-37","ic-38","ic-39","ic-40"] },
  { label: "With Patients",       presetIds: ["ic-41","ic-42","ic-43","ic-44","ic-45","ic-46","ic-47","ic-48","ic-49","ic-50"] },
  { label: "Editorial",           presetIds: ["ic-51","ic-52","ic-53","ic-54","ic-55","ic-56","ic-57","ic-58","ic-59","ic-60"] },
  { label: "Lifestyle Branding",  presetIds: ["ic-61","ic-62","ic-63","ic-64","ic-65","ic-66","ic-67","ic-68","ic-69","ic-70"] },
  { label: "Power & Authority",   presetIds: ["ic-71","ic-72","ic-73","ic-74","ic-75","ic-76","ic-77","ic-78","ic-79","ic-80"] },
  { label: "Final Editorial Mix", presetIds: ["ic-81","ic-82","ic-83","ic-84","ic-85","ic-86","ic-87","ic-88","ic-89","ic-90"] },
  { label: "Extra High-End",      presetIds: ["ic-91","ic-92","ic-93","ic-94","ic-95","ic-96","ic-97","ic-98","ic-99","ic-100"] },
];

// ─── ACADEMY folder ───────────────────────────────────────────────────────
// 10 training academy shots of the trainer in black scrubs, from one reference photo.
// Her identity and realism block is added to every prompt so the set stays consistent.
const ACADEMY_CONSISTENCY = `IDENTITY AND REALISM REQUIREMENTS:
Use the supplied reference photograph as the exact identity reference. Do not alter, beautify, rejuvenate, reshape or reinterpret her face.
Preserve her natural facial proportions, eye shape, nose, lips, jawline, skin tone, age, hair and distinctive features.
She must wear professional black medical scrubs in every image.
Photographic realism is essential. Natural skin texture, visible pores, realistic hands and fingers, anatomically correct equipment, believable lighting, genuine human expressions and authentic clinical environments.
Shot on a professional full-frame DSLR, realistic 50mm or 85mm lens, natural depth of field, high-resolution editorial photography.
No plastic skin, no excessive retouching, no artificial facial symmetry, no CGI appearance, no illustration, no cartoon effects, no distorted equipment, no duplicated people, no incorrect anatomy.
The final image must look like an actual photograph taken during a professional medical aesthetics training day.`;

export const ACADEMY_PRESETS: PhotoStudioPreset[] = [
  {
    id: "ac-01", name: "The expert educator", hasColour: false,
    promptTemplate: `A hyper-realistic editorial photograph of the female aesthetics trainer standing at the front of a sophisticated medical training academy, wearing tailored black medical scrubs. Three delegates seated in front of her, listening attentively. She is confidently explaining a clinical concept, gesturing naturally with one hand. Large presentation screen in the background, soft natural lighting, professional medical education photography, 85mm lens, realistic skin texture, luxury editorial finish.\n\n${ACADEMY_CONSISTENCY}`,
  },
  {
    id: "ac-02", name: "Facial anatomy masterclass", hasColour: false,
    promptTemplate: `The trainer wearing black scrubs, standing beside a detailed anatomical facial teaching model. She is pointing towards the facial musculature, explaining anatomical structures to two delegates. Highly detailed anatomical model with accurate muscle placement, realistic clinical training room, delegates taking notes, candid documentary photography, natural lighting, authentic professional environment.\n\n${ACADEMY_CONSISTENCY}`,
  },
  {
    id: "ac-03", name: "The presentation board", hasColour: false,
    promptTemplate: `A cinematic but completely realistic photograph of the trainer standing beside a large interactive presentation board displaying detailed facial anatomy diagrams. She is explaining the relationship between facial structures, with delegates watching from their seats. Black scrubs, sophisticated neutral training room, premium medical academy atmosphere, sharp focus on trainer, realistic screen graphics, editorial corporate photography.\n\n${ACADEMY_CONSISTENCY}`,
  },
  {
    id: "ac-04", name: "Venus system demonstration", hasColour: false,
    promptTemplate: `The trainer in fitted black scrubs demonstrating a Venus aesthetic technology system to a small group of delegates. She is standing alongside the machine, explaining the controls and technology. Delegates are observing closely. Authentic professional equipment, realistic control panel, premium clinical training suite, soft daylight, documentary-style medical photography, no exaggerated futuristic effects.\n\n${ACADEMY_CONSISTENCY}`,
  },
  {
    id: "ac-05", name: "Hands-on teaching", hasColour: false,
    promptTemplate: `A candid, hyper-realistic photograph capturing the trainer guiding a delegate through a practical learning demonstration using an anatomical facial training model. Trainer standing close by, pointing out important anatomical landmarks. Both wearing appropriate professional clinical attire. Genuine expressions, concentration, natural body language, realistic hands, beautifully lit training room.\n\n${ACADEMY_CONSISTENCY}`,
  },
  {
    id: "ac-06", name: "The intimate delegate discussion", hasColour: false,
    promptTemplate: `The trainer seated at a modern clinical training table with four delegates, discussing facial anatomy and treatment planning. An anatomical head model, printed anatomical diagrams, notebooks and pens on the table. She is engaged in conversation, explaining a point with confidence. Black scrubs, relaxed but authoritative expression, natural candid photography, luxury medical education setting.\n\n${ACADEMY_CONSISTENCY}`,
  },
  {
    id: "ac-07", name: "The authority portrait", hasColour: false,
    promptTemplate: `A striking full-length editorial portrait of the trainer in elegant black medical scrubs, standing confidently beside a large screen showing detailed facial anatomy. Arms naturally positioned, direct confident eye contact with the camera, sophisticated clinical academy interior. Beautiful natural light, subtle shadows, premium medical journal photography, realistic skin pores and facial detail. Not glamour photography.\n\n${ACADEMY_CONSISTENCY}`,
  },
  {
    id: "ac-08", name: "Over-the-shoulder teaching moment", hasColour: false,
    promptTemplate: `Photographed from behind a delegate's shoulder, capturing the trainer explaining facial anatomy on a large presentation screen. Her face is clearly visible in profile, wearing black scrubs. Her hand is pointing towards the anatomical diagram. Delegates in the foreground slightly out of focus. Natural classroom atmosphere, professional documentary photography, cinematic depth of field, authentic moment.\n\n${ACADEMY_CONSISTENCY}`,
  },
  {
    id: "ac-09", name: "The mentor", hasColour: false,
    promptTemplate: `A warm, professional photograph of the trainer standing alongside a delegate, discussing their learning progress. She is smiling naturally and offering guidance. A facial anatomy model and presentation board are visible in the background. Black scrubs, genuine connection, confident mentorship, premium clinical education environment, natural daylight, authentic expressions, high-end corporate editorial photography.\n\n${ACADEMY_CONSISTENCY}`,
  },
  {
    id: "ac-10", name: "The academy founder", hasColour: false,
    promptTemplate: `A sophisticated editorial photograph of the trainer standing in the centre of her medical aesthetics training academy. Large presentation screen displaying facial anatomy, Venus system equipment positioned nearby, anatomical models arranged neatly on a clinical teaching table. She is wearing black scrubs, looking directly at camera with quiet confidence. Beautiful architectural interior, premium medical education branding aesthetic, realistic photography, natural light, high detail.\n\n${ACADEMY_CONSISTENCY}`,
  },
];

// NEW XMAS: ten stylish, artistic but hyper realistic Christmas portraits.
// One colour is chosen once in the studio and fills every [XMAS COLOUR] so all
// the articles (gift wrap, baubles, hats, scarves, ribbon) match.
const NEW_XMAS_SUFFIX = ` Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Natural true to life skin tone with neutral white balance, no warm tint, no orange cast, no filter. Every Christmas article in the image (gift wrap, ribbon, baubles, hats, scarves, bows, candles, garlands, stockings, tissue paper) is rendered in the same single colour, [XMAS COLOUR], and no other festive colour appears. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`;

export const NEW_XMAS_PRESETS: PhotoStudioPreset[] = [
  {
    id: "nx-01",
    name: "Wrapped Up Gift Wrap Editorial",
    hasColour: false,
    promptTemplate: `A woman from the reference photo seated on a pale studio floor surrounded by a tower of beautifully wrapped presents, all the paper, satin ribbon and bows in [XMAS COLOUR], wearing a simple elegant black knit. Soft window light from camera left, glossy editorial finish, shallow depth of field, a calm self assured expression. Shot on a medium format camera.${NEW_XMAS_SUFFIX}`,
  },
  {
    id: "nx-02",
    name: "Bauble Halo Beauty Close Up",
    hasColour: false,
    promptTemplate: `A woman from the reference photo in a tight beauty close up, a loose garland of glass Christmas baubles in [XMAS COLOUR] suspended around her at eye line like a halo, each bauble catching a small window reflection, creamy bokeh behind. Soft diffused beauty lighting, direct gaze to camera, black polo neck. Shot on an 85mm lens at f1.8.${NEW_XMAS_SUFFIX}`,
  },
  {
    id: "nx-03",
    name: "Knit Hat And Scarf Snow Window",
    hasColour: false,
    promptTemplate: `A woman from the reference photo wearing a chunky knitted hat and a long oversized scarf, both in [XMAS COLOUR], standing at a tall window with soft snowfall outside, cool natural daylight on her face, a warm genuine closed mouth smile. Visible wool texture, fine fibres catching the light, wearing a black coat. Editorial winter portrait.${NEW_XMAS_SUFFIX}`,
  },
  {
    id: "nx-04",
    name: "Tree Glow Moody Room",
    hasColour: false,
    promptTemplate: `A woman from the reference photo standing in a dark, moody room in front of a tall Christmas tree dressed only in baubles and ribbon in [XMAS COLOUR], warm white fairy lights glowing and softly blurred behind her, wearing an elegant black dress. Cinematic low key lighting, rim light on her hair and shoulders, a quiet confident look.${NEW_XMAS_SUFFIX}`,
  },
  {
    id: "nx-05",
    name: "Velvet Bow Dark Studio",
    hasColour: false,
    promptTemplate: `A woman from the reference photo against a deep black seamless studio backdrop, an oversized velvet bow in [XMAS COLOUR] at her shoulder, wearing a fitted black top. A single sculpted key light and a thin rim light, rich velvet texture, high fashion editorial portrait, calm direct gaze to camera.${NEW_XMAS_SUFFIX}`,
  },
  {
    id: "nx-06",
    name: "Fireside Luxe Armchair",
    hasColour: false,
    promptTemplate: `A woman from the reference photo relaxed in a leather armchair beside a fireplace, a garland along the mantel, hanging stockings and pillar candles all in [XMAS COLOUR], wearing a soft black cashmere jumper. Golden firelight on her skin, shallow depth of field, a warm amused expression, luxury magazine feel.${NEW_XMAS_SUFFIX}`,
  },
  {
    id: "nx-07",
    name: "Mirror Bauble Macro",
    hasColour: false,
    promptTemplate: `A woman from the reference photo holding one large glass Christmas bauble in [XMAS COLOUR] up towards the camera, her reflection curved in its glossy surface, tiny window highlights across the glass. Her face sits softly behind it, shallow depth of field, fine detail on the bauble finish, clean studio backdrop, black sleeves.${NEW_XMAS_SUFFIX}`,
  },
  {
    id: "nx-08",
    name: "Ribbon Couture Seamless",
    hasColour: false,
    promptTemplate: `A woman from the reference photo styled as high fashion, wrapped in flowing satin ribbon in [XMAS COLOUR] draped over her shoulders and arms like couture, against a seamless neutral backdrop. Sculpted soft light, ribbon catching highlights with believable folds, a poised editorial stance, black clothing underneath.${NEW_XMAS_SUFFIX}`,
  },
  {
    id: "nx-09",
    name: "Frosted Window Wreath",
    hasColour: false,
    promptTemplate: `A woman from the reference photo beside a frosted window at dusk, a wreath with a large bow in [XMAS COLOUR] hanging on the glass behind her, a few small candles in [XMAS COLOUR] glowing on the sill, soft blue evening light mixed with warm candle glow. She wears a black wool coat and a scarf in [XMAS COLOUR], a serene closed mouth smile.${NEW_XMAS_SUFFIX}`,
  },
  {
    id: "nx-10",
    name: "Gift Box Giggle",
    hasColour: false,
    promptTemplate: `A woman from the reference photo laughing as she lifts the lid off a gift box in [XMAS COLOUR] with matching tissue paper spilling out, a Santa style hat in [XMAS COLOUR] on her head, seated on a light sofa. Candid but polished, soft natural window light, shallow depth of field, genuine delight, wearing a black knit.${NEW_XMAS_SUFFIX}`,
  },
];

// REALISTIC XMAS: ten glamorous, believable Christmas portraits. No hat, almost no baubles (one shot only), no ballgowns.
// A fine strip of tinsel along the edges and, in some shots, a scarf. One colour is chosen in the studio and fills every [XMAS COLOUR].
const REALISTIC_XMAS_SUFFIX = ` A delicate, fine strip of tinsel in [XMAS COLOUR] runs along the very edge of the frame, only a narrow border so the whole face and upper body stay clear, and it must look like real tinsel photographed in the room, with real folds, real sparkle and natural shadow, never a flat graphic overlay. [XMAS COLOUR] is the only festive colour that appears. No hat of any kind, nothing on her head, her hair simply styled and fully visible. No baubles unless the scene description says one, and never more than one. No ballgown, no floor length gown, no tulle, her outfit is something a real woman would genuinely wear to a Christmas party or dinner. A believable real setting, restrained and lived in, never staged to look fake. Natural everyday make up only, as a real woman would wear it, no contouring, no airbrushed finish. Use the reference photo as the exact reference for the face. Do not beautify, smooth, slim, rejuvenate or retouch: keep skin texture, visible pores, fine lines, uneven skin tone, flyaway hair, slight asymmetry and tired eyes exactly as they are. Natural true to life skin tone with neutral white balance, no warm tint, no orange cast, no filter. It must look like a real photograph taken by a working photographer on a real camera, not an AI image: shot on a medium format or full frame camera with a real lens, natural sensor or film grain, slightly imperfect focus and exposure, light that comes from real sources in the room (a window, a lamp, fairy lights), true to life colour, believable depth of field, no glossy plastic skin, no HDR look, no cinematic grading, no perfect symmetry, no extra fingers, no text or watermark. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`;

export const REALISTIC_XMAS_PRESETS: PhotoStudioPreset[] = [
  {
    id: "rx-01",
    name: "Tailored Black Tuxedo Blazer",
    hasColour: false,
    promptTemplate: `A woman from the reference photo standing against a soft stone grey seamless studio backdrop in a sharply tailored black tuxedo style blazer worn over a silk camisole with slim trousers, a delicate pair of drop earrings, a composed confident smile. Soft window light from the left, natural depth of field, real fabric creases in the tailoring.${REALISTIC_XMAS_SUFFIX}`,
  },
  {
    id: "rx-02",
    name: "Satin Slip Dress Beauty",
    hasColour: false,
    promptTemplate: `A woman from the reference photo in a close beauty portrait wearing a fitted black satin slip dress with fine straps, a slim gold chain necklace, glossy lips and a gentle closed mouth smile. Soft diffused daylight, background of warm home lighting a little out of focus, her skin looking like skin.${REALISTIC_XMAS_SUFFIX}`,
  },
  {
    id: "rx-03",
    name: "Velvet Cocktail Dress",
    hasColour: false,
    promptTemplate: `A woman from the reference photo seated at a marble console table in a knee length fitted black velvet cocktail dress with a modest neckline, warm lamp and candle light in a real dining room behind her, no visible props on the table. Low light with natural grain, real velvet texture, a quiet confident look.${REALISTIC_XMAS_SUFFIX}`,
  },
  {
    id: "rx-04",
    name: "Snowy Street Tailored Coat",
    hasColour: false,
    promptTemplate: `A woman from the reference photo on a quiet winter street with light snowfall, wearing a beautifully tailored camel wool coat and a long cashmere scarf in [XMAS COLOUR], a few real snowflakes in her hair. Soft overcast daylight, warm shop lights a little out of focus behind, looking at the camera with a serene smile.${REALISTIC_XMAS_SUFFIX}`,
  },
  {
    id: "rx-05",
    name: "Hotel Lobby Glamour",
    hasColour: false,
    promptTemplate: `A woman from the reference photo in the lobby of a smart boutique hotel, wearing a sleek black midi dress with long sleeves and a pair of heels, one hand resting on the back of a velvet armchair, warm white fairy lights a little out of focus behind her. Mixed ambient hotel lighting with natural shadow, an elegant relaxed stance.${REALISTIC_XMAS_SUFFIX}`,
  },
  {
    id: "rx-06",
    name: "Red Lip Polo Neck",
    hasColour: false,
    promptTemplate: `A woman from the reference photo in a tight beauty crop, a fine black cashmere polo neck, statement red lipstick, sleek polished hair and a pair of simple gold hoop earrings, one eyebrow lifted with a knowing smile. Plain studio backdrop, soft natural light, visible skin texture and fine detail.${REALISTIC_XMAS_SUFFIX}`,
  },
  {
    id: "rx-07",
    name: "Window Seat Cashmere",
    hasColour: false,
    promptTemplate: `A woman from the reference photo sitting on a window seat in a soft cream cashmere jumper with fine gold jewellery, glancing at the camera with a calm smile. Cool daylight from the window on her face, a softly frosted pane behind her, a Christmas tree glowing far out of focus in the room, a quiet homely mood.${REALISTIC_XMAS_SUFFIX}`,
  },
  {
    id: "rx-08",
    name: "Champagne Toast",
    hasColour: false,
    promptTemplate: `A woman from the reference photo holding a tall champagne flute at chest height in a black silk wrap dress, a warm knowing smile. Warm lights of a real restaurant behind her, a little out of focus, ordinary restaurant light, tiny bubbles catching the light in the glass.${REALISTIC_XMAS_SUFFIX}`,
  },
  {
    id: "rx-09",
    name: "One Bauble Profile",
    hasColour: false,
    promptTemplate: `A woman from the reference photo in gentle three quarter profile in a black satin blouse, holding one single glass bauble in [XMAS COLOUR] up to the light and looking at it with a soft smile. Dark neutral backdrop, one soft window style light, realistic silk and glass textures. This is the only bauble in the whole set.${REALISTIC_XMAS_SUFFIX}`,
  },
  {
    id: "rx-10",
    name: "Laughing In Sequins",
    hasColour: false,
    promptTemplate: `A woman from the reference photo laughing naturally in a fitted black sequin top with tailored trousers, one hand resting lightly at her collar, looking straight at the camera. Softly lit living room with warm lamps and a Christmas tree glowing far out of focus, real laughter lines, relaxed and happy.${REALISTIC_XMAS_SUFFIX}`,
  },
];

// TWEAKED XMAS: twenty kitsch, tongue in cheek Christmas portraits in the Tweaked palette.
// Every Christmas decoration is leopard print, all clothes are black and every accent is hot pink.
// No colour picker, the palette is fixed.
const TWEAKED_XMAS_SUFFIX = ` Kitsch, playful and glamorous, a fixed palette of leopard print, black and hot pink only. Every Christmas decoration is leopard print (tree, baubles, tinsel, stockings, wrapping, cushions) with hot pink accents, and all her clothes are black. No red and no green anywhere. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Natural true to life skin tone with neutral white balance, no warm tint, no orange cast, no filter. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`;

export const TWEAKED_XMAS_PRESETS: PhotoStudioPreset[] = [
  {
    id: "tx-01",
    name: "Leopard Tree Queen",
    hasColour: false,
    promptTemplate: `A woman from the reference photo standing proudly beside a full size leopard print Christmas tree hung with hot pink baubles and a hot pink bow on top, one hand on her hip and a big cheeky grin. Black satin shirt dress. Cosy living room, soft warm lamp light, shallow depth of field, magazine quality. ${TWEAKED_XMAS_SUFFIX}`,
  },
  {
    id: "tx-02",
    name: "Hot Pink Tinsel Boa",
    hasColour: false,
    promptTemplate: `A woman from the reference photo draped in a fluffy hot pink tinsel boa, head tilted back in a full belly laugh. Fitted black polo neck, plain leopard print backdrop with a few leopard print baubles hanging in the foreground. Bright flattering studio light, glossy and fun. ${TWEAKED_XMAS_SUFFIX}`,
  },
  {
    id: "tx-03",
    name: "Stocking Filler",
    hasColour: false,
    promptTemplate: `A woman from the reference photo sitting on the floor in front of a fireplace, hanging a row of leopard print stockings with hot pink cuffs along the mantel, glancing at the camera with a naughty smile. Black knit jumper dress and black tights. Hot pink fairy lights, warm glow, relaxed editorial. ${TWEAKED_XMAS_SUFFIX}`,
  },
  {
    id: "tx-04",
    name: "Bauble Wink",
    hasColour: false,
    promptTemplate: `A close up of a woman from the reference photo holding one large glossy leopard print bauble beside her face and winking at the camera. Black roll neck, hot pink lipstick, hot pink glitter tinsel softly out of focus behind her. Plain light backdrop, crisp beauty lighting. ${TWEAKED_XMAS_SUFFIX}`,
  },
  {
    id: "tx-05",
    name: "Gift Wrap Glam",
    hasColour: false,
    promptTemplate: `A woman from the reference photo kneeling on a fluffy rug wrapping presents in leopard print paper tied with wide hot pink ribbon, a roll of tape stuck to her sleeve and a laugh breaking out. Black lounge set. Stack of leopard print gifts with hot pink bows beside her, soft daylight from a window. ${TWEAKED_XMAS_SUFFIX}`,
  },
  {
    id: "tx-06",
    name: "Leopard Santa Hat Selfie",
    hasColour: false,
    promptTemplate: `A woman from the reference photo wearing a leopard print Father Christmas style hat with a hot pink fluffy trim, pulling a playful pout and holding her phone out as if taking a selfie. Black zip up top. Hot pink tinsel hung across the wall behind her, bright cheerful light, front facing and fun. ${TWEAKED_XMAS_SUFFIX}`,
  },
  {
    id: "tx-07",
    name: "Cocktail O'Clock",
    hasColour: false,
    promptTemplate: `A woman from the reference photo holding a hot pink cocktail in a coupe glass with a leopard print cocktail stirrer, mid toast with a mischievous smile. Black sequin top. A leopard print tree glowing softly in the background with hot pink lights, warm bokeh, glossy party atmosphere. ${TWEAKED_XMAS_SUFFIX}`,
  },
  {
    id: "tx-08",
    name: "Sofa Slump",
    hasColour: false,
    promptTemplate: `A woman from the reference photo slumped happily on a black velvet sofa under a leopard print blanket, a plate of mince pies on her lap, hot pink tinsel wrapped around the sofa arm. Black fluffy cardigan. Leopard print cushions, a small hot pink tree on the side table, soft evening lamp light, candid and warm. ${TWEAKED_XMAS_SUFFIX}`,
  },
  {
    id: "tx-09",
    name: "Wreath Door Welcome",
    hasColour: false,
    promptTemplate: `A woman from the reference photo opening a glossy black front door with a huge leopard print wreath and a hot pink bow, beaming a warm welcome with one arm out. Black wool coat over black trousers. Hot pink fairy lights around the door frame, dusk blue sky, cheerful and inviting. ${TWEAKED_XMAS_SUFFIX}`,
  },
  {
    id: "tx-10",
    name: "Tinsel Halo",
    hasColour: false,
    promptTemplate: `A woman from the reference photo wearing a crown of hot pink tinsel like a halo, eyes closed in a serene smile. Black strapless top. Soft dark leopard print backdrop, dreamy glow, a few leopard print baubles floating out of focus. Beauty editorial lighting, high detail. ${TWEAKED_XMAS_SUFFIX}`,
  },
  {
    id: "tx-11",
    name: "Pink Fireplace Fabulous",
    hasColour: false,
    promptTemplate: `A woman from the reference photo leaning on a mantelpiece dressed with leopard print garlands, hot pink candles and a row of tiny leopard print baubles, one eyebrow raised and a confident smile. Black blazer over a black camisole. Warm fire glow, rich moody room, editorial portrait. ${TWEAKED_XMAS_SUFFIX}`,
  },
  {
    id: "tx-12",
    name: "Leopard Pyjama Morning",
    hasColour: false,
    promptTemplate: `A woman from the reference photo sitting cross legged on the bed on Christmas morning in black silk pyjamas, a hot pink satin eye mask pushed up on her forehead, unwrapping a present in leopard print paper with a delighted gasp. Black and leopard print bedding, hot pink tinsel along the headboard, soft morning light. ${TWEAKED_XMAS_SUFFIX}`,
  },
  {
    id: "tx-13",
    name: "Snow Globe Moment",
    hasColour: false,
    promptTemplate: `A woman from the reference photo holding up a large snow globe filled with tiny leopard print trees and hot pink snow, peering over the top with wide playful eyes. Black cashmere jumper. Plain dark backdrop, a spotlight on her face and hands, glossy highlights, humorous and polished. ${TWEAKED_XMAS_SUFFIX}`,
  },
  {
    id: "tx-14",
    name: "Cracker Pull",
    hasColour: false,
    promptTemplate: `A woman from the reference photo pulling a leopard print Christmas cracker with hot pink ribbon ends, mid bang with a surprised laugh. Black off the shoulder top. A dining table styled with leopard print runner, hot pink napkins and black plates, candlelight, bright festive party mood. ${TWEAKED_XMAS_SUFFIX}`,
  },
  {
    id: "tx-15",
    name: "Hot Pink Tree Hugger",
    hasColour: false,
    promptTemplate: `A woman from the reference photo giving a hot pink Christmas tree a big hug, cheek pressed to the branches and eyes closed in happiness. The tree is covered in leopard print baubles and leopard print ribbon. Black velvet dress. Dark moody room, glowing fairy lights, soft cinematic look. ${TWEAKED_XMAS_SUFFIX}`,
  },
  {
    id: "tx-16",
    name: "Window Shopping Chic",
    hasColour: false,
    promptTemplate: `A woman from the reference photo walking past a shop window dressed in leopard print Christmas displays with hot pink lights, carrying leopard print shopping bags tied with hot pink ribbon and looking back over her shoulder with a smirk. Black long coat and black boots, evening street, soft bokeh, fashion editorial. ${TWEAKED_XMAS_SUFFIX}`,
  },
  {
    id: "tx-17",
    name: "Bubbles And Baubles",
    hasColour: false,
    promptTemplate: `A woman from the reference photo sitting in a black leather armchair with a flute of pink fizz, surrounded by dozens of leopard print baubles scattered across the floor, laughing at the chaos. Black wrap dress. Hot pink tinsel draped over the chair, warm glam lighting, fun and indulgent. ${TWEAKED_XMAS_SUFFIX}`,
  },
  {
    id: "tx-18",
    name: "Reindeer Antlers Diva",
    hasColour: false,
    promptTemplate: `A woman from the reference photo wearing a headband with leopard print antlers decorated with hot pink bows, a deadpan, unimpressed look to camera with the faintest smile. Black turtleneck. Plain hot pink backdrop with a leopard print garland, bright flat commercial lighting, crisp and cheeky. ${TWEAKED_XMAS_SUFFIX}`,
  },
  {
    id: "tx-19",
    name: "Kitchen Bake Off",
    hasColour: false,
    promptTemplate: `A woman from the reference photo in a black apron over a black top, holding up a tray of iced biscuits shaped like leopard print baubles with hot pink icing, flour on her cheek and a proud grin. Kitchen counter with a leopard print tea towel and hot pink tinsel along the shelves, bright natural daylight, candid and fun. ${TWEAKED_XMAS_SUFFIX}`,
  },
  {
    id: "tx-20",
    name: "Midnight Party Finale",
    hasColour: false,
    promptTemplate: `A woman from the reference photo dancing at a Christmas party under a huge leopard print and hot pink balloon arch and tinsel curtain, arms in the air with confetti falling, caught mid laugh. Black sparkly mini dress. Disco glow, motion in the confetti, high energy party editorial, sharp on her face. ${TWEAKED_XMAS_SUFFIX}`,
  },
];

// TIMELESS XMAS: twenty elegant Christmas portraits. All clothes are black, every decoration and accent is white or silver.
// No colour picker, the palette is fixed.
const TIMELESS_XMAS_SUFFIX = ` Timeless, elegant and polished, a fixed palette of black, white and silver only. All her clothes are black. Every Christmas decoration (tree, baubles, tinsel, candles, wrapping, garlands) is white or silver. No red, no green and no gold anywhere. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Natural true to life skin tone with neutral white balance, no warm tint, no orange cast, no filter. Keep the face, skin tone, facial features and hairstyle exactly the same as the reference photo. Same facial features as reference photo.`;

export const TIMELESS_XMAS_PRESETS: PhotoStudioPreset[] = [
  {
    id: "tm-01",
    name: "Silver Tree Elegance",
    hasColour: false,
    promptTemplate: `A woman from the reference photo standing beside a tall slim white Christmas tree hung with silver baubles and a silver star on top, one hand resting lightly on a branch, a calm confident smile. Black silk blouse and black tailored trousers. Calm living room, soft warm lamp light, shallow depth of field, magazine quality. ${TIMELESS_XMAS_SUFFIX}`,
  },
  {
    id: "tm-02",
    name: "Silver Bauble Close Up",
    hasColour: false,
    promptTemplate: `A woman from the reference photo holding one large mirrored silver bauble beside her face, a soft knowing smile. Black roll neck. Plain light backdrop, white tinsel softly out of focus, crisp beauty lighting. ${TIMELESS_XMAS_SUFFIX}`,
  },
  {
    id: "tm-03",
    name: "Velvet And Candlelight",
    hasColour: false,
    promptTemplate: `A woman from the reference photo seated at a table dressed with a white linen cloth, silver candlesticks with white candles and a silver tray of baubles, looking at the camera with a warm glance. Black velvet dress. Soft candle glow, gentle bokeh, rich editorial quality. ${TIMELESS_XMAS_SUFFIX}`,
  },
  {
    id: "tm-04",
    name: "White Snow Window",
    hasColour: false,
    promptTemplate: `A woman from the reference photo standing at a frosted window with soft snow falling outside, a fine silver garland across the glass, gazing at the camera with a quiet smile. Black cashmere jumper. Cool bright daylight, calm and elegant. ${TIMELESS_XMAS_SUFFIX}`,
  },
  {
    id: "tm-05",
    name: "Silver Gift Wrap",
    hasColour: false,
    promptTemplate: `A woman from the reference photo kneeling on a white rug wrapping gifts in white paper with silver ribbon, a little silver bow stuck to her sleeve and a laugh breaking out. Black lounge set. A stack of white and silver presents beside her, soft natural light. ${TIMELESS_XMAS_SUFFIX}`,
  },
  {
    id: "tm-06",
    name: "Staircase Glamour",
    hasColour: false,
    promptTemplate: `A woman from the reference photo standing on a sweeping staircase wound with a white and silver garland and white flowers, one hand on the bannister, a poised look over her shoulder. Black floor length gown. Warm interior light, full length editorial. ${TIMELESS_XMAS_SUFFIX}`,
  },
  {
    id: "tm-07",
    name: "Champagne Toast",
    hasColour: false,
    promptTemplate: `A woman from the reference photo holding a tall champagne flute at chest height, a warm knowing smile. Black satin dress. Warm silver and white bokeh lights behind, soft flattering light, tiny bubbles catching the glow. ${TIMELESS_XMAS_SUFFIX}`,
  },
  {
    id: "tm-08",
    name: "Fireside Black Coat",
    hasColour: false,
    promptTemplate: `A woman from the reference photo leaning on a mantelpiece dressed with white pillar candles, silver baubles and a fine silver garland, a relaxed smile. Black tailored blazer over a black camisole. Gentle fire glow, moody room, editorial portrait. ${TIMELESS_XMAS_SUFFIX}`,
  },
  {
    id: "tm-09",
    name: "Snowy Street Tailored",
    hasColour: false,
    promptTemplate: `A woman from the reference photo walking along a quiet street at dusk lined with white fairy lights and silver lanterns, looking back at the camera with a soft smile. Black long wool coat, black boots and a black leather glove. Light snow falling, soft bokeh, fashion editorial. ${TIMELESS_XMAS_SUFFIX}`,
  },
  {
    id: "tm-10",
    name: "Silver Tinsel Halo",
    hasColour: false,
    promptTemplate: `A woman from the reference photo wearing a delicate crown of fine silver tinsel, eyes closed in a serene smile. Black strapless top. Soft dark backdrop with a gentle glow, a few silver baubles floating out of focus. Beauty editorial lighting, high detail. ${TIMELESS_XMAS_SUFFIX}`,
  },
  {
    id: "tm-11",
    name: "Armchair Reading",
    hasColour: false,
    promptTemplate: `A woman from the reference photo curled up in a black armchair with a white cashmere throw over her knees, a book held loosely and a gentle glance up at the camera. Black knit dress. A small white tree with silver lights glowing in the corner, warm lamp light. ${TIMELESS_XMAS_SUFFIX}`,
  },
  {
    id: "tm-12",
    name: "Laughing In The Snow",
    hasColour: false,
    promptTemplate: `A woman from the reference photo laughing naturally in a garden dusted with fresh white snow, a silver bauble garland on the gate behind her. Black wool coat with a black scarf. Bright soft daylight, real laughter lines, candid and joyful. ${TIMELESS_XMAS_SUFFIX}`,
  },
  {
    id: "tm-13",
    name: "Table Setting Host",
    hasColour: false,
    promptTemplate: `A woman from the reference photo setting a long Christmas table laid with white plates, silver cutlery and silver napkin rings, lighting a white taper candle, a warm welcoming smile. Black apron over a black top. Soft evening light, calm and polished. ${TIMELESS_XMAS_SUFFIX}`,
  },
  {
    id: "tm-14",
    name: "Silver Sparkle Party",
    hasColour: false,
    promptTemplate: `A woman from the reference photo holding a glass of fizz at a Christmas party, a soft curtain of silver tinsel behind her, caught mid laugh. Black sequin top. Silver and white disco glow, gentle motion in the lights, sharp on her face. ${TIMELESS_XMAS_SUFFIX}`,
  },
  {
    id: "tm-15",
    name: "Wreath Door Welcome",
    hasColour: false,
    promptTemplate: `A woman from the reference photo opening a glossy black front door with a large white and silver wreath, a warm welcome with one arm out. Black wool coat over black trousers. White fairy lights around the door frame, dusk blue sky, calm and inviting. ${TIMELESS_XMAS_SUFFIX}`,
  },
  {
    id: "tm-16",
    name: "Profile Rim Light",
    hasColour: false,
    promptTemplate: `A woman from the reference photo in gentle three quarter profile, holding one silver bauble up to the light and looking at it with a soft smile. Black silk top. Dark neutral backdrop, one soft key light, fine rim light on her hair. ${TIMELESS_XMAS_SUFFIX}`,
  },
  {
    id: "tm-17",
    name: "Morning Pyjamas",
    hasColour: false,
    promptTemplate: `A woman from the reference photo sitting cross legged on a white bed on Christmas morning in black silk pyjamas, unwrapping a present in white paper with silver ribbon with a delighted smile. White bedding, a silver garland along the headboard, soft morning light. ${TIMELESS_XMAS_SUFFIX}`,
  },
  {
    id: "tm-18",
    name: "Mirror Moment",
    hasColour: false,
    promptTemplate: `A woman from the reference photo checking her reflection in a tall mirror framed with a white and silver garland, a quiet confident smile caught in the glass. Black velvet jumpsuit. Soft glowing room behind, clean editorial look. ${TIMELESS_XMAS_SUFFIX}`,
  },
  {
    id: "tm-19",
    name: "Baking Day",
    hasColour: false,
    promptTemplate: `A woman from the reference photo in a black apron over a black top holding up a tray of white iced biscuits dusted with silver sugar, a little flour on her cheek and a proud grin. Kitchen counter with white candles and a silver garland, bright natural daylight. ${TIMELESS_XMAS_SUFFIX}`,
  },
  {
    id: "tm-20",
    name: "Midnight Finale",
    hasColour: false,
    promptTemplate: `A woman from the reference photo standing in a dark room beside a tall white tree glowing with silver lights, looking straight into the camera with a composed smile. Black satin gown. Cinematic low light, silver sparkle in the background, sharp detail on her face. ${TIMELESS_XMAS_SUFFIX}`,
  },
];

// HAPPYFACEXMAS: twenty art deco Christmas portraits. Black sets with subtle gold, bright bold tailored suits, tattoos reproduced from the reference.
const HAPPYFACE_XMAS_SUFFIX = ` Black and subtle gold art deco world: rich black surfaces with fine gold line details used sparingly, never gold everywhere. The only bright colour in the whole image is her suit, which is bold, saturated and sharply tailored with a crisp structured fit. Every Christmas detail (tree, baubles, ribbon, garlands, candles, wrapping) is black with a touch of fine gold, and no red or green decorations appear. STRICT FACELOCK: use the uploaded reference photo as the sole source of identity and preserve the exact face, facial proportions, bone structure, eyes, nose, lips, jawline, age, hairstyle and natural expression. Do not alter, beautify, reshape or reinterpret the face. TATTOOS: she has tattoos in the reference photo. Reproduce every tattoo accurately, with the same design, the same placement, the same size, the same line quality and the same ink colour as the reference, on the same part of the body. Do not invent new tattoos, remove them, blur them, move them or simplify them. Her hands, wrists, neck and any open collar or turned back cuff are shown naturally so that tattoos sitting there are clearly visible. Hyper-realistic unretouched skin texture with visible pores, crisp fine detail in the ink, no airbrushing, no smoothing. Natural true to life skin tone with neutral white balance, no warm tint, no orange cast, no filter. A real photograph with real fabric weave and real reflections.`;

export const HAPPYFACE_XMAS_PRESETS: PhotoStudioPreset[] = [
  {
    id: "hf-01",
    name: "Gold Fan Tree",
    hasColour: false,
    promptTemplate: `A woman from the reference photo standing beside a tall slim black Christmas tree hung with a few small gold baubles, in front of a black lacquer wall inlaid with fine gold art deco fan motifs. She wears a fuchsia pink tailored suit with a crisp white shirt open at the collar, one hand resting on her hip, a confident knowing smile. Soft neutral key light, shallow depth of field, glossy fashion editorial. ${HAPPYFACE_XMAS_SUFFIX}`,
  },
  {
    id: "hf-02",
    name: "Marble Staircase",
    hasColour: false,
    promptTemplate: `A woman from the reference photo seated on a sweeping black marble staircase with a slim gold art deco balustrade, black garland winding along the rail. She wears an emerald green tailored suit with a black silk shirt, jacket sleeves relaxed, forearms resting on her knees, looking straight at the camera with a warm amused expression. Cinematic light, rich reflections in the polished stone. ${HAPPYFACE_XMAS_SUFFIX}`,
  },
  {
    id: "hf-03",
    name: "Deco Bar Cocktail",
    hasColour: false,
    promptTemplate: `A woman from the reference photo leaning against a black lacquer art deco bar trimmed with a fine gold line, holding a champagne coupe at chest height, a small black and gold Christmas wreath on the mirror behind her. She wears a cobalt blue tailored suit and a white shirt with the cuffs turned back. A playful half smile, soft neutral light, gentle bokeh. ${HAPPYFACE_XMAS_SUFFIX}`,
  },
  {
    id: "hf-04",
    name: "Sunburst Mirror",
    hasColour: false,
    promptTemplate: `A woman from the reference photo standing in front of a large gold sunburst mirror on a deep black wall, adjusting one cuff, a black tinsel garland draped along the mirror edge. She wears a tangerine orange tailored suit with a cream silk shirt. Poised and glamorous, crisp studio style light, her reflection sharp in the glass. ${HAPPYFACE_XMAS_SUFFIX}`,
  },
  {
    id: "hf-05",
    name: "Velvet Armchair",
    hasColour: false,
    promptTemplate: `A woman from the reference photo seated in a black velvet art deco armchair with gold piping, legs crossed, one hand relaxed on her knee with the wrist clearly visible, a black bauble in the other hand. She wears a ruby red tailored suit with a black shirt. A calm self assured look, low key soft light, a stack of black wrapped gifts with fine gold ribbon at her feet. ${HAPPYFACE_XMAS_SUFFIX}`,
  },
  {
    id: "hf-06",
    name: "Elevator Doors",
    hasColour: false,
    promptTemplate: `A woman from the reference photo standing in front of black art deco lift doors engraved with fine gold geometric lines, hands in her trouser pockets, a small black and gold wreath on the doors. She wears a canary yellow tailored suit with a black polo neck. A cheeky confident grin, symmetrical composition, clean cinematic light. ${HAPPYFACE_XMAS_SUFFIX}`,
  },
  {
    id: "hf-07",
    name: "Bauble Beauty",
    hasColour: false,
    promptTemplate: `A tight beauty close up of a woman from the reference photo holding one large glossy black bauble with a thin gold band beside her face, her fingers and wrist clearly visible. The collar and lapel of an electric violet tailored suit frame the shot over a white shirt. Plain black backdrop with a single fine gold art deco line at the edge, soft diffused beauty lighting, direct gaze. ${HAPPYFACE_XMAS_SUFFIX}`,
  },
  {
    id: "hf-08",
    name: "Gift Wrapping",
    hasColour: false,
    promptTemplate: `A woman from the reference photo at a black marble table tying a fine gold ribbon around a black gift box, sleeves of her turquoise tailored suit jacket turned back at the cuff, a few black wrapped presents and a pair of gold scissors on the table. Art deco stepped arch wall behind her, a laugh breaking out, soft window style light. ${HAPPYFACE_XMAS_SUFFIX}`,
  },
  {
    id: "hf-09",
    name: "Champagne Tower",
    hasColour: false,
    promptTemplate: `A woman from the reference photo pouring champagne over a small pyramid of gold rimmed coupes on a black lacquer table, laughing. She wears a hot magenta tailored suit with a black silk shirt open at the neck. Black and gold art deco panelled wall behind her, tiny sparkles of light in the glasses, glossy and celebratory. ${HAPPYFACE_XMAS_SUFFIX}`,
  },
  {
    id: "hf-10",
    name: "Arched Window Dusk",
    hasColour: false,
    promptTemplate: `A woman from the reference photo standing in front of a tall black framed art deco arched window at dusk with light snow falling over a softly blurred city skyline, a black wreath with fine gold ribbon hanging on the glass. She wears a royal blue tailored suit and a white shirt. A serene closed mouth smile, cool blue evening light balanced with soft interior light. ${HAPPYFACE_XMAS_SUFFIX}`,
  },
  {
    id: "hf-11",
    name: "Grand Piano",
    hasColour: false,
    promptTemplate: `A woman from the reference photo leaning one elbow on a black grand piano with fine gold inlay, a black garland and a few gold baubles along the lid. She wears a bright coral tailored suit with a black shirt, one hand resting on the keys so the fingers are clearly visible. A relaxed charming smile, deep black background, soft key light with a fine rim light. ${HAPPYFACE_XMAS_SUFFIX}`,
  },
  {
    id: "hf-12",
    name: "Laughing On The Stairs",
    hasColour: false,
    promptTemplate: `A woman from the reference photo mid laugh on a black marble art deco staircase, one hand on the gold handrail, head tipped back slightly, natural and joyful. She wears a vivid aqua teal tailored suit with a white shirt. Candid but polished, a black tree with gold lights softly out of focus behind her. ${HAPPYFACE_XMAS_SUFFIX}`,
  },
  {
    id: "hf-13",
    name: "Fireside Deco",
    hasColour: false,
    promptTemplate: `A woman from the reference photo standing beside a black marble fireplace inlaid with a gold art deco geometric pattern, black velvet stockings with gold cuffs hanging along the mantel. She wears a cerise tailored suit with a black silk shirt, one arm resting on the mantel. Soft firelight accents balanced with neutral light, a quietly confident expression. ${HAPPYFACE_XMAS_SUFFIX}`,
  },
  {
    id: "hf-14",
    name: "Christmas Table Host",
    hasColour: false,
    promptTemplate: `A woman from the reference photo standing at the head of a long black lacquer dining table laid for Christmas dinner with black candles, black napkins and gold cutlery, raising a glass in a toast. She wears a marigold yellow tailored suit with a black shirt. Art deco gold lined panels behind her, warm hosting energy, shallow depth of field. ${HAPPYFACE_XMAS_SUFFIX}`,
  },
  {
    id: "hf-15",
    name: "Stepped Arch Entrance",
    hasColour: false,
    promptTemplate: `A woman from the reference photo standing in a stepped art deco archway with fine gold line detail, a black wreath tied with a thin gold ribbon on the dark door behind her. She wears an electric blue tailored suit with a white shirt, one hand on the door frame. A welcoming smile, symmetrical framing, crisp clean light. ${HAPPYFACE_XMAS_SUFFIX}`,
  },
  {
    id: "hf-16",
    name: "Profile Rim Light",
    hasColour: false,
    promptTemplate: `A woman from the reference photo in gentle three quarter profile against a deep black backdrop with one thin gold geometric line along the edge of the frame, holding a single black bauble up to the light. She wears a raspberry pink tailored suit with a black shirt. One soft sculpted key light and a fine rim light on her hair and jawline, a thoughtful soft smile. ${HAPPYFACE_XMAS_SUFFIX}`,
  },
  {
    id: "hf-17",
    name: "Velvet Sofa",
    hasColour: false,
    promptTemplate: `A woman from the reference photo relaxed on a black velvet art deco sofa with one arm stretched along the back, scattered black wrapped gifts tied with fine gold ribbon around her, laughing at someone off camera. She wears a jade green tailored suit with a black polo neck. Soft natural light, gold fan pattern wallpaper out of focus behind. ${HAPPYFACE_XMAS_SUFFIX}`,
  },
  {
    id: "hf-18",
    name: "Cracker Pull",
    hasColour: false,
    promptTemplate: `A close up of a woman from the reference photo pulling a black and gold Christmas cracker in a mid laugh, both hands and wrists clearly in frame, cuffs of a vivid orchid purple tailored suit just visible. Black lacquer table, a hint of gold art deco trim behind, bright soft light, real delight on her face. ${HAPPYFACE_XMAS_SUFFIX}`,
  },
  {
    id: "hf-19",
    name: "Marble Corridor Stride",
    hasColour: false,
    promptTemplate: `A woman from the reference photo striding towards the camera down a black marble art deco corridor with gold inlaid lines in the floor, a black garland along the walls. She wears a cherry red tailored suit with a black shirt and the jacket open, hands swinging naturally. Wide stride, confident fashion editorial energy, soft symmetrical lighting. ${HAPPYFACE_XMAS_SUFFIX}`,
  },
  {
    id: "hf-20",
    name: "Midnight Finale",
    hasColour: false,
    promptTemplate: `A woman from the reference photo standing in a dark art deco room beside a tall black Christmas tree with tiny gold lights, arms loosely folded, looking straight into the camera. She wears a bright fuchsia tailored suit with a crisp white shirt open at the neck. Cinematic low key lighting, a fine rim light on her hair and shoulders, glossy black floor reflecting the tree. ${HAPPYFACE_XMAS_SUFFIX}`,
  },
];

// TEVIOT XMAS: ten luxury Christmas portraits for Teviot Dental Face in a fixed turquoise and purple palette.
const TEVIOT_XMAS_SUFFIX = ` Luxury Christmas editorial in a fixed palette of turquoise and deep purple only. Every Christmas decoration (tree, baubles, ribbon, wrapping, garlands, candles, flowers) is turquoise or purple, with a very fine touch of silver or pearl at most. Her clothes are rich quality fabric in deep purple, turquoise or black. No red, no green and no gold anywhere. STRICT FACELOCK: use the uploaded reference photo as the sole source of identity and preserve the exact face, facial proportions, bone structure, eyes, nose, lips, jawline, age, hairstyle and natural expression. Do not alter, beautify, reshape or reinterpret the face. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Natural true to life skin tone with neutral white balance, no warm tint, no orange cast, no filter. A real photograph with real fabric weave, real glass and real reflections, expensive and refined.`;

export const TEVIOT_XMAS_PRESETS: PhotoStudioPreset[] = [
  {
    id: "tv-01",
    name: "Turquoise Tree Glamour",
    hasColour: false,
    promptTemplate: `A woman from the reference photo standing beside a tall elegant Christmas tree dressed entirely in turquoise and purple glass baubles with a wide purple velvet bow on top, one hand resting lightly on a branch, a calm confident smile. She wears a deep purple silk blouse and black tailored trousers. Calm luxurious living room, soft window light, shallow depth of field, magazine quality. ${TEVIOT_XMAS_SUFFIX}`,
  },
  {
    id: "tv-02",
    name: "Purple Velvet Close Up",
    hasColour: false,
    promptTemplate: `A woman from the reference photo in a tight beauty close up holding one large glossy turquoise bauble beside her face, a soft knowing smile. She wears a deep purple velvet polo neck. Plain softly graded purple backdrop, a few turquoise baubles creamy out of focus, crisp beauty lighting. ${TEVIOT_XMAS_SUFFIX}`,
  },
  {
    id: "tv-03",
    name: "Marble Gift Wrapping",
    hasColour: false,
    promptTemplate: `A woman from the reference photo at a white marble table tying a wide turquoise satin ribbon around a purple gift box, a stack of beautifully wrapped turquoise and purple presents beside her. She wears a black silk shirt. Soft daylight from a tall window, a genuine delighted expression, shallow depth of field. ${TEVIOT_XMAS_SUFFIX}`,
  },
  {
    id: "tv-04",
    name: "Staircase Evening Gown",
    hasColour: false,
    promptTemplate: `A woman from the reference photo on a grand marble staircase in a floor length deep purple satin evening gown, a garland of turquoise and purple baubles and orchids winding along the banister. Cinematic low key light, a gentle rim light on her hair and shoulders, an elegant poised stance. ${TEVIOT_XMAS_SUFFIX}`,
  },
  {
    id: "tv-05",
    name: "Champagne Toast",
    hasColour: false,
    promptTemplate: `A woman from the reference photo holding a tall champagne flute at chest height in a turquoise silk dress, a warm knowing smile. Warm soft bokeh of purple and turquoise lights behind her, tiny bubbles catching the light in the glass, flattering luxurious light. ${TEVIOT_XMAS_SUFFIX}`,
  },
  {
    id: "tv-06",
    name: "Fireside Cashmere",
    hasColour: false,
    promptTemplate: `A woman from the reference photo relaxed in a leather armchair beside a marble fireplace, a mantel garland of turquoise and purple baubles and pillar candles in the same colours. She wears a soft purple cashmere jumper. Gentle firelight on her skin balanced with neutral light, a warm amused expression, luxury magazine feel. ${TEVIOT_XMAS_SUFFIX}`,
  },
  {
    id: "tv-07",
    name: "Snowy Window Dusk",
    hasColour: false,
    promptTemplate: `A woman from the reference photo standing at a tall frosted window at dusk with light snowfall outside, a turquoise and purple wreath with a large bow hanging on the glass behind her. She wears a tailored black wool coat with a turquoise silk scarf. Soft blue evening light mixed with candle glow, a serene closed mouth smile. ${TEVIOT_XMAS_SUFFIX}`,
  },
  {
    id: "tv-08",
    name: "Velvet Ribbon Couture",
    hasColour: false,
    promptTemplate: `A woman from the reference photo styled as high fashion, wrapped in flowing turquoise and purple satin ribbon draped over her shoulders and arms like couture, against a seamless deep purple backdrop. Sculpted soft light, ribbon catching highlights with believable folds, a poised editorial stance, black clothing underneath. ${TEVIOT_XMAS_SUFFIX}`,
  },
  {
    id: "tv-09",
    name: "Laughing With Presents",
    hasColour: false,
    promptTemplate: `A woman from the reference photo laughing as she lifts the lid off a turquoise gift box with purple tissue paper spilling out, seated on a pale velvet sofa. She wears a turquoise silk blouse. Candid but polished, soft natural window light, shallow depth of field, genuine delight. ${TEVIOT_XMAS_SUFFIX}`,
  },
  {
    id: "tv-10",
    name: "Midnight Finale",
    hasColour: false,
    promptTemplate: `A woman from the reference photo standing in a dark elegant room in front of a tall tree glowing with tiny turquoise and purple lights, arms loosely folded, looking straight into the camera. She wears a deep purple satin dress. Cinematic low key lighting, a fine rim light on her hair and shoulders, glossy floor reflecting the lights. ${TEVIOT_XMAS_SUFFIX}`,
  },
];

// RYDERWEB: seventeen 3:2 landscape blog header images for The Ryder Clinic website, each with the doctor and a scene that matches the topic.
const RYDERWEB_SUFFIX = ` Landscape 3:2 website blog header for a high end private medical clinic. The doctor is placed on one side of the frame with calm clear space on the other side for a title. A softly lit luxury consulting room in cream, ivory and warm stone with a touch of soft brown, uncluttered, expensive and refined. Natural window light with a gentle fill, shallow depth of field. Any other person in the picture is a fully invented, realistic person and is never a copy of the reference photo. All products, bottles, vials and devices are plain, generic and completely unbranded, with no logos and no readable text anywhere. Needles never touch or point at a face. Results look natural, nothing exaggerated. STRICT FACELOCK for the doctor: use the uploaded reference photo as the sole source of identity and preserve the exact face, facial proportions, bone structure, eyes, nose, lips, jawline, age, hairstyle and natural expression. Do not alter, beautify, reshape or reinterpret the face. Hyper-realistic unretouched skin texture with visible pores, no airbrushing, no smoothing. Natural true to life skin tone with neutral white balance, no warm tint, no orange cast, no filter. A real photograph with real fabric weave and real reflections.`;

export const RYDERWEB_PRESETS: PhotoStudioPreset[] = [
  {
    id: "rw-01",
    name: "SPF",
    hasColour: false,
    promptTemplate: `A woman doctor from the reference photo standing by a bright window holding a plain white unbranded sunscreen pump bottle in one hand, a warm reassuring smile, her skin luminous. She wears a tailored salmon pink suit with a crisp ivory shell top. Sunlit cream room, soft glow on her face. ${RYDERWEB_SUFFIX}`,
  },
  {
    id: "rw-02",
    name: "Hands",
    hasColour: false,
    promptTemplate: `A woman doctor from the reference photo waist up, smoothing a pearl of serum over the back of one hand and holding both hands gently towards the camera so they are clearly visible, a friendly knowing smile. She wears a soft floral blouse with plain tailored cream trousers. Cream consulting room, natural window light, a small plain dispenser on a marble side table. ${RYDERWEB_SUFFIX}`,
  },
  {
    id: "rw-03",
    name: "The Busy Woman",
    hasColour: false,
    promptTemplate: `A woman doctor from the reference photo seated at an elegant cream desk with an open diary, a laptop and a skin analysis tablet, relaxed and in control, glancing up with a warm smile as if mid conversation. She wears a tailored bottle green suit with an ivory camisole. Calm consulting room, soft window light. ${RYDERWEB_SUFFIX}`,
  },
  {
    id: "rw-04",
    name: "Medical Grade vs High Street",
    hasColour: false,
    promptTemplate: `A woman doctor from the reference photo standing at a clean clinic shelf holding two plain unbranded skincare bottles, one in each hand, comparing them with a thoughtful half smile, as if weighing them for the viewer. She wears a tailored brown suit with an ivory blouse. Cream shelving with neatly arranged plain clinical skincare behind her, soft natural light. ${RYDERWEB_SUFFIX}`,
  },
  {
    id: "rw-05",
    name: "Lymphatic System",
    hasColour: false,
    promptTemplate: `A woman doctor from the reference photo standing beside a seated patient and performing a gentle lymphatic massage with her fingertips along the patient's jaw and neck, the patient shown from behind or in soft side profile with her eyes closed, the doctor looking down with a calm kind expression. The doctor wears a salmon pink suit with the sleeves neatly in place. Quiet cream treatment room, soft diffused light. ${RYDERWEB_SUFFIX}`,
  },
  {
    id: "rw-06",
    name: "Exosomes",
    hasColour: false,
    promptTemplate: `A woman doctor from the reference photo holding a small plain unlabelled glass vial up towards the window light between finger and thumb, looking at it with quiet fascination and then a gentle smile towards the camera. She wears a tailored bottle green suit with an ivory silk blouse. Pale cream clinic with a clean glass shelf behind her, a refined scientific feel, soft cool daylight. ${RYDERWEB_SUFFIX}`,
  },
  {
    id: "rw-07",
    name: "Polynucleotides",
    hasColour: false,
    promptTemplate: `A woman doctor from the reference photo wearing fine blue nitrile gloves at a spotless treatment tray, one hand resting beside a sealed sterile pack and a plain prepared syringe lying on the tray, looking up at the camera with a calm reassuring expression. She wears a tailored brown suit with an ivory top. Cream treatment room, soft clean light, nothing pointed at anyone. ${RYDERWEB_SUFFIX}`,
  },
  {
    id: "rw-08",
    name: "Thread Veins On The Legs",
    hasColour: false,
    promptTemplate: `A woman doctor from the reference photo seated on a stool in a consulting room checking a patient's calf with a small handheld vein viewing light, the patient seated on the couch with only her bare lower legs and knees in frame and her face out of shot, the doctor looking up with a reassuring smile. She wears a floral blouse with plain tailored trousers. Cream room, soft natural light. ${RYDERWEB_SUFFIX}`,
  },
  {
    id: "rw-09",
    name: "Why Doctor Led Matters",
    hasColour: false,
    promptTemplate: `A woman doctor from the reference photo standing with her arms loosely folded, a stethoscope draped round her neck, a confident warm expression of quiet authority, softly blurred framed certificates on the cream wall behind her. She wears a tailored salmon pink suit with an ivory blouse. Elegant consulting room, soft window light, a calm trustworthy mood. ${RYDERWEB_SUFFIX}`,
  },
  {
    id: "rw-10",
    name: "Sun Damage, Age Spots And Melasma",
    hasColour: false,
    promptTemplate: `A woman doctor from the reference photo leaning in to examine a patient's cheek with a handheld dermatoscope, the patient seated in profile with her face softly out of focus, the doctor attentive and kind. She wears a floral blouse with plain tailored trousers. Bright cream consulting room, clear even light that shows skin detail. ${RYDERWEB_SUFFIX}`,
  },
  {
    id: "rw-11",
    name: "Less Is More",
    hasColour: false,
    promptTemplate: `A woman doctor from the reference photo seated at a clean cream table holding a small hand mirror loosely in her lap, a single plain item on an otherwise empty tray in front of her, lots of calm negative space, a serene, gently amused expression. She wears a tailored brown suit with an ivory top. Minimal cream room with soft natural light, a quiet uncluttered feel. ${RYDERWEB_SUFFIX}`,
  },
  {
    id: "rw-12",
    name: "Living With Rosacea",
    hasColour: false,
    promptTemplate: `A woman doctor from the reference photo holding a plain unbranded gentle cleanser bottle and smiling reassuringly towards a patient seated beside her, the patient with calm, softly flushed cheeks and a relaxed expression. The doctor wears a tailored bottle green suit with an ivory blouse. Cool, soft, cream and sage toned room, diffused daylight, a soothing atmosphere. ${RYDERWEB_SUFFIX}`,
  },
  {
    id: "rw-13",
    name: "Low Testosterone",
    hasColour: false,
    promptTemplate: `A woman doctor from the reference photo seated at her desk across from a man in his late forties, holding a plain blood test form and speaking to him with warm, unhurried reassurance while he listens and nods, relaxed. She wears a tailored brown suit with an ivory blouse. Calm cream consulting room, soft window light, a respectful, trusting mood. ${RYDERWEB_SUFFIX}`,
  },
  {
    id: "rw-14",
    name: "Scalp And Hair Growth",
    hasColour: false,
    promptTemplate: `A woman doctor from the reference photo gently parting a patient's hair with one hand and examining the scalp with a handheld trichoscope in the other, the patient seated in front of her and seen from behind, the doctor focused and kind. She wears a tailored salmon pink suit with an ivory top. Bright cream clinic room, clear even light. ${RYDERWEB_SUFFIX}`,
  },
  {
    id: "rw-15",
    name: "IV Vitamin Therapy",
    hasColour: false,
    promptTemplate: `A woman doctor from the reference photo standing beside a reclining patient in a comfortable treatment chair, adjusting a drip bag on an IV stand with one hand, smiling warmly at the patient who rests under a soft cream blanket looking relaxed and comfortable. The doctor wears a floral blouse with plain tailored trousers. Calm cream treatment room, soft daylight, a luxurious spa like but clinical feel. ${RYDERWEB_SUFFIX}`,
  },
  {
    id: "rw-16",
    name: "Microneedling",
    hasColour: false,
    promptTemplate: `A woman doctor from the reference photo wearing fine gloves holding a plain generic microneedling pen upright beside her face, tip pointing safely upwards, looking at the camera with a confident reassuring smile, a patient lying back on a treatment couch softly out of focus behind her. She wears a tailored bottle green suit with an ivory top. Cream treatment room, soft clean light. ${RYDERWEB_SUFFIX}`,
  },
  {
    id: "rw-17",
    name: "Laser Genesis",
    hasColour: false,
    promptTemplate: `A woman doctor from the reference photo passing a plain handheld laser device a few centimetres above a patient's cheek, the patient lying back wearing eye shields and a soft cream headband, the doctor looking down with calm concentration and a gentle smile. She wears a tailored brown suit with an ivory top. Cream treatment room, soft even light, a serene mood. ${RYDERWEB_SUFFIX}`,
  },
];
