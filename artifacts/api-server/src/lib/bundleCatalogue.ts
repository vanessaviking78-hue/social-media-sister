import {
  type PhotoStudioPreset,
  CLASSY_CORPORATE_PRESETS,
  BAILEY_PRESETS,
  REALISTIC_XMAS_PRESETS,
  TIMELESS_XMAS_PRESETS,
  HAPPYFACE_XMAS_PRESETS,
  AUTUMN_PRESETS,
  ROCK_GRANNY_PRESETS,
  WINTER_WOOLIES_PRESETS,
  HALLOWEEN_PRESETS,
  CASUAL_PRESETS,
  SAME_ROOM_PRESETS,
} from "./aiPortraitScenarios";
import { HOMEOFFICE_PRESETS } from "./homeofficePresets";
import { SELFIES_PRESETS } from "./selfiesPresets";

// PHOTO BUNDLES (SNAPS). Twenty ten-image bundles. One selfie in, one bundle out.
// Eleven bundles reuse tabs that already live in the AI Portrait Studio. Glamorous, Hot pink and leopard print,
// Black and white artistic and Valentine's Day are written here.

const LOCK = ` Hyper-realistic, true to life photograph with natural unretouched skin texture and visible pores, no airbrushing or beauty filter. Strict face lock: the face, features and expression must match the uploaded reference photo exactly.`;

function make(prefix: string, rows: [string, string][]): PhotoStudioPreset[] {
  return rows.map(([name, scene], i) => ({
    id: `${prefix}-${String(i + 1).padStart(2, "0")}`,
    name,
    hasColour: false,
    promptTemplate: `A woman from the reference photo. ${scene.trim()}${LOCK}`,
  }));
}

const GLAMOROUS = make("gl", [
  ["Marble Staircase Gown", "She stands on a sweeping marble staircase in a floor length black velvet gown with a low back, one hand resting on the polished banister, looking over her shoulder with quiet confidence. Warm golden light, soft blurred chandelier behind her."],
  ["Champagne Satin Close Up", "A close beauty portrait in a champagne satin cowl neck dress, soft glossy lips, delicate diamond drop earrings, a gentle closed mouth smile. Soft diffused window light, creamy blurred background."],
  ["Hotel Lobby Glamour", "She walks through a grand hotel lobby in a tailored white satin suit and heels, a small clutch in one hand, mid stride and laughing. Warm lamp light, polished marble floor, blurred gold detailing behind her."],
  ["Velvet Sofa Evening", "She reclines on a deep emerald velvet sofa in a fitted black cocktail dress, legs crossed, a glass of sparkling water in one hand, relaxed and elegant. Low warm lamps, rich shadows."],
  ["Mirror Powder Room", "She sits at a gold framed vanity mirror in a silk robe with her hair softly curled, touching up her lipstick, her reflection visible. Soft golden bulbs around the mirror, luxurious and intimate."],
  ["Red Lip Studio Portrait", "A polished studio beauty portrait against a deep charcoal backdrop, bold classic red lip, sleek hair, bare shoulders, a single strong key light with a soft rim light. Magazine beauty cover feel."],
  ["Rooftop Evening Wrap", "She stands on a city rooftop terrace at dusk in a long camel wrap coat over a black dress, the skyline glowing softly behind her, wind lifting her hair. Warm golden hour light."],
  ["Gold Sequin Moment", "She wears a fitted gold sequin dress and laughs mid conversation at a stylish party, soft bokeh fairy lights behind her. Warm, flattering, joyful and glamorous."],
  ["Library Silk Blouse", "She sits in a wood panelled library in a cream silk blouse and tailored trousers, a leather bound book open on her lap, looking up with a knowing smile. Warm lamplight, rich wood tones."],
  ["Black Tie Doorway", "She stands in a tall arched doorway in a sleek black tuxedo dress, one hand on the door frame, confident and poised. Soft evening light falling from the side."],
]);

