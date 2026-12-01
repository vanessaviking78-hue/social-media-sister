// Depth and finish for the Unique designs. One light source (top left) is used everywhere, so every
// shadow falls the same way: a tight contact shadow, a soft mid shadow and a long ambient shadow.
// Surfaces are lit (lighter towards the light, darker away from it), paper has fibre, prints are glossy,
// stamps are inked with worn patches. Nothing here changes any wording or layout.

import { HU, XH, XW, drawPhoto, rand, rgba, shade, textBox, tornPath, type Ctx, type G, type P } from "./xmas-designs";

type Pathfn = () => void;

// Three stacked shadows from one light: this is what makes a flat shape look like it is lifted off the page.
export function lift(ctx: Ctx, path: Pathfn, fill: string | CanvasGradient | CanvasPattern, depth = 1, strength = 1) {
  const layers: [number, number, number, number][] = [
    [4 * depth, 3 * depth, 2 * depth, 0.6],
    [20 * depth, 12 * depth, 9 * depth, 0.38],
    [64 * depth, 38 * depth, 28 * depth, 0.34],
  ];
  layers.forEach(([blur, oy, ox, a]) => {
    ctx.save();
    ctx.shadowColor = `rgba(18,12,6,${(a * strength).toFixed(3)})`;
    ctx.shadowBlur = blur; ctx.shadowOffsetY = oy; ctx.shadowOffsetX = ox * 0.5;
    ctx.fillStyle = fill;
    path(); ctx.fill();
    ctx.restore();
  });
  ctx.fillStyle = fill;
  path(); ctx.fill();
}

let noiseTile: HTMLCanvasElement | OffscreenCanvas | null = null;
function makeCanvas(w: number, h: number): HTMLCanvasElement | OffscreenCanvas {
  if (typeof OffscreenCanvas !== "undefined") return new OffscreenCanvas(w, h);
  const c = document.createElement("canvas"); c.width = w; c.height = h; return c;
}
function grainTile(): CanvasImageSource {
  if (noiseTile) return noiseTile as CanvasImageSource;
  const n = 256;
  const c = makeCanvas(n, n);
  const x = c.getContext("2d") as CanvasRenderingContext2D;
  const img = x.createImageData(n, n);
  const r = rand(77);
  for (let i = 0; i < n * n; i++) {
    const v = 128 + Math.floor((r() - 0.5) * 120);
    img.data[i * 4] = v; img.data[i * 4 + 1] = v; img.data[i * 4 + 2] = v; img.data[i * 4 + 3] = 255;
  }
  x.putImageData(img, 0, 0);
  noiseTile = c;
  return c as CanvasImageSource;
}

// Fine film grain laid over a rectangle at a given strength, so flat colour reads as material.
export function grain(ctx: Ctx, x: number, y: number, w: number, h: number, alpha = 0.07, mode: GlobalCompositeOperation = "overlay") {
  const pat = ctx.createPattern(grainTile(), "repeat");
  if (!pat) return;
  ctx.save();
  ctx.globalCompositeOperation = mode; ctx.globalAlpha = alpha;
  ctx.fillStyle = pat; ctx.fillRect(x, y, w, h);
  ctx.restore();
}

// Soft fibres: short, faint, slightly curved hairs like real paper stock.
function fibres(ctx: Ctx, x: number, y: number, w: number, h: number, seed: number, n: number, dark: string, light: string) {
  const r = rand(seed);
  ctx.save();
  ctx.lineWidth = 1;
  for (let i = 0; i < n; i++) {
    const px = x + r() * w, py = y + r() * h, len = 6 + r() * 18, a = r() * Math.PI;
    ctx.strokeStyle = r() > 0.5 ? dark : light;
    ctx.globalAlpha = 0.05 + r() * 0.09;
    ctx.beginPath(); ctx.moveTo(px, py);
    ctx.quadraticCurveTo(px + Math.cos(a) * len * 0.5, py + Math.sin(a) * len * 0.5 + 2, px + Math.cos(a) * len, py + Math.sin(a) * len);
    ctx.stroke();
  }
  ctx.restore();
}

