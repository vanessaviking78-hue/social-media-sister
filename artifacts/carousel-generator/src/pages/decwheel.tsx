import { useEffect, useMemo, useState } from "react";

const BASE = import.meta.env.BASE_URL || "/";

type Prize = { name: string; label: string; text: string; weight: number };

// Change the prizes or the odds here. A bigger weight means it lands more often.
const PRIZES: Prize[] = [
  { name: "A free month of socials", label: "FREE MONTH", text: "A whole month of social media, on me.", weight: 1 },
  { name: "3 months of socials for £200", label: "3 MONTHS £200", text: "Three months of socials for £200.", weight: 3 },
  { name: "A whole year of socials for £997", label: "1 YEAR £997", text: "A whole year of socials for £997.", weight: 3 },
  { name: "Xmas content package for £69", label: "XMAS PACK £69", text: "My Xmas content package for £69.", weight: 5 },
  { name: "An invitation to my £222 club", label: "£222 CLUB", text: "An invitation to my £222 club.", weight: 5 },
];

const PINK = "#ff1f8e";
const INK = "#0b0b0b";
const DM_LINK = "https://ig.me/m/social_media_sister";
const SLICE = 360 / PRIZES.length;

async function sendToVanessa(email: string, instagram: string, prize: Prize, claimed: boolean) {
  try {
    await fetch(`${BASE}api/prize-spins`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, instagram, prize: prize.name, claimed, source: "decwheel" }),
    });
  } catch {
    /* never block the wheel */
  }
}

function pick(): number {
  const total = PRIZES.reduce((t, p) => t + p.weight, 0);
  let r = Math.random() * total;
  for (let i = 0; i < PRIZES.length; i++) {
    r -= PRIZES[i].weight;
    if (r < 0) return i;
  }
  return PRIZES.length - 1;
}

