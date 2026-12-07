import { Link, useLocation } from "wouter";

// Two small shortcuts pinned to the top left of every signed in page,
// so Client Bank and the post scheduler are always one tap away.
const LINKS = [
  { href: "/client-bank", label: "Client Bank" },
  { href: "/scheduler", label: "Scheduler" },
];

export function QuickLinks() {
  const [location] = useLocation();
  return (
    <nav
      aria-label="Quick links"
      style={{
        position: "fixed",
        top: 4,
        left: 6,
        zIndex: 2147483000,
        display: "flex",
        gap: 4,
      }}
    >
      {LINKS.map((l) => {
        const here = location === l.href;
        return (
          <Link
            key={l.href}
            href={l.href}
            style={{
              fontFamily: "inherit",
              fontSize: 11,
              fontWeight: 800,
              letterSpacing: "0.04em",
              textTransform: "uppercase",
              lineHeight: 1,
              padding: "6px 9px",
              borderRadius: 999,
              textDecoration: "none",
              background: here ? "#ff1f8e" : "#000",
              color: here ? "#000" : "#ff1f8e",
              border: "1.5px solid #ff1f8e",
              whiteSpace: "nowrap",
            }}
          >
            {l.label}
          </Link>
        );
      })}
    </nav>
  );
}
