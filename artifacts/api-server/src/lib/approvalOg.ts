import sharp from "sharp";
import opentype from "opentype.js";
import { FONT_TTF } from "./xmasOgAssets";

// Link preview picture for the client photo approval links: "<CLIENT NAME> / IMAGE APPROVAL", white, black and hot pink.
let font: opentype.Font | null = null;
const getFont = () => {
  if (!font) {
    const buf = Buffer.from(FONT_TTF, "base64");
    font = opentype.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
  }
  return font;
};

export async function renderApprovalOg(clientName: string): Promise<Buffer> {
  const f = getFont();
  const name = (clientName || "").replace(/\s+/g, " ").trim().toUpperCase();
  const lines: { t: string; fill: string }[] = [];
  if (name) {
    const words = name.split(" ");
    if (name.length <= 14 || words.length < 2) lines.push({ t: name, fill: "#111111" });
    else {
      let best = 1, diff = Infinity;
      for (let k = 1; k < words.length; k++) {
        const d = Math.abs(words.slice(0, k).join(" ").length - words.slice(k).join(" ").length);
        if (d < diff) { diff = d; best = k; }
      }
      lines.push({ t: words.slice(0, best).join(" "), fill: "#111111" }, { t: words.slice(best).join(" "), fill: "#111111" });
    }
  }
  lines.push({ t: "IMAGE", fill: "#ff208c" }, { t: "APPROVAL", fill: "#ff208c" });
  let size = 150;
  const widest = (s: number) => Math.max(...lines.map((l) => f.getAdvanceWidth(l.t, s)));
  while (widest(size) > 1000 && size > 40) size -= 4;
  const gap = Math.round(size * 1.15);
  const top = (630 - gap * lines.length) / 2 + size * 0.95;
  const paths = lines.map((l, i) => `<path d="${f.getPath(l.t, 80, top + gap * i, size).toPathData(2)}" fill="${l.fill}"/>`).join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630"><rect width="1200" height="630" fill="#ffffff"/><rect x="0" y="0" width="1200" height="14" fill="#ff208c"/>${paths}</svg>`;
  return sharp(Buffer.from(svg)).jpeg({ quality: 88 }).toBuffer();
}
