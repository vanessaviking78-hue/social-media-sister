import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { CLINIC_TREATMENT_GROUPS } from "@/lib/clinic-treatments";

const BASE = import.meta.env.BASE_URL;
const PINK = "#ff1493";
const LOGO = "https://veryvanessamedia.co.uk/img/logo.png";
const KEY = "webquestionaire-v1";
const ANTI_WRINKLE = "anti-wrinkle";

// WEBSITE QUESTIONNAIRE at /webquestionaire. One link per client having a website made: landing page, treatments page and contact page.
// Everything saves as they type on their own device, and goes to the system (and to Vanessa's email) when sent.
// Botox and anti-wrinkle are only ever asked about on the treatments page, never on the landing page questions.

type Tx = { p: string; w: string };
type State = {
  step: number;
  v: Record<string, string>;
  m: Record<string, string[]>;
  ticked: string[];
  stars: string[];
  tx: Record<string, Tx>;
};
const EMPTY: State = { step: 0, v: {}, m: {}, ticked: [], stars: [], tx: {} };

const STEPS = ["Welcome", "The basics", "Landing page", "Treatments page", "Contact page", "Last bits"];

const VIBES = ["Warm and friendly", "Luxe and polished", "Clean and clinical", "Fun and cheeky", "Calm and spa like", "Bold and modern"];
const BUTTONS = ["Book a consultation", "Book now", "Call me", "Message me", "Enquire today"];
const CONSULT = ["Free consultation", "Paid consultation, taken off the treatment", "Paid consultation", "It depends on the treatment"];
const CONTACT_WAYS = ["Phone call", "WhatsApp", "Online booking", "Enquiry form", "Email", "Instagram message"];
const PHOTOS = ["I will send my own photos", "I need a photo shoot", "Make me some with AI portraits", "A mix of all three"];

const FONT = "'Poppins', sans-serif";
const ANTON = "'Anton', 'Impact', sans-serif";

function load(): State {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return EMPTY;
    const p = JSON.parse(raw) as Partial<State>;
    return { ...EMPTY, ...p, v: p.v ?? {}, m: p.m ?? {}, ticked: p.ticked ?? [], stars: p.stars ?? [], tx: p.tx ?? {} };
  } catch {
    return EMPTY;
  }
}

const labelCss = { fontFamily: FONT } as const;

function Box({ children }: { children: React.ReactNode }) {
  return <div className="space-y-6">{children}</div>;
}

function Heading({ kicker, title, intro }: { kicker: string; title: string; intro: string }) {
  return (
    <div className="space-y-3 pb-2">
      <div className="h-[3px] w-14" style={{ background: PINK }} />
      <div className="uppercase text-[11px] font-semibold" style={{ letterSpacing: "0.32em", color: PINK, fontFamily: FONT }}>{kicker}</div>
      <h1 className="uppercase m-0 text-black" style={{ fontFamily: ANTON, fontWeight: 400, fontSize: "clamp(38px, 8vw, 64px)", lineHeight: 0.95 }}>{title}</h1>
      <p className="text-black/70 leading-relaxed" style={labelCss}>{intro}</p>
    </div>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block space-y-1.5">
      <span className="block text-sm font-semibold text-black" style={labelCss}>{label}</span>
      {hint && <span className="block text-xs text-black/55 leading-relaxed" style={labelCss}>{hint}</span>}
      {children}
    </label>
  );
}

const inputCss = "w-full border-2 border-black/15 focus:border-black outline-none rounded-lg px-3 py-2.5 text-base bg-white";

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="rounded-full border-2 px-4 py-2 text-sm font-medium transition-colors"
      style={{ fontFamily: FONT, borderColor: on ? PINK : "rgba(0,0,0,0.18)", background: on ? PINK : "#fff", color: on ? "#fff" : "#000" }}
    >
      {children}
    </button>
  );
}

