import type { PhotoStudioPreset } from "./aiPortraitScenarios";

// DSLR bundle: seven photo transformation styles from the shared Facebook post.
// Each card has one box ([DETAIL]) for the location, scene, outfit or destination.
// Face lock and hyper realism are added to every prompt, like the other tabs.

const LOCK = ` Hyper-realistic, true to life photograph with natural unretouched skin texture and visible pores, no airbrushing or beauty filter. Strict face lock: keep her face, features, skin tone, age, hairstyle and expression exactly as in the uploaded reference photo, with her identity completely consistent.`;

function dl(n: number, name: string, detailLabel: string, defaultDetail: string, scene: string): PhotoStudioPreset {
  return {
    id: `dl-${String(n).padStart(2, "0")}`,
    name,
    hasColour: false,
    detailLabel,
    defaultDetail,
    promptTemplate: `${scene.trim()}${LOCK}`,
  };
}

export const DSLR_PRESETS: PhotoStudioPreset[] = [
  dl(1, "DSLR Photographer Mode", "location", "a sunlit city street",
    `Turn the reference photo into a professional DSLR portrait of the same woman, set in [DETAIL]. Realistic natural lighting, shallow depth of field with a softly blurred background, sharp focus on the eyes, shot on a full frame DSLR with an 85mm lens.`),
  dl(2, "Cinematic Photoshoot", "scene", "a rain slicked street at night with warm shop lights",
    `Place the woman from the reference photo in [DETAIL]. Dramatic but realistic cinematic lighting, shallow depth of field and a cinematic colour grade, like a still from a feature film, with her identity kept consistent.`),
  dl(3, "Luxury Instagram Photoshoot", "outfit", "a tailored cream blazer and silk camisole",
    `A luxury Instagram style photoshoot of the woman from the reference photo, wearing [DETAIL], in an elegant high end interior with soft flattering light, polished editorial styling and a relaxed confident pose.`),
  dl(4, "Travel Influencer Look", "destination", "the Amalfi Coast",
    `A travel influencer photo of the woman from the reference photo in [DETAIL], natural daylight, a stylish holiday outfit suited to the place, candid and relaxed, as if taken by a friend on a camera, with recognisable scenery behind her.`),
  dl(5, "Professional Headshot", "background", "a soft neutral grey studio backdrop",
    `A professional headshot of the woman from the reference photo against [DETAIL], smart business clothing, soft even studio lighting, shoulders and head in frame, a warm approachable expression, crisp focus.`),
  dl(6, "Golden Hour Photoshoot", "location", "an open field with long grass",
    `A golden hour photoshoot of the woman from the reference photo in [DETAIL], warm low sun behind her creating a soft glow in her hair, gentle lens flare, natural relaxed pose, shallow depth of field.`),
  dl(7, "Restore Old Photos", "note", "keep the original clothing and background",
    `Restore the uploaded old photograph of the woman from the reference photo: remove scratches, creases, fading and stains, sharpen detail and rebalance the tones, with ([DETAIL]). Keep the original composition and her face exactly as it is, in clean modern photographic quality.`),
];
