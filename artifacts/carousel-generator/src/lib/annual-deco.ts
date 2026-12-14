// Per post layout choices for the Annual tool: which layout, where the floating box or column sits and how wide it is, and a black and white photo.
export type Deco = {
  box?: { dx: number; dy: number; w?: number };
  col?: { dx: number; w?: number };
  lay?: "gradient" | "box" | "column";
  bw?: boolean;
};
export const NO_DECO: Deco = {};
