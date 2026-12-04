// A small list of every TRP page, shown above the copyright line at the foot of the internal TRP pages.
// Not used on the public lead magnet pages, so the agreement and prices are never linked from them.
const PINK = "#ff1f8e";

type Group = { title: string; links: [string, string][] };

export const TRP_LINK_GROUPS: Group[] = [
  {
    title: "TRP",
    links: [
      ["Home", "/tailored"],
      ["Getting to know you", "/tailoredform"],
      ["Your tools", "/trptoolspage"],
      ["Content feed", "/trpfeed"],
    ],
  },
  {
    title: "Suites",
    links: [
      ["Content Creation Suite", "/trpsuite"],
      ["Content Hub", "/trpsuite#hub"],
      ["Design Suite", "/trpsuite#design"],
      ["Post Bank", "/trpsuite#bank"],
      ["Reel Maker", "/trpsuite#reel"],
      ["Marketing Suite", "/trpmarketingsuite"],
    ],
  },
  {
    title: "Lead magnets",
    links: [
      ["How it works", "/trpleadmagnetdemo"],
      ["Bad Hire Cost Calculator", "/bad-hire-cost-calculator"],
      ["Job Advert Glow Up", "/job-advert-glow-up"],
      ["15 Interview Questions", "/15-interview-questions"],
    ],
  },
  {
    title: "Vanessa and Jill",
    links: [
      ["Collaboration proposal", "/trpcollab"],
      ["Our agreement", "/trpcontract"],
      ["Jill proposal", "/jillprop"],
      ["Jill client page", "/socialsjillclienttab"],
      ["Three ways to work with me", "/jillsocialproposal"],
    ],
  },
];

export default function TrpLinks() {
  const here = typeof window !== "undefined" ? window.location.pathname.replace(/\/$/, "").toLowerCase() : "";
  return (
    <nav className="trp-links noprint" aria-label="All TRP pages" style={{ maxWidth: 940, margin: "28px auto 14px", padding: "0 20px", textAlign: "center", fontSize: 12, lineHeight: 1.9, fontWeight: 600 }}>
      <style>{"@media print{.trp-links{display:none !important}}"}</style>
      {TRP_LINK_GROUPS.map((g) => (
        <div key={g.title} style={{ marginBottom: 4 }}>
          <span style={{ color: PINK, fontWeight: 800, letterSpacing: ".12em", textTransform: "uppercase", fontSize: 11, marginRight: 8 }}>{g.title}</span>
          {g.links.map(([label, href]) => {
            const current = href.split("#")[0].toLowerCase() === here && !href.includes("#");
            return current ? (
              <span key={href} aria-current="page" style={{ margin: "0 7px", fontWeight: 900, color: PINK }}>{label}</span>
            ) : (
              <a key={href} href={href} style={{ margin: "0 7px", color: "inherit", textDecoration: "underline", textDecorationColor: PINK, textUnderlineOffset: 3, whiteSpace: "nowrap" }}>{label}</a>
            );
          })}
        </div>
      ))}
    </nav>
  );
}

// The same list as plain HTML, for pages that are built from an HTML string.
export function trpLinksHtml(): string {
  const rows = TRP_LINK_GROUPS.map(
    (g) =>
      `<div style="margin-bottom:4px"><span style="color:${PINK};font-weight:800;letter-spacing:.12em;text-transform:uppercase;font-size:11px;margin-right:8px">${g.title}</span>` +
      g.links
        .map(([label, href]) => `<a href="${href}" style="margin:0 7px;color:inherit;text-decoration:underline;text-decoration-color:${PINK};text-underline-offset:3px;white-space:nowrap">${label}</a>`)
        .join("") +
      "</div>",
  ).join("");
  return `<nav class="trp-links" aria-label="All TRP pages" style="max-width:940px;margin:28px auto 14px;padding:0 20px;text-align:center;font-size:12px;line-height:1.9;font-weight:600"><style>@media print{.trp-links{display:none !important}}</style>${rows}</nav>`;
}
