import { Pattern, Rect, type FabricObject } from "fabric";
import { fillOf } from "@/lib/studio-fill";

// Finishes laid over the photo and under the words: film grain, paper texture and a foil edge. Each is a normal layer (named "Finish (...)") so it can be
// hidden, deleted or turned up and down with the strength slider. Grain and paper are small tiles repeated across the post, so they stay light to save.

export const FINISH_W = 1080, FINISH_H = 1350;
export type FinishId = "grain" | "paper" | "foil";
export const FINISH_LABELS: Record<FinishId, string> = { grain: "Grain", paper: "Paper", foil: "Foil edge" };

function tile(size: number, paint: (g: CanvasRenderingContext2D, d: ImageData) => void): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = size; c.height = size;
  const g = c.getContext("2d")!;
  const d = g.createImageData(size, size);
  paint(g, d);
  return c;
}

// Fine film grain: grey noise around the middle grey, so it lifts some specks and darkens others without changing the colour of the photo.
function grainTile(): HTMLCanvasElement {
  return tile(256, (g, d) => {
    for (let i = 0; i < d.data.length; i += 4) {
      const v = 128 + (Math.random() + Math.random() + Math.random() - 1.5) * 150;
      d.data[i] = d.data[i + 1] = d.data[i + 2] = Math.max(0, Math.min(255, v));
      d.data[i + 3] = 255;
    }
    g.putImageData(d, 0, 0);
  });
}

// Paper: soft cloudy patches, a fine tooth and a scatter of tiny fibres, all in neutral greys so it adds texture and no colour cast.
function paperTile(): HTMLCanvasElement {
  return tile(384, (g, d) => {
    for (let i = 0; i < d.data.length; i += 4) {
      const v = 128 + (Math.random() - 0.5) * 34;
      d.data[i] = d.data[i + 1] = d.data[i + 2] = v;
      d.data[i + 3] = 255;
    }
    g.putImageData(d, 0, 0);
    for (let k = 0; k < 46; k++) { // cloudy patches
      const x = Math.random() * 384, y = Math.random() * 384, r = 40 + Math.random() * 90;
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      const light = Math.random() > 0.5;
      gr.addColorStop(0, light ? "rgba(255,255,255,0.10)" : "rgba(0,0,0,0.09)");
      gr.addColorStop(1, "rgba(128,128,128,0)");
      g.fillStyle = gr;
      g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    g.lineCap = "round";
    for (let k = 0; k < 260; k++) { // fibres
      const x = Math.random() * 384, y = Math.random() * 384, a = Math.random() * Math.PI, l = 4 + Math.random() * 12;
      g.strokeStyle = Math.random() > 0.5 ? "rgba(255,255,255,0.22)" : "rgba(60,50,40,0.20)";
      g.lineWidth = 0.6 + Math.random() * 0.7;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
    }
  });
}

const base = { left: 0, top: 0, width: FINISH_W, height: FINISH_H, selectable: true, evented: false, hasControls: false, objectCaching: false };

export function makeFinish(id: FinishId, metal = "metal:gold"): FabricObject {
  if (id === "grain") return new Rect({ ...base, fill: new Pattern({ source: grainTile(), repeat: "repeat" }), globalCompositeOperation: "overlay", opacity: 0.38 });
  if (id === "paper") return new Rect({ ...base, fill: new Pattern({ source: paperTile(), repeat: "repeat" }), globalCompositeOperation: "soft-light", opacity: 0.85 });
  // Foil: a metallic border set in from the edge, with a thin second line inside it.
  const edge = new Rect({ left: 34, top: 34, width: FINISH_W - 68, height: FINISH_H - 68, fill: "", stroke: fillOf(metal, { w: FINISH_W, h: FINISH_H }) as never, strokeWidth: 22, rx: 3, ry: 3, selectable: true, evented: false, hasControls: false, objectCaching: false });
  return edge;
}