export default function DecWheel() {
  const [email, setEmail] = useState("");
  const [instagram, setInstagram] = useState("");
  const [showErr, setShowErr] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [won, setWon] = useState<Prize | null>(null);
  const [claimed, setClaimed] = useState(false);

  useEffect(() => {
    document.title = "Spin the wheel | Social Media Sister";
    try {
      const prev = localStorage.getItem("smsDecWheelPrize");
      if (prev !== null && PRIZES[Number(prev)]) setWon(PRIZES[Number(prev)]);
    } catch {
      /* ignore */
    }
  }, []);

  const gradient = useMemo(
    () =>
      "conic-gradient(" +
      PRIZES.map((_, i) => `${i % 2 ? INK : PINK} ${i * SLICE}deg ${(i + 1) * SLICE}deg`).join(", ") +
      ")",
    [],
  );

  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());

  function spin() {
    if (spinning || won) return;
    if (!validEmail) {
      setShowErr(true);
      return;
    }
    setShowErr(false);
    setSpinning(true);
    const index = pick();
    const centre = index * SLICE + SLICE / 2;
    const jitter = (Math.random() - 0.5) * SLICE * 0.6;
    setRotation(rotation + 360 * 6 + ((360 - centre - (rotation % 360) + jitter + 360) % 360));
    void sendToVanessa(email.trim(), instagram.trim(), PRIZES[index], false);
    window.setTimeout(() => {
      setSpinning(false);
      setWon(PRIZES[index]);
      try {
        localStorage.setItem("smsDecWheelPrize", String(index));
      } catch {
        /* ignore */
      }
    }, 5200);
  }

  function claim() {
    if (!won) return;
    if (!claimed && validEmail) {
      setClaimed(true);
      void sendToVanessa(email.trim(), instagram.trim(), won, true);
    }
    window.open(DM_LINK, "_blank", "noopener");
  }

  const field = {
    width: "100%",
    padding: 14,
    fontSize: 18,
    fontWeight: 700,
    border: `3px solid ${INK}`,
    boxSizing: "border-box" as const,
    textAlign: "center" as const,
    background: "#fff",
    color: INK,
    fontFamily: "inherit",
  };

  return (
    <div style={{ minHeight: "100vh", background: "#fff", color: INK, fontFamily: "'League Spartan', system-ui, sans-serif", padding: "28px 18px 40px", textAlign: "center" }}>
      <span style={{ background: INK, color: PINK, fontWeight: 900, letterSpacing: "0.12em", fontSize: 13, padding: "7px 14px", textTransform: "uppercase" }}>
        Social Media Sister
      </span>
      <h1 style={{ fontWeight: 900, fontSize: "clamp(40px, 11vw, 68px)", lineHeight: 0.95, margin: "16px 0 8px", textTransform: "uppercase" }}>
        Spin <span style={{ color: PINK }}>the</span> wheel
      </h1>
      <p style={{ fontWeight: 500, fontSize: 18, maxWidth: 420, margin: "0 auto 18px" }}>
        Pop your email in, give it a good spin and see what lands. Everyone wins something.
      </p>

      {!won && (
        <div style={{ maxWidth: 420, margin: "0 auto 22px", border: `3px solid ${INK}`, background: PINK, padding: 16 }}>
          <input type="email" inputMode="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Your email address" style={{ ...field, marginBottom: 10 }} />
          {showErr && (
            <div style={{ background: "#fff", fontWeight: 700, fontSize: 15, padding: 6, marginBottom: 10 }}>
              Pop in a proper email address and you can spin.
            </div>
          )}
          <input type="text" value={instagram} onChange={(e) => setInstagram(e.target.value)} placeholder="Your Instagram handle (optional)" style={field} />
        </div>
      )}

      <div style={{ position: "relative", width: "min(92vw, 400px)", aspectRatio: "1", margin: "6px auto 22px" }}>
        <div style={{ position: "absolute", top: -12, left: "50%", transform: "translateX(-50%)", width: 0, height: 0, borderLeft: "16px solid transparent", borderRight: "16px solid transparent", borderTop: `34px solid ${INK}`, zIndex: 2 }} />
        <div
          style={{
            width: "100%",
            height: "100%",
            borderRadius: "50%",
            background: gradient,
            border: `8px solid ${INK}`,
            boxSizing: "border-box",
            transform: `rotate(${rotation}deg)`,
            transition: spinning ? "transform 5s cubic-bezier(0.15, 0.7, 0.1, 1)" : "none",
            position: "relative",
          }}
        >
          {PRIZES.map((p, i) => (
            <div key={i} style={{ position: "absolute", left: "50%", top: "50%", width: 0, height: 0, transform: `rotate(${i * SLICE + SLICE / 2}deg)` }}>
              <span
                style={{
                  position: "absolute",
                  left: -70,
                  top: "calc(min(92vw, 400px) / -2 + 26px)",
                  width: 140,
                  fontSize: 17,
                  fontWeight: 900,
                  lineHeight: 1.05,
                  color: i % 2 ? PINK : INK,
                }}
              >
                {p.label}
              </span>
            </div>
          ))}
        </div>
        <div style={{ position: "absolute", inset: 0, margin: "auto", width: "20%", height: "20%", borderRadius: "50%", background: INK, border: `4px solid ${PINK}` }} />
      </div>

      {!won && (
        <div style={{ maxWidth: 420, margin: "0 auto 22px" }}>
          <button
            onClick={spin}
            disabled={spinning}
            style={{ width: "100%", fontFamily: "inherit", fontWeight: 900, fontSize: 22, letterSpacing: "0.06em", textTransform: "uppercase", background: INK, color: PINK, border: `3px solid ${INK}`, padding: "16px 30px", cursor: spinning ? "default" : "pointer", opacity: spinning ? 0.5 : 1 }}
          >
            {spinning ? "Spinning" : "Spin"}
          </button>
        </div>
      )}

      {won && (
        <div style={{ maxWidth: 420, margin: "0 auto", border: `3px solid ${INK}`, background: PINK, padding: 20 }}>
          <div style={{ fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", fontSize: 14 }}>You won</div>
          <h2 style={{ fontWeight: 900, fontSize: "clamp(30px, 9vw, 44px)", lineHeight: 1, margin: "8px 0 12px", textTransform: "uppercase" }}>{won.name}</h2>
          <p style={{ fontWeight: 500, fontSize: 18, margin: "0 0 16px" }}>
            {won.text} Send me the word WHEEL on Instagram and I will sort you out.
          </p>
          <button
            onClick={claim}
            style={{ width: "100%", fontFamily: "inherit", fontWeight: 900, fontSize: 22, letterSpacing: "0.06em", textTransform: "uppercase", background: INK, color: "#fff", border: `3px solid ${INK}`, padding: "16px 30px", cursor: "pointer" }}
          >
            DM me the word WHEEL
          </button>
        </div>
      )}

      <p style={{ marginTop: 22, fontWeight: 500, fontSize: 14, maxWidth: 420, marginLeft: "auto", marginRight: "auto" }}>
        One spin each. Screenshot your win and send it to me on Instagram.
      </p>
    </div>
  );
}
