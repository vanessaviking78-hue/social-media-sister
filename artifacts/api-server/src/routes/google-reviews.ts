import { Router, type IRouter, type Request, type Response } from "express";
import { db } from "@workspace/db";
import { sql } from "drizzle-orm";

// Google Reviews and Google Places for The Cyber Suite.
// Uses the Places API (New) with a server side API key (GOOGLE_PLACES_API_KEY).
// Only the place ID is stored. Ratings and reviews are fetched live each time,
// because Google does not allow them to be cached.

const router: IRouter = Router();

const PLACES_BASE = "https://places.googleapis.com/v1";

function isAuthed(req: Request) {
  const appPassword = process.env["APP_PASSWORD"];
  return !!appPassword && req.headers["x-app-password"] === appPassword;
}

function getKey(): string | null {
  return process.env["GOOGLE_PLACES_API_KEY"] || null;
}

let tableReady = false;
async function ensureTable() {
  if (tableReady) return;
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS google_places (
      client     TEXT PRIMARY KEY,
      place_id   TEXT NOT NULL,
      name       TEXT,
      address    TEXT,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  tableReady = true;
}

type PlaceSummary = {
  placeId: string;
  name: string;
  address: string;
  rating: number | null;
  ratingCount: number | null;
};

async function searchPlaces(query: string, key: string): Promise<PlaceSummary[]> {
  const r = await fetch(`${PLACES_BASE}/places:searchText`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": key,
      "X-Goog-FieldMask": "places.id,places.displayName,places.formattedAddress,places.rating,places.userRatingCount",
    },
    body: JSON.stringify({ textQuery: query, regionCode: "GB", maxResultCount: 5 }),
  });
  if (!r.ok) throw new Error(`Places search failed (${r.status}): ${(await r.text()).slice(0, 300)}`);
  const data = (await r.json()) as { places?: any[] };
  return (data.places ?? []).map((p) => ({
    placeId: p.id,
    name: p.displayName?.text ?? "",
    address: p.formattedAddress ?? "",
    rating: typeof p.rating === "number" ? p.rating : null,
    ratingCount: typeof p.userRatingCount === "number" ? p.userRatingCount : null,
  }));
}

async function getPlace(placeId: string, key: string) {
  const r = await fetch(`${PLACES_BASE}/places/${encodeURIComponent(placeId)}`, {
    headers: {
      "X-Goog-Api-Key": key,
      "X-Goog-FieldMask": "id,displayName,formattedAddress,rating,userRatingCount,googleMapsUri,reviews",
    },
  });
  if (!r.ok) throw new Error(`Places details failed (${r.status}): ${(await r.text()).slice(0, 300)}`);
  const p = (await r.json()) as any;
  return {
    placeId: p.id as string,
    name: (p.displayName?.text ?? "") as string,
    address: (p.formattedAddress ?? "") as string,
    rating: typeof p.rating === "number" ? (p.rating as number) : null,
    ratingCount: typeof p.userRatingCount === "number" ? (p.userRatingCount as number) : null,
    mapsUrl: (p.googleMapsUri ?? null) as string | null,
    // Google only returns up to five reviews per place.
    reviews: ((p.reviews ?? []) as any[]).map((rv) => ({
      author: rv.authorAttribution?.displayName ?? "A Google user",
      authorUrl: rv.authorAttribution?.uri ?? null,
      rating: typeof rv.rating === "number" ? rv.rating : null,
      text: rv.text?.text ?? rv.originalText?.text ?? "",
      when: rv.relativePublishTimeDescription ?? "",
      publishTime: rv.publishTime ?? null,
    })),
  };
}

router.get("/google-reviews/status", (req: Request, res: Response) => {
  if (!isAuthed(req)) { res.status(401).json({ error: "Unauthorized" }); return; }
  res.json({ configured: !!getKey() });
});

