import { Router, type IRouter, type Request, type Response } from "express";
import { sql } from "drizzle-orm";
import { db } from "@workspace/db";

// LET THERE BE HOUSE TO DO LIST. Shown as the To do tab on /ltbh. Stored in Postgres (table ltbh_todos).
const router: IRouter = Router();

let ready: Promise<unknown> | null = null;
function ensureTable(): Promise<unknown> {
  if (!ready) {
    ready = db.execute(sql`
      CREATE TABLE IF NOT EXISTS ltbh_todos (
        id SERIAL PRIMARY KEY,
        text TEXT NOT NULL,
        done BOOLEAN NOT NULL DEFAULT FALSE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `).catch((e) => { ready = null; throw e; });
  }
  return ready;
}

router.get("/ltbh-todos", async (_req: Request, res: Response) => {
  try {
    await ensureTable();
    const r = await db.execute(sql`SELECT id, text, done FROM ltbh_todos ORDER BY done ASC, id ASC`);
    res.json({ todos: r.rows });
  } catch (e) {
    res.status(500).json({ error: e instanceof Error ? e.message : "Could not load" });
  }
});

router.post("/ltbh-todos", async (req: Request, res: Response) => {
  try {
    await ensureTable();
    const text = String((req.body as { text?: unknown })?.text ?? "").trim().slice(0, 300);
    if (!text) { res.status(400).json({ error: "Please type a task" }); return; }
    const r = await db.execute(sql`INSERT INTO ltbh_todos (text) VALUES (${text}) RETURNING id, text, done`);
    res.json({ todo: r.rows[0] });
  } catch (e) {
    res.status(500).json({ error: e instanceof Error ? e.message : "Could not save" });
  }
});

router.patch("/ltbh-todos/:id", async (req: Request, res: Response) => {
  try {
    await ensureTable();
    const id = parseInt(String(req.params.id), 10);
    if (!Number.isFinite(id)) { res.status(400).json({ error: "Bad id" }); return; }
    const done = (req.body as { done?: unknown })?.done === true;
    await db.execute(sql`UPDATE ltbh_todos SET done = ${done} WHERE id = ${id}`);
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: e instanceof Error ? e.message : "Could not update" });
  }
});

router.delete("/ltbh-todos/:id", async (req: Request, res: Response) => {
  try {
    await ensureTable();
    const id = parseInt(String(req.params.id), 10);
    if (!Number.isFinite(id)) { res.status(400).json({ error: "Bad id" }); return; }
    await db.execute(sql`DELETE FROM ltbh_todos WHERE id = ${id}`);
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: e instanceof Error ? e.message : "Could not delete" });
  }
});

export default router;
