// Per post layout choices for the Annual tool: which layout, where the floating box or column sits and how wide it is, a black and white photo, and the Mono giant look staying in colour.
export type AnnualLayout = "gradient" | "box" | "column" | "overlap" | "mono" | "split";
export type Deco = {
  box?: { dx: number; dy: number; w?: number };
  col?: { dx: number; w?: number };
  lay?: AnnualLayout;
  bw?: boolean;
  mc?: boolean; // Mono giant: keep the photo in colour instead of black and white
};
export const NO_DECO: Deco = {};
