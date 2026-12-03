// Link preview for the client photo approval links (/approve/<token>): "<Client> Image Approval" with a picture that has the name on it.
// WhatsApp, Facebook and iMessage do not run the app, so the title and picture have to be in the page itself.
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

export default async (request: Request, context: { next: () => Promise<Response> }) => {
  const res = await context.next();
  const url = new URL(request.url);
  const m = /^\/approve\/([A-Za-z0-9_-]+)\/?$/.exec(url.pathname);
  const type = res.headers.get("content-type") || "";
  if (!m || !type.includes("text/html")) return res;
  const token = m[1];
  let client = "";
  try {
    const r = await fetch(`${url.origin}/api/approval/public/${token}`);
    if (r.ok) client = (((await r.json()) as { clientName?: string }).clientName || "").trim();
  } catch { /* generic title below */ }
  const title = esc(client ? `${client} Image Approval` : "Image Approval");
  const desc = esc("Have a look through your photos and tap approve or reject on each one.");
  const img = `${url.origin}/api/approval/og/${token}.jpg`;
  const tags = `<meta property="og:title" content="${title}" /><meta property="og:description" content="${desc}" /><meta property="og:type" content="website" /><meta property="og:url" content="${esc(url.origin + url.pathname)}" /><meta property="og:image" content="${img}" /><meta property="og:image:width" content="1200" /><meta property="og:image:height" content="630" /><meta name="twitter:card" content="summary_large_image" /><meta name="twitter:title" content="${title}" /><meta name="twitter:image" content="${img}" /><meta name="description" content="${desc}" />`;
  let html = await res.text();
  html = html.replace(/<title>[^<]*<\/title>/, `<title>${title}</title>`).replace(/<meta[^>]+(property="og:[^"]*"|name="twitter:[^"]*"|name="description")[^>]*>/g, "").replace("</head>", `${tags}</head>`);
  return new Response(html, { status: res.status, headers: res.headers });
};
