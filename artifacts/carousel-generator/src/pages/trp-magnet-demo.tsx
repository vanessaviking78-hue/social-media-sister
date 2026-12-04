import { useEffect } from "react";
import { BASE, BRAND, INK, ACCENT } from "./trp-kit";

// Private-ish demo page for Jill: the lead magnet video and a short explanation.
export default function TrpMagnetDemo() {
  useEffect(() => {
    const l = document.createElement("link");
    l.rel = "stylesheet";
    l.href = "https://fonts.googleapis.com/css2?family=Italiana&family=Poppins:wght@300;400;500;600&display=swap";
    document.head.appendChild(l);
    document.title = "How lead magnets work | Tailored Recruitment Partners";
    return () => { l.remove(); };
  }, []);
  const steps = [
    "Someone comments the reply word on your post, for example COST.",
    "A friendly message arrives in their DMs with a link to the free download.",
    "They tap the link and land on a page with the title, the picture and what is inside.",
    "They enter their email, the download opens, and their email is saved for you to follow up.",
  ];
  return (
    <div style={{ minHeight: "100vh", background: "#fff", color: INK, fontFamily: "'Poppins',sans-serif" }}>
      <div style={{ height: 10, background: BRAND }} />
      <div style={{ maxWidth: 760, margin: "0 auto", padding: "30px 20px 50px" }}>
        <div style={{ fontWeight: 600, fontSize: 13, letterSpacing: ".16em", textTransform: "uppercase", color: ACCENT }}>Tailored Recruitment Partners</div>
        <h1 style={{ fontFamily: "'Italiana',serif", fontWeight: 400, fontSize: "clamp(42px,8vw,76px)", lineHeight: 1, margin: "8px 0 18px" }}>How lead magnets work</h1>
        <video controls playsInline poster={`${BASE}trp-magnets/demo-poster.jpg`} src={`${BASE}trp-magnets/demo.mp4`} style={{ width: "100%", maxWidth: 420, display: "block", margin: "0 auto 24px", borderRadius: 16, border: `2px solid ${INK}` }} />
        <ol style={{ paddingLeft: 22, fontSize: 18, lineHeight: 1.7 }}>
          {steps.map((s) => <li key={s} style={{ margin: "6px 0" }}>{s}</li>)}
        </ol>
        <p style={{ fontSize: 18, lineHeight: 1.6, marginTop: 14 }}>Try the real page: <a href="/bad-hire-cost-calculator" style={{ color: ACCENT, fontWeight: 600 }}>The Bad Hire Cost Calculator</a>.</p>
      </div>
      <div style={{ textAlign: "center", fontSize: 12, fontWeight: 600, padding: "22px 0" }}>&copy; 2026 Very Vanessa Media Group Ltd. All rights reserved.</div>
    </div>
  );
}
