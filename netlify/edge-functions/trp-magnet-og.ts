// Link previews (Instagram DMs, WhatsApp, iMessage) do not run the app, so each lead magnet landing page puts its title and picture in the page itself.
const PAGES: Record<string, { title: string; n: string; desc: string; img?: string }> = {
  "trpleadmagnetdemo": { title: "How lead magnets work", n: "01", img: "demo-poster.jpg", desc: "A 36 second walkthrough: comment the word, get the DM, grab the download." },
  "bad-hire-cost-calculator": { title: "The Bad Hire Cost Calculator", n: "01", desc: "Free download. Work out what a wrong hire really costs you." },
  "job-advert-glow-up": { title: "The Job Advert Glow Up", n: "02", desc: "Free download. Make your next job advert impossible to scroll past." },
  "15-interview-questions": { title: "15 Interview Questions That Get the Truth", n: "03", desc: "Free download. Fifteen questions that tell you who you are really hiring." },
};
export default async (request: Request, context: { next: () => Promise<Response> }) => {
  const res = await context.next();
  const type = res.headers.get("content-type") || "";
  if (!type.includes("text/html")) return res;
  const url = new URL(request.url);
  const p = PAGES[url.pathname.replace(/^\/|\/$/g, "")];
  if (!p) return res;
  const image = `${url.origin}/trp-magnets/${p.img ?? p.n + ".jpg"}`;
  const title = `${p.title} | Tailored Recruitment Partners`;
  const tags = `<meta property="og:title" content="${title}" /><meta property="og:description" content="${p.desc}" /><meta property="og:type" content="website" /><meta property="og:image" content="${image}" /><meta property="og:image:width" content="1024" /><meta property="og:image:height" content="1024" /><meta name="twitter:card" content="summary_large_image" /><meta name="twitter:title" content="${title}" /><meta name="twitter:image" content="${image}" /><meta name="description" content="${p.desc}" />`;
  let html = await res.text();
  html = html.replace(/<title>[^<]*<\/title>/, `<title>${title}</title>`).replace("</head>", `${tags}</head>`);
  return new Response(html, { status: res.status, headers: res.headers });
};
