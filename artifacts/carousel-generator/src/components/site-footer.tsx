import { useLocation } from "wouter";

// Client work pages never carry the Very Vanessa Media Group footer.
const CLIENT_WORK: RegExp[] = [
  /^\/preview\//,
  /^\/bank\//,
  /^\/sample\//,
  /^\/pack\//,
  /^\/photos\//,
  /^\/10free\//,
  /^\/voucher-collect\//,
  /^\/no1bodypostsready/,
  /^\/no1feed/,
  /^\/showcase\//,
  /^\/client-approval\//,
  /^\/approve\//,
  /^\/submit\//,
  /^\/ryderclinic\//,
  /^\/[a-z0-9]+decbundle$/,
  /^\/[a-z0-9]+xmas$/,
];

export function SiteFooter() {
  const [location] = useLocation();
  if (CLIENT_WORK.some((re) => re.test(location))) return null;
  return (
    <footer
      data-site-footer
      style={{
        width: "100%",
        boxSizing: "border-box",
        padding: "18px 16px",
        textAlign: "center",
        fontFamily: "'Inter', system-ui, sans-serif",
        fontSize: 12,
        lineHeight: 1.4,
        color: "#111",
        background: "#fff",
        borderTop: "2px solid #ff1f8e",
      }}
    >
      © 2026 Very Vanessa Media Group Ltd. All rights reserved.
    </footer>
  );
}
