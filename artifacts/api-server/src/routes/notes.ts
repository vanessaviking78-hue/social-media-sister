import { Router, type IRouter, type Request, type Response, type NextFunction } from "express";
import { sql } from "drizzle-orm";
import { db } from "@workspace/db";
import { logger } from "../lib/logger";
import { runNotesSeedV2, runNotesSeedV3 } from "../lib/notes-seed";

// Notes (admin only, a Notion style workspace on www.thecybersuite.com): nested pages made of blocks, plus databases whose rows are pages.
// One table holds everything. A "database" page keeps its columns in `schema`, and each row is a child page whose values sit in `props`.

const router: IRouter = Router();

function requireAuth(req: Request, res: Response, next: NextFunction) {
  const appPassword = process.env.APP_PASSWORD;
  if (!appPassword) return next();
  const expected = appPassword.trim().toLowerCase();
  const provided = (req.headers["x-app-password"] as string | undefined)?.trim().toLowerCase();
  if (provided === expected) return next();
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith("Bearer ") && authHeader.slice(7).trim().toLowerCase() === expected) return next();
  res.status(401).json({ error: "Unauthorized" });
}

const rowsOf = (r: unknown): any[] => ((r as any)?.rows ?? r ?? []) as any[];
const json = (v: unknown) => JSON.stringify(v ?? null);

let ready: Promise<void> | null = null;
function ensureTables(): Promise<void> {
  if (ready) return ready;
  const p: Promise<void> = (async () => {
    await db.execute(sql`CREATE TABLE IF NOT EXISTS notes_pages (
      id SERIAL PRIMARY KEY,
      parent_id INTEGER,
      title TEXT NOT NULL DEFAULT '',
      icon TEXT NOT NULL DEFAULT '',
      kind TEXT NOT NULL DEFAULT 'page',
      blocks JSONB NOT NULL DEFAULT '[]'::jsonb,
      schema JSONB NOT NULL DEFAULT '[]'::jsonb,
      props JSONB NOT NULL DEFAULT '{}'::jsonb,
      view TEXT NOT NULL DEFAULT 'table',
      favourite BOOLEAN NOT NULL DEFAULT false,
      sort INTEGER NOT NULL DEFAULT 0,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )`);
    await db.execute(sql`CREATE INDEX IF NOT EXISTS notes_pages_parent_idx ON notes_pages (parent_id)`);
  })();
  ready = p;
  p.catch(() => { ready = null; });
  return p;
}

const LIGHT_COLS = sql`id, parent_id, title, icon, kind, schema, props, view, favourite, sort, created_at, updated_at`;
const shape = (x: any, withBlocks = false) => ({
  id: Number(x.id),
  parentId: x.parent_id == null ? null : Number(x.parent_id),
  title: x.title,
  icon: x.icon,
  kind: x.kind,
  schema: x.schema ?? [],
  props: x.props ?? {},
  view: x.view,
  favourite: !!x.favourite,
  sort: Number(x.sort || 0),
  createdAt: x.created_at,
  updatedAt: x.updated_at,
  ...(withBlocks ? { blocks: x.blocks ?? [] } : {}),
});

const uid = () => Math.random().toString(36).slice(2, 10);
const block = (type: string, text = "", extra: Record<string, unknown> = {}) => ({ id: uid(), type, text, ...extra });

async function insertPage(p: { parentId?: number | null; title?: string; icon?: string; kind?: string; blocks?: unknown[]; schema?: unknown[]; props?: Record<string, unknown>; view?: string; sort?: number }) {
  const r = rowsOf(await db.execute(sql`INSERT INTO notes_pages (parent_id, title, icon, kind, blocks, schema, props, view, sort)
    VALUES (${p.parentId ?? null}, ${p.title ?? ""}, ${p.icon ?? ""}, ${p.kind ?? "page"}, ${json(p.blocks ?? [])}::jsonb, ${json(p.schema ?? [])}::jsonb, ${json(p.props ?? {})}::jsonb, ${p.view ?? "table"}, ${p.sort ?? 0})
    RETURNING *`));
  return r[0];
}

