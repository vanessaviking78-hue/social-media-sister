import type { PhotoStudioPreset } from "./aiPortraitScenarios";

// HOME OFFICE: ten images of her in a home office, each with one pink retro item.
// Same outfit on every image: black jumper, black mini skirt, black tights, black knee boots, blonde long bob.
// Face lock and hyper realism are added to every prompt, like the other tabs.

const LOCK = ` Hyper-realistic, true to life photograph with natural unretouched skin texture and visible pores, no airbrushing or beauty filter. Strict face lock: the face, features and expression must match the uploaded reference photo exactly.`;

const OUTFIT = `The woman from the reference photo wears a black jumper, a black mini skirt, black tights and black knee high boots, with a blonde long bob. The setting is a stylish, lived in home office with a desk, shelves and soft natural window light.`;

function ho(n: number, name: string, scene: string): PhotoStudioPreset {
  return {
    id: `ho-${String(n).padStart(2, "0")}`,
    name,
    hasColour: false,
    promptTemplate: `${OUTFIT} ${scene.trim()}${LOCK}`,
  };
}

export const HOMEOFFICE_PRESETS: PhotoStudioPreset[] = [
  ho(1, "Pink Typewriter", `She sits at the desk typing on a vintage pink typewriter, a sheet of paper curling out of it, smiling down at the keys.`),
  ho(2, "Pink Roller Boots", `A pair of pink retro roller boots hangs from the back of the office chair. She leans on the desk, one hand on her hip, laughing at the camera.`),
  ho(3, "Pink Disco Ball", `A pink mirrored disco ball hangs above the desk, scattering soft pink light across the shelves. She sits on the edge of the desk looking up at it.`),
  ho(4, "Pink Rotary Phone", `She holds the receiver of a vintage pink rotary dial telephone to her ear, one eyebrow raised, mid chat, a notepad open on the desk.`),
  ho(5, "Pink Record Player", `A pink retro record player sits on the sideboard behind her. She stands beside it flicking through vinyl records, relaxed and smiling.`),
  ho(6, "Pink Boombox", `A pink retro cassette boombox sits on the desk. She perches next to it with arms folded, head tilted, clearly enjoying the music.`),
  ho(7, "Pink Polaroid", `She holds up a pink retro instant camera, framing a shot of the viewer, with a few polaroids pinned on the wall behind her.`),
  ho(8, "Pink Retro TV", `A small pink retro television glows on a shelf behind her while she works at her laptop, glancing over her shoulder at the camera.`),
  ho(9, "Pink Lava Lamp", `A pink lava lamp glows on the desk. She leans back in her chair, legs crossed, boots on show, looking relaxed and confident.`),
  ho(10, "Pink Rolodex", `A pink retro rotary card file sits on the desk. She flicks through the cards with one finger, a knowing smile on her face.`),
];
