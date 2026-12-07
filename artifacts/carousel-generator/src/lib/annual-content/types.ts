// Annual: a master year of pre made aesthetics clinic content (12 months x 16 posts, 4 a week).
// h = hook on slide 1, c = three friendly sentences for slide 2, q = closing question in the caption,
// w = reply word, x = closing line for slide 3 on posts that are not about a treatment (treatment posts say "Comment WORD for more info"),
// pin = fixed date (MM-DD).
export type Post = { h: string; c: string; q: string; w: string; x?: string; pin?: string };
export type Month = { n: number; name: string; theme: string; posts: Post[] };
export const p = (h: string, c: string, q: string, w: string, x?: string, pin?: string): Post => ({ h, c, q, w, x, pin });
