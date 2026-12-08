import type { PhotoStudioPreset } from "./aiPortraitScenarios";

// ADHD bundle: 5 hyper realistic portraits with an illustrated brain floating above her head and the word ADHD. Mouth closed. Normal flaws kept.

const LOCK = ` Strict face lock: the face, features, skin tone, eye colour, freckles, nose piercing, age and body shape must match the uploaded reference photo of the woman exactly. Do not change, slim, smooth, rejuvenate or over glamourise her. Natural unretouched skin with visible pores, fine lines, small blemishes and under eye shadows kept exactly as they really are, no airbrushing, no beauty filter. Her expression is a confident closed mouth smile only, lips together, no teeth showing at all. Her hair and glasses are exactly as described in this prompt and override the hair and glasses in the reference photo. The woman herself is a hyper realistic photograph shot on a medium format camera (Hasselblad or Fujifilm GFX) with an 85mm lens, very fine detail, natural light falloff, fine natural grain, true to life colour, correct hands with five fingers, no plastic skin. The brain and the lettering are a graphic design layer added to the photograph in an editorial magazine style. The only words in the picture are the letters ADHD, spelled exactly A D H D, bold, clean and perfectly legible, no other text, no logos, no watermark.`;

const HAIR = ["Her hair is a long blonde bob, sleek and straight, sitting at the collarbone.", "Her hair is a long blonde bob, straight with a slight natural tousle, sitting at the collarbone. No curls or waves."];
const GLASSES = ["She wears thick black framed glasses with the lenses clear and showing her eyes.", "She wears thin silver metal framed glasses in a delicate love heart shape, the lenses clear and showing her eyes."];

const SCENES: [string, string][] = [
  ["Neon Pink Brain", "A clean white studio backdrop. A glowing hot pink illustrated brain with tiny golden lightning sparks fizzes in the air just above her head, with the word ADHD in huge bold black capital letters across the top of the picture behind her head. She wears a black tailored blazer over a white t shirt, arms folded, looking straight at the camera. Three quarter framing."],
  ["Sparks And Doodles", "A soft pale pink studio backdrop. A realistic anatomical brain floats above her head surrounded by hand drawn white doodle arrows, stars, lightbulbs and lightning bolts flying out of it in every direction, the word ADHD in bold white capital letters beneath the brain. She wears a hot pink blazer over a black top, one hand raised as if mid thought. Waist up portrait."],
  ["Paper Cut Brain", "A warm off white studio backdrop. A layered paper cut style brain in pink, black and cream hovers above her head, with confetti and paper stars drifting around it, the word ADHD in chunky bold black capital letters on the left of the picture. She wears a black roll neck jumper and sits on a stool, laughing softly with lips together. Three quarter framing."],
  ["Superpower Brain", "A dramatic charcoal grey studio backdrop with a soft rim light. A glowing electric blue and magenta brain with branching neurons and light trails floats above her head like a superpower, the word ADHD in bold glowing white capital letters beneath it. She wears a black leather jacket over a white shirt, hands on hips, chin slightly lifted. Waist up portrait."],
  ["Busy Desk Brain", "A bright modern home office with a white desk, a laptop and a messy pile of colourful sticky notes. A cartoon style pink brain with little arms and legs juggling tiny lightbulbs, a coffee cup and a to do list floats above her head, the word ADHD in bold black capital letters on a hot pink banner at the top of the picture. She wears a black blazer, resting her chin on one hand with a knowing closed mouth smile. Wider framing."],
];

export const ADHD_PRESETS: PhotoStudioPreset[] = SCENES.map(([name, scene], i) => ({
  id: `adhd-${String(i + 1).padStart(2, "0")}`,
  name,
  hasColour: false,
  promptTemplate: `${scene} ${HAIR[i % 2]} ${GLASSES[(i >> 1) % 2]}${LOCK}`,
}));
