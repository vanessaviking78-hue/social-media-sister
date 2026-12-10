import { useEffect, useState } from "react";
import { Link } from "wouter";

const BASE = import.meta.env.BASE_URL;
const RED = "#e10600";

// cybersuite.com/ltbh : the home of Let There Be House. White with black and red, their logo as the thumbnail.
// Two tabs: Tools (the forms) and Members (one page per person, filled as they send their answers on /bandmembers).
const TILES = [
  { href: "/LTBHFORM", name: "Details Form", description: "Questions for the manager: goals, access, rights, photography, money and dates." },
  { href: "/bandmembers", name: "Band Members", description: "The one link to send everyone: a tab for the band, ten members and Jill." },
];

type Todo = { id: number; text: string; done: boolean };

type Person = { slug: string; name: string; role: string; photo: string; updatedAt: string };

export default function LtbhHome() {
  const [tab, setTab] = useState<"tools" | "members" | "todo">("tools");
  const [todos, setTodos] = useState<Todo[]>([]);
  const [newTodo, setNewTodo] = useState("");
  const loadTodos = () => fetch(`${BASE}api/ltbh-todos`).then((r) => r.json()).then((d) => setTodos((d as { todos?: Todo[] }).todos ?? [])).catch(() => undefined);
  const addTodo = async () => {
    const text = newTodo.trim();
    if (!text) return;
    setNewTodo("");
    await fetch(`${BASE}api/ltbh-todos`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text }) }).catch(() => undefined);
    loadTodos();
  };
  const toggleTodo = async (t: Todo) => {
    setTodos((l) => l.map((x) => (x.id === t.id ? { ...x, done: !x.done } : x)));
    await fetch(`${BASE}api/ltbh-todos/${t.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ done: !t.done }) }).catch(() => undefined);
    loadTodos();
  };
  const removeTodo = async (t: Todo) => {
    setTodos((l) => l.filter((x) => x.id !== t.id));
    await fetch(`${BASE}api/ltbh-todos/${t.id}`, { method: "DELETE" }).catch(() => undefined);
  };
  const [people, setPeople] = useState<Person[]>([]);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => { loadTodos(); }, []);
  useEffect(() => {
    fetch(`${BASE}api/bandmembers`)
      .then((r) => r.json())
      .then((d) => setPeople((d as { people?: Person[] }).people ?? []))
      .catch(() => undefined)
      .finally(() => setLoaded(true));
  }, []);
  const tabBtn = (id: "tools" | "members" | "todo", label: string) => (
    <button type="button" onClick={() => setTab(id)} className="rounded-full border-2 border-black px-5 py-2 font-black" style={tab === id ? { background: RED, borderColor: RED, color: "#fff" } : { background: "#fff" }}>{label}</button>
  );
  return (
    <div className="min-h-screen bg-white text-black" style={{ fontFamily: "'League Spartan', sans-serif" }}>
      <div className="max-w-3xl mx-auto px-4 py-10 space-y-8">
        <Link href="/choose" className="text-sm font-bold uppercase tracking-widest" style={{ color: RED }}>The Cyber Suite</Link>
        <div className="flex items-center gap-4">
          <img src={`${BASE}ltbh-logo.png`} alt="Let There Be House" className="w-24 h-24 rounded-xl object-cover border-2 border-black" />
          <h1 className="text-4xl font-black leading-tight">Let There Be <span style={{ color: RED }}>House</span></h1>
        </div>
        <div className="flex gap-2">{tabBtn("tools", "Tools")}{tabBtn("members", `Members${people.length ? ` (${people.length})` : ""}`)}{tabBtn("todo", `To do${todos.filter((t) => !t.done).length ? ` (${todos.filter((t) => !t.done).length})` : ""}`)}</div>
        {tab === "tools" && (
          <div className="grid sm:grid-cols-2 gap-4">
            {TILES.map((t) => (
              <Link key={t.href} href={t.href} className="block rounded-xl border-[3px] border-black p-5 hover:bg-neutral-50">
                <div className="text-2xl font-black" style={{ color: RED }}>{t.name}</div>
                <p className="mt-2 text-black/70">{t.description}</p>
              </Link>
            ))}
          </div>
        )}
        {tab === "todo" && (
          <div className="space-y-4">
            <form onSubmit={(e) => { e.preventDefault(); addTodo(); }} className="flex gap-2">
              <input value={newTodo} onChange={(e) => setNewTodo(e.target.value)} placeholder="Add a task" className="flex-1 rounded-xl border-[3px] border-black px-4 py-3 text-lg" />
              <button type="submit" className="rounded-xl border-[3px] border-black px-5 font-black text-white" style={{ background: RED, borderColor: RED }}>Add</button>
            </form>
            {todos.length === 0 && <p className="text-black/70">Nothing on the list yet. Add the first task above.</p>}
            <ul className="space-y-2">
              {todos.map((t) => (
                <li key={t.id} className="flex items-center gap-3 rounded-xl border-[3px] border-black p-3">
                  <input type="checkbox" checked={t.done} onChange={() => toggleTodo(t)} className="w-6 h-6 accent-[#e10600]" />
                  <span className={`flex-1 text-lg ${t.done ? "line-through text-black/40" : ""}`}>{t.text}</span>
                  <button type="button" onClick={() => removeTodo(t)} className="text-sm font-bold" style={{ color: RED }}>Delete</button>
                </li>
              ))}
            </ul>
          </div>
        )}
        {tab === "members" && (
          <div className="space-y-3">
            {loaded && people.length === 0 && <p className="text-black/70">Nobody has sent their answers yet. Each person gets a page here as soon as they do.</p>}
            <div className="grid sm:grid-cols-2 gap-4">
              {people.map((p) => (
                <Link key={p.slug} href={`/ltbh_${p.slug}`} className="flex items-center gap-4 rounded-xl border-[3px] border-black p-4 hover:bg-neutral-50">
                  {p.photo ? <img src={`${BASE}${p.photo.replace(/^\//, "")}`} alt="" className="w-16 h-16 rounded-full object-cover border-2 border-black" /> : <div className="w-16 h-16 rounded-full border-2 border-black flex items-center justify-center text-xl font-black" style={{ color: RED }}>{p.name.slice(0, 1)}</div>}
                  <div>
                    <div className="text-xl font-black">{p.name}{p.role === "manager" ? <span style={{ color: RED }}> (manager)</span> : null}</div>
                    <div className="text-sm text-black/60">/ltbh_{p.slug}</div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