// Lit surface: light falls from the top left, edges fall into shade.
function lightSurface(ctx: Ctx, x: number, y: number, w: number, h: number, strength = 1) {
  const g1 = ctx.createLinearGradient(x, y, x + w, y + h);
  g1.addColorStop(0, `rgba(255,250,235,${0.26 * strength})`);
  g1.addColorStop(0.45, "rgba(255,250,235,0)");
  g1.addColorStop(1, `rgba(40,25,10,${0.2 * strength})`);
  ctx.fillStyle = g1; ctx.fillRect(x, y, w, h);
}

// Table / wall background with real lighting, grain and a vignette instead of flat colour.
export function surface(g: G, base: string, seed = 5, o?: { fibre?: boolean; light?: number; flecks?: [string, string, number] }) {
  const { ctx } = g;
  ctx.fillStyle = base; ctx.fillRect(0, 0, XW, XH);
  lightSurface(ctx, 0, 0, XW, XH, (o?.light ?? 1) * 1.1);
  if (o?.flecks) {
    const [dark, light, n] = o.flecks;
    const r = rand(seed);
    ctx.save();
    for (let i = 0; i < n; i++) {
      ctx.fillStyle = `${r() > 0.5 ? dark : light}${(0.04 + r() * 0.09).toFixed(2)})`;
      ctx.fillRect(r() * XW, r() * XH, 2 + r() * 5, 2 + r() * 4);
    }
    ctx.restore();
  }
  if (o?.fibre !== false) fibres(ctx, 0, 0, XW, XH, seed + 3, 700, "rgba(80,55,25,1)", "rgba(255,248,230,1)");
  grain(ctx, 0, 0, XW, XH, 0.1);
  const v = ctx.createRadialGradient(XW * 0.42, XH * 0.38, XH * 0.3, XW * 0.5, XH * 0.5, XH * 0.82);
  v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(20,10,0,0.3)");
  ctx.fillStyle = v; ctx.fillRect(0, 0, XW, XH);
}

export function bg(g: G) { surface(g, g.c.paper, 5); }

export function speckle(g: G, base: string, seed: number, n = 2500, dark = "rgba(60,40,20,", light = "rgba(255,235,200,") {
  surface(g, base, seed, { flecks: [dark, light, n], light: 0.9 });
}

// A sheet of paper standing proud of the surface: three shadows, gradient light, fibre, lit top left edge, dark far edge.
export function sheet(g: G, x: number, y: number, w: number, h: number, colour: string, rot = 0, o?: { vignette?: boolean }) {
  const { ctx } = g;
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2); ctx.rotate((rot * Math.PI) / 180);
  lift(ctx, () => { ctx.beginPath(); ctx.rect(-w / 2, -h / 2, w, h); }, colour, 1.35);
  ctx.save();
  ctx.beginPath(); ctx.rect(-w / 2, -h / 2, w, h); ctx.clip();
  lightSurface(ctx, -w / 2, -h / 2, w, h, 0.9);
  curl(ctx, -w / 2, -h / 2, w, h);
  fibres(ctx, -w / 2, -h / 2, w, h, 41 + Math.round(x), Math.round((w * h) / 1400), "rgba(90,60,25,1)", "rgba(255,255,255,1)");
  grain(ctx, -w / 2, -h / 2, w, h, 0.08);
  if (o?.vignette !== false) {
    const gr = ctx.createRadialGradient(0, 0, Math.min(w, h) * 0.3, 0, 0, Math.max(w, h) * 0.78);
    gr.addColorStop(0, "rgba(0,0,0,0)"); gr.addColorStop(1, "rgba(80,55,20,0.26)");
    ctx.fillStyle = gr; ctx.fillRect(-w / 2, -h / 2, w, h);
  }
  ctx.restore();
  edgeLight(ctx, -w / 2, -h / 2, w, h);
  ctx.restore();
}

// The paper is not perfectly flat: the far corner lifts, with a bright rolled edge and a darker underside.
function curl(ctx: Ctx, x: number, y: number, w: number, h: number) {
  const s = Math.min(w, h) * 0.18;
  const g1 = ctx.createLinearGradient(x + w - s, y + h - s, x + w, y + h);
  g1.addColorStop(0, "rgba(255,255,255,0)"); g1.addColorStop(0.55, "rgba(255,255,255,0.22)"); g1.addColorStop(0.62, "rgba(30,15,0,0.2)"); g1.addColorStop(1, "rgba(30,15,0,0.32)");
  ctx.fillStyle = g1;
  ctx.beginPath(); ctx.moveTo(x + w - s, y + h); ctx.lineTo(x + w, y + h - s); ctx.lineTo(x + w, y + h); ctx.closePath(); ctx.fill();
  const g2 = ctx.createLinearGradient(x, y, x + s, y);
  g2.addColorStop(0, "rgba(0,0,0,0.1)"); g2.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g2; ctx.fillRect(x, y, s, h);
}

