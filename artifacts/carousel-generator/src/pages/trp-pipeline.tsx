import { useCallback, useEffect, useMemo, useState } from "react";
import { BASE, downloadText } from "./trp-kit";

// TRP Pipeline tool (inside /trpmarketingsuite): the people following or connected to Tailored Recruitment Partners on Instagram,
// LinkedIn and Facebook, imported from each platform's own data export and tagged as employers, candidates and so on.

type Platform = "instagram" | "linkedin" | "facebook";
type Person = { id: number; handle: string; name: string; company: string; position: string; url: string; follower: boolean; following: boolean; tag: string; note: string };
type Incoming = { handle: string; name?: string; company?: string; position?: string; url?: string };

const PLATFORMS: { id: Platform; label: string }[] = [
  { id: "instagram", label: "Instagram" },
  { id: "linkedin", label: "LinkedIn" },
  { id: "facebook", label: "Facebook" },
];

const TAGS: { key: string; label: string }[] = [
  { key: "untagged", label: "Untagged" },
  { key: "employer", label: "Employer" },
  { key: "hiring-manager", label: "Hiring manager" },
  { key: "hr-professional", label: "HR professional" },
  { key: "candidate", label: "Candidate" },
  { key: "recruiter", label: "Recruiter" },
  { key: "past-client", label: "Past client" },
  { key: "jill-jane-network", label: "Jill and Jane network" },
  { key: "ignore", label: "Ignore" },
];

const HOW: Record<Platform, string> = {
  instagram: "Instagram: Settings, Accounts Centre, Your information and permissions, Download your information, choose JSON, then import followers_1.json and following.json.",
  linkedin: "LinkedIn: Settings, Data privacy, Get a copy of your data, tick Connections, then import the Connections.csv file. LinkedIn does not hand over a follower list, so connections are your pipeline here.",
  facebook: "Facebook: Settings, Accounts Centre, Your information and permissions, Download your information, choose Friends and followers in JSON format, then import the followers and friends files. Facebook only exports names, so people are matched on name.",
};

const fixText = (s: string) => { try { return decodeURIComponent(escape(s)); } catch { return s; } };

function csvRows(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [], cur = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') { cur += '"'; i++; }
      else if (c === '"') q = false;
      else cur += c;
    } else if (c === '"') q = true;
    else if (c === ",") { row.push(cur); cur = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(cur); cur = "";
      if (row.some((x) => x.trim())) rows.push(row);
      row = [];
    } else cur += c;
  }
  row.push(cur);
  if (row.some((x) => x.trim())) rows.push(row);
  return rows;
}

function parseInstagram(text: string): Incoming[] {
  const names: string[] = [];
  try {
    const walk = (node: any) => {
      if (Array.isArray(node)) node.forEach(walk);
      else if (node && typeof node === "object") {
        if (typeof node.value === "string" && node.value) names.push(node.value);
        else if (typeof node.title === "string" && node.title && Array.isArray(node.string_list_data)) names.push(node.title);
        else if (typeof node.href === "string") { const m = node.href.match(/instagram\.com\/(?:_u\/)?([A-Za-z0-9._]+)/); if (m) names.push(m[1]); }
        Object.values(node).forEach((v) => { if (v && typeof v === "object") walk(v); });
      }
    };
    walk(JSON.parse(text));
  } catch {
    for (const line of text.split(/[\r\n,]+/)) {
      const m = line.match(/instagram\.com\/(?:_u\/)?([A-Za-z0-9._]+)/);
      names.push(m ? m[1] : line.trim());
    }
  }
  return names.map((n) => n.replace(/^@/, "").toLowerCase()).filter((n) => /^[a-z0-9._]{1,40}$/.test(n))
    .map((n) => ({ handle: n, name: "@" + n, url: `https://www.instagram.com/${n}/` }));
}

