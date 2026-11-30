import type { PhotoStudioPreset } from "./aiPortraitScenarios";

// XMAS DECS: Christmas items on their own, no people and no reference photo.
// She picks the client colour and a clear white or black backdrop on the card. The item is shot as a clean, seamless
// product style photograph so it can be used as a full bleed background or dropped into a framed photo.

function xd(n: number, name: string, scene: string): PhotoStudioPreset {
  return {
    id: `xd-${String(n).padStart(2, "0")}`,
    name,
    hasColour: false,
    promptTemplate: scene.trim(),
  };
}

export const XMASDECS_PRESETS: PhotoStudioPreset[] = [
  xd(1, "Baubles Cluster", `A generous cluster of Christmas baubles in different sizes and finishes (glossy, matte, glitter and mirrored), hanging together on thin ribbons.`),
  xd(2, "Single Bauble", `One large, perfect Christmas bauble hanging from a thin ribbon, with a soft reflection on its surface.`),
  xd(3, "Santa Hat", `A plush Christmas Santa hat with a fluffy trim and a pom pom, standing upright and softly rounded.`),
  xd(4, "Champagne Glasses", `Two crystal champagne flutes gently clinking together, tiny bubbles rising in the champagne, a glint of light on the rims.`),
  xd(5, "Champagne Bottle", `A bottle of champagne with the cork just popped, a little spray of champagne and a few bubbles in the air.`),
  xd(6, "Wreath", `A full, lush Christmas wreath of fir and pine with a handful of berries and baubles and a big bow, hung straight on.`),
  xd(7, "Present Stack", `A neat stack of three wrapped Christmas presents of different sizes, each tied with a ribbon and a bow.`),
  xd(8, "Single Present", `One beautifully wrapped Christmas present with crisp paper and a large satin ribbon bow on top.`),
  xd(9, "Candy Canes", `Three candy canes crossed together, tied with a small satin ribbon.`),
  xd(10, "Christmas Stocking", `A hanging Christmas stocking with a chunky cuff, a little bow and a few presents peeking out of the top.`),
  xd(11, "Christmas Crackers", `Two Christmas crackers laid together, each tied with a ribbon at both ends.`),
  xd(12, "Fairy Lights", `A loose, flowing string of warm glowing fairy lights, softly lit, looped in gentle curves.`),
  xd(13, "Holly And Berries", `A sprig of glossy holly leaves with bright berries, with a small ribbon bow.`),
  xd(14, "Fir Sprig And Pine Cones", `A sprig of fresh fir with two pine cones and a light dusting of snow.`),
  xd(15, "Big Bow", `A large, luxurious satin ribbon bow with long flowing tails, as used on a wreath or present.`),
  xd(16, "Reindeer Antlers", `A reindeer antler headband, standing upright, with a little bow at the base.`),
  xd(17, "Gingerbread Men", `Two iced gingerbread men holding hands, with neat icing details and buttons.`),
  xd(18, "Snowflakes", `Three delicate, intricate snowflake ornaments of different sizes, with a gentle sparkle.`),
  xd(19, "Mini Christmas Tree", `A small, full Christmas tree decorated with baubles, ribbon and a star on top.`),
  xd(20, "Candles", `A trio of pillar candles of different heights with flames lit, with a sprig of fir at the base.`),
  xd(21, "Star Tree Topper", `A glittering Christmas star tree topper, with crisp points and a soft shine.`),
  xd(22, "Poinsettia", `A single lush poinsettia flower head with its leaves, in full bloom.`),
  xd(23, "Snow Globe", `A snow globe with a tiny festive scene inside and flakes of snow swirling in the air.`),
  xd(24, "Mistletoe", `A sprig of mistletoe with pearly berries, tied with a satin ribbon.`),
];

export function buildXmasDecPrompt(preset: PhotoStudioPreset, colour?: string, backdrop?: string, aspectRatio = "3:4"): string {
  const c = colour?.trim() || "red";
  const bg = /black/i.test(backdrop ?? "") ? "black" : "white";
  const ratio =
    aspectRatio === "9:16" ? "a vertical 9:16 orientation (tall and narrow)" :
    aspectRatio === "3:4" ? "a 3:4 portrait orientation" :
    "a square 1:1 format";
  return `${preset.promptTemplate}

Colour: the colour of the item itself is ${c}, exactly that colour and no other: the baubles, ribbons, bows, hat, wrapping paper, stocking, candles and flowers are rendered in ${c}. Do not mute it or shift it towards another hue. Glass stays clear and real fir, holly and pine stay naturally green, and any trim or accents are tasteful neutrals or soft metallics that go with ${c}.

Backdrop: a pure, flat, seamless, solid ${bg} background from edge to edge, with nothing else in the frame, no table, no surface line, no gradient, no vignette and no texture. Only a very soft natural contact shadow under or behind the item so it looks grounded.

Photographed as a premium, high end studio still life: the item centred with generous empty space around it, soft even studio lighting, a crisp sharp focus, true to life textures and realistic detail, hyper realistic, not CGI, not illustrated, not a cartoon.

No people, no hands, no text, no logos, no watermarks, and no other props. Compose the image in ${ratio}.`;
}