// Thin bright edge where the light catches the top and left, dark edge on the bottom and right.
function edgeLight(ctx: Ctx, x: number, y: number, w: number, h: number) {
  ctx.save();
  ctx.lineWidth = 2;
  ctx.strokeStyle = "rgba(255,255,255,0.7)";
  ctx.beginPath(); ctx.moveTo(x, y + h); ctx.lineTo(x, y); ctx.lineTo(x + w, y); ctx.stroke();
  ctx.strokeStyle = "rgba(40,25,10,0.28)";
  ctx.beginPath(); ctx.moveTo(x + w, y); ctx.lineTo(x + w, y + h); ctx.lineTo(x, y + h); ctx.stroke();
  ctx.restore();
}

// Torn or straight edged paper pieces (replaces the flat version): same points, but lit and layered.
export function paper(g: G, pts: P[], torn: boolean[], colour: string, o?: { seed?: number; fringe?: string; amp?: number }) {
  const { ctx } = g;
  const seed = o?.seed ?? 7, amp = o?.amp ?? 7;
  const fringe = o?.fringe ?? "#faf6ec";
  let minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9;
  pts.forEach((p) => { minX = Math.min(minX, p[0]); maxX = Math.max(maxX, p[0]); minY = Math.min(minY, p[1]); maxY = Math.max(maxY, p[1]); });
  const w = maxX - minX, h = maxY - minY;
  ctx.save();
  lift(ctx, () => tornPath(ctx, pts, torn, seed + 31, amp, 6), fringe, 1.1);
  tornPath(ctx, pts, torn, seed, amp, 0);
  ctx.fillStyle = colour; ctx.fill();
  ctx.save();
  tornPath(ctx, pts, torn, seed, amp, 0); ctx.clip();
  lightSurface(ctx, minX, minY, w, h, 0.9);
  curl(ctx, minX, minY, w, h);
  fibres(ctx, minX, minY, w, h, seed + 9, Math.round((w * h) / 1500), "rgba(90,60,25,1)", "rgba(255,255,255,1)");
  grain(ctx, minX, minY, w, h, 0.08);
  ctx.restore();
  ctx.restore();
}

// Glossy print sheen: a soft diagonal highlight across a photo, so prints look like real glossy paper.
export function gloss(ctx: Ctx, w: number, h: number, a = 0.16) {
  ctx.save();
  const gr = ctx.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
  gr.addColorStop(0, `rgba(255,255,255,${a})`); gr.addColorStop(0.38, "rgba(255,255,255,0)");
  gr.addColorStop(0.62, "rgba(255,255,255,0)"); gr.addColorStop(1, `rgba(255,255,255,${a * 0.5})`);
  ctx.fillStyle = gr; ctx.fillRect(-w / 2, -h / 2, w, h);
  const ed = ctx.createRadialGradient(0, 0, Math.min(w, h) * 0.35, 0, 0, Math.max(w, h) * 0.75);
  ed.addColorStop(0, "rgba(0,0,0,0)"); ed.addColorStop(1, "rgba(0,0,0,0.18)");
  ctx.fillStyle = ed; ctx.fillRect(-w / 2, -h / 2, w, h);
  ctx.restore();
}