export default function WebQuestionaire() {
  const [s, setS] = useState<State>(load);
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);
  const [logoOk, setLogoOk] = useState(true);
  const [onFile, setOnFile] = useState<{ matched: boolean; hasProfile: boolean; hasTreatments: boolean }>({ matched: false, hasProfile: false, hasTreatments: false });
  const [editList, setEditList] = useState(false);
  const top = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* private browsing, it still works */ }
  }, [s]);
  useEffect(() => { top.current?.scrollIntoView({ block: "start" }); }, [s.step]);

  const v = (k: string) => s.v[k] ?? "";
  const set = (k: string, val: string) => setS((p) => ({ ...p, v: { ...p.v, [k]: val } }));
  const pick = (k: string, val: string) => setS((p) => ({ ...p, v: { ...p.v, [k]: p.v[k] === val ? "" : val } }));
  const multi = (k: string, val: string) => setS((p) => {
    const cur = p.m[k] ?? [];
    return { ...p, m: { ...p.m, [k]: cur.includes(val) ? cur.filter((x) => x !== val) : [...cur, val] } };
  });
  const go = (n: number) => setS((p) => ({ ...p, step: Math.max(0, Math.min(STEPS.length - 1, n)) }));

  const toggleTreat = (id: string) => setS((p) => {
    const on = p.ticked.includes(id);
    return { ...p, ticked: on ? p.ticked.filter((x) => x !== id) : [...p.ticked, id], stars: on ? p.stars.filter((x) => x !== id) : p.stars };
  });
  const toggleStar = (id: string) => setS((p) => {
    if (p.stars.includes(id)) return { ...p, stars: p.stars.filter((x) => x !== id) };
    if (p.stars.length >= 3) { toast.message("Three is the magic number. Untick one to swap it."); return p; }
    return { ...p, stars: [...p.stars, id] };
  });
  const setTx = (id: string, key: keyof Tx, val: string) => setS((p) => ({ ...p, tx: { ...p.tx, [id]: { ...(p.tx[id] ?? { p: "", w: "" }), [key]: val } } }));

  // When they have typed their clinic, check what I already hold from Getting to know you and the treatments form, so nothing gets asked twice.
  const lookup = async () => {
    const name = v("clinic").trim();
    if (name.length < 3) return;
    try {
      const r = await fetch(`${BASE}api/webquestionaire/known?name=${encodeURIComponent(name)}`);
      const d = (await r.json()) as { matched?: boolean; treatments?: string[]; hasProfile?: boolean };
      const t = Array.isArray(d.treatments) ? d.treatments : [];
      setOnFile({ matched: !!d.matched, hasProfile: !!d.hasProfile, hasTreatments: t.length > 0 });
      if (t.length) setS((p) => (p.ticked.length ? p : { ...p, ticked: t }));
    } catch { /* offline, the form still works */ }
  };
  useEffect(() => { if (v("clinic").trim().length >= 3) void lookup(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);

  const labelOf = useMemo(() => {
    const m = new Map<string, string>();
    CLINIC_TREATMENT_GROUPS.forEach((g) => g.items.forEach((i) => m.set(i.id, i.label)));
    m.set(ANTI_WRINKLE, "Anti-wrinkle treatments");
    return m;
  }, []);

  const send = async () => {
    const name = v("clinic").trim();
    if (name.length < 2) { toast.error("Pop your clinic name in on The basics page first"); go(1); return; }
    const out: { section: string; question: string; answer: string }[] = [];
    const add = (section: string, question: string, answer: string | string[] | undefined) => {
      const a = Array.isArray(answer) ? answer.join(", ") : (answer ?? "");
      if (a.trim()) out.push({ section, question, answer: a.trim() });
    };
    const B = "The basics";
    add(B, "Clinic or business name", name);
    add(B, "Your name", v("name"));
    add(B, "How you want to be introduced", v("title"));
    add(B, "Where you work and the area you cover", v("area"));
    add(B, "Who you love treating", v("ideal"));
    add(B, "Current website", v("site"));
    add(B, "Instagram handle", v("insta"));
    add(B, "Brand colours", v("colours"));
    add(B, "Do you have a logo?", v("logo"));
    add(B, "The vibe you want", s.m.vibe);
    add(B, "Websites you love and why", v("loved"));

    const L = "Landing page";
    add(L, "Three words clients use to describe you", v("words"));
    add(L, "What you want people to feel when they land", v("feel"));
    add(L, "What makes you different", v("different"));
    add(L, "Why you do what you do", v("why"));
    add(L, "A bit about your life", v("life"));
    add(L, "Something people would not guess about you", v("guess"));
    add(L, "Your guilty pleasure", v("guilty"));
    add(L, "Your story, training and years of experience", v("career"));
    add(L, "Up to three treatments to show off on the front page", s.stars.map((x) => labelOf.get(x) ?? x));
    add(L, "Favourite reviews to feature", v("reviews"));
    add(L, "Google reviews link", v("reviewlink"));
    add(L, "Main button wording", v("button"));

    const T = "Treatments page";
    CLINIC_TREATMENT_GROUPS.forEach((g) => {
      const rows = g.items.filter((i) => s.ticked.includes(i.id)).map((i) => {
        const t = s.tx[i.id];
        const price = t?.p.trim() ? ` (from ${t.p.trim()})` : "";
        const words = t?.w.trim() ? `: ${t.w.trim()}` : "";
        return `${i.label}${price}${words}`;
      });
      if (rows.length) add(T, `${g.label} offered`, rows.join("\n"));
    });
    if (s.ticked.includes(ANTI_WRINKLE)) {
      const t = s.tx[ANTI_WRINKLE];
      add(T, "Anti-wrinkle offered (TREATMENTS PAGE ONLY, never on the landing page)", `${t?.p.trim() ? `From ${t.p.trim()}. ` : ""}${t?.w.trim() ?? "Yes"}`);
    }
    add(T, "Treatments not on the list", v("othertx"));
    add(T, "Consultations", v("consult"));
    add(T, "Payment plans or finance", v("finance"));
    add(T, "Questions people ask you all the time", v("faqs"));

    const C = "Contact page";
    add(C, "Phone number", v("phone"));
    add(C, "WhatsApp number", v("whatsapp"));
    add(C, "Enquiries email", v("email"));
    add(C, "Address", v("address"));
    add(C, "Parking and getting in", v("parking"));
    add(C, "Opening hours", v("hours"));
    add(C, "Booking link", v("booking"));
    add(C, "How you want people to get in touch", s.m.ways);
    add(C, "Facebook, TikTok and other social links", v("socials"));
    add(C, "Who answers enquiries and how quickly", v("answers"));
    add(C, "What the enquiry form should ask", v("formasks"));
    add(C, "Registrations, insurance and memberships", v("regs"));

    const Z = "Last bits";
    add(Z, "Photos", v("photos"));
    add(Z, "Domain name and who it is with", v("domain"));
    add(Z, "Anything you would hate to see on your website", v("hate"));
    add(Z, "Anything else", v("else"));

    setSaving(true);
    try {
      const r = await fetch(`${BASE}api/webquestionaire`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ businessName: name, answers: out }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error((d as { error?: string }).error || "That did not save, please try again");
      try { localStorage.removeItem(KEY); } catch { /* fine */ }
      setDone(true);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "That did not save, please try again");
    } finally {
      setSaving(false);
    }
  };

  const header = (
    <header className="w-full border-b border-black/10 bg-white">
      <div className="max-w-3xl mx-auto px-5 py-4 flex items-center justify-between gap-4">
        {logoOk ? (
          <img src={LOGO} alt="Very Vanessa" className="h-10 w-auto object-contain" onError={() => setLogoOk(false)} />
        ) : (
          <span className="uppercase text-black" style={{ fontFamily: ANTON, fontSize: 22, letterSpacing: "0.02em" }}>Very Vanessa</span>
        )}
        <span className="uppercase text-[10px] sm:text-[11px] font-semibold text-black/70 text-right" style={{ letterSpacing: "0.28em", fontFamily: FONT }}>Powered by The Cyber Suite</span>
      </div>
    </header>
  );
  const footer = <footer className="text-center text-xs text-black/50 py-8 px-4" style={{ fontFamily: FONT }}>© 2026 Very Vanessa Media Group Ltd. All rights reserved.</footer>;

  if (done) {
    return (
      <div className="min-h-screen bg-white text-black flex flex-col">
        {header}
        <main className="flex-1 flex items-center justify-center px-6 py-16 text-center">
          <div className="max-w-md space-y-4">
            <div className="mx-auto w-14 h-14 rounded-full flex items-center justify-center text-white" style={{ background: PINK }}><Check className="w-7 h-7" /></div>
            <h1 className="uppercase m-0" style={{ fontFamily: ANTON, fontWeight: 400, fontSize: 48, lineHeight: 1 }}>Brilliant</h1>
            <p className="text-black/70 leading-relaxed" style={{ fontFamily: FONT }}>Your answers are with me. I will read every word and be in touch to talk through your website. If you think of something else, open the same link again and send it over.</p>
          </div>
        </main>
        {footer}
      </div>
    );
  }

  const pct = Math.round((s.step / (STEPS.length - 1)) * 100);

  return (
    <div className="min-h-screen bg-white text-black flex flex-col" style={{ fontFamily: FONT }}>
      {header}
      <div ref={top} />
      {s.step > 0 && (
        <div className="max-w-3xl w-full mx-auto px-5 pt-6">
          <div className="flex items-center justify-between text-[11px] uppercase font-semibold text-black/60" style={{ letterSpacing: "0.22em" }}>
            <span>Step {s.step} of {STEPS.length - 1}</span>
            <span>{STEPS[s.step]}</span>
          </div>
          <div className="mt-2 h-1.5 w-full bg-black/10 rounded-full overflow-hidden"><div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, background: PINK }} /></div>
        </div>
      )}

      <main className="max-w-3xl w-full mx-auto px-5 py-8 flex-1">
        {s.step === 0 && (
          <Box>
            <Heading kicker="Your new website" title="Let's build you a website" intro="I am making you a website that sounds like you, because the words will be yours. It starts with three pages: a landing page that makes people want to book, a treatments page, and a contact page. This questionnaire gathers everything I need, so the more of you that goes in, the better the site comes out." />
            <div className="grid sm:grid-cols-3 gap-3">
              {[
                ["1", "Landing page", "Your front door. Who you are, why you do it and the look and feel."],
                ["2", "Treatments page", "Everything you offer, with your own words and your prices."],
                ["3", "Contact page", "How people find you, and how they get hold of you."],
              ].map(([n, t, d]) => (
                <div key={n} className="rounded-xl border-2 border-black p-4">
                  <div className="text-3xl" style={{ fontFamily: ANTON, color: PINK }}>{n}</div>
                  <div className="font-semibold mt-1">{t}</div>
                  <div className="text-sm text-black/65 mt-1 leading-relaxed">{d}</div>
                </div>
              ))}
            </div>
            <div className="rounded-xl bg-black text-white p-5 space-y-2">
              <div className="font-semibold">How this works</div>
              <ul className="text-sm text-white/85 space-y-1.5 list-disc pl-5 leading-relaxed">
                <li>It takes about 20 minutes. Chatty answers are welcome, I will do the tidying.</li>
                <li>Rough and honest beats polished and stiff every time. Write like you are talking to a friend.</li>
                <li>Everything saves on this device as you type, so you can pop away and come back.</li>
                <li>Skip anything you are not sure about and we will sort it on a call.</li>
              </ul>
            </div>
            <button type="button" onClick={() => go(1)} className="w-full rounded-lg text-white font-semibold py-3.5 text-lg flex items-center justify-center gap-2" style={{ background: PINK }}>
              Let's get started <ArrowRight className="w-5 h-5" />
            </button>
          </Box>
        )}

        {s.step === 1 && (
          <Box>
            <Heading kicker="Step 1" title="The basics" intro="Let's start with the easy bit. Who are you and what should your website look like?" />
            <Field label="Clinic or business name *" hint="This is the only thing I cannot do without.">
              <input className={inputCss} value={v("clinic")} onChange={(e) => set("clinic", e.target.value)} onBlur={() => void lookup()} placeholder="Your clinic or business name" />
            </Field>
            {onFile.matched && (onFile.hasProfile || onFile.hasTreatments) && (
              <div className="rounded-xl p-4 text-sm leading-relaxed text-white" style={{ background: "#000" }}>
                Lovely to see you again. I already have{onFile.hasProfile ? " your Getting to know you answers" : ""}{onFile.hasProfile && onFile.hasTreatments ? " and" : ""}{onFile.hasTreatments ? " your treatment list" : ""}, so I will not ask for those twice.
              </div>
            )}
            <Field label="Your name"><input className={inputCss} value={v("name")} onChange={(e) => set("name", e.target.value)} /></Field>
            <Field label="How do you want to be introduced?" hint="For example Dr Sam, Nurse Sam, Sam the founder, or just Sam.">
              <input className={inputCss} value={v("title")} onChange={(e) => set("title", e.target.value)} />
            </Field>
            <Field label="Where are you, and which areas do you cover?" hint="Your town, plus the places people travel from.">
              <input className={inputCss} value={v("area")} onChange={(e) => set("area", e.target.value)} />
            </Field>
            {!onFile.hasProfile && (
              <>
                <Field label="Who do you love treating?" hint="Picture your favourite client. Who is she, or he?">
                  <textarea className={inputCss} rows={3} value={v("ideal")} onChange={(e) => set("ideal", e.target.value)} />
                </Field>
                <div className="grid sm:grid-cols-2 gap-4">
                  <Field label="Your current website, if you have one"><input className={inputCss} value={v("site")} onChange={(e) => set("site", e.target.value)} placeholder="www." /></Field>
                  <Field label="Your Instagram handle"><input className={inputCss} value={v("insta")} onChange={(e) => set("insta", e.target.value)} placeholder="@" /></Field>
                </div>
                <Field label="Your brand colours" hint="Colour names or hex codes. If you have not chosen any, tell me the colours you love and I will build around them.">
                  <input className={inputCss} value={v("colours")} onChange={(e) => set("colours", e.target.value)} />
                </Field>
              </>
            )}
            <div className="space-y-2">
              <div className="text-sm font-semibold">Do you have a logo?</div>
              <div className="flex flex-wrap gap-2">
                {["Yes, I will send it", "I need one", "I am not sure"].map((o) => <Chip key={o} on={v("logo") === o} onClick={() => pick("logo", o)}>{o}</Chip>)}
              </div>
            </div>
            <div className="space-y-2">
              <div className="text-sm font-semibold">What vibe do you want? <span className="font-normal text-black/55">Pick as many as you like.</span></div>
              <div className="flex flex-wrap gap-2">
                {VIBES.map((o) => <Chip key={o} on={(s.m.vibe ?? []).includes(o)} onClick={() => multi("vibe", o)}>{o}</Chip>)}
              </div>
            </div>
            <Field label="Websites you love, and what you love about them" hint="Any industry. Send me links and tell me what caught your eye.">
              <textarea className={inputCss} rows={3} value={v("loved")} onChange={(e) => set("loved", e.target.value)} />
            </Field>
          </Box>
        )}

        {s.step === 2 && (
          <Box>
            <Heading kicker="Step 2" title="Your landing page" intro="This is the page that makes people stay. People book people, so this is where you get to be properly you." />
            {!onFile.hasProfile && (
              <Field label="Three words your clients use to describe you" hint="Ask them if you are not sure. The answers are usually lovely.">
                <input className={inputCss} value={v("words")} onChange={(e) => set("words", e.target.value)} />
              </Field>
            )}
            <Field label="How do you want someone to feel the moment they land on your site?">
              <input className={inputCss} value={v("feel")} onChange={(e) => set("feel", e.target.value)} />
            </Field>
            <Field label="What makes you different from the clinic down the road?" hint="Your approach, your standards, the thing you refuse to compromise on.">
              <textarea className={inputCss} rows={4} value={v("different")} onChange={(e) => set("different", e.target.value)} />
            </Field>
            <div className="rounded-xl border-2 p-5 space-y-3" style={{ borderColor: PINK }}>
              <Field label="Why do you do what you do?" hint="This becomes the heart of your site. Tell it like you would tell a friend who asked. What made you start, and what keeps you going? Rough is perfect.">
                <textarea className={inputCss} rows={6} value={v("why")} onChange={(e) => set("why", e.target.value)} />
              </Field>
            </div>
            <Field label="Tell me about your life" hint="Family, pets, where you grew up, what you do on a day off, what you are into. People book people they feel they know.">
              <textarea className={inputCss} rows={5} value={v("life")} onChange={(e) => set("life", e.target.value)} />
            </Field>
            <div className="grid sm:grid-cols-2 gap-4">
              <Field label="Something people would not guess about you"><input className={inputCss} value={v("guess")} onChange={(e) => set("guess", e.target.value)} /></Field>
              <Field label="Your guilty pleasure"><input className={inputCss} value={v("guilty")} onChange={(e) => set("guilty", e.target.value)} /></Field>
            </div>
            <Field label="Your training and qualifications" hint="What you have trained in, how long you have been doing this and where you did it before.">
              <textarea className={inputCss} rows={4} value={v("career")} onChange={(e) => set("career", e.target.value)} />
            </Field>

            <Field label="Three of your favourite reviews" hint="Copy and paste them in, with the name of the person if you have it.">
              <textarea className={inputCss} rows={5} value={v("reviews")} onChange={(e) => set("reviews", e.target.value)} />
            </Field>
            <Field label="Your Google reviews link"><input className={inputCss} value={v("reviewlink")} onChange={(e) => set("reviewlink", e.target.value)} placeholder="https://" /></Field>
            <div className="space-y-2">
              <div className="text-sm font-semibold">What should your main button say?</div>
              <div className="flex flex-wrap gap-2">
                {BUTTONS.map((o) => <Chip key={o} on={v("button") === o} onClick={() => pick("button", o)}>{o}</Chip>)}
              </div>
              <input className={inputCss} value={BUTTONS.includes(v("button")) ? "" : v("button")} onChange={(e) => set("button", e.target.value)} placeholder="Or type your own" />
            </div>
          </Box>
        )}

        {s.step === 3 && (
          <Box>
            <Heading kicker="Step 3" title="Your treatments page" intro="Tick everything you offer, and only what you offer. Then tell me about the ones you ticked in your own words and add a starting price if you like." />
            {onFile.hasTreatments && !editList && (
              <div className="rounded-xl border-2 border-black p-4 space-y-2">
                <div className="text-sm font-semibold">Your list is already on file</div>
                <div className="text-xs text-black/60 leading-relaxed">These are the treatments you ticked on my treatment form. Check it still looks right, or change it.</div>
                <div className="flex flex-wrap gap-2">
                  {s.ticked.map((id) => <span key={id} className="rounded-full px-3 py-1 text-xs font-medium text-white" style={{ background: "#000" }}>{labelOf.get(id) ?? id}</span>)}
                </div>
                <button type="button" onClick={() => setEditList(true)} className="text-sm font-semibold underline" style={{ color: PINK }}>Change my list</button>
              </div>
            )}
            {(!onFile.hasTreatments || editList) && CLINIC_TREATMENT_GROUPS.map((g) => (
              <div key={g.id} className="space-y-2">
                <div className="font-semibold text-sm uppercase" style={{ letterSpacing: "0.14em" }}>{g.label}</div>
                <div className="flex flex-wrap gap-2">
                  {g.items.map((i) => <Chip key={i.id} on={s.ticked.includes(i.id)} onClick={() => toggleTreat(i.id)}>{i.label}</Chip>)}
                </div>
              </div>
            ))}
            <div className="rounded-xl border-2 border-black p-4 space-y-2">
              <div className="font-semibold text-sm uppercase" style={{ letterSpacing: "0.14em" }}>Treatments page only</div>
              <div className="text-xs text-black/60 leading-relaxed">This one lives on your treatments page and nowhere else. I keep it off your landing page.</div>
              <div className="flex flex-wrap gap-2">
                <Chip on={s.ticked.includes(ANTI_WRINKLE)} onClick={() => toggleTreat(ANTI_WRINKLE)}>Botox and anti-wrinkle</Chip>
              </div>
            </div>
            <Field label="Anything you offer that is not on the list?">
              <textarea className={inputCss} rows={3} value={v("othertx")} onChange={(e) => set("othertx", e.target.value)} />
            </Field>

            {s.ticked.length > 0 && (
              <div className="space-y-3">
                <div className="text-sm font-semibold">Tell me about the ones you ticked</div>
                <div className="text-xs text-black/55">Both boxes are optional. Your words make the best website copy, so tell me what you would say to someone sat in your chair.</div>
                {s.ticked.map((id) => (
                  <div key={id} className="rounded-xl border border-black/15 p-4 space-y-2">
                    <div className="font-semibold">{labelOf.get(id) ?? id}</div>
                    <div className="grid sm:grid-cols-[140px_1fr] gap-2">
                      <input className={inputCss} value={s.tx[id]?.p ?? ""} onChange={(e) => setTx(id, "p", e.target.value)} placeholder="From £" />
                      <input className={inputCss} value={s.tx[id]?.w ?? ""} onChange={(e) => setTx(id, "w", e.target.value)} placeholder="How you would describe it" />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {s.ticked.filter((id) => id !== ANTI_WRINKLE).length > 0 && (
              <div className="space-y-2">
                <div className="text-sm font-semibold">Which three should star on your front page?</div>
                <div className="text-xs text-black/55 leading-relaxed">Pick up to three. Anti-wrinkle is never shown on the front page, so it is not in this list.</div>
                <div className="flex flex-wrap gap-2">
                  {s.ticked.filter((id) => id !== ANTI_WRINKLE).map((id) => (
                    <Chip key={id} on={s.stars.includes(id)} onClick={() => toggleStar(id)}>{labelOf.get(id) ?? id}</Chip>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-2">
              <div className="text-sm font-semibold">Consultations</div>
              <div className="flex flex-wrap gap-2">
                {CONSULT.map((o) => <Chip key={o} on={v("consult") === o} onClick={() => pick("consult", o)}>{o}</Chip>)}
              </div>
            </div>
            <Field label="Do you offer payment plans or finance?"><input className={inputCss} value={v("finance")} onChange={(e) => set("finance", e.target.value)} /></Field>
            <Field label="What do people ask you all the time?" hint="Pain, downtime, how long it lasts, how much. I will turn these into a question and answer section.">
              <textarea className={inputCss} rows={4} value={v("faqs")} onChange={(e) => set("faqs", e.target.value)} />
            </Field>
          </Box>
        )}

        {s.step === 4 && (
          <Box>
            <Heading kicker="Step 4" title="Your contact page" intro="Make it easy to get hold of you. This page turns a lovely visitor into a booking." />
            <div className="grid sm:grid-cols-2 gap-4">
              <Field label="Phone number"><input className={inputCss} value={v("phone")} onChange={(e) => set("phone", e.target.value)} /></Field>
              <Field label="WhatsApp number" hint="Leave blank if you do not use it for clients."><input className={inputCss} value={v("whatsapp")} onChange={(e) => set("whatsapp", e.target.value)} /></Field>
            </div>
            <Field label="Email for enquiries"><input className={inputCss} type="email" value={v("email")} onChange={(e) => set("email", e.target.value)} /></Field>
            <Field label="Your address" hint="Full address and postcode, or tell me if you are mobile or home based and want to keep it private.">
              <textarea className={inputCss} rows={3} value={v("address")} onChange={(e) => set("address", e.target.value)} />
            </Field>
            <Field label="Parking and getting in" hint="Where to park, which door to knock on, anything that stops people circling the block.">
              <textarea className={inputCss} rows={2} value={v("parking")} onChange={(e) => set("parking", e.target.value)} />
            </Field>
            <Field label="Opening hours" hint="Day by day, and say if it is by appointment.">
              <textarea className={inputCss} rows={4} value={v("hours")} onChange={(e) => set("hours", e.target.value)} />
            </Field>
            <Field label="Your booking link" hint="Fresha, Timely, Cliniko or whichever you use.">
              <input className={inputCss} value={v("booking")} onChange={(e) => set("booking", e.target.value)} placeholder="https://" />
            </Field>
            <div className="space-y-2">
              <div className="text-sm font-semibold">How do you want people to get in touch? <span className="font-normal text-black/55">Pick as many as you like.</span></div>
              <div className="flex flex-wrap gap-2">
                {CONTACT_WAYS.map((o) => <Chip key={o} on={(s.m.ways ?? []).includes(o)} onClick={() => multi("ways", o)}>{o}</Chip>)}
              </div>
            </div>
            <Field label="Facebook, TikTok and other social links"><textarea className={inputCss} rows={2} value={v("socials")} onChange={(e) => set("socials", e.target.value)} /></Field>
            <Field label="Who answers enquiries, and how quickly?" hint="So I can set the right promise on the page.">
              <input className={inputCss} value={v("answers")} onChange={(e) => set("answers", e.target.value)} />
            </Field>
            <Field label="What should the enquiry form ask?" hint="Name, phone and email are in already. Tell me what else you would like to know up front.">
              <textarea className={inputCss} rows={3} value={v("formasks")} onChange={(e) => set("formasks", e.target.value)} />
            </Field>
            <Field label="Your registrations, insurance and memberships" hint="Regulator registrations, insurance provider, professional bodies and any numbers that belong in the footer.">
              <textarea className={inputCss} rows={3} value={v("regs")} onChange={(e) => set("regs", e.target.value)} />
            </Field>
          </Box>
        )}

        {s.step === 5 && (
          <Box>
            <Heading kicker="Step 5" title="The last bits" intro="Nearly there. A few practical things and then you can press send." />
            <div className="space-y-2">
              <div className="text-sm font-semibold">Photos for your website</div>
              <div className="flex flex-wrap gap-2">
                {PHOTOS.map((o) => <Chip key={o} on={v("photos") === o} onClick={() => pick("photos", o)}>{o}</Chip>)}
              </div>
              <div className="text-xs text-black/55 leading-relaxed">Whichever you pick, tell me and I will explain how to get them to me.</div>
            </div>
            <Field label="Do you already own a domain name?" hint="Tell me the name and who it is registered with. If you do not have one, say so and I will help you choose.">
              <input className={inputCss} value={v("domain")} onChange={(e) => set("domain", e.target.value)} />
            </Field>
            <Field label="Anything you would hate to see on your website?">
              <textarea className={inputCss} rows={3} value={v("hate")} onChange={(e) => set("hate", e.target.value)} />
            </Field>
            <Field label="Anything else I should know?">
              <textarea className={inputCss} rows={4} value={v("else")} onChange={(e) => set("else", e.target.value)} />
            </Field>
            <button type="button" disabled={saving} onClick={() => void send()} className="w-full rounded-lg text-white font-semibold py-3.5 text-lg flex items-center justify-center gap-2 disabled:opacity-50" style={{ background: PINK }}>
              {saving && <Loader2 className="w-5 h-5 animate-spin" />} Send it all to Vanessa
            </button>
          </Box>
        )}

        {s.step > 0 && (
          <div className="flex items-center justify-between pt-8">
            <button type="button" onClick={() => go(s.step - 1)} className="flex items-center gap-2 text-sm font-semibold text-black/70 hover:text-black">
              <ArrowLeft className="w-4 h-4" /> Back
            </button>
            {s.step < STEPS.length - 1 && (
              <button type="button" onClick={() => go(s.step + 1)} className="rounded-lg bg-black text-white font-semibold px-6 py-2.5 flex items-center gap-2">
                Next <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        )}
      </main>
      {footer}
    </div>
  );
}
