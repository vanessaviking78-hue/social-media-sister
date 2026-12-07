import type { PhotoStudioPreset } from "./aiPortraitScenarios";

// DSLR tab: one selfie in, ten real looking photographs out.
// Same person, same clothes and same room as the selfie. Only the camera format, lens and framing change.
// No beautifying: every flaw in the original stays.

const REAL = ` Use the uploaded selfie as the exact reference for the person, their clothing and the room or setting. Keep the same outfit, the same room and the same lighting character as the selfie. Do not beautify, smooth, slim, rejuvenate or retouch. Keep every flaw exactly as it is: skin texture, pores, blemishes, lines, shadows, uneven skin tone, flyaway hair, asymmetry, tired eyes. Strict face lock: face, features, age and expression true to the selfie. It must look like a real photograph taken by a working photographer, not an AI image: natural film or sensor grain, slight imperfections in focus, true to life colour, believable depth of field, no glossy plastic skin, no HDR look, no perfect symmetry, no extra fingers, no text or watermark.`;

function dl(n: number, name: string, scene: string): PhotoStudioPreset {
  return {
    id: `dl-${String(n).padStart(2, "0")}`,
    name,
    hasColour: false,
    promptTemplate: `${scene.trim()}${REAL}`,
  };
}

const MF = "Shot on a medium format camera (Fujifilm GFX or Hasselblad), 80mm to 110mm lens, very fine detail, creamy shallow depth of field, rich tonal range.";
const LF = "Shot on a large format 4x5 view camera on sheet film, slightly soft edges, extremely fine detail in the focal plane, a gentle falloff in focus, subtle film grain.";
const MM35 = "Shot on a 35mm film camera with a 35mm or 50mm lens, visible film grain, natural contrast, a candid documentary feel.";

export const DSLR_PRESETS: PhotoStudioPreset[] = [
  dl(1, "Medium Format Close Up, Eyes", `Tight close up portrait of the person, face filling the frame, sharp focus on the eyes. ${MF}`),
  dl(2, "Medium Format Close Up, Three Quarter", `Close up portrait with the head turned slightly away from camera, looking back at the lens, shoulders in frame. ${MF}`),
  dl(3, "Medium Format Head and Shoulders", `Head and shoulders portrait facing the camera, a relaxed natural expression, window or ambient light from the side. ${MF}`),
  dl(4, "Medium Format Looking Away", `Close up portrait with the person looking off to the side, unposed, a quiet thoughtful moment. ${MF}`),
  dl(5, "Medium Format Half Smile", `Close up portrait with a genuine half smile just starting, slight movement in the face, soft natural light. ${MF}`),
  dl(6, "Medium Format Waist Up", `Waist up portrait with the person standing naturally, hands relaxed, the room softly out of focus behind them. ${MF}`),
  dl(7, "Large Format Portrait", `A formal still portrait, centred, direct to camera, a calm neutral expression, shown from the chest up. ${LF}`),
  dl(8, "Large Format Full Presence", `A seated or standing three quarter length portrait in the room, direct gaze, the surroundings visible and sharp. ${LF}`),
  dl(9, "35mm Candid Close", `A candid close portrait caught mid moment, slightly off centre, natural expression, mid conversation feel. ${MM35}`),
  dl(10, "35mm Wide In The Room", `A wider candid frame showing the person in the room, relaxed and unposed, with the environment telling the story. ${MM35}`),
];