const LEOPARD = make("lp", [
  ["Leopard Armchair Boss", "She sits in a hot pink velvet armchair wearing a fitted leopard print blazer over a black top, legs crossed, chin lifted, a confident half smile. Bright pink studio wall behind her."],
  ["Hot Pink Blazer", "She stands against a plain white studio wall in a sharply tailored hot pink blazer and black trousers, one hand in her pocket, laughing at the camera."],
  ["Leopard Coat Street", "She walks along a clean city pavement in a long leopard print coat, black sunglasses pushed into her hair, holding a hot pink coffee cup, mid stride."],
  ["Pink Sofa Leopard Cushion", "She curls up on a hot pink sofa with a leopard print cushion and throw, a pink mug in her hands, relaxed and smiling. Soft daylight, bright cheerful room."],
  ["Leopard Scarf Beauty", "A close beauty portrait with a silk leopard print scarf tied in her hair, hot pink lipstick, soft glowing skin and a warm smile. Soft diffused light, pale pink backdrop."],
  ["Pink Desk Power", "She sits at a white desk with hot pink accessories and a leopard print notebook, typing on a laptop and glancing up with a grin. Bright airy office, flattering daylight."],
  ["Leopard Heels Doorway", "She leans in a doorway in a hot pink dress and leopard print heels, one foot crossed over the other, playful and confident. Clean white interior."],
  ["Hot Pink Studio Pop", "A bold studio portrait against a solid hot pink backdrop, she wears a black leopard print top and chunky gold earrings, looking straight into the camera with attitude."],
  ["Leopard Rug Floor Shot", "She sits on a cream floor on a leopard print rug in a hot pink knit jumper and black jeans, laughing, hands wrapped around her knees. Bright natural light."],
  ["Pink Mirror Selfie Moment", "She laughs as she takes a mirror selfie in a leopard print shirt and hot pink trousers, a pink framed mirror behind her, bright and fun."],
]);

const BW_ARTISTIC = make("bw", [
  ["Window Light Profile", "A dramatic profile portrait with strong window light carving one side of her face, deep shadows on the other, a simple dark top. Quiet, artistic and timeless."],
  ["Shadow Blinds", "Slatted blind shadows fall across her face and shoulders as she looks straight to camera, a calm, direct expression. Bold contrast."],
  ["Hands And Face", "A close portrait with both hands gently framing her face, strong side light, soft skin texture and fine detail in the fingers."],
  ["Over The Shoulder", "She looks back over her bare shoulder towards the camera against a plain dark studio backdrop, hair swept up, a single soft light from behind her."],
  ["Silk Shirt Doorway", "She leans against an old doorway in an oversized white shirt, one arm raised, light and shadow falling across the frame. Film photography feel."],
  ["Laugh Candid", "A candid, unposed portrait of her laughing with her head tilted back, eyes crinkled, soft natural light. Warm, human and full of life."],
  ["Studio Stool Strong", "She sits on a plain wooden stool in a black polo neck, forearms resting on her knees, a strong, steady gaze. Plain pale studio backdrop, single soft key light."],
  ["Veil Of Hair", "A close portrait with the wind lifting loose strands of hair across her face, one eye clearly visible, soft dramatic light. Cinematic and moody."],
  ["Staircase Silhouette Light", "She sits on a wide concrete step in a long dark coat, hands in her pockets, strong directional light, long graphic shadows. Editorial and confident."],
  ["Classic Headshot Glow", "A classic head and shoulders headshot with a soft glowing key light, subtle catch lights in her eyes and a gentle smile. Timeless studio quality."],
]).map((p) => ({ ...p, promptTemplate: `${p.promptTemplate} Rendered in rich black and white.` }));

const VALENTINES = make("vd", [
  ["Pink Roses Close Up", "A close portrait holding a bouquet of soft pink roses near her face, a gentle smile, soft blush tones, a cream knit jumper. Soft diffused daylight."],
  ["Heart Balloon Laugh", "She laughs holding a single red heart shaped foil balloon in a bright, simple room with a pale pink wall, wearing a white shirt and jeans."],
  ["Galentines Table", "She sits at a candlelit table set for friends with pink napkins, strawberries and prosecco flutes, smiling warmly at the camera. Soft evening light."],
  ["Red Dress Doorway", "She stands in a doorway in a fitted red satin dress, one hand on the frame, confident and elegant. Warm interior light."],
  ["Love Letter Desk", "She sits at a desk writing a love letter with a fountain pen, red roses in a vase beside her, a soft smile. Warm window light."],
  ["Chocolate Box Treat", "She sits on a sofa in a cosy cream jumper with an open box of chocolates on her lap, one chocolate held up and a cheeky grin. Soft warm lamps, hearts garland blurred behind."],
  ["Pink Studio Heart", "A bright pink studio backdrop with a large soft heart shaped light behind her, she wears a white blazer and a red lip, a playful confident look."],
  ["Coat And Flowers Street", "She walks down a pretty street in a long camel coat holding a bunch of red tulips, smiling, a blurred cafe with fairy lights behind."],
  ["Self Love Spa Moment", "She relaxes in a white robe with a face mask pushed up on her hair and a glass of pink bubbly, candles around her, relaxed and glowing. Self love vibes."],
  ["Candlelit Dinner Glow", "A flattering candlelit portrait at a restaurant table, red wine glass in hand, soft warm light on her face, a black dress with a delicate necklace."],
]);

