// Annual: a master year of pre made aesthetics clinic content (12 months x 16 posts, 4 a week).
// h = hook on slide 1, c = three friendly sentences for slide 2, q = closing question in the caption,
// w = reply word, x = closing line for slide 3 on posts that are not about a treatment (treatment posts say "Comment WORD for more info"),
// pin = fixed date (MM-DD).
// nov = a novelty post: one image (h headline, s small line under it) instead of a 7 slide carousel. x is always set on those.
// problem = one of the 30 Problems posts (extra choices in the bigger bundle, needs = the treatments it leans on). myth = one of the 26 Myths posts, slotted two a month. sl = the three body slides written out in full (a client's own ready written post), cap = the whole caption written out, hair = hairdresser hashtags.
export type Post = { h: string; c: string; q: string; w: string; x?: string; pin?: string; nov?: boolean; s?: string; sl?: [string, string, string]; cap?: string; hair?: boolean; myth?: boolean; personal?: boolean; mary?: boolean; oneela?: boolean; src?: string; mf?: [string, string]; problem?: boolean; needs?: string; nat?: boolean; newideas?: boolean };
export type Month = { n: number; name: string; theme: string; posts: Post[] };
export const p = (h: string, c: string, q: string, w: string, x?: string, pin?: string): Post => ({ h, c, q, w, x, pin });
export const nv = (h: string, s: string, c: string, q: string, w: string, x: string): Post => ({ h, s, c, q, w, x, nov: true });