export function framedPhoto(g: G, x: number, y: number, w: number, h: number, rot: number, border: number, colour: string, o?: { shadow?: boolean }) {
  const { ctx } = g;
  const cx = x + w / 2, cy = y + h / 2, a = (rot * Math.PI) / 180;
  g.slots.push({ i: 0, x: x + border, y: y + border, w: w - border * 2, h: h - border * 2, rot });
  ctx.save();
  ctx.translate(cx, cy); ctx.rotate(a);
  if (o?.shadow !== false) lift(ctx, () => { ctx.beginPath(); ctx.rect(-w / 2, -h / 2, w, h); }, colour, 1.4);
  else { ctx.fillStyle = colour; ctx.fillRect(-w / 2, -h / 2, w, h); }
  ctx.save();
  ctx.beginPath(); ctx.rect(-w / 2, -h / 2, w, h); ctx.clip();
  lightSurface(ctx, -w / 2, -h / 2, w, h, 0.7);
  ctx.restore();
  // photo sits slightly sunk into its frame: inner shadow at the top left
  ctx.save();
  ctx.beginPath(); ctx.rect(-w / 2 + border, -h / 2 + border, w - border * 2, h - border * 2); ctx.clip();
  drawPhoto(g, w - border * 2, h - border * 2);
  gloss(ctx, w - border * 2, h - border * 2, 0.15);
  ctx.strokeStyle = "rgba(0,0,0,0.38)"; ctx.lineWidth = 8;
  ctx.shadowColor = "rgba(0,0,0,0.5)"; ctx.shadowBlur = 12; ctx.shadowOffsetX = 3; ctx.shadowOffsetY = 4;
  ctx.strokeRect(-w / 2 + border, -h / 2 + border, w - border * 2, h - border * 2);
  ctx.restore();
  edgeLight(ctx, -w / 2, -h / 2, w, h);
  ctx.restore();
}

export function polaroid(g: G, cx: number, cy: number, w: number, h: number, rot: number, o?: { pad?: number; bottom?: number; tapeAt?: "kraft" | "candy" | null }) {
  const { ctx, c } = g;
  const pad = o?.pad ?? 26;
  const bottom = o?.bottom ?? pad;
  const iw = w - pad * 2, ih = h - pad - bottom;
  const ox = 0, oy = (pad - bottom) / 2;
  const a = (rot * Math.PI) / 180;
  const scx = cx + ox * Math.cos(a) - oy * Math.sin(a);
  const scy = cy + ox * Math.sin(a) + oy * Math.cos(a);
  g.slots.push({ i: 0, x: scx - iw / 2, y: scy - ih / 2, w: iw, h: ih, rot });
  ctx.save();
  ctx.translate(cx, cy); ctx.rotate(a);
  lift(ctx, () => { ctx.beginPath(); ctx.rect(-w / 2, -h / 2, w, h); }, c.frame, 1.5);
  ctx.save();
  ctx.beginPath(); ctx.rect(-w / 2, -h / 2, w, h); ctx.clip();
  lightSurface(ctx, -w / 2, -h / 2, w, h, 0.8);
  fibres(ctx, -w / 2, -h / 2, w, h, 88, 90, "rgba(90,60,25,1)", "rgba(255,255,255,1)");
  ctx.restore();
  ctx.save();
  ctx.translate(ox, oy);
  ctx.beginPath(); ctx.rect(-iw / 2, -ih / 2, iw, ih); ctx.clip();
  drawPhoto(g, iw, ih);
  gloss(ctx, iw, ih, 0.2);
  ctx.strokeStyle = "rgba(0,0,0,0.4)"; ctx.lineWidth = 8;
  ctx.shadowColor = "rgba(0,0,0,0.5)"; ctx.shadowBlur = 10; ctx.shadowOffsetX = 2; ctx.shadowOffsetY = 3;
  ctx.strokeRect(-iw / 2, -ih / 2, iw, ih);
  ctx.restore();
  edgeLight(ctx, -w / 2, -h / 2, w, h);
  ctx.restore();
  if (o?.tapeAt) tape(g, cx + Math.sin(a) * (h / 2) * -1, cy - Math.cos(a) * (h / 2) + 4, 190, 52, rot - 4, o.tapeAt);
}

