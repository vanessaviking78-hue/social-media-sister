import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Link } from "wouter";
import { ArrowDown, ArrowUp, ChevronDown, ChevronRight, FilePlus2, Plus, Search, Star, Table2, Trash2, X } from "lucide-react";

// cybersuite.com/notes and the first tab of the hub: Vanessa's own Notion style workspace. Private, admin only.
// Pages hold blocks (type "/" for the menu). Databases show their rows as a table, a board or a calendar, and every row is a page.

const PINK = "#ff1f8e";
const BASE = (import.meta.env.BASE_URL || "/").replace(/\/$/, "");
const HEAD = "'League Spartan', sans-serif";

type ColType = "text" | "select" | "date" | "checkbox" | "number";
type Col = { id: string; name: string; type: ColType; options?: string[] };
type Block = { id: string; type: string; text: string; checked?: boolean };
type PageLite = {
  id: number; parentId: number | null; title: string; icon: string; kind: "page" | "database";
  schema: Col[]; props: Record<string, any>; view: string; favourite: boolean; sort: number; updatedAt: string;
};

const authHeaders = (): Record<string, string> => {
  const pw = localStorage.getItem("cybersuite-pw") || "";
  return { "x-app-password": pw, Authorization: "Bearer " + pw, "Content-Type": "application/json" };
};
async function api<T = any>(path: string, method = "GET", body?: unknown): Promise<T> {
  const r = await fetch(`${BASE}/api/notes${path}`, { method, headers: authHeaders(), body: body === undefined ? undefined : JSON.stringify(body) });
  if (!r.ok) throw new Error(String(r.status));
  return r.json();
}

const uid = () => Math.random().toString(36).slice(2, 10);
const EMOJI = ["📄", "💡", "✨", "✅", "📅", "📥", "☀️", "💷", "📋", "📝", "👩‍⚕️", "📚", "🎯", "🔥", "💌", "📸", "🎬", "🛠️", "🏗️", "⚖️", "🦷", "💅", "🌸", "⭐", "🚀", "🧠", "🎁", "📞", "🏡", "❤️"];

const SLASH: { key: string; label: string; hint: string }[] = [
  { key: "text", label: "Text", hint: "Plain writing" },
  { key: "h1", label: "Heading 1", hint: "Big heading" },
  { key: "h2", label: "Heading 2", hint: "Medium heading" },
  { key: "h3", label: "Heading 3", hint: "Small heading" },
  { key: "todo", label: "To-do", hint: "Tickable line" },
  { key: "bullet", label: "Bullet list", hint: "Simple list" },
  { key: "numbered", label: "Numbered list", hint: "1, 2, 3" },
  { key: "quote", label: "Quote", hint: "Pull out a line" },
  { key: "callout", label: "Callout", hint: "Pink highlight box" },
  { key: "divider", label: "Divider", hint: "A line across the page" },
];

// ---------- small pieces ----------

function AutoTA({ value, onChange, onKeyDown, taRef, style, placeholder }: {
  value: string; onChange: (v: string) => void; onKeyDown?: (e: React.KeyboardEvent<HTMLTextAreaElement>) => void;
  taRef?: (el: HTMLTextAreaElement | null) => void; style?: React.CSSProperties; placeholder?: string;
}) {
  const el = useRef<HTMLTextAreaElement | null>(null);
  useLayoutEffect(() => { if (el.current) { el.current.style.height = "0px"; el.current.style.height = el.current.scrollHeight + "px"; } }, [value]);
  return (
    <textarea
      ref={(n) => { el.current = n; taRef?.(n); }}
      value={value} rows={1} placeholder={placeholder}
      onChange={(e) => onChange(e.target.value.replace(/\n/g, " "))}
      onKeyDown={onKeyDown}
      style={{ width: "100%", resize: "none", overflow: "hidden", border: "none", outline: "none", background: "transparent", fontFamily: "inherit", color: "#000", padding: "3px 0", ...style }}
    />
  );
}

function TextCell({ value, onCommit, type = "text", style }: { value: string; onCommit: (v: string) => void; type?: string; style?: React.CSSProperties }) {
  const [v, setV] = useState(value);
  useEffect(() => setV(value), [value]);
  return <input type={type} value={v} onChange={(e) => setV(e.target.value)} onBlur={() => v !== value && onCommit(v)} onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
    style={{ width: "100%", border: "none", outline: "none", background: "transparent", fontFamily: "inherit", fontSize: "0.95rem", padding: "6px 4px", ...style }} />;
}

function Cell({ col, value, onChange }: { col: Col; value: any; onChange: (v: any) => void }) {
  if (col.type === "checkbox") return <input type="checkbox" checked={!!value} onChange={(e) => onChange(e.target.checked)} style={{ width: 18, height: 18, accentColor: PINK, margin: 6 }} />;
  if (col.type === "date") return <TextCell type="date" value={value || ""} onCommit={onChange} />;
  if (col.type === "number") return <TextCell type="number" value={value ?? ""} onCommit={(v) => onChange(v === "" ? "" : Number(v))} />;
  if (col.type === "select") {
    return (
      <select value={value || ""} onChange={(e) => {
        if (e.target.value === "__add") {
          const name = window.prompt(`New option for ${col.name}`)?.trim();
          if (name) onChange({ __newOption: name });
        } else onChange(e.target.value);
      }} style={{ width: "100%", border: "none", background: value ? "#ffe0f0" : "transparent", borderRadius: 4, fontFamily: "inherit", fontSize: "0.9rem", padding: "5px 4px", fontWeight: 700 }}>
        <option value="">None</option>
        {(col.options || []).map((o) => <option key={o} value={o}>{o}</option>)}
        <option value="__add">+ Add option</option>
      </select>
    );
  }
  return <TextCell value={value || ""} onCommit={onChange} />;
}