function parseLinkedIn(text: string): Incoming[] {
  const rows = csvRows(text);
  const head = rows.findIndex((r) => r.some((c) => c.trim().toLowerCase() === "first name"));
  const out: Incoming[] = [];
  if (head >= 0) {
    const cols = rows[head].map((c) => c.trim().toLowerCase());
    const at = (r: string[], k: string) => (r[cols.indexOf(k)] || "").trim();
    for (const r of rows.slice(head + 1)) {
      const name = `${at(r, "first name")} ${at(r, "last name")}`.trim();
      const url = at(r, "url");
      const slug = (url.match(/linkedin\.com\/in\/([^/?#]+)/i)?.[1] || "").toLowerCase();
      const handle = slug || name.toLowerCase();
      if (handle) out.push({ handle, name, company: at(r, "company"), position: at(r, "position"), url });
    }
    return out;
  }
  for (const line of text.split(/[\r\n]+/)) {
    const t = line.trim();
    if (!t) continue;
    const slug = t.match(/linkedin\.com\/in\/([^/?#\s,]+)/i)?.[1];
    out.push(slug ? { handle: slug.toLowerCase(), name: slug, url: t } : { handle: t.toLowerCase(), name: t });
  }
  return out;
}

function parseFacebook(text: string): Incoming[] {
  const names: string[] = [];
  try {
    const walk = (node: any) => {
      if (Array.isArray(node)) node.forEach(walk);
      else if (node && typeof node === "object") {
        if (typeof node.name === "string" && node.name.trim()) names.push(fixText(node.name.trim()));
        else if (typeof node.value === "string" && node.value.trim() && typeof node.label === "string" && /name/i.test(node.label)) names.push(fixText(node.value.trim()));
        Object.values(node).forEach((v) => { if (v && typeof v === "object") walk(v); });
      }
    };
    walk(JSON.parse(text));
  } catch {
    for (const line of text.split(/[\r\n]+/)) { const t = line.split(",")[0].trim(); if (t) names.push(t); }
  }
  return names.map((n) => ({ handle: n.toLowerCase(), name: n }));
}

const PARSERS: Record<Platform, (t: string) => Incoming[]> = { instagram: parseInstagram, linkedin: parseLinkedIn, facebook: parseFacebook };

export default function PipelineTool() {
  const [platform, setPlatform] = useState<Platform>("linkedin");
  const [people, setPeople] = useState<Person[]>([]);
  const [totals, setTotals] = useState<Record<string, { total: number; untagged: number }>>({});
  const [view, setView] = useState("untagged");
  const [search, setSearch] = useState("");
  const [limit, setLimit] = useState(50);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const loadTotals = useCallback(async () => {
    const r = await fetch(`${BASE}api/trp-suite/pipeline/summary`);
    if (!r.ok) return;
    const d = (await r.json()) as { platforms: { platform: string; total: number; untagged: number }[] };
    setTotals(Object.fromEntries(d.platforms.map((p) => [p.platform, { total: p.total, untagged: p.untagged }])));
  }, []);
  const loadPeople = useCallback(async (p: Platform) => {
    const r = await fetch(`${BASE}api/trp-suite/pipeline?platform=${p}`);
    if (r.ok) setPeople(((await r.json()) as { people: Person[] }).people || []);
  }, []);

  useEffect(() => { loadTotals(); }, [loadTotals]);
  useEffect(() => { setPeople([]); setLimit(50); setMsg(""); loadPeople(platform); }, [platform, loadPeople]);

  const importFile = async (file: File, kind: "followers" | "following") => {
    setBusy(true); setMsg("");
    try {
      const found = PARSERS[platform](await file.text());
      if (found.length === 0) throw new Error("I could not find any people in that file");
      const r = await fetch(`${BASE}api/trp-suite/pipeline/import`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ platform, kind, people: found }) });
      const d = (await r.json().catch(() => ({}))) as { read?: number; added?: number; error?: string };
      if (!r.ok) throw new Error(d.error || "Import failed");
      setMsg(`Read ${d.read} people. ${d.added} were new, the rest were already here with their tags kept.`);
      await Promise.all([loadPeople(platform), loadTotals()]);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Import failed");
    } finally { setBusy(false); }
  };

  const setTag = async (p: Person, tag: string) => {
    setPeople((prev) => prev.map((x) => (x.id === p.id ? { ...x, tag } : x)));
    await fetch(`${BASE}api/trp-suite/pipeline/tag`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: p.id, tag }) });
    loadTotals();
  };
  const saveNote = async (p: Person, note: string) => {
    if (note === p.note) return;
    setPeople((prev) => prev.map((x) => (x.id === p.id ? { ...x, note } : x)));
    await fetch(`${BASE}api/trp-suite/pipeline/note`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: p.id, note }) });
  };

  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    for (const p of people) c[p.tag] = (c[p.tag] || 0) + 1;
    return c;
  }, [people]);
  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    return people.filter((p) => p.tag === view && (!q || `${p.name} ${p.handle} ${p.company} ${p.position}`.toLowerCase().includes(q)));
  }, [people, view, search]);

  const exportCsv = () => {
    const esc = (s: string) => `"${String(s).replace(/"/g, '""')}"`;
    const lines = [["Name", "Company", "Position", "Link", "Tag", "Note"].map(esc).join(",")];
    for (const p of people.filter((x) => x.tag === view)) lines.push([p.name || p.handle, p.company, p.position, p.url, p.tag, p.note].map(esc).join(","));
    downloadText(`trp-${platform}-${view}.csv`, lines.join("\n"), "text/csv");
  };

  const relation = (p: Person) => platform === "linkedin" ? "connection" : p.follower && p.following ? "follow each other" : p.follower ? "follows TRP" : "TRP follows";
  const fileInput = (label: string, kind: "followers" | "following", main: boolean) => (
    <label className={`btn${main ? "" : " ghost"}`} style={{ cursor: busy ? "default" : "pointer" }}>
      {busy ? "Importing..." : label}
      <input type="file" accept=".json,.csv,.txt,.html" disabled={busy} style={{ display: "none" }}
        onChange={(e) => { const f = e.target.files?.[0]; if (f) importFile(f, kind); e.target.value = ""; }} />
    </label>
  );

  return (
    <div>
      <h2 style={{ fontSize: "clamp(30px,5vw,48px)", margin: "0 0 6px" }}>TRP Pipeline</h2>
      <p className="muted" style={{ margin: "0 0 14px", fontWeight: 600 }}>Everyone following or connected to TRP, sorted into employers, candidates and the rest, so the right people get the right conversation.</p>

      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", margin: "0 0 14px" }}>
        {PLATFORMS.map((p) => (
          <button key={p.id} className={`pill ${platform === p.id ? "on" : ""}`} onClick={() => { setPlatform(p.id); setView("untagged"); }}>
            {p.label}{totals[p.id] ? ` (${totals[p.id].untagged} to tag of ${totals[p.id].total})` : ""}
          </button>
        ))}
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <p style={{ margin: "0 0 12px", fontWeight: 600 }}>{HOW[platform]}</p>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {fileInput(platform === "linkedin" ? "Import connections file" : "Import followers file", "followers", true)}
          {platform !== "linkedin" && fileInput("Import following file", "following", false)}
        </div>
        {msg && <p style={{ margin: "12px 0 0", fontWeight: 700 }}>{msg}</p>}
      </div>

      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", margin: "0 0 14px", alignItems: "center" }}>
        {TAGS.map((t) => (
          <button key={t.key} className={`pill ${view === t.key ? "on" : ""}`} onClick={() => { setView(t.key); setLimit(50); }}>{t.label} ({counts[t.key] || 0})</button>
        ))}
      </div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", margin: "0 0 14px" }}>
        <input type="text" placeholder="Search name, company or job title" value={search} onChange={(e) => setSearch(e.target.value)} style={{ maxWidth: 360 }} />
        {shown.length > 0 && <button className="btn ghost" onClick={exportCsv}>Download this tab as CSV</button>}
      </div>

      {people.length === 0 && <p className="muted" style={{ fontWeight: 600 }}>Nothing imported for {PLATFORMS.find((p) => p.id === platform)?.label} yet.</p>}
      {people.length > 0 && shown.length === 0 && <p className="muted" style={{ fontWeight: 600 }}>Nobody here.</p>}

      {shown.slice(0, limit).map((p) => (
        <div key={p.id} className="out" style={{ display: "grid", gap: 8 }}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap", alignItems: "baseline" }}>
            <div>
              {p.url ? <a href={p.url} target="_blank" rel="noopener noreferrer" style={{ color: "#000", fontWeight: 700, fontSize: 17 }}>{p.name || p.handle}</a> : <b style={{ fontSize: 17 }}>{p.name || p.handle}</b>}
              {(p.position || p.company) && <span className="muted" style={{ marginLeft: 10, fontWeight: 600 }}>{[p.position, p.company].filter(Boolean).join(" at ")}</span>}
            </div>
            <span className="muted" style={{ fontSize: 13, fontWeight: 600 }}>{relation(p)}</span>
          </div>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {TAGS.filter((t) => t.key !== "untagged").map((t) => (
              <button key={t.key} className={`pill ${p.tag === t.key ? "on" : ""}`} style={{ padding: "4px 10px", fontSize: 12 }} onClick={() => setTag(p, p.tag === t.key ? "untagged" : t.key)}>{t.label}</button>
            ))}
          </div>
          <input type="text" defaultValue={p.note} placeholder="Note (for example: chatted at the Leeds breakfast, hiring in March)" onBlur={(e) => saveNote(p, e.target.value)} />
        </div>
      ))}
      {shown.length > limit && <button className="btn ghost" onClick={() => setLimit(limit + 100)}>Show 100 more ({shown.length - limit} left)</button>}
    </div>
  );
}
