// Per post layout choices for the Annual tool: which layout, where the floating box or column sits and how big it is, its colour, a black and white photo, and the Overlap and Mono giant looks staying in colour.
export type AnnualLayout = "gradient" | "box" | "column" | "overlap" | "mono" | "split" | "recap" | "blocks" | "band" | "sparkle" | "tight";
export type Deco = {
  box?: { dx: number; dy: number; w?: number; h?: number };
  col?: { dx?: number; w?: number };
  lay?: AnnualLayout;
  bw?: boolean;
  nc?: boolean; // Overlap and Mono giant: a plain colour page with just the words, no photo and no cut out
  mc?: boolean; // Overlap and Mono giant: keep the photo in colour instead of toned or black and white
  bg?: string; // this post's own colour for the gradient, box, column or background, instead of the client's
};
export const NO_DECO: Deco = {};
