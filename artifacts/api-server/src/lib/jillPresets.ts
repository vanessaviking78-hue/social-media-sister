import type { PhotoStudioPreset } from "./aiPortraitScenarios";

// JILL: corporate recruitment consultant bundle. One woman (from the uploaded reference photo) shown at work.
// Five scenes, each in three outfit levels (smart, professional, casual): typing at a desk in a bright modern
// workspace, talking to a client at a desk, a party hat and champagne glasses in focus with her out of focus
// behind, holding a paper saying "Thank you for 2026", and interviewing a candidate.
// Catalogue style stock photography look. No glamorisation. Any second person is shown from behind or turned away.

const LOCK = ` Strict face lock: the face, features, skin tone, eye colour, freckles, glasses, age and body shape of the woman must match the uploaded reference photo exactly. Do not change, slim, smooth, rejuvenate or over glamourise her. Her hair is exactly as in the reference photo. She has a warm, natural, approachable expression. Hyper realistic, true to life, indistinguishable from a real photograph taken by a working commercial photographer for a recruitment agency website. Shot on a full frame professional DSLR (Canon EOS R5 or Nikon Z8) with an 35mm to 85mm lens at f/2.8 to f/4, natural window light with soft fill, sharp focus on the eyes, believable shallow depth of field with natural lens falloff, true to life colour balance, fine natural grain. Natural unretouched skin with visible pores, fine lines, small blemishes, uneven skin tone and under eye shadows kept exactly as they really are, individual flyaway hairs, no airbrushing, no beauty filter, no plastic or waxy skin, no glamour styling, no dramatic lighting. Fabric with real creases, weave and drape, correct hands with five fingers and natural proportions, real office objects with believable reflections and shadows, no HDR look, no oversaturation, no CGI or illustration look, no watermark. Any text appears only where this prompt asks for it.`;

const WORKSPACE = "A bright, modern, light filled office workspace with white and pale oak desks, large windows, a few green plants, a silver laptop and a notebook, and a softly blurred open plan office behind.";

const SMART = "She wears a smart tailored navy blazer over a crisp white blouse with tailored trousers.";
const PROFESSIONAL = "She wears a professional charcoal grey tailored suit jacket with matching trousers over a soft cream shell top.";
const CASUAL = "She wears a smart casual outfit: a soft knit jumper in a neutral colour over a collared shirt with dark tailored jeans.";

const OUTFITS: Array<[string, string]> = [
  ["Smart", SMART],
  ["Professional", PROFESSIONAL],
  ["Casual", CASUAL],
];

const SCENES: Array<[string, string]> = [
  ["Typing At Desk, Bright Workspace", `${WORKSPACE} The woman sits at a desk typing on a laptop, looking at the screen with a calm focused expression, three quarter view, medium shot.`],
  ["Talking To A Client", `${WORKSPACE} The woman sits at a desk talking to a client who sits opposite her, her hands relaxed on the desk and a notebook and pen in front of her, smiling and engaged. The client is seen from behind over the shoulder, their face not visible. Medium wide shot.`],
  ["Party Hat And Champagne", `${WORKSPACE} The woman sits at her desk in the background, softly out of focus, wearing a glittery party hat and smiling. In the sharp focus foreground sit two champagne glasses of sparkling champagne and a small pile of party poppers on the desk, the only things in crisp focus. Shallow depth of field, festive but still tidy and corporate.`],
  ["Thank You For 2026", `${WORKSPACE} The woman stands at her desk holding up a sheet of white A4 paper in both hands in front of her, the paper clearly reading in neat bold black capital letters: THANK YOU FOR 2026. She smiles warmly at the camera. The text on the paper is spelled exactly as written, sharp and legible. Waist up shot.`],
  ["Interviewing A Candidate", `${WORKSPACE} The woman sits across a desk from a candidate in a small bright meeting area, holding a pen over a printed CV and listening attentively with a friendly expression. The candidate is seen from behind, their face not visible. Medium shot.`],
];

export const JILL_PRESETS: PhotoStudioPreset[] = SCENES.flatMap(([sceneName, scene], si) =>
  OUTFITS.map(([outfitName, outfit], oi): PhotoStudioPreset => ({
    id: `jill-${String(si * 3 + oi + 1).padStart(2, "0")}`,
    name: `${sceneName}, ${outfitName}`,
    hasColour: false,
    promptTemplate: `${scene} ${outfit}${LOCK}`,
  })),
);
