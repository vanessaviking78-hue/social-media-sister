// Depth for the Empower posts. The layouts stay exactly as designed; only how each block, photo and foil
// is lit changes. One light from the top left: every block casts a layered shadow down and to the right,
// catches a bright edge on its top and left, and carries a soft gradient of light across its face.
// Metallic colours get a moving specular sweep so foil looks like foil. A last pass adds warm light and grain.

import { XH, XW, rand, type Ctx } from "./xmas-designs";

type PathFn = () => void;

function makeCanvas(w: number, h: number): HTMLCanvasElement | OffscreenCanvas {
  if (typeof OffscreenCanvas !== "undefined") return new OffscreenCanvas(w, h);
  const c = document.createElement("canvas"); c.width = w; c.height = h; return c;
}

let tile: HTMLCanvasElement | OffscreenCanvas | null = null;
function grainTile(): CanvasImageSource {
  if (tile) return tile as CanvasImageSource;
  const n = 256, c = makeCanvas(n, n);
  const x = c.getContext("2d") as CanvasRenderingContext2D;
  const img = x.createImageData(n, n), r = rand(41);
  for (let i = 0; i < n * n; i++) { const v = 128 + Math.floor((r() - 0.5) * 130); img.data.set([v, v, v, 255], i * 4); }
  x.putImageData(img, 0, 0);
  tile = c;
  return c as CanvasImageSource;
}

export function grain(ctx: Ctx, alpha = 0.06, mode: GlobalCompositeOperation = "overlay") {
  const pat = ctx.createPattern(grainTile(), "repeat");
  if (!pat) return;
  ctx.save(); ctx.globalCompositeOperation = mode; ctx.globalAlpha = alpha; ctx.fillStyle = pat;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillRect(0, 0, XW, XH); ctx.restore();
}

// Cast shadow: a tight one at the edge, a soft one, and a long ambient one (all in real pixels).
export function cast(ctx: Ctx, path: PathFn, depth = 1) {
  const layers: [number, number, number, number][] = [
    [5 * depth, 3 * depth, 2 * depth, 0.5],
    [24 * depth, 14 * depth, 9 * depth, 0.34],
    [70 * depth, 40 * depth, 26 * depth, 0.3],
  ];
  layers.forEach(([blur, oy, ox, a]) => {
    ctx.save();
    ctx.shadowColor = `rgba(10,6,2,${a})`; ctx.shadowBlur = blur; ctx.shadowOffsetY = oy; ctx.shadowOffsetX = ox;
    ctx.fillStyle = "#000"; path(); ctx.fill();
    ctx.restore();
  });
}

// Lights a filled shape: gradient from the light side to the shade side, a bright top left rim, a dark far rim,
// and for foils a specular sweep. Call with the shape's path already drawn and filled.
export function lightFace(ctx: Ctx, path: PathFn, bounds: [number, number, number, number], opts: { metal: boolean; strength?: number; u?: number; dark?: boolean }) {
  const [x, y, w, h] = bounds;
  const s = (opts.strength ?? 1) * (opts.dark ? 0.3 : 1), u = opts.u ?? 1;
  ctx.save();
  path(); ctx.clip();
  const g1 = ctx.createLinearGradient(x, y, x + w, y + h);
  g1.addColorStop(0, `rgba(255,250,238,${0.16 * s})`); g1.addColorStop(0.5, "rgba(255,250,238,0)"); g1.addColorStop(1, `rgba(20,10,0,${0.18 * s})`);
  ctx.fillStyle = g1; ctx.fillRect(x, y, w, h);
  if (opts.metal) {
    const sw = ctx.createLinearGradient(x, y, x + w, y + h * 0.6);
    sw.addColorStop(0, "rgba(255,255,255,0)"); sw.addColorStop(0.3, "rgba(255,255,255,0)");
    sw.addColorStop(0.42, "rgba(255,255,255,0.5)"); sw.addColorStop(0.5, "rgba(255,255,255,0.08)");
    sw.addColorStop(0.58, "rgba(255,255,255,0.32)"); sw.addColorStop(0.7, "rgba(255,255,255,0)");
    ctx.fillStyle = sw; ctx.fillRect(x, y, w, h);
  }
  // rim: a light stroke clipped to the inside, shifted so only the top and left edges catch it (never on the post's own edge)
  ctx.beginPath(); ctx.rect(6 * u, 6 * u, XW * u - 12 * u, XH * u - 12 * u); ctx.clip();
  ctx.lineJoin = "miter";
  ctx.lineWidth = 5 * u; ctx.strokeStyle = "rgba(255,255,255,0.32)";
  ctx.save(); ctx.translate(3 * u, 3 * u); path(); ctx.stroke(); ctx.restore();
  ctx.lineWidth = 6 * u; ctx.strokeStyle = "rgba(0,0,0,0.28)";
  ctx.save(); ctx.translate(-3 * u, -3 * u); path(); ctx.stroke(); ctx.restore();
  ctx.restore();
}

// A photo panel: glossy, a dark inner lip so it reads as set into the page, and a soft vignette.
export function photoFinish(ctx: Ctx, path: PathFn, bounds: [number, number, number, number], u = 1) {
  const [x, y, w, h] = bounds;
  ctx.save();
  path(); ctx.clip();
  const gl = ctx.createLinearGradient(x, y, x + w, y + h);
  gl.addColorStop(0, "rgba(255,255,255,0.12)"); gl.addColorStop(0.34, "rgba(255,255,255,0)"); gl.addColorStop(0.7, "rgba(255,255,255,0)"); gl.addColorStop(1, "rgba(255,255,255,0.05)");
  ctx.fillStyle = gl; ctx.fillRect(x, y, w, h);
  const v = ctx.createRadialGradient(x + w / 2, y + h / 2, Math.min(w, h) * 0.4, x + w / 2, y + h / 2, Math.max(w, h) * 0.8);
  v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(0,0,0,0.12)");
  ctx.fillStyle = v; ctx.fillRect(x, y, w, h);
  ctx.beginPath(); ctx.rect(6 * u, 6 * u, XW * u - 12 * u, XH * u - 12 * u); ctx.clip();
  ctx.lineWidth = 10 * u; ctx.strokeStyle = "rgba(0,0,0,0.01)"; ctx.shadowColor = "rgba(0,0,0,0.38)"; ctx.shadowBlur = 14; ctx.shadowOffsetX = 4; ctx.shadowOffsetY = 5;
  path(); ctx.stroke();
  ctx.restore();
}

// The last pass: warm light from the top left, a soft vignette and fine grain over the whole post.
export function finishLook(ctx: Ctx) {
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = "soft-light";
  const l = ctx.createLinearGradient(0, 0, XW, XH);
  l.addColorStop(0, "rgba(255,244,222,0.22)"); l.addColorStop(0.5, "rgba(255,255,255,0)"); l.addColorStop(1, "rgba(30,20,40,0.14)");
  ctx.fillStyle = l; ctx.fillRect(0, 0, XW, XH);
  ctx.globalCompositeOperation = "source-over";
  const v = ctx.createRadialGradient(XW / 2, XH / 2, XH * 0.5, XW / 2, XH / 2, XH * 0.9);
  v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(10,5,0,0.1)");
  ctx.fillStyle = v; ctx.fillRect(0, 0, XW, XH);
  ctx.restore();
  grain(ctx, 0.04);
}
