import sharp from "sharp";
import opentype from "opentype.js";
import { FONT_TTF } from "./xmasOgAssets";

// Link preview picture for the photo bundles: white, black and hot pink, big letters.
// "<NAME>'S / PHOTO / BUNDLE" for a private link, "PHOTO / BUNDLES" for the order page.
let font: opentype.Font | null = null;
const getFont = () => {
  if (!font) {
    const buf = Buffer.from(FONT_TTF, "base64");
    font = opentype.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
  }
  return font;
};

const MAX_W = 1000;
const LEFT = 80;

export async function renderBundleOg(first: string | null, bundleLabel = ""): Promise<Buffer> {
  const f = getFont();
  const possessive = !first ? "" : /s$/i.test(first) ? `${first}’` : `${first}’s`;
  const lines: { t: string; fill: string }[] = [];
  if (possessive) lines.push({ t: possessive.toUpperCase(), fill: "#111111" });
  // A private link names the bundle itself, e.g. "NATASHA'S / IN CLINIC / BUNDLE". Long names wrap onto two lines.
  const label = bundleLabel.trim().toUpperCase();
  if (first && label) {
    const words = label.split(/\s+/);
    if (label.length <= 12 || words.length < 2) lines.push({ t: label, fill: "#ff208c" });
    else {
      let best = 1, diff = Infinity;
      for (let k = 1; k < words.length; k++) {
        const d = Math.abs(words.slice(0, k).join(" ").length - words.slice(k).join(" ").length);
        if (d < diff) { diff = d; best = k; }
      }
      lines.push({ t: words.slice(0, best).join(" "), fill: "#ff208c" }, { t: words.slice(best).join(" "), fill: "#ff208c" });
    }
    lines.push({ t: "BUNDLE", fill: "#111111" });
  } else if (label) {
    // A page for one bundle (e.g. /inclinic): "IN CLINIC / PHOTO BUNDLE".
    lines.push({ t: label, fill: "#ff208c" }, { t: "PHOTO", fill: "#111111" }, { t: "BUNDLE", fill: "#111111" });
  } else {
    lines.push({ t: "PHOTO", fill: "#ff208c" }, { t: first ? "BUNDLE" : "BUNDLES", fill: "#ff208c" });
  }
  let size = 150;
  const widest = (s: number) => Math.max(...lines.map((l) => f.getAdvanceWidth(l.t, s)));
  while (widest(size) > MAX_W && size > 40) size -= 4;
  const gap = Math.round(size * 1.15);
  const top = (630 - gap * lines.length) / 2 + size * 0.95;
  const paths = lines.map((l, i) => `<path d="${f.getPath(l.t, LEFT, top + gap * i, size).toPathData(2)}" fill="${l.fill}"/>`).join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630"><rect width="1200" height="630" fill="#ffffff"/><rect x="0" y="0" width="1200" height="14" fill="#ff208c"/>${paths}</svg>`;
  return sharp(Buffer.from(svg)).jpeg({ quality: 88 }).toBuffer();
}

export const firstOf = (name: string, slug: string): string | null => {
  const first = (name || "").trim().split(/\s+/)[0].replace(/[^\p{L}'’-]/gu, "");
  if (first) return first;
  const s = slug.replace(/snaps$/, "").replace(/\d+$/, "");
  return s ? s[0].toUpperCase() + s.slice(1) : null;
};