// The first time the Notes tab is opened, set up the spaces Vanessa asked for. Only runs while the workspace is empty.
async function seedIfEmpty() {
  const c = rowsOf(await db.execute(sql`SELECT COUNT(*)::int AS n FROM notes_pages`))[0];
  if (Number(c?.n) > 0) return;

  const status = (opts: string[]) => ({ id: "status", name: "Status", type: "select", options: opts });
  await insertPage({ title: "Inbox", icon: "📥", sort: 1, blocks: [block("h2", "Quick capture lands here"), block("todo", "Type a thought in the box at the top and it appears as a tickable line.")] });
  await insertPage({ title: "Today", icon: "☀️", sort: 2, blocks: [block("h2", "My five for today"), block("todo", ""), block("todo", ""), block("todo", ""), block("todo", ""), block("todo", ""), block("h2", "Parked for later"), block("bullet", "")] });

  const ideas = await insertPage({ title: "Ideas and ventures", icon: "💡", sort: 3, blocks: [block("text", "Every venture and big idea gets its own page underneath. Add a new one with the plus next to this page in the sidebar.")] });
  for (const [i, name] of ["Hammered", "Suits & Socials", "Media Madhouse", "Digital Dentists", "AI consulting", "Books and KDP", "Content calendar 2027"].entries()) {
    await insertPage({ parentId: Number(ideas.id), title: name, icon: "✨", sort: i, blocks: [block("h2", "What it is"), block("text", ""), block("h2", "Who it is for"), block("text", ""), block("h2", "Next steps"), block("todo", "")] });
  }

  const clients = await insertPage({ title: "Clients", icon: "👩‍⚕️", kind: "database", view: "table", sort: 4,
    schema: [status(["Active", "Onboarding", "Paused", "Left"]), { id: "package", name: "Package", type: "select", options: ["Done for you", "Club", "Development rate", "Tool kit only"] }, { id: "renewal", name: "Renewal", type: "date" }, { id: "price", name: "Price", type: "text" }, { id: "promised", name: "Promised", type: "text" }] });
  await insertPage({ parentId: Number(clients.id), title: "Example client (delete me)", props: { status: "Active", package: "Done for you" }, blocks: [block("h2", "Notes"), block("text", "")] });

  await insertPage({ title: "Tasks", icon: "✅", kind: "database", view: "board", sort: 5,
    schema: [status(["To do", "Doing", "Done"]), { id: "due", name: "Due", type: "date" }, { id: "area", name: "Area", type: "select", options: ["Social Media Sister", "Cyber Suite", "Hammered", "Suits & Socials", "Books", "Home"] }, { id: "client", name: "Client", type: "text" }] });
  await insertPage({ title: "Content planner", icon: "📅", kind: "database", view: "calendar", sort: 6,
    schema: [status(["Idea", "Drafted", "Scheduled", "Posted"]), { id: "date", name: "Date", type: "date" }, { id: "page", name: "Page", type: "select", options: ["Social Media Sister", "Hammered", "Suits & Socials", "AI in Aesthetics", "Clients"] }, { id: "format", name: "Format", type: "select", options: ["Carousel", "Reel", "Single image", "Story", "Text only"] }] });

  const offers = await insertPage({ title: "Offers and pricing", icon: "💷", kind: "database", view: "table", sort: 7,
    schema: [status(["Live", "Planned", "Retired"]), { id: "price", name: "Price", type: "text" }, { id: "members", name: "Who is on it", type: "text" }] });
  for (const [i, name] of ["£69 club", "£275 club", "£99 club", "12 month done for you"].entries()) {
    await insertPage({ parentId: Number(offers.id), title: name, sort: i, props: {}, blocks: [block("h2", "What is included"), block("bullet", "")] });
  }

  const sops = await insertPage({ title: "SOPs and scripts", icon: "📋", sort: 8, blocks: [block("text", "How I do things, so I never have to rely on anyone to remember. One page per process, sales reply or script.")] });
  for (const [i, name] of ["Onboarding a new client", "Sales replies", "Monthly content run"].entries()) {
    await insertPage({ parentId: Number(sops.id), title: name, icon: "📝", sort: i, blocks: [block("h2", "Steps"), block("todo", "")] });
  }
}

router.get("/notes/pages", requireAuth, async (_req, res) => {
  try {
    await ensureTables();
    await seedIfEmpty();
    await runNotesSeedV2().catch((err) => logger.error({ err }, "Notes content seed failed"));
    await runNotesSeedV3().catch((err) => logger.error({ err }, "Notes SOP seed failed"));
    const r = rowsOf(await db.execute(sql`SELECT ${LIGHT_COLS} FROM notes_pages ORDER BY sort, id`));
    res.json({ pages: r.map((x) => shape(x)) });
  } catch (err) {
    logger.error({ err }, "Notes list failed");
    res.status(500).json({ error: "Could not load notes" });
  }
});

router.get("/notes/pages/:id", requireAuth, async (req, res) => {
  try {
    await ensureTables();
    const r = rowsOf(await db.execute(sql`SELECT * FROM notes_pages WHERE id = ${Number(req.params.id)}`));
    if (!r[0]) { res.status(404).json({ error: "Not found" }); return; }
    res.json({ page: shape(r[0], true) });
  } catch {
    res.status(500).json({ error: "Could not load that page" });
  }
});

router.post("/notes/pages", requireAuth, async (req, res) => {
  try {
    await ensureTables();
    const b = req.body || {};
    const kind = b.kind === "database" ? "database" : "page";
    const row = await insertPage({
      parentId: b.parentId == null ? null : Number(b.parentId),
      title: typeof b.title === "string" ? b.title : "",
      icon: typeof b.icon === "string" ? b.icon : "",
      kind,
      blocks: Array.isArray(b.blocks) ? b.blocks : kind === "page" ? [block("text", "")] : [],
      schema: Array.isArray(b.schema) ? b.schema : kind === "database" ? [{ id: "status", name: "Status", type: "select", options: ["To do", "Doing", "Done"] }, { id: "date", name: "Date", type: "date" }] : [],
      props: b.props && typeof b.props === "object" ? b.props : {},
      view: typeof b.view === "string" ? b.view : "table",
      sort: Date.now() % 1000000000,
    });
    res.json({ page: shape(row, true) });
  } catch (err) {
    logger.error({ err }, "Notes create failed");
    res.status(500).json({ error: "Could not create the page" });
  }
});

