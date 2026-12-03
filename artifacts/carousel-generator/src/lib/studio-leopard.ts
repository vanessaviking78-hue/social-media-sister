// A leopard print background for a Studio post, drawn in the browser so it never needs a picture file. Each print is a base colour with rosettes
// (broken rings round a slightly darker middle) and a scatter of small flecks. The same seed always draws the same print.

export type LeopardId = "classic" | "snow" | "blush" | "noir";
export type LeopardLook = { id: LeopardId; name: string; base: string; mid: string; ring: string; fleck: string };

export const LEOPARDS: LeopardLook[] = [
  { id: "classic", name: "Classic tan", base: "#d9a35c", mid: "#b9803a", ring: "#2a1608", fleck: "#2a1608" },
  { id: "snow", name: "Snow leopard", base: "#e9e6e1", mid: "#cfcac3", ring: "#4a4743", fleck: "#4a4743" },
  { id: "blush", name: "Blush", base: "#f3c9d2", mid: "#e5a0b1", ring: "#7a2e45", fleck: "#7a2e45" },
  { id: "noir", name: "Black and gold", base: "#16130f", mid: "#2a2216", ring: "#c9a24a", fleck: "#c9a24a" },
];

/** A leopard print in the colours of one client: their colour as the base with the rings in a deep shade of it. */
export function leopardInColour(hex: string): LeopardLook {
  const n = parseInt(hex.replace("#", ""), 16);
  const mix = (k: number, to: number) => {
    const f = (v: number) => Math.max(0, Math.min(255, Math.round(v + (to - v) * k)));
    return `rgb(${f((n >> 16) & 255)},${f((n >> 8) & 255)},${f(n & 255)})`;
  };
  return { id: "classic", name: "Brand colour", base: hex, mid: mix(0.18, 0), ring: mix(0.78, 0), fleck: mix(0.78, 0) };
}

function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function drawLeopard(look: LeopardLook, w: number, h: number, seed = 7): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const g = c.getContext("2d")!;
  const rnd = seeded(seed);
  g.fillStyle = look.base;
  g.fillRect(0, 0, w, h);
  // A soft pool of light so the print is not dead flat.
  const glow = g.createRadialGradient(w * 0.4, h * 0.35, 40, w * 0.5, h * 0.5, Math.max(w, h) * 0.8);
  glow.addColorStop(0, "rgba(255,255,255,0.13)");
  glow.addColorStop(1, "rgba(0,0,0,0.14)");
  g.fillStyle = glow;
  g.fillRect(0, 0, w, h);

  const cell = 118;
  const rosette = (cx: number, cy: number, r: number, turn: number) => {
    g.save();
    g.translate(cx, cy);
    g.rotate(turn);
    g.scale(1, 0.82 + rnd() * 0.3);
    g.fillStyle = look.mid;
    g.beginPath();
    g.ellipse(0, 0, r * 0.78, r * 0.7, 0, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = look.ring;
    g.lineCap = "round";
    g.lineJoin = "round";
    const parts = 4 + Math.floor(rnd() * 3);
    let a = rnd() * Math.PI * 2;
    for (let k = 0; k < parts; k++) {
      const span = (Math.PI * 2 / parts) * (0.55 + rnd() * 0.3);
      g.lineWidth = r * (0.2 + rnd() * 0.14);
      g.beginPath();
      const steps = 8;
      for (let s = 0; s <= steps; s++) {
        const ang = a + (span * s) / steps;
        const rad = r * (0.92 + Math.sin(s * 1.7 + k) * 0.07 + rnd() * 0.05);
        const x = Math.cos(ang) * rad, y = Math.sin(ang) * rad;
        if (s === 0) g.moveTo(x, y); else g.lineTo(x, y);
      }
      g.stroke();
      a += (Math.PI * 2) / parts;
    }
    g.restore();
  };
  for (let row = -1; row * cell * 0.92 < h + cell; row++) {
    for (let col = -1; col * cell < w + cell; col++) {
      const cx = col * cell + (row % 2 ? cell / 2 : 0) + (rnd() - 0.5) * 34;
      const cy = row * cell * 0.92 + (rnd() - 0.5) * 34;
      rosette(cx, cy, 26 + rnd() * 20, rnd() * Math.PI);
    }
  }
  // Small flecks in the gaps between the rosettes.
  g.fillStyle = look.fleck;
  for (let k = 0; k < Math.round((w * h) / 5200); k++) {
    const x = rnd() * w, y = rnd() * h, r = 3 + rnd() * 7;
    g.save();
    g.translate(x, y);
    g.rotate(rnd() * Math.PI);
    g.scale(1.5, 0.8);
    g.beginPath();
    g.arc(0, 0, r, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }
  return c;
}

/** The print as a JPEG address, ready to lay on a post as a picture layer. */
export const leopardUrl = (look: LeopardLook, w: number, h: number, seed = 7) => drawLeopard(look, w, h, seed).toDataURL("image/jpeg", 0.9);