// Translucent tape: you can see the surface through it, it catches the light and casts a soft shadow.
export function tape(g: G, cx: number, cy: number, w: number, h: number, rot: number, kind: "kraft" | "candy") {
  const { ctx, c } = g;
  ctx.save();
  ctx.translate(cx, cy); ctx.rotate((rot * Math.PI) / 180);
  const path = () => {
    ctx.beginPath();
    const z = 4, n = Math.max(3, Math.round(h / 9));
    ctx.moveTo(-w / 2, -h / 2);
    ctx.lineTo(w / 2, -h / 2);
    for (let i = 0; i <= n; i++) ctx.lineTo(w / 2 + (i % 2 ? -z : 0), -h / 2 + (h * i) / n);
    ctx.lineTo(-w / 2, h / 2);
    for (let i = n; i >= 0; i--) ctx.lineTo(-w / 2 + (i % 2 ? z : 0), -h / 2 + (h * i) / n);
    ctx.closePath();
  };
  const base = kind === "kraft" ? rgba(shade(c.tag, -0.06), 0.86) : "rgba(252,248,240,0.9)";
  lift(ctx, path, base, 0.35, 0.8);
  ctx.save();
  path(); ctx.clip();
  if (kind === "candy") {
    ctx.fillStyle = c.red;
    for (let x = -w; x < w; x += 34) {
      ctx.beginPath(); ctx.moveTo(x, -h / 2); ctx.lineTo(x + 17, -h / 2); ctx.lineTo(x + 17 + h, h / 2); ctx.lineTo(x + h, h / 2); ctx.closePath(); ctx.fill();
    }
  }
  const sh = ctx.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
  sh.addColorStop(0, "rgba(255,255,255,0.4)"); sh.addColorStop(0.5, "rgba(255,255,255,0.05)"); sh.addColorStop(1, "rgba(255,255,255,0.3)");
  ctx.fillStyle = sh; ctx.fillRect(-w / 2, -h / 2, w, h);
  grain(ctx, -w / 2, -h / 2, w, h, 0.12);
  ctx.restore();
  ctx.strokeStyle = "rgba(255,255,255,0.45)"; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(-w / 2, -h / 2 + 1); ctx.lineTo(w / 2, -h / 2 + 1); ctx.stroke();
  ctx.restore();
}

// A real metal clip: shadowed, with a bright highlight along the wire.
export function paperclip(g: G, x: number, y: number, rot: number, colour: string) {
  const { ctx } = g;
  const wire = () => {
    ctx.beginPath();
    ctx.moveTo(-8, 38); ctx.lineTo(-8, -34);
    ctx.arc(2, -34, 10, Math.PI, 0);
    ctx.lineTo(12, 46);
    ctx.arc(-2, 46, 14, 0, Math.PI);
    ctx.lineTo(-16, -22);
  };
  ctx.save();
  ctx.translate(x, y); ctx.rotate((rot * Math.PI) / 180);
  ctx.lineCap = "round"; ctx.lineJoin = "round";
  ctx.save();
  ctx.translate(6, 9); ctx.lineWidth = 7; ctx.strokeStyle = "rgba(0,0,0,0.3)"; ctx.shadowColor = "rgba(0,0,0,0.35)"; ctx.shadowBlur = 8;
  wire(); ctx.stroke();
  ctx.restore();
  ctx.lineWidth = 7; ctx.strokeStyle = shade(colour, -0.3); wire(); ctx.stroke();
  ctx.lineWidth = 5; ctx.strokeStyle = colour; wire(); ctx.stroke();
  ctx.lineWidth = 1.6; ctx.strokeStyle = "rgba(255,255,255,0.85)";
  ctx.translate(-1.2, -1.2); wire(); ctx.stroke();
  ctx.restore();
}

