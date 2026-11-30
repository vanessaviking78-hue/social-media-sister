import type { PhotoStudioPreset } from "./aiPortraitScenarios";

// SELFIES: the client taking different selfies in a mirror.
// Face lock and hyper realism are added to every prompt, like the other tabs.

const LOCK = ` Hyper-realistic, true to life photograph with natural unretouched skin texture and visible pores, no airbrushing or beauty filter. Strict face lock: the face, features and expression must match the uploaded reference photo exactly. Shot as a genuine phone mirror selfie, vertical 9:16, the phone visible in her hand, the mirror reflection looking natural and undistorted.`;

function sf(n: number, name: string, scene: string): PhotoStudioPreset {
  return {
    id: `sf-${String(n).padStart(2, "0")}`,
    name,
    hasColour: false,
    promptTemplate: `The woman from the reference photo takes a mirror selfie. ${scene.trim()}${LOCK}`,
  };
}

export const SELFIES_PRESETS: PhotoStudioPreset[] = [
  sf(1, "Clinic Scrubs Mirror", `She wears black clinic scrubs and stands in front of a full length mirror in a bright, clean treatment room, phone held at chest height, a confident half smile.`),
  sf(2, "Bathroom Mirror Glow", `She stands at a bathroom mirror with soft vanity lighting, phone held up at face height, fresh skinned and relaxed, a neat shelf of skincare behind her.`),
  sf(3, "Full Length Outfit Check", `She wears jeans and a tailored shirt and stands in front of a full length mirror in a bedroom with soft daylight, phone at waist height, one hip popped, smiling at her reflection.`),
  sf(4, "Dressing Room Mirror", `She stands in a boutique dressing room with a large mirror and warm lighting, trying on a stylish black dress, phone held at chest height, looking pleased.`),
  sf(5, "Hallway Mirror Dash", `She wears a cosy black jumper and jeans and snaps a quick selfie in a hallway mirror on her way out, handbag over one shoulder, laughing mid movement.`),
  sf(6, "Lift Mirror Selfie", `She stands in a smart lift with mirrored walls, phone held at face height, wearing a sharp blazer and trousers, looking polished and ready for the day.`),
  sf(7, "Gym Mirror Selfie", `She wears neat black activewear and takes a selfie in a gym mirror, phone at chest height, hair tied back, a natural post workout glow.`),
  sf(8, "Coat and Scarf Selfie", `She wears a long camel coat and a chunky scarf and takes a selfie in a hallway mirror, phone at face height, looking cosy and stylish.`),
  sf(9, "Getting Ready Selfie", `She sits at a dressing table with a round mirror and ring light, half way through getting ready, holding her phone up and smiling at her reflection.`),
  sf(10, "Clinic Mirror Behind Desk", `She wears clinic scrubs and stands beside a mirror in a stylish clinic reception, phone at chest height, one hand on her hip, looking warm and approachable.`),
  sf(11, "Evening Out Mirror", `She wears an elegant evening outfit and takes a selfie in a large gilt framed mirror, phone held at chest height, soft lamp light, a knowing smile.`),
  sf(12, "Casual Sunday Mirror", `She wears a relaxed oversized jumper and leggings and takes a laid back selfie in a bedroom mirror, phone at face height, tousled hair, a big natural laugh.`),
];
