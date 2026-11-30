import { Gradient } from "fabric";
import { flatHexOf, metalOfValue } from "@/lib/metal-colours";

// A colour in the Studio is a plain hex ("#d6006f"), a named metal ("metal:gold") or any colour made shiny ("metal:#d6006f").
// This turns one into something a Fabric layer can be painted with: the hex itself, or a diagonal metallic gradient.
export function fillOf(value: string, pixels?: { w: number; h: number }): string | Gradient<"linear"> {
  const m = metalOfValue(value);
  if (!m) return value;
  const stops = m.stops.map((c, i) => ({ offset: i / (m.stops.length - 1), color: c }));
  if (pixels) return new Gradient({ type: "linear", gradientUnits: "pixels", coords: { x1: 0, y1: 0, x2: pixels.w, y2: pixels.h }, colorStops: stops });
  return new Gradient({ type: "linear", gradientUnits: "percentage", coords: { x1: 0, y1: 0, x2: 1, y2: 1 }, colorStops: stops });
}

/** One plain hex that stands in for a colour (for darker shades of it, or when something needs a single number). */
export const flatOf = (value: string, fallback = "#ff2d95") => flatHexOf(value, fallback);

export function darkOf(value: string, k: number) {
  const n = parseInt(flatOf(value).replace("#", ""), 16);
  const f = (v: number) => Math.max(0, Math.round(v * (1 - k)));
  return `rgb(${f((n >> 16) & 255)},${f((n >> 8) & 255)},${f(n & 255)})`;
}
