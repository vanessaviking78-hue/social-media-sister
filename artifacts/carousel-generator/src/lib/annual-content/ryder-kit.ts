// Helpers shared by the Ryder content files (kept apart so the month files never import the builder, which would be circular).
export type RyderRow = { h: string; sl: [string, string, string]; q: string; w: string; kind: "t" | "a"; pin?: string; myth?: boolean };

// Three sentences go in as one block and are cut back into slides 2 to 4.
const split3 = (c: string): [string, string, string] => {
  const parts = c.match(/[^.!?]+[.!?]+/g)?.map((x) => x.trim()) ?? [c];
  while (parts.length < 3) parts.push("");
  return [parts[0], parts[1], parts.slice(2).join(" ")];
};

export const r = (h: string, c: string, q: string, w: string, kind: "t" | "a", pin?: string): RyderRow => ({ h, sl: split3(c), q, w, kind, pin });
export const m = (h: string, s2: string, s3: string, s4: string, q: string, w: string, kind: "t" | "a"): RyderRow => ({ h, sl: [s2, s3, s4], q, w, kind, myth: true });
