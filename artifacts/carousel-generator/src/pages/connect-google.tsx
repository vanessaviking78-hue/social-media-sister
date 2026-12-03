// cybersuite.com/connect-google?c=CLIENT&t=TOKEN : the private page a client opens to share their website figures
// (Google Analytics and Search Console, read only). Public, but the link only works with the right token.

const PINK = "#ff2d95";
const BASE = import.meta.env.BASE_URL || "/";

export default function ConnectGooglePage() {
  const q = new URLSearchParams(window.location.search);
  const client = q.get("c") || "";
  const token = q.get("t") || "";
  const done = q.get("done") === "1";
  const error = q.get("error");

  const start = `${BASE}api/google-analytics/start?c=${encodeURIComponent(client)}&t=${encodeURIComponent(token)}`;

  const errorText: Record<string, string> = {
    link: "This link is not quite right. Ask Vanessa to send it again.",
    declined: "No problem, nothing was shared. You can try again whenever you like.",
    expired: "That took a little too long. Press the button to try again.",
    token: "Google would not complete the connection. Press the button to try again.",
  };

  return (
    <div className="cg">
      <style>{`
        .cg, .cg * { box-sizing: border-box; font-family: 'League Spartan', 'Helvetica Neue', Arial, sans-serif; }
        .cg { min-height: 100vh; background: #fff; color: #000; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 32px 6vw; text-align: center; }
        .cg h1 { margin: 0 0 14px; font-weight: 900; font-size: clamp(34px, 7vw, 68px); text-transform: uppercase; letter-spacing: -0.02em; line-height: 0.95; }
        .cg h1 span { color: ${PINK}; }
        .cg p { max-width: 560px; font-size: 18px; line-height: 1.5; font-weight: 500; margin: 0 0 18px; }
        .cg .btn { display: inline-block; background: ${PINK}; color: #fff; border: 2px solid ${PINK}; font-weight: 900; font-size: 18px; text-transform: uppercase; padding: 14px 28px; text-decoration: none; }
        .cg .btn:hover { background: #000; border-color: #000; }
        .cg .note { border-left: 6px solid ${PINK}; background: #fff0f7; padding: 10px 14px; margin: 0 0 20px; font-weight: 600; max-width: 560px; text-align: left; }
        .cg footer { margin-top: 40px; font-size: 13px; color: #555; font-weight: 600; }
      `}</style>

      {done ? (
        <>
          <h1>All <span>connected</span></h1>
          <p>Thank you. I can now see how your website is doing, and I will use it to make your content work harder for you. You can close this page.</p>
        </>
      ) : (
        <>
          <h1>Share your website <span>figures</span></h1>
          <p>One click lets me see how many people visit your website and what they search for to find you, so I can plan content that brings in more of the right clients.</p>
          <p style={{ fontSize: 15, color: "#555" }}>I can only look, never change anything. You can remove my access at any time in your Google account.</p>
          {error && <div className="note">{errorText[error] || "Something went wrong. Press the button to try again."}</div>}
          {client && token ? <a className="btn" href={start}>Connect with Google</a> : <div className="note">This link is not quite right. Ask Vanessa to send it again.</div>}
        </>
      )}

      <footer>© 2026 Very Vanessa Media Group Ltd. All rights reserved.</footer>
    </div>
  );
}
