import { useState } from "react";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");
const PINK = "#ff1493";

// cybersuite.com/vvaudit : the public free audit form for people Jill introduces to Very Vanessa Media Group.
// Whatever they send lands in the AUDITS queue on /veryvanessa (business nine), ready to run in /vvaudits.
export default function VvAuditRequest() {
  const [form, setForm] = useState({ name: "", area: "", instagram: "", facebook: "", wants: "", contact: "", website: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm({ ...form, [k]: e.target.value });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!form.name.trim() || !form.area.trim() || !form.wants.trim()) {
      setError("Please fill in your name, your area and what you would like from your socials.");
      return;
    }
    if (!form.instagram.trim() && !form.facebook.trim()) {
      setError("Pop in your Instagram handle, your Facebook page, or both.");
      return;
    }
    setBusy(true);
    try {
      const r = await fetch(`${BASE}/api/vv-audit-requests`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || "Something went wrong. Please try again.");
      setSent(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err: any) {
      setError(err?.message || "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const label = "block text-[11px] font-semibold uppercase mb-2";
  const input = "w-full px-4 py-3 bg-white border border-black/20 text-base text-black outline-none focus:border-black";
  const first = form.name.trim().split(/\s+/)[0];

  return (
    <div className="min-h-screen bg-white text-black flex flex-col" style={{ fontFamily: "'Poppins', sans-serif" }}>
      <header className="px-6 md:px-12 py-5 flex items-center justify-between border-b border-black/10">
        <img src={`${BASE}/vv-logo.png`} alt="Very Vanessa Media Group Ltd" className="h-10 md:h-14 w-auto" />
        <div className="flex items-center gap-3">
          <span className="text-[10px] md:text-[11px] font-semibold uppercase text-black/60" style={{ letterSpacing: "0.22em" }}>Powered by</span>
          <img src={`${BASE}/tcs-logo-new.png`} alt="The Cyber Suite" className="h-10 w-10 md:h-12 md:w-12 rounded-full object-cover" />
        </div>
      </header>

      <main className="flex-1 w-full max-w-2xl mx-auto px-6 md:px-8 py-12 md:py-16">
        <div className="h-[3px] w-16 mb-6" style={{ background: PINK }} />
        {sent ? (
          <div>
            <h1 className="uppercase m-0" style={{ fontFamily: "'Anton', 'Impact', sans-serif", fontWeight: 400, fontSize: "clamp(40px, 8vw, 72px)", lineHeight: 0.95 }}>
              You're in{first ? `, ${first}` : ""}
            </h1>
            <p className="mt-6 text-lg leading-relaxed text-black/80">
              Thank you. Your request is in my queue and I will have a proper look through your pages. Your audit will find its way to you shortly, and I promise to be kind.
            </p>
            <p className="mt-6 text-lg">Vanessa x</p>
          </div>
        ) : (
          <>
            <h1 className="uppercase m-0" style={{ fontFamily: "'Anton', 'Impact', sans-serif", fontWeight: 400, fontSize: "clamp(40px, 8vw, 72px)", lineHeight: 0.95 }}>
              Your free<br />social media audit
            </h1>
            <p className="mt-6 text-lg leading-relaxed text-black/80">
              Jill thought I should have a nosy at your socials, and Jill is rarely wrong. Tell me a little about you, share your pages, and I will send you a proper audit. It is free, it is friendly, and nobody is going to give you a hard sell.
            </p>

            <form onSubmit={submit} className="mt-10 space-y-6">
              <div>
                <label className={label} style={{ letterSpacing: "0.18em" }}>Your name</label>
                <input value={form.name} onChange={set("name")} className={input} autoComplete="name" />
              </div>
              <div>
                <label className={label} style={{ letterSpacing: "0.18em" }}>Your area</label>
                <input value={form.area} onChange={set("area")} placeholder="Where your business is based" className={input} />
              </div>
              <div>
                <label className={label} style={{ letterSpacing: "0.18em" }}>Instagram handle</label>
                <input value={form.instagram} onChange={set("instagram")} placeholder="@yourbusiness" className={input} autoCapitalize="none" />
              </div>
              <div>
                <label className={label} style={{ letterSpacing: "0.18em" }}>Facebook page</label>
                <input value={form.facebook} onChange={set("facebook")} placeholder="Link to your page, or its name" className={input} />
              </div>
              <div>
                <label className={label} style={{ letterSpacing: "0.18em" }}>What would you like from your socials?</label>
                <textarea value={form.wants} onChange={set("wants")} rows={4} placeholder="More enquiries, more confidence, more time back, a feed you are proud of. Tell me in your own words." className={input} />
              </div>
              <div>
                <label className={label} style={{ letterSpacing: "0.18em" }}>Best email or mobile (optional)</label>
                <input value={form.contact} onChange={set("contact")} placeholder="So I know where to send your audit" className={input} />
              </div>
              {/* Honeypot: people never see this, bots fill it in. */}
              <div style={{ position: "absolute", left: "-9999px", height: 0, overflow: "hidden" }} aria-hidden="true">
                <input tabIndex={-1} autoComplete="off" value={form.website} onChange={set("website")} />
              </div>

              {error && <p className="text-sm" style={{ color: "#c0152f" }}>{error}</p>}

              <button type="submit" disabled={busy} className="w-full md:w-auto px-10 py-4 text-sm font-semibold uppercase text-white disabled:opacity-50" style={{ background: "#000", letterSpacing: "0.2em" }}>
                {busy ? "Sending…" : "Send me my free audit"}
              </button>
              <div className="h-[3px] w-16" style={{ background: PINK }} />
            </form>
          </>
        )}
      </main>

      <footer className="text-center text-xs text-black/50 py-6 border-t border-black/10">© 2026 Very Vanessa Media Group Ltd. All rights reserved.</footer>
    </div>
  );
}