// IN CLINIC: she is at work in her own clinic. Selfie, a photo of her clinic and her scrubs colour in. Gloves always match the scrubs.
// Meta does not allow a needle touching a face, so every shot is prep, kit or a safe angle, and any patient is cropped or turned away.
const IN_CLINIC_BASE = "The woman from the reference photo, working as an aesthetic practitioner in her clinic. She wears fitted, plain [SCRUB COLOUR] medical scrubs and disposable nitrile gloves in exactly the same [SCRUB COLOUR] as the scrubs, so the gloves and scrubs match perfectly, on both hands whenever her hands are visible.";
const IN_CLINIC_RULES = " Compliance: no needle or syringe ever touches or enters anyone's skin or face, any syringe is capped or resting on the tray, and any patient is cropped, turned away or out of focus so no patient's face can be seen. No text, logos or brand names anywhere in the image.";
const IN_CLINIC = make("ic", [
  ["Gloving Up", "She is snapping on a glove at the wrist, head turned towards the camera with a knowing look, treatment room softly blurred behind her."],
  ["Tray Prepped", "She is arranging a stainless steel tray of capped syringes and small vials, then glancing up at the lens with a relaxed half smile."],
  ["Checking The Syringe", "Side profile: she holds a capped syringe up to the window light to check it, calm and focused."],
  ["Hands On The Tray", "A hands focused shot: her gloved hands hold a capped syringe over the tray, her face soft and out of focus behind them."],
  ["Sharps Bin Smirk", "She closes the lid of a sharps bin with a gloved hand and turns to camera with a little smirk, a job well done."],
  ["Over The Shoulder", "Shot from behind the patient's shoulder, the patient cropped out of the top of the frame, she leans in attentively with her gloved hands resting on the couch edge, looking at the patient's chin line out of frame."],
  ["Head Of The Couch", "A low angle from the foot of the treatment couch: she stands at the head of the couch, the patient only a soft blurred shape, her gloved hands mid prep above the tray."],
  ["Marking Up", "Shot from behind her shoulder as she marks up with a cosmetic pen, the patient turned away and cropped at the chin, only the pen and her gloved hand in focus."],
  ["Laughing Mid Chat", "She laughs warmly mid conversation with a patient seated on the couch, the patient cropped to the shoulders and turned away, tray in shot, gloves on."],
  ["Aftercare Chat", "She sits on a clinic stool explaining aftercare with her gloved hands gesturing, the patient seen only from behind."],
  ["Walking Into The Room", "She walks into the treatment room with both gloved hands held up in front of her, the open door behind her, a confident stride."],
  ["Arms Crossed At The Couch", "She stands beside the treatment couch with her arms crossed, gloves on, looking straight down the lens, calm and in charge."],
  ["Notes On The Tablet", "She reads patient notes on a tablet at the couch, gloved, glancing sideways towards the camera. The tablet screen shows nothing readable."],
  ["Hand Mirror Moment", "She looks into a hand mirror held up by the patient, only the back of the patient's arm visible, her gloved hand lightly pointing at the mirror."],
  ["Doorway Proud", "She stands in the doorway of her clinic room with her gloved hands clasped in front of her, relaxed and proud."],
  ["Reaching For The Shelf", "She reaches up for a plain unlabelled product bottle on a shelf, caught mid turn with a smile, gloves on."],
]).map((p) => ({ ...p, promptTemplate: `${IN_CLINIC_BASE} ${p.promptTemplate.replace(/^A woman from the reference photo\. /, "")}${IN_CLINIC_RULES}` }));

// IN CLINIC 2: exactly the same poses as IN CLINIC, shot as high end professional photography on a medium format camera.
const MEDIUM_FORMAT = " Photographed on a medium format camera (Hasselblad H6D, 80mm lens at f/4) in a high end professional photoshoot: exceptional sharpness, rich tonal depth, creamy shallow depth of field, soft studio quality lighting, refined colour grading, magazine campaign quality.";
const IN_CLINIC_2 = IN_CLINIC.map((p) => ({ ...p, id: p.id.replace(/^ic-/, "ic2-"), promptTemplate: `${p.promptTemplate}${MEDIUM_FORMAT}` }));

