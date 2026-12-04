// Tailored Recruitment Partners: a year of pre made content (12 months x 16 posts).
// t = design template, h = hook shown on the graphic, i = lines used by list style templates,
// c = caption body, q = closing question, w = reply word, a = audience (e employers, c candidates, b both),
// who = whose face goes on a face post, p = photo brief for the shoot list, pin = fixed date (MM-DD).
export type PostType =
  | "face" | "type" | "receipt" | "boarding" | "sticky" | "text"
  | "split" | "list" | "weather" | "calendar" | "photo";

export type Post = {
  t: PostType;
  h: string;
  c: string;
  q: string;
  w: string;
  a: "e" | "c" | "b";
  i?: string[];
  s?: string;
  who?: "jill" | "jane" | "both";
  p?: string;
  pin?: string;
  theme?: number;
  layout?: 1 | 2 | 3 | 4;
  tone?: "dark" | "light";
  slides?: string[];
  tags?: string;
};

export type Month = { n: number; name: string; theme: string; posts: Post[] };