router.patch("/notes/pages/:id", requireAuth, async (req, res) => {
  try {
    await ensureTables();
    const id = Number(req.params.id);
    const b = req.body || {};
    const sets: ReturnType<typeof sql>[] = [];
    if (typeof b.title === "string") sets.push(sql`title = ${b.title}`);
    if (typeof b.icon === "string") sets.push(sql`icon = ${b.icon}`);
    if (Array.isArray(b.blocks)) sets.push(sql`blocks = ${json(b.blocks)}::jsonb`);
    if (Array.isArray(b.schema)) sets.push(sql`schema = ${json(b.schema)}::jsonb`);
    if (b.props && typeof b.props === "object") sets.push(sql`props = ${json(b.props)}::jsonb`);
    if (typeof b.view === "string") sets.push(sql`view = ${b.view}`);
    if (typeof b.favourite === "boolean") sets.push(sql`favourite = ${b.favourite}`);
    if (b.parentId === null || Number.isInteger(b.parentId)) {
      if (b.parentId === id) { res.status(400).json({ error: "A page cannot sit inside itself" }); return; }
      sets.push(sql`parent_id = ${b.parentId}`);
    }
    if (!sets.length) { res.json({ ok: true }); return; }
    sets.push(sql`updated_at = now()`);
    await db.execute(sql`UPDATE notes_pages SET ${sql.join(sets, sql`, `)} WHERE id = ${id}`);
    res.json({ ok: true });
  } catch (err) {
    logger.error({ err }, "Notes update failed");
    res.status(500).json({ error: "Could not save" });
  }
});

// Deleting a page also deletes everything underneath it.
router.delete("/notes/pages/:id", requireAuth, async (req, res) => {
  try {
    await ensureTables();
    await db.execute(sql`WITH RECURSIVE tree AS (
      SELECT id FROM notes_pages WHERE id = ${Number(req.params.id)}
      UNION ALL SELECT p.id FROM notes_pages p JOIN tree t ON p.parent_id = t.id
    ) DELETE FROM notes_pages WHERE id IN (SELECT id FROM tree)`);
    res.json({ ok: true });
  } catch {
    res.status(500).json({ error: "Could not delete" });
  }
});

router.get("/notes/search", requireAuth, async (req, res) => {
  try {
    await ensureTables();
    const q = String(req.query.q || "").trim();
    if (!q) { res.json({ results: [] }); return; }
    const like = `%${q.replace(/[%_]/g, "")}%`;
    const r = rowsOf(await db.execute(sql`SELECT id, title, icon, kind, parent_id, blocks::text AS body FROM notes_pages
      WHERE title ILIKE ${like} OR blocks::text ILIKE ${like} OR props::text ILIKE ${like} ORDER BY updated_at DESC LIMIT 25`));
    res.json({
      results: r.map((x) => {
        let snippet = "";
        const idx = String(x.body || "").toLowerCase().indexOf(q.toLowerCase());
        if (idx >= 0) snippet = String(x.body).slice(Math.max(0, idx - 30), idx + 80).replace(/[{}"\[\]]|\\n/g, " ").replace(/\s+/g, " ").trim();
        return { id: Number(x.id), title: x.title, icon: x.icon, kind: x.kind, parentId: x.parent_id == null ? null : Number(x.parent_id), snippet };
      }),
    });
  } catch {
    res.status(500).json({ error: "Search failed" });
  }
});

// Quick capture: one line from the box at the top lands as a tickable line at the top of the Inbox page.
router.post("/notes/capture", requireAuth, async (req, res) => {
  try {
    await ensureTables();
    await seedIfEmpty();
    const text = String(req.body?.text || "").trim();
    if (!text) { res.status(400).json({ error: "Nothing to capture" }); return; }
    let inbox = rowsOf(await db.execute(sql`SELECT id, blocks FROM notes_pages WHERE title = 'Inbox' AND parent_id IS NULL ORDER BY id LIMIT 1`))[0];
    if (!inbox) inbox = await insertPage({ title: "Inbox", icon: "📥", blocks: [] });
    const blocks = [block("todo", text), ...((inbox.blocks as unknown[]) ?? [])];
    await db.execute(sql`UPDATE notes_pages SET blocks = ${json(blocks)}::jsonb, updated_at = now() WHERE id = ${Number(inbox.id)}`);
    res.json({ ok: true, inboxId: Number(inbox.id) });
  } catch {
    res.status(500).json({ error: "Could not capture that" });
  }
});

export default router;
