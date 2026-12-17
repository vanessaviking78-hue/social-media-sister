// Per post layout choices for the Annual tool: which layout, where the floating box or column sits and how big it is, its colour, a black and white photo, and the Overlap and Mono giant looks staying in colour.
export type AnnualLayout = "gradient" | "box" | "column" | "overlap" | "mono" | "split" | "recap" | "blocks" | "band" | "sparkle" | "tight" | "speech" | "closed" | "linequote" | "silhouette" | "frame" | "serif" | "panel" | "twoblock" | "behind" | "bigword" | "collage" | "sidepanel" | "boldcaps" | "mythfact" | "mythbubble";
export type Deco = {
  box?: { dx: number; dy: number; w?: number; h?: number };
  col?: { dx?: number; w?: number };
  lay?: AnnualLayout;
  bw?: boolean;
  bd?: { ts?: number; by?: number; iz?: number; ix?: number; iy?: number }; // Title band: text size, band up or down, photo zoom and position
  mt?: "gold" | "rose" | "silver"; mtx?: boolean; mpn?: boolean; // metallic finish, on the text and/or on the bands, panels and backgrounds
  tx?: { dx: number; dy: number }; // the words moved on any look
  nc?: boolean; // Overlap and Mono giant: a plain colour page with just the words, no photo and no cut out
  mc?: boolean; // Overlap and Mono giant: keep the photo in colour instead of toned or black and white
  ph?: number; // Colour panel and Side panel: how tall or wide the panel is, as a share of the slide
  sd?: "l" | "r"; // Side panel: which side
  tc?: string; // the title words colour, picked on its own so the words never flip to the opposite of the panel colour
  tt?: string; // the title typed in instead of the hook on the cover
  st?: string; // a subtitle line on the cover
  sc?: string; ss?: number; sy?: number; sa?: "l" | "c" | "r"; // subtitle colour, size, up or down, and which side
  bg?: string; // this post's own colour for the gradient, box, column or background, instead of the client's
};
export const NO_DECO: Deco = {};