export type Bundle = {
  key: string;
  label: string;
  blurb: string;
  presets: PhotoStudioPreset[];
  aspect: "3:4" | "9:16";
  aspects?: ("3:4" | "9:16")[];
  mega?: boolean;
  /** Needs a photo of the person's own clinic as a second reference (IN CLINIC). */
  room?: boolean;
};

export const BUNDLES: Bundle[] = [
  { key: "inclinic", label: "IN CLINIC", blurb: "You at work in your own clinic, gloves and scrubs matching.", presets: IN_CLINIC, aspect: "3:4", room: true },
  { key: "inclinic2", label: "IN CLINIC 2", blurb: "The same clinic shots, taken on a medium format camera. High end professional photography.", presets: IN_CLINIC_2, aspect: "3:4", room: true },
  { key: "portrait", label: "Portrait shoot", blurb: "Polished professional portraits.", presets: CLASSY_CORPORATE_PRESETS.slice(0, 10), aspect: "3:4" },
  { key: "bailey", label: "David Bailey style", blurb: "Black and white studio editorial.", presets: BAILEY_PRESETS.slice(0, 10), aspect: "3:4" },
  { key: "glamorous", label: "Glamorous", blurb: "Evening glow, velvet and gold.", presets: GLAMOROUS, aspect: "3:4" },
  { key: "leopard", label: "Hot pink and leopard print", blurb: "Bold, fun and unmissable.", presets: LEOPARD, aspect: "3:4" },
  { key: "bw", label: "Black and white artistic", blurb: "Moody, timeless art portraits.", presets: BW_ARTISTIC, aspect: "3:4" },
  { key: "xmas1", label: "Xmas 1", blurb: "Luxurious, realistic Christmas.", presets: REALISTIC_XMAS_PRESETS, aspect: "3:4" },
  { key: "xmas2", label: "Xmas 2", blurb: "Silver and candlelight.", presets: TIMELESS_XMAS_PRESETS.slice(0, 10), aspect: "3:4" },
  { key: "xmas3", label: "Xmas 3", blurb: "Gold art deco glamour.", presets: HAPPYFACE_XMAS_PRESETS.slice(0, 10), aspect: "3:4" },
  { key: "valentines", label: "Valentine's Day", blurb: "Roses, red and self love.", presets: VALENTINES, aspect: "3:4" },
  { key: "autumn", label: "Autumn", blurb: "Cosy jumpers and golden light.", presets: AUTUMN_PRESETS, aspect: "3:4" },
  { key: "rocknroll", label: "Rock n Roll", blurb: "Black and white, leather and attitude.", presets: ROCK_GRANNY_PRESETS, aspect: "9:16" },
  { key: "winter", label: "Winter Woolies", blurb: "Soft knits and clinic cosy.", presets: WINTER_WOOLIES_PRESETS.slice(0, 10), aspect: "3:4" },
  { key: "halloween", label: "Halloween", blurb: "Spooky, funny and on brand.", presets: HALLOWEEN_PRESETS, aspect: "3:4" },
  { key: "classy", label: "Classy Corporate", blurb: "Boardroom and desk polish.", presets: CLASSY_CORPORATE_PRESETS.slice(10, 20), aspect: "3:4" },
  { key: "homeoffice", label: "Home Office", blurb: "Retro pink desk scenes.", presets: HOMEOFFICE_PRESETS, aspect: "3:4" },
  { key: "selfies", label: "Selfies", blurb: "Mirror selfies, ten ways.", presets: SELFIES_PRESETS.slice(0, 10), aspect: "3:4" },
  { key: "casual", label: "Casual", blurb: "Relaxed, everyday and real.", presets: CASUAL_PRESETS.slice(0, 10), aspect: "3:4" },
  { key: "sameroom", label: "Same Room", blurb: "Your own room, scrubs on.", presets: SAME_ROOM_PRESETS, aspect: "3:4" },
];

// The MEGA bundle: every bundle above in one order.
const MEGA: Bundle = {
  key: "mega",
  label: "MEGA bundle",
  blurb: "All 20 bundles in one. Every set, every style.",
  presets: BUNDLES.flatMap((b) => b.presets),
  aspect: "3:4",
  aspects: BUNDLES.flatMap((b) => b.presets.map(() => b.aspect)),
  mega: true,
};
export const MEGA_KEY = "mega";
export const ALL_BUNDLES: Bundle[] = [...BUNDLES, MEGA];

export const bundleByKey = (key: string) => ALL_BUNDLES.find((b) => b.key === key);