// ---------- block editor ----------

function Editor({ blocks, onChange }: { blocks: Block[]; onChange: (b: Block[]) => void }) {
  const refs = useRef<Record<string, HTMLTextAreaElement | null>>({});
  const [focusId, setFocusId] = useState<string | null>(null);
  const [slash, setSlash] = useState<{ id: string; q: string; idx: number } | null>(null);

  useEffect(() => {
    if (!focusId) return;
    const el = refs.current[focusId];
    if (el) { el.focus(); const l = el.value.length; el.setSelectionRange(l, l); setFocusId(null); }
  }, [focusId, blocks]);

  const items = slash ? SLASH.filter((s) => s.label.toLowerCase().includes(slash.q.toLowerCase()) || s.key.includes(slash.q.toLowerCase())) : [];
  const patch = (id: string, p: Partial<Block>) => onChange(blocks.map((b) => (b.id === id ? { ...b, ...p } : b)));

  const pick = (id: string, key: string) => {
    setSlash(null);
    if (key === "divider") {
      const i = blocks.findIndex((b) => b.id === id);
      const nb: Block = { id: uid(), type: "text", text: "" };
      const next = [...blocks]; next[i] = { ...blocks[i], type: "divider", text: "" }; next.splice(i + 1, 0, nb);
      onChange(next); setFocusId(nb.id);
    } else { patch(id, { type: key, text: "" }); setFocusId(id); }
  };

  const onText = (b: Block, v: string) => {
    patch(b.id, { text: v });
    if (b.type === "text" && /^\/\S*$/.test(v)) setSlash({ id: b.id, q: v.slice(1), idx: 0 });
    else if (slash?.id === b.id) setSlash(null);
  };

  const onKey = (b: Block, i: number, e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (slash?.id === b.id && items.length) {
      if (e.key === "ArrowDown") { e.preventDefault(); setSlash({ ...slash, idx: (slash.idx + 1) % items.length }); return; }
      if (e.key === "ArrowUp") { e.preventDefault(); setSlash({ ...slash, idx: (slash.idx + items.length - 1) % items.length }); return; }
      if (e.key === "Enter") { e.preventDefault(); pick(b.id, items[slash.idx].key); return; }
      if (e.key === "Escape") { setSlash(null); return; }
    }
    const el = e.currentTarget;
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      const listy = ["todo", "bullet", "numbered"].includes(b.type);
      if (listy && !b.text) { patch(b.id, { type: "text" }); return; }
      const before = b.text.slice(0, el.selectionStart);
      const after = b.text.slice(el.selectionStart);
      const nb: Block = { id: uid(), type: listy ? b.type : "text", text: after };
      const next = [...blocks]; next[i] = { ...b, text: before }; next.splice(i + 1, 0, nb);
      onChange(next); setFocusId(nb.id);
    } else if (e.key === "Backspace" && !b.text) {
      e.preventDefault();
      if (b.type !== "text") patch(b.id, { type: "text" });
      else if (blocks.length > 1) { onChange(blocks.filter((x) => x.id !== b.id)); const prev = blocks[i - 1] ?? blocks[i + 1]; if (prev) setFocusId(prev.id); }
    } else if (e.key === "ArrowUp" && el.selectionStart === 0 && i > 0) { e.preventDefault(); setFocusId(blocks[i - 1].id); }
    else if (e.key === "ArrowDown" && el.selectionStart === b.text.length && i < blocks.length - 1) { e.preventDefault(); setFocusId(blocks[i + 1].id); }
  };

  const move = (i: number, d: number) => {
    const j = i + d; if (j < 0 || j >= blocks.length) return;
    const next = [...blocks]; [next[i], next[j]] = [next[j], next[i]]; onChange(next);
  };

  let n = 0;
  return (
    <div>
      {blocks.map((b, i) => {
        n = b.type === "numbered" ? n + 1 : 0;
        const common = { value: b.text, onChange: (v: string) => onText(b, v), onKeyDown: (e: React.KeyboardEvent<HTMLTextAreaElement>) => onKey(b, i, e), taRef: (el: HTMLTextAreaElement | null) => { refs.current[b.id] = el; } };
        let body: React.ReactNode;
        if (b.type === "divider") body = <hr style={{ border: "none", borderTop: "3px solid #000", margin: "14px 0" }} />;
        else if (b.type === "h1") body = <AutoTA {...common} placeholder="Heading 1" style={{ fontFamily: HEAD, fontWeight: 900, fontSize: "2rem", lineHeight: 1.05, textTransform: "uppercase" }} />;
        else if (b.type === "h2") body = <AutoTA {...common} placeholder="Heading 2" style={{ fontFamily: HEAD, fontWeight: 900, fontSize: "1.5rem", lineHeight: 1.1, textTransform: "uppercase", marginTop: 10 }} />;
        else if (b.type === "h3") body = <AutoTA {...common} placeholder="Heading 3" style={{ fontFamily: HEAD, fontWeight: 800, fontSize: "1.15rem", marginTop: 6 }} />;
        else if (b.type === "todo") body = (
          <div className="flex items-start gap-2">
            <input type="checkbox" checked={!!b.checked} onChange={(e) => patch(b.id, { checked: e.target.checked })} style={{ width: 18, height: 18, marginTop: 6, accentColor: PINK, flexShrink: 0 }} />
            <AutoTA {...common} placeholder="To-do" style={{ fontSize: "1rem", textDecoration: b.checked ? "line-through" : "none", opacity: b.checked ? 0.5 : 1 }} />
          </div>);
        else if (b.type === "bullet") body = <div className="flex gap-2"><span style={{ color: PINK, fontWeight: 900, lineHeight: "1.7rem" }}>●</span><AutoTA {...common} placeholder="List" /></div>;
        else if (b.type === "numbered") body = <div className="flex gap-2"><span style={{ color: PINK, fontWeight: 900, lineHeight: "1.7rem", minWidth: 18 }}>{n}.</span><AutoTA {...common} placeholder="List" /></div>;
        else if (b.type === "quote") body = <div style={{ borderLeft: `5px solid ${PINK}`, paddingLeft: 12 }}><AutoTA {...common} placeholder="Quote" style={{ fontStyle: "italic", fontSize: "1.1rem" }} /></div>;
        else if (b.type === "callout") body = <div style={{ background: "#ffe0f0", border: "3px solid #000", borderRadius: 4, padding: "8px 12px" }}><AutoTA {...common} placeholder="Callout" style={{ fontWeight: 700 }} /></div>;
        else body = <AutoTA {...common} placeholder={blocks.length === 1 && !b.text ? "Type / for blocks" : ""} style={{ fontSize: "1rem", lineHeight: 1.6 }} />;
        return (
          <div key={b.id} className="group relative" style={{ paddingRight: 70 }}>
            {body}
            <div className="absolute top-0 right-0 flex opacity-0 group-hover:opacity-100 transition-opacity" style={{ gap: 2 }}>
              <button type="button" title="Move up" onClick={() => move(i, -1)} className="p-1"><ArrowUp className="w-4 h-4" /></button>
              <button type="button" title="Move down" onClick={() => move(i, 1)} className="p-1"><ArrowDown className="w-4 h-4" /></button>
              <button type="button" title="Delete" onClick={() => onChange(blocks.length > 1 ? blocks.filter((x) => x.id !== b.id) : [{ id: uid(), type: "text", text: "" }])} className="p-1"><X className="w-4 h-4" /></button>
            </div>
            {slash?.id === b.id && items.length > 0 && (
              <div className="absolute z-20" style={{ left: 0, top: "100%", background: "#fff", border: "3px solid #000", borderRadius: 4, boxShadow: `5px 5px 0 ${PINK}`, minWidth: 240 }}>
                {items.map((s, k) => (
                  <button key={s.key} type="button" onMouseDown={(e) => { e.preventDefault(); pick(b.id, s.key); }} className="block w-full text-left px-3 py-2"
                    style={{ background: k === slash.idx ? PINK : "#fff", fontFamily: HEAD, fontWeight: 800 }}>
                    {s.label} <span style={{ fontWeight: 500, fontSize: "0.8rem", opacity: 0.7 }}>{s.hint}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        );
      })}
      <button type="button" onClick={() => { const nb: Block = { id: uid(), type: "text", text: "" }; onChange([...blocks, nb]); setFocusId(nb.id); }}
        className="mt-3 text-sm" style={{ fontFamily: HEAD, fontWeight: 800, color: PINK }}>+ Add a block</button>
    </div>
  );
}

// ---------- database views ----------

const pickCol = (schema: Col[], type: ColType, prefer: string[]) => schema.find((c) => c.type === type && prefer.includes(c.id)) ?? schema.find((c) => c.type === type);

function DatabaseView({ db, rows, onOpen, updateRow, addRow, setPages, onSchema }: {
  db: PageLite; rows: PageLite[]; onOpen: (id: number) => void;
  updateRow: (id: number, p: { title?: string; props?: Record<string, any> }) => void;
  addRow: (props?: Record<string, any>, title?: string) => void;
  setPages: React.Dispatch<React.SetStateAction<PageLite[]>>;
  onSchema: (schema: Col[]) => void;
}) {
  const [adding, setAdding] = useState(false);
  const [colName, setColName] = useState("");
  const [colType, setColType] = useState<ColType>("text");
  const [colOpts, setColOpts] = useState("");
  const [month, setMonth] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); });
  const selectCol = pickCol(db.schema, "select", ["status"]);
  const dateCol = pickCol(db.schema, "date", ["date", "due"]);

  const setView = (view: string) => {
    setPages((ps) => ps.map((p) => (p.id === db.id ? { ...p, view } : p)));
    api(`/pages/${db.id}`, "PATCH", { view }).catch(() => {});
  };
  const setCell = (row: PageLite, col: Col, v: any) => {
    if (v && typeof v === "object" && v.__newOption) {
      onSchema(db.schema.map((c) => (c.id === col.id ? { ...c, options: [...(c.options || []), v.__newOption] } : c)));
      updateRow(row.id, { props: { ...row.props, [col.id]: v.__newOption } });
    } else updateRow(row.id, { props: { ...row.props, [col.id]: v } });
  };
  const saveCol = () => {
    const name = colName.trim(); if (!name) return;
    const col: Col = { id: name.toLowerCase().replace(/[^a-z0-9]+/g, "") + uid().slice(0, 3), name, type: colType, ...(colType === "select" ? { options: colOpts.split(",").map((s) => s.trim()).filter(Boolean) } : {}) };
    onSchema([...db.schema, col]); setAdding(false); setColName(""); setColOpts(""); setColType("text");
  };
  const view = db.view === "board" && selectCol ? "board" : db.view === "calendar" && dateCol ? "calendar" : "table";

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2 mb-4">
        {[["table", "Table"], ["board", "Board"], ["calendar", "Calendar"]].map(([k, l]) => (
          <button key={k} type="button" onClick={() => setView(k)} className="px-3 py-1.5"
            style={{ background: view === k ? PINK : "#fff", border: "3px solid #000", borderRadius: 4, fontFamily: HEAD, fontWeight: 900, textTransform: "uppercase", fontSize: "0.85rem" }}>{l}</button>
        ))}
        <button type="button" onClick={() => addRow()} className="px-3 py-1.5 ml-auto" style={{ background: "#000", color: PINK, border: "3px solid #000", borderRadius: 4, fontFamily: HEAD, fontWeight: 900, textTransform: "uppercase", fontSize: "0.85rem" }}>+ New</button>
      </div>

      {view === "table" && (
        <div style={{ overflowX: "auto", border: "3px solid #000", borderRadius: 4 }}>
          <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 560 }}>
            <thead>
              <tr style={{ background: "#000", color: PINK }}>
                <th style={{ textAlign: "left", padding: "8px 10px", fontFamily: HEAD, textTransform: "uppercase", minWidth: 200 }}>Name</th>
                {db.schema.map((c) => (
                  <th key={c.id} style={{ textAlign: "left", padding: "8px 10px", fontFamily: HEAD, textTransform: "uppercase", minWidth: 130 }}>
                    {c.name}
                    <button type="button" title="Remove column" onClick={() => window.confirm(`Remove the ${c.name} column?`) && onSchema(db.schema.filter((x) => x.id !== c.id))} className="ml-2 opacity-60"><X className="w-3 h-3 inline" /></button>
                  </th>
                ))}
                <th style={{ width: 40 }} />
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} style={{ borderTop: "2px solid #eee" }}>
                  <td style={{ padding: "2px 6px" }}>
                    <div className="flex items-center gap-1">
                      <TextCell value={r.title} onCommit={(v) => updateRow(r.id, { title: v })} style={{ fontWeight: 800 }} />
                      <button type="button" onClick={() => onOpen(r.id)} className="text-xs px-2 py-1 shrink-0" style={{ border: "2px solid #000", borderRadius: 4, fontFamily: HEAD, fontWeight: 900 }}>OPEN</button>
                    </div>
                  </td>
                  {db.schema.map((c) => <td key={c.id} style={{ padding: "2px 6px" }}><Cell col={c} value={r.props[c.id]} onChange={(v) => setCell(r, c, v)} /></td>)}
                  <td />
                </tr>
              ))}
              {!rows.length && <tr><td colSpan={db.schema.length + 2} style={{ padding: 16, fontWeight: 700 }}>Nothing here yet. Press + New.</td></tr>}
            </tbody>
          </table>
        </div>
      )}

      {view === "board" && selectCol && (
        <div className="flex gap-4 pb-3" style={{ overflowX: "auto" }}>
          {[...(selectCol.options || []), ""].map((opt) => {
            const list = rows.filter((r) => (r.props[selectCol.id] || "") === opt);
            if (opt === "" && !list.length) return null;
            return (
              <div key={opt || "none"} onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => { const id = Number(e.dataTransfer.getData("text/plain")); const r = rows.find((x) => x.id === id); if (r) updateRow(r.id, { props: { ...r.props, [selectCol.id]: opt } }); }}
                style={{ minWidth: 240, width: 240, background: "#f6f6f6", border: "3px solid #000", borderRadius: 4, padding: 10 }}>
                <div className="flex items-center justify-between mb-2" style={{ fontFamily: HEAD, fontWeight: 900, textTransform: "uppercase" }}>
                  <span>{opt || "No status"} <span style={{ color: PINK }}>{list.length}</span></span>
                  {opt && <button type="button" title="Add here" onClick={() => addRow({ [selectCol.id]: opt })}><Plus className="w-4 h-4" /></button>}
                </div>
                {list.map((r) => (
                  <div key={r.id} draggable onDragStart={(e) => e.dataTransfer.setData("text/plain", String(r.id))} onClick={() => onOpen(r.id)}
                    className="mb-2 p-2 cursor-pointer" style={{ background: "#fff", border: "2px solid #000", borderRadius: 4, fontWeight: 800 }}>
                    {r.icon} {r.title || "Untitled"}
                    {dateCol && r.props[dateCol.id] && <div style={{ fontSize: "0.75rem", fontWeight: 600, color: PINK }}>{r.props[dateCol.id]}</div>}
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      )}

      {view === "calendar" && dateCol && (() => {
        const y = month.getFullYear(), m = month.getMonth();
        const first = new Date(y, m, 1); const offset = (first.getDay() + 6) % 7; const days = new Date(y, m + 1, 0).getDate();
        const cells: (string | null)[] = [...Array(offset).fill(null), ...Array.from({ length: days }, (_, i) => `${y}-${String(m + 1).padStart(2, "0")}-${String(i + 1).padStart(2, "0")}`)];
        while (cells.length % 7) cells.push(null);
        const undated = rows.filter((r) => !r.props[dateCol.id]);
        return (
          <div>
            <div className="flex items-center gap-3 mb-3" style={{ fontFamily: HEAD, fontWeight: 900, textTransform: "uppercase" }}>
              <button type="button" onClick={() => setMonth(new Date(y, m - 1, 1))} className="px-3 py-1" style={{ border: "3px solid #000", borderRadius: 4 }}>‹</button>
              <span style={{ fontSize: "1.2rem", minWidth: 170, textAlign: "center" }}>{month.toLocaleDateString("en-GB", { month: "long", year: "numeric" })}</span>
              <button type="button" onClick={() => setMonth(new Date(y, m + 1, 1))} className="px-3 py-1" style={{ border: "3px solid #000", borderRadius: 4 }}>›</button>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(7, minmax(0,1fr))", border: "3px solid #000", borderRadius: 4, overflow: "hidden" }}>
              {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => <div key={d} style={{ background: "#000", color: PINK, padding: 6, fontFamily: HEAD, fontWeight: 900, textAlign: "center", fontSize: "0.8rem" }}>{d}</div>)}
              {cells.map((iso, k) => {
                const list = iso ? rows.filter((r) => r.props[dateCol.id] === iso) : [];
                return (
                  <div key={k} style={{ minHeight: 92, borderTop: "2px solid #ddd", borderLeft: k % 7 ? "2px solid #ddd" : "none", padding: 4, background: iso ? "#fff" : "#fafafa" }}>
                    {iso && <div className="flex justify-between" style={{ fontSize: "0.75rem", fontWeight: 800 }}>
                      <span>{Number(iso.slice(8))}</span>
                      <button type="button" title="Add on this day" onClick={() => addRow({ [dateCol.id]: iso })} style={{ color: PINK }}><Plus className="w-3.5 h-3.5" /></button>
                    </div>}
                    {list.map((r) => <button key={r.id} type="button" onClick={() => onOpen(r.id)} className="block w-full text-left truncate mt-1 px-1" style={{ background: "#ffe0f0", border: "2px solid #000", borderRadius: 3, fontSize: "0.72rem", fontWeight: 800 }}>{r.title || "Untitled"}</button>)}
                  </div>
                );
              })}
            </div>
            {undated.length > 0 && <div className="mt-4"><div style={{ fontFamily: HEAD, fontWeight: 900, textTransform: "uppercase" }}>No date yet</div>
              <div className="flex flex-wrap gap-2 mt-2">{undated.map((r) => <button key={r.id} type="button" onClick={() => onOpen(r.id)} className="px-2 py-1" style={{ border: "2px solid #000", borderRadius: 4, fontWeight: 800, fontSize: "0.85rem" }}>{r.title || "Untitled"}</button>)}</div></div>}
          </div>
        );
      })()}

      <div className="mt-4">
        {adding ? (
          <div className="flex flex-wrap items-center gap-2 p-3" style={{ border: "3px solid #000", borderRadius: 4 }}>
            <input value={colName} onChange={(e) => setColName(e.target.value)} placeholder="Column name" className="px-2 py-1" style={{ border: "2px solid #000", borderRadius: 4 }} />
            <select value={colType} onChange={(e) => setColType(e.target.value as ColType)} className="px-2 py-1" style={{ border: "2px solid #000", borderRadius: 4 }}>
              <option value="text">Text</option><option value="select">Select</option><option value="date">Date</option><option value="checkbox">Tick box</option><option value="number">Number</option>
            </select>
            {colType === "select" && <input value={colOpts} onChange={(e) => setColOpts(e.target.value)} placeholder="Options, comma separated" className="px-2 py-1" style={{ border: "2px solid #000", borderRadius: 4 }} />}
            <button type="button" onClick={saveCol} className="px-3 py-1" style={{ background: PINK, border: "3px solid #000", borderRadius: 4, fontFamily: HEAD, fontWeight: 900 }}>ADD</button>
            <button type="button" onClick={() => setAdding(false)} className="px-2 py-1">Cancel</button>
          </div>
        ) : <button type="button" onClick={() => setAdding(true)} style={{ fontFamily: HEAD, fontWeight: 800, color: PINK }}>+ Add a column</button>}
      </div>
    </div>
  );
}

// ---------- one open page ----------

function PageView({ id, pages, setPages, onOpen, onDelete }: {
  id: number; pages: PageLite[]; setPages: React.Dispatch<React.SetStateAction<PageLite[]>>; onOpen: (id: number) => void; onDelete: (id: number) => void;
}) {
  const meta = pages.find((p) => p.id === id);
  const parent = meta?.parentId != null ? pages.find((p) => p.id === meta.parentId) : undefined;
  const [blocks, setBlocks] = useState<Block[] | null>(null);
  const [emojiOpen, setEmojiOpen] = useState(false);
  const pending = useRef<Record<string, unknown>>({});
  const timer = useRef<number | undefined>(undefined);

  const flush = useCallback(() => {
    window.clearTimeout(timer.current);
    const p = pending.current; pending.current = {};
    if (Object.keys(p).length) fetch(`${BASE}/api/notes/pages/${id}`, { method: "PATCH", headers: authHeaders(), body: JSON.stringify(p), keepalive: true }).catch(() => {});
  }, [id]);
  const queue = useCallback((p: Record<string, unknown>) => { pending.current = { ...pending.current, ...p }; window.clearTimeout(timer.current); timer.current = window.setTimeout(flush, 600); }, [flush]);
  useEffect(() => () => flush(), [flush]);

  useEffect(() => {
    let live = true; setBlocks(null);
    api(`/pages/${id}`).then((d) => { if (live) setBlocks((d.page.blocks as Block[]).length ? d.page.blocks : [{ id: uid(), type: "text", text: "" }]); }).catch(() => live && setBlocks([]));
    return () => { live = false; };
  }, [id]);

  if (!meta) return <p style={{ fontWeight: 800 }}>That page is gone.</p>;

  const edit = (p: Partial<PageLite>) => setPages((ps) => ps.map((x) => (x.id === id ? { ...x, ...p } : x)));
  const updateRow = (rowId: number, p: { title?: string; props?: Record<string, any> }) => {
    setPages((ps) => ps.map((x) => (x.id === rowId ? { ...x, ...p } : x)));
    api(`/pages/${rowId}`, "PATCH", p).catch(() => {});
  };
  const addRow = (props: Record<string, any> = {}, title = "") => {
    api(`/pages`, "POST", { parentId: id, title, props, blocks: [{ id: uid(), type: "text", text: "" }] })
      .then((d) => setPages((ps) => [...ps, { ...d.page, blocks: undefined }])).catch(() => {});
  };
  const setSchema = (schema: Col[]) => { edit({ schema }); queue({ schema }); };
  const rows = pages.filter((p) => p.parentId === id).sort((a, b) => a.sort - b.sort || a.id - b.id);

  return (
    <div>
      <div className="flex items-center gap-2 mb-3 text-sm" style={{ fontWeight: 700 }}>
        {parent && <><button type="button" onClick={() => onOpen(parent.id)} style={{ color: PINK }}>{parent.icon} {parent.title || "Untitled"}</button><span>/</span></>}
        <span className="ml-auto flex gap-3">
          <button type="button" title="Favourite" onClick={() => { edit({ favourite: !meta.favourite }); api(`/pages/${id}`, "PATCH", { favourite: !meta.favourite }).catch(() => {}); }}><Star className="w-5 h-5" fill={meta.favourite ? PINK : "none"} color={meta.favourite ? PINK : "#000"} /></button>
          <button type="button" title="Delete" onClick={() => onDelete(id)}><Trash2 className="w-5 h-5" /></button>
        </span>
      </div>

      <div className="relative">
        <button type="button" onClick={() => setEmojiOpen((v) => !v)} style={{ fontSize: "2.6rem", lineHeight: 1 }}>{meta.icon || (meta.kind === "database" ? "🗂️" : "📄")}</button>
        {emojiOpen && (
          <div className="absolute z-20 grid grid-cols-6 gap-1 p-2" style={{ background: "#fff", border: "3px solid #000", borderRadius: 4, boxShadow: `5px 5px 0 ${PINK}`, top: "100%" }}>
            {EMOJI.map((e) => <button key={e} type="button" className="text-2xl p-1" onClick={() => { edit({ icon: e }); queue({ icon: e }); setEmojiOpen(false); }}>{e}</button>)}
          </div>
        )}
      </div>
      <AutoTA value={meta.title} placeholder="Untitled" onChange={(v) => { edit({ title: v }); queue({ title: v }); }}
        style={{ fontFamily: HEAD, fontWeight: 900, fontSize: "clamp(2rem,5vw,3rem)", lineHeight: 1, textTransform: "uppercase", letterSpacing: "-0.02em", marginBottom: 14 }} />

      {meta.kind === "database" ? (
        <DatabaseView db={meta} rows={rows} onOpen={onOpen} updateRow={updateRow} addRow={addRow} setPages={setPages} onSchema={setSchema} />
      ) : (
        <>
          {parent?.kind === "database" && (
            <div className="mb-5 p-3" style={{ border: "3px solid #000", borderRadius: 4, background: "#fafafa" }}>
              {parent.schema.map((c) => (
                <div key={c.id} className="flex items-center gap-3" style={{ borderBottom: "1px solid #eee" }}>
                  <span style={{ width: 110, fontFamily: HEAD, fontWeight: 800, textTransform: "uppercase", fontSize: "0.8rem" }}>{c.name}</span>
                  <div style={{ flex: 1 }}><Cell col={c} value={meta.props[c.id]} onChange={(v) => {
                    if (v && typeof v === "object" && v.__newOption) {
                      const schema = parent.schema.map((x) => (x.id === c.id ? { ...x, options: [...(x.options || []), v.__newOption] } : x));
                      setPages((ps) => ps.map((x) => (x.id === parent.id ? { ...x, schema } : x)));
                      api(`/pages/${parent.id}`, "PATCH", { schema }).catch(() => {});
                      updateRow(id, { props: { ...meta.props, [c.id]: v.__newOption } });
                    } else updateRow(id, { props: { ...meta.props, [c.id]: v } });
                  }} /></div>
                </div>
              ))}
            </div>
          )}
          {blocks === null ? <p style={{ fontWeight: 700 }}>Loading...</p> : <Editor blocks={blocks} onChange={(b) => { setBlocks(b); queue({ blocks: b }); }} />}
        </>
      )}
    </div>
  );
}

// ---------- the whole workspace ----------

export function NotesWorkspace() {
  const [pages, setPages] = useState<PageLite[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<number | null>(null);
  const [open, setOpen] = useState<Set<number>>(new Set());
  const [mobileNav, setMobileNav] = useState(false);
  const [q, setQ] = useState("");
  const [results, setResults] = useState<{ id: number; title: string; icon: string; snippet: string }[]>([]);
  const [capture, setCapture] = useState("");
  const [toast, setToast] = useState("");
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    api("/pages").then((d) => {
      const list: PageLite[] = d.pages; setPages(list);
      const hash = Number(window.location.hash.replace("#note-", ""));
      const start = list.find((p) => p.id === hash) ?? list.find((p) => p.title === "Today" && p.parentId == null) ?? list.find((p) => p.parentId == null);
      if (start) setSelected(start.id);
    }).catch(() => setToast("Could not load your notes")).finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const t = window.setTimeout(() => {
      if (!q.trim()) { setResults([]); return; }
      api(`/search?q=${encodeURIComponent(q.trim())}`).then((d) => setResults(d.results)).catch(() => {});
    }, 250);
    return () => window.clearTimeout(t);
  }, [q]);

  const isRow = useCallback((p: PageLite) => p.parentId != null && pages.find((x) => x.id === p.parentId)?.kind === "database", [pages]);
  const tree = useMemo(() => {
    const m = new Map<number | null, PageLite[]>();
    for (const p of pages) { if (isRow(p)) continue; const k = p.parentId; m.set(k, [...(m.get(k) || []), p]); }
    for (const v of m.values()) v.sort((a, b) => a.sort - b.sort || a.id - b.id);
    return m;
  }, [pages, isRow]);

  const go = (id: number) => {
    setSelected(id); setMobileNav(false); setQ(""); setResults([]);
    window.history.replaceState(null, "", `#note-${id}`);
    // make sure every ancestor is expanded in the sidebar
    setOpen((s) => { const n = new Set(s); let p = pages.find((x) => x.id === id)?.parentId; while (p != null) { n.add(p); p = pages.find((x) => x.id === p)?.parentId ?? null; } return n; });
  };

  const create = async (kind: "page" | "database", parentId: number | null) => {
    try {
      const d = await api("/pages", "POST", { kind, parentId, title: "", icon: kind === "database" ? "🗂️" : "📄", ...(kind === "database" ? { view: "table" } : {}) });
      setPages((ps) => [...ps, { ...d.page, blocks: undefined }]);
      if (parentId != null) setOpen((s) => new Set(s).add(parentId));
      go(d.page.id);
    } catch { setToast("Could not create that"); }
  };

  const remove = async (id: number) => {
    const p = pages.find((x) => x.id === id);
    if (!window.confirm(`Delete "${p?.title || "Untitled"}" and everything inside it?`)) return;
    try {
      await api(`/pages/${id}`, "DELETE");
      const gone = new Set<number>([id]); let grew = true;
      while (grew) { grew = false; for (const x of pages) if (x.parentId != null && gone.has(x.parentId) && !gone.has(x.id)) { gone.add(x.id); grew = true; } }
      const rest = pages.filter((x) => !gone.has(x.id)); setPages(rest);
      if (selected != null && gone.has(selected)) { const nx = rest.find((x) => x.parentId == null); setSelected(nx?.id ?? null); }
    } catch { setToast("Could not delete"); }
  };

  const doCapture = async () => {
    const text = capture.trim(); if (!text) return;
    try {
      const d = await api("/capture", "POST", { text });
      setCapture(""); setToast("Added to your Inbox"); setNonce((n) => n + 1);
      if (!pages.some((p) => p.id === d.inboxId)) { const l = await api("/pages"); setPages(l.pages); }
    } catch { setToast("Could not capture that"); }
  };
  useEffect(() => { if (!toast) return; const t = window.setTimeout(() => setToast(""), 2500); return () => window.clearTimeout(t); }, [toast]);

  const Row = ({ p, depth }: { p: PageLite; depth: number }) => {
    const kids = tree.get(p.id) || [];
    const isOpen = open.has(p.id);
    return (
      <div>
        <div className="group flex items-center" style={{ paddingLeft: depth * 14, background: selected === p.id ? PINK : "transparent", borderRadius: 4 }}>
          <button type="button" className="p-1 shrink-0" style={{ visibility: kids.length ? "visible" : "hidden" }} onClick={() => setOpen((s) => { const n = new Set(s); n.has(p.id) ? n.delete(p.id) : n.add(p.id); return n; })}>
            {isOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
          </button>
          <button type="button" onClick={() => go(p.id)} className="flex-1 text-left truncate py-1.5" style={{ fontFamily: HEAD, fontWeight: 800, fontSize: "0.95rem" }}>
            {p.icon || (p.kind === "database" ? "🗂️" : "📄")} {p.title || "Untitled"}
          </button>
          {p.kind === "page" && <button type="button" title="Add a page inside" className="p-1 opacity-0 group-hover:opacity-100" onClick={() => create("page", p.id)}><Plus className="w-4 h-4" /></button>}
        </div>
        {isOpen && kids.map((k) => <Row key={k.id} p={k} depth={depth + 1} />)}
      </div>
    );
  };

  const favs = pages.filter((p) => p.favourite);
  const sidebar = (
    <div style={{ border: "4px solid #000", borderRadius: 4, boxShadow: `6px 6px 0 ${PINK}`, padding: 10, background: "#fff" }}>
      {favs.length > 0 && <>
        <div className="px-1 mb-1" style={{ fontFamily: HEAD, fontWeight: 900, textTransform: "uppercase", fontSize: "0.75rem", color: PINK }}>Favourites</div>
        {favs.map((p) => <button key={p.id} type="button" onClick={() => go(p.id)} className="block w-full text-left truncate px-2 py-1" style={{ fontFamily: HEAD, fontWeight: 800, fontSize: "0.95rem", background: selected === p.id ? PINK : "transparent", borderRadius: 4 }}>{p.icon || "📄"} {p.title || "Untitled"}</button>)}
        <div style={{ borderTop: "2px solid #000", margin: "8px 0" }} />
      </>}
      <div className="px-1 mb-1" style={{ fontFamily: HEAD, fontWeight: 900, textTransform: "uppercase", fontSize: "0.75rem", color: PINK }}>Pages</div>
      {(tree.get(null) || []).map((p) => <Row key={p.id} p={p} depth={0} />)}
      <div className="flex gap-2 mt-3">
        <button type="button" onClick={() => create("page", null)} className="flex-1 flex items-center justify-center gap-1 py-1.5" style={{ background: "#000", color: PINK, borderRadius: 4, fontFamily: HEAD, fontWeight: 900, fontSize: "0.8rem", textTransform: "uppercase" }}><FilePlus2 className="w-4 h-4" /> Page</button>
        <button type="button" onClick={() => create("database", null)} className="flex-1 flex items-center justify-center gap-1 py-1.5" style={{ background: PINK, border: "3px solid #000", borderRadius: 4, fontFamily: HEAD, fontWeight: 900, fontSize: "0.8rem", textTransform: "uppercase" }}><Table2 className="w-4 h-4" /> Database</button>
      </div>
    </div>
  );

  return (
    <div>
      <div className="flex flex-col sm:flex-row gap-3 mb-5">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute" style={{ left: 12, top: 15 }} />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search every page..." className="w-full py-2.5 pr-3 outline-none" style={{ paddingLeft: 34, border: "4px solid #000", borderRadius: 4, fontFamily: HEAD, fontWeight: 800 }} />
          {q.trim() && (
            <div className="absolute z-30 w-full" style={{ top: "100%", background: "#fff", border: "3px solid #000", borderRadius: 4, boxShadow: `5px 5px 0 ${PINK}`, maxHeight: 320, overflowY: "auto" }}>
              {results.length ? results.map((r) => (
                <button key={r.id} type="button" onClick={() => go(r.id)} className="block w-full text-left px-3 py-2" style={{ borderBottom: "1px solid #eee" }}>
                  <div style={{ fontFamily: HEAD, fontWeight: 800 }}>{r.icon} {r.title || "Untitled"}</div>
                  {r.snippet && <div className="truncate" style={{ fontSize: "0.8rem", opacity: 0.7 }}>{r.snippet}</div>}
                </button>
              )) : <div className="px-3 py-2" style={{ fontWeight: 700 }}>Nothing found.</div>}
            </div>
          )}
        </div>
        <div className="flex flex-1 gap-2">
          <input value={capture} onChange={(e) => setCapture(e.target.value)} onKeyDown={(e) => e.key === "Enter" && doCapture()} placeholder="Quick capture: type it, press enter" className="flex-1 py-2.5 px-3 outline-none" style={{ border: "4px solid #000", borderRadius: 4, fontFamily: HEAD, fontWeight: 800, background: "#ffe0f0" }} />
          <button type="button" onClick={doCapture} className="px-4" style={{ background: "#000", color: PINK, borderRadius: 4, fontFamily: HEAD, fontWeight: 900, textTransform: "uppercase" }}>Add</button>
        </div>
      </div>
      {toast && <div className="mb-3 px-3 py-2 inline-block" style={{ background: "#000", color: PINK, borderRadius: 4, fontWeight: 800 }}>{toast}</div>}

      <button type="button" className="md:hidden mb-3 px-3 py-1.5" onClick={() => setMobileNav((v) => !v)} style={{ border: "3px solid #000", borderRadius: 4, fontFamily: HEAD, fontWeight: 900, textTransform: "uppercase" }}>{mobileNav ? "Hide pages" : "Pages"}</button>

      <div className="grid gap-6 md:grid-cols-[270px_minmax(0,1fr)] items-start">
        <div className={mobileNav ? "block" : "hidden md:block"} style={{ position: "relative" }}>{sidebar}</div>
        <div style={{ minHeight: 420, minWidth: 0 }}>
          {loading ? <p style={{ fontWeight: 800 }}>Loading...</p>
            : selected != null ? <PageView key={`${selected}-${nonce}`} id={selected} pages={pages} setPages={setPages} onOpen={go} onDelete={remove} />
            : <p style={{ fontWeight: 800 }}>Add a page from the sidebar to get started.</p>}
        </div>
      </div>
    </div>
  );
}

export default function NotesPage() {
  return (
    <div className="min-h-screen" style={{ background: "#fff" }}>
      <header className="px-6 py-4 flex items-center gap-4" style={{ borderBottom: `4px solid ${PINK}` }}>
        <Link href="/" style={{ fontFamily: HEAD, fontWeight: 900, textTransform: "uppercase" }}>‹ Hub</Link>
        <span style={{ fontFamily: HEAD, fontWeight: 900, fontSize: "1.6rem", textTransform: "uppercase" }}>My <span style={{ color: PINK }}>Notes</span></span>
      </header>
      <main className="max-w-6xl mx-auto px-6 py-8"><NotesWorkspace /></main>
    </div>
  );
}