// Find a clinic on Google by name and town, to pick its place ID
router.get("/google-reviews/search", async (req: Request, res: Response) => {
  if (!isAuthed(req)) { res.status(401).json({ error: "Unauthorized" }); return; }
  const key = getKey();
  if (!key) { res.status(503).json({ error: "GOOGLE_PLACES_API_KEY is not set" }); return; }
  const q = String(req.query["q"] ?? "").trim().slice(0, 200);
  if (q.length < 3) { res.status(400).json({ error: "Type a clinic name and town" }); return; }
  try {
    res.json({ places: await searchPlaces(q, key) });
  } catch (err) {
    req.log.error({ err }, "google places search failed");
    res.status(502).json({ error: err instanceof Error ? err.message : "Search failed" });
  }
});

// Link a client to a Google place
router.post("/google-reviews/clients", async (req: Request, res: Response) => {
  if (!isAuthed(req)) { res.status(401).json({ error: "Unauthorized" }); return; }
  const b = (req.body || {}) as Record<string, unknown>;
  const client = String(b["client"] ?? "").trim().slice(0, 160);
  const placeId = String(b["placeId"] ?? "").trim().slice(0, 300);
  const name = String(b["name"] ?? "").trim().slice(0, 200);
  const address = String(b["address"] ?? "").trim().slice(0, 300);
  if (!client || !placeId) { res.status(400).json({ error: "Client and place are needed" }); return; }
  try {
    await ensureTable();
    await db.execute(sql`
      INSERT INTO google_places (client, place_id, name, address, updated_at)
      VALUES (${client}, ${placeId}, ${name || null}, ${address || null}, NOW())
      ON CONFLICT (client) DO UPDATE
        SET place_id = EXCLUDED.place_id, name = EXCLUDED.name,
            address = EXCLUDED.address, updated_at = NOW()
    `);
    res.json({ ok: true });
  } catch (err) {
    req.log.error({ err }, "google places link failed");
    res.status(500).json({ error: "Could not save" });
  }
});

// Every linked client with live rating and review count
router.get("/google-reviews/clients", async (req: Request, res: Response) => {
  if (!isAuthed(req)) { res.status(401).json({ error: "Unauthorized" }); return; }
  const key = getKey();
  try {
    await ensureTable();
    const rows = (await db.execute(sql`SELECT client, place_id, name, address FROM google_places ORDER BY client`)) as any;
    const list: any[] = rows.rows ?? rows;
    const out = await Promise.all(
      list.map(async (row) => {
        const base = { client: row.client, placeId: row.place_id, name: row.name, address: row.address };
        if (!key) return { ...base, rating: null, ratingCount: null };
        try {
          const p = await getPlace(row.place_id, key);
          return { ...base, rating: p.rating, ratingCount: p.ratingCount, mapsUrl: p.mapsUrl };
        } catch {
          return { ...base, rating: null, ratingCount: null, error: true };
        }
      }),
    );
    res.json({ configured: !!key, clients: out });
  } catch (err) {
    req.log.error({ err }, "google reviews list failed");
    res.status(500).json({ error: "Could not load" });
  }
});

// One client: rating, count and the latest reviews
router.get("/google-reviews/client/:client", async (req: Request, res: Response) => {
  if (!isAuthed(req)) { res.status(401).json({ error: "Unauthorized" }); return; }
  const key = getKey();
  if (!key) { res.status(503).json({ error: "GOOGLE_PLACES_API_KEY is not set" }); return; }
  try {
    await ensureTable();
    const rows = (await db.execute(sql`SELECT place_id FROM google_places WHERE client = ${String(req.params["client"])}`)) as any;
    const row = (rows.rows ?? rows)[0];
    if (!row) { res.status(404).json({ error: "No Google place linked to this client yet" }); return; }
    res.json(await getPlace(row.place_id, key));
  } catch (err) {
    req.log.error({ err }, "google reviews fetch failed");
    res.status(502).json({ error: err instanceof Error ? err.message : "Fetch failed" });
  }
});

router.delete("/google-reviews/clients/:client", async (req: Request, res: Response) => {
  if (!isAuthed(req)) { res.status(401).json({ error: "Unauthorized" }); return; }
  try {
    await ensureTable();
    await db.execute(sql`DELETE FROM google_places WHERE client = ${String(req.params["client"])}`);
    res.json({ ok: true });
  } catch (err) {
    req.log.error({ err }, "google places unlink failed");
    res.status(500).json({ error: "Could not remove" });
  }
});

export default router;