// A glass headed pin: a lit sphere with a specular spot and a shadow thrown across the paper.
export function pin(g: G, x: number, y: number, colour: string, r = 15) {
  const { ctx } = g;
  ctx.save();
  ctx.fillStyle = "rgba(0,0,0,0.32)";
  ctx.filter = "blur(4px)";
  ctx.beginPath(); ctx.ellipse(x + r * 0.9, y + r * 1.1, r * 1.05, r * 0.75, 0.6, 0, Math.PI * 2); ctx.fill();
  ctx.filter = "none";
  const gr = ctx.createRadialGradient(x - r * 0.4, y - r * 0.45, r * 0.1, x, y, r * 1.05);
  gr.addColorStop(0, shade(colour, 0.55)); gr.addColorStop(0.45, colour); gr.addColorStop(1, shade(colour, -0.55));
  ctx.fillStyle = gr;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.9)";
  ctx.beginPath(); ctx.ellipse(x - r * 0.35, y - r * 0.4, r * 0.28, r * 0.17, -0.7, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// Ink stamps are drawn on their own layer, worn with patches of missing ink, then pressed into the page with multiply.
function inkLayer(g: G, cx: number, cy: number, w: number, h: number, rot: number, alpha: number, draw: (g2: G) => void) {
  const S = Math.ceil(Math.hypot(w, h)) + 60;
  const lc = makeCanvas(S, S);
  const lx = lc.getContext("2d") as unknown as Ctx;
  lx.textBaseline = "top"; lx.textAlign = "left";
  const g2: G = { ...g, ctx: lx, slots: [] };
  lx.translate(S / 2, S / 2);
  lx.globalAlpha = alpha;
  draw(g2);
  lx.setTransform(1, 0, 0, 1, 0, 0);
  lx.globalAlpha = 1;
  lx.globalCompositeOperation = "destination-out";
  const r = rand(Math.round(cx * 7 + cy * 3));
  for (let i = 0; i < S * 5; i++) {
    lx.fillStyle = `rgba(0,0,0,${(0.2 + r() * 0.6).toFixed(2)})`;
    const sz = 0.8 + r() * 2.8;
    lx.beginPath(); lx.arc(r() * S, r() * S, sz, 0, Math.PI * 2); lx.fill();
  }
  for (let i = 0; i < 7; i++) {
    lx.fillStyle = `rgba(0,0,0,${(0.12 + r() * 0.2).toFixed(2)})`;
    lx.beginPath(); lx.ellipse(r() * S, r() * S, 10 + r() * 34, 4 + r() * 12, r() * 3, 0, Math.PI * 2); lx.fill();
  }
  lx.globalCompositeOperation = "source-over";
  const { ctx } = g;
  ctx.save();
  ctx.globalCompositeOperation = "multiply";
  ctx.shadowColor = "rgba(0,0,0,0.12)"; ctx.shadowBlur = 2;
  ctx.drawImage(lc as CanvasImageSource, cx - S / 2, cy - S / 2);
  ctx.restore();
}

export function stampBox(g: G, cx: number, cy: number, w: number, h: number, rot: number, text: string, colour: string, max = 56, o?: { alpha?: number; fill?: string }) {
  inkLayer(g, cx, cy, w, h, rot, o?.alpha ?? 0.92, (g2) => {
    const { ctx } = g2;
    ctx.rotate((rot * Math.PI) / 180);
    if (o?.fill) { ctx.fillStyle = o.fill; ctx.fillRect(-w / 2, -h / 2, w, h); }
    ctx.strokeStyle = colour; ctx.lineWidth = 7;
    ctx.strokeRect(-w / 2, -h / 2, w, h);
    ctx.lineWidth = 2.5;
    ctx.strokeRect(-w / 2 + 12, -h / 2 + 12, w - 24, h - 24);
    textBox(g2, HU(g2, text), -w / 2 + 24, -h / 2 + 20, w - 48, h - 40, { font: "head", max, min: 16, colour, align: "center", lh: 1.02 });
  });
}

export function roundStamp(g: G, cx: number, cy: number, r: number, rot: number, colour: string, mid: string, max = 40) {
  inkLayer(g, cx, cy, r * 2, r * 2, rot, 0.9, (g2) => {
    const { ctx } = g2;
    ctx.rotate((rot * Math.PI) / 180);
    ctx.strokeStyle = colour; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(0, 0, r - 16, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, r * 0.62, 0, Math.PI * 2); ctx.stroke();
    textBox(g2, HU(g2, mid), -r * 0.52, -r * 0.3, r * 1.04, r * 0.6, { font: "head", max, min: 14, colour, align: "center", lh: 1 });
  });
}

// Last pass over the whole finished post: warm light from the top left, a soft vignette and fine grain
// so it reads as one photographed scene rather than layers on a screen.
export function finishLook(ctx: Ctx) {
  ctx.save();
  ctx.globalCompositeOperation = "soft-light";
  const l = ctx.createLinearGradient(0, 0, XW, XH);
  l.addColorStop(0, "rgba(255,244,222,0.5)"); l.addColorStop(0.5, "rgba(255,255,255,0)"); l.addColorStop(1, "rgba(30,20,40,0.4)");
  ctx.fillStyle = l; ctx.fillRect(0, 0, XW, XH);
  ctx.restore();
  ctx.save();
  const v = ctx.createRadialGradient(XW / 2, XH / 2, XH * 0.45, XW / 2, XH / 2, XH * 0.85);
  v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(10,5,0,0.22)");
  ctx.fillStyle = v; ctx.fillRect(0, 0, XW, XH);
  ctx.restore();
  grain(ctx, 0, 0, XW, XH, 0.045, "overlay");
}
