import { Router, type IRouter, type Request, type Response } from "express";
import { createHmac, randomBytes, timingSafeEqual } from "crypto";
import { db } from "@workspace/db";
import { sql } from "drizzle-orm";

// Google Analytics (GA4) and Search Console for The Cyber Suite.
// Each client gives read only access once through a private link. Tokens are stored per client.

const router: IRouter = Router();

const SCOPES = [
  "https://www.googleapis.com/auth/analytics.readonly",
  "https://www.googleapis.com/auth/webmasters.readonly",
  "https://www.googleapis.com/auth/userinfo.email",
].join(" ");

// Uses its own Google credentials when set (GA_CLIENT_ID and GA_CLIENT_SECRET), otherwise the main ones
const gaClientId = () => process.env["GA_CLIENT_ID"] || process.env["GOOGLE_CLIENT_ID"] || "";
const gaClientSecret = () => process.env["GA_CLIENT_SECRET"] || process.env["GOOGLE_CLIENT_SECRET"] || "";

const pendingState = new Map<string, { client: string; exp: number }>();

function isAuthed(req: Request) {
  const appPassword = process.env["APP_PASSWORD"];
  return !!appPassword && req.headers["x-app-password"] === appPassword;
}

function getBaseUrl(req: Request): string {
  const explicit = process.env["PUBLIC_BASE_URL"];
  if (explicit) return explicit.replace(/\/+$/, "");
  return `${req.protocol}://${req.get("host")}`;
}

function clientToken(client: string): string {
  const secret = process.env["APP_PASSWORD"] || "";
  return createHmac("sha256", `ga-connect:${secret}`).update(client).digest("hex").slice(0, 32);
}

function tokenOk(client: string, token: string): boolean {
  if (!process.env["APP_PASSWORD"] || !client || !token) return false;
  const a = Buffer.from(clientToken(client));
  const b = Buffer.from(token);
  return a.length === b.length && timingSafeEqual(a, b);
}

let tableReady = false;
async function ensureTable() {
  if (tableReady) return;
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS google_client_tokens (
      client        TEXT PRIMARY KEY,
      access_token  TEXT NOT NULL,
      refresh_token TEXT,
      expires_at    TIMESTAMPTZ,
      google_email  TEXT,
      ga4_property  TEXT,
      gsc_site      TEXT,
      updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  tableReady = true;
}

type Row = {
  client: string;
  access_token: string;
  refresh_token: string | null;
  expires_at: string | null;
  google_email: string | null;
  ga4_property: string | null;
  gsc_site: string | null;
};

async function getRow(client: string): Promise<Row | null> {
  await ensureTable();
  const r = (await db.execute(sql`SELECT * FROM google_client_tokens WHERE client = ${client}`)) as any;
  return ((r.rows ?? r)[0] as Row) ?? null;
}

async function freshToken(row: Row): Promise<string | null> {
  if (!row.expires_at || new Date(row.expires_at) > new Date()) return row.access_token;
  if (!row.refresh_token) return null;
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "refresh_token",
      refresh_token: row.refresh_token,
      client_id: gaClientId(),
      client_secret: gaClientSecret(),
    }),
  });
  if (!res.ok) return null;
  const d = (await res.json()) as { access_token: string; expires_in?: number };
  const expiresAt = d.expires_in ? new Date(Date.now() + d.expires_in * 1000 - 60000) : null;
  await db.execute(sql`
    UPDATE google_client_tokens SET access_token = ${d.access_token}, expires_at = ${expiresAt}, updated_at = NOW()
    WHERE client = ${row.client}
  `);
  return d.access_token;
}

// Admin: the private link to send a client
router.get("/google-analytics/link/:client", (req: Request, res: Response) => {
  if (!isAuthed(req)) { res.status(401).json({ error: "Unauthorized" }); return; }
  const client = String(req.params["client"]);
  const site = (process.env["PUBLIC_SITE_URL"] || "https://www.thecybersuite.com").replace(/\/+$/, "");
  res.json({ url: `${site}/connect-google?c=${encodeURIComponent(client)}&t=${clientToken(client)}` });
});

// Public: the connect button on the client page sends them here, then on to Google
router.get("/google-analytics/start", (req: Request, res: Response) => {
  const client = String(req.query["c"] ?? "");
  const token = String(req.query["t"] ?? "");
  const baseUrl = getBaseUrl(req);
  const front = process.env["PUBLIC_SITE_URL"] || baseUrl;
  if (!tokenOk(client, token)) { res.redirect(`${front.replace(/\/+$/, "")}/connect-google?error=link`); return; }
  const clientId = gaClientId();
  if (!clientId) { res.status(500).send("Google is not set up yet"); return; }
  const state = randomBytes(16).toString("hex");
  pendingState.set(state, { client, exp: Date.now() + 15 * 60 * 1000 });
  const params = new URLSearchParams({
    response_type: "code",
    client_id: clientId,
    redirect_uri: `${baseUrl}/api/google-analytics/callback`,
    scope: SCOPES,
    state,
    access_type: "offline",
    prompt: "consent",
  });
  res.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`);
});

router.get("/google-analytics/callback", async (req: Request, res: Response) => {
  const baseUrl = getBaseUrl(req);
  const front = (process.env["PUBLIC_SITE_URL"] || baseUrl).replace(/\/+$/, "");
  const back = (q: string) => res.redirect(`${front}/connect-google?${q}`);
  const code = req.query["code"] as string | undefined;
  const state = req.query["state"] as string | undefined;
  if (req.query["error"]) { back("error=declined"); return; }
  const pending = state ? pendingState.get(state) : undefined;
  if (state) pendingState.delete(state);
  if (!code || !pending || pending.exp < Date.now()) { back("error=expired"); return; }
  try {
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "authorization_code",
        code,
        redirect_uri: `${baseUrl}/api/google-analytics/callback`,
        client_id: gaClientId(),
        client_secret: gaClientSecret(),
      }),
    });
    const t = (await tokenRes.json()) as { access_token?: string; refresh_token?: string; expires_in?: number };
    if (!tokenRes.ok || !t.access_token) { back("error=token"); return; }
    let email: string | null = null;
    try {
      const u = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", { headers: { Authorization: `Bearer ${t.access_token}` } });
      if (u.ok) email = ((await u.json()) as { email?: string }).email ?? null;
    } catch { /* not needed */ }
    await ensureTable();
    const existing = await getRow(pending.client);
    const refresh = t.refresh_token ?? existing?.refresh_token ?? null;
    const expiresAt = t.expires_in ? new Date(Date.now() + t.expires_in * 1000 - 60000) : null;
    await db.execute(sql`
      INSERT INTO google_client_tokens (client, access_token, refresh_token, expires_at, google_email, updated_at)
      VALUES (${pending.client}, ${t.access_token}, ${refresh}, ${expiresAt}, ${email}, NOW())
      ON CONFLICT (client) DO UPDATE SET access_token = EXCLUDED.access_token, refresh_token = EXCLUDED.refresh_token,
        expires_at = EXCLUDED.expires_at, google_email = EXCLUDED.google_email, updated_at = NOW()
    `);
    back("done=1");
  } catch (err) {
    req.log.error({ err }, "google analytics callback failed");
    back("error=token");
  }
});

// Admin: who is connected
router.get("/google-analytics/clients", async (req: Request, res: Response) => {
  if (!isAuthed(req)) { res.status(401).json({ error: "Unauthorized" }); return; }
  try {
    await ensureTable();
    const r = (await db.execute(sql`SELECT client, google_email, ga4_property, gsc_site FROM google_client_tokens ORDER BY client`)) as any;
    res.json({ clients: (r.rows ?? r).map((x: any) => ({ client: x.client, email: x.google_email, ga4Property: x.ga4_property, gscSite: x.gsc_site })) });
  } catch (err) {
    req.log.error({ err }, "google analytics list failed");
    res.status(500).json({ error: "Could not load" });
  }
});

// Admin: the GA4 properties and Search Console sites this client has shared
router.get("/google-analytics/options/:client", async (req: Request, res: Response) => {
  if (!isAuthed(req)) { res.status(401).json({ error: "Unauthorized" }); return; }
  try {
    const row = await getRow(String(req.params["client"]));
    if (!row) { res.status(404).json({ error: "This client has not connected Google yet" }); return; }
    const token = await freshToken(row);
    if (!token) { res.status(401).json({ error: "Their Google access has ended. Send them the link again." }); return; }
    const h = { Authorization: `Bearer ${token}` };
    const [ga, gsc] = await Promise.all([
      fetch("https://analyticsadmin.googleapis.com/v1beta/accountSummaries?pageSize=200", { headers: h }),
      fetch("https://www.googleapis.com/webmasters/v3/sites", { headers: h }),
    ]);
    const properties: { id: string; name: string; account: string }[] = [];
    if (ga.ok) {
      const d = (await ga.json()) as any;
      for (const a of d.accountSummaries ?? []) {
        for (const p of a.propertySummaries ?? []) {
          properties.push({ id: String(p.property).replace("properties/", ""), name: p.displayName ?? p.property, account: a.displayName ?? "" });
        }
      }
    }
    const sites: { url: string; level: string }[] = [];
    if (gsc.ok) {
      const d = (await gsc.json()) as any;
      for (const s of d.siteEntry ?? []) sites.push({ url: s.siteUrl, level: s.permissionLevel });
    }
    res.json({ properties, sites, gaOk: ga.ok, gscOk: gsc.ok });
  } catch (err) {
    req.log.error({ err }, "google analytics options failed");
    res.status(502).json({ error: "Could not reach Google" });
  }
});

router.post("/google-analytics/select", async (req: Request, res: Response) => {
  if (!isAuthed(req)) { res.status(401).json({ error: "Unauthorized" }); return; }
  const b = (req.body || {}) as Record<string, unknown>;
  const client = String(b["client"] ?? "");
  const ga4 = b["ga4Property"] ? String(b["ga4Property"]).replace(/[^0-9]/g, "") : null;
  const gsc = b["gscSite"] ? String(b["gscSite"]).slice(0, 300) : null;
  if (!client) { res.status(400).json({ error: "Client needed" }); return; }
  await ensureTable();
  await db.execute(sql`UPDATE google_client_tokens SET ga4_property = ${ga4}, gsc_site = ${gsc}, updated_at = NOW() WHERE client = ${client}`);
  res.json({ ok: true });
});

// Admin: the last 28 days
router.get("/google-analytics/report/:client", async (req: Request, res: Response) => {
  if (!isAuthed(req)) { res.status(401).json({ error: "Unauthorized" }); return; }
  try {
    const row = await getRow(String(req.params["client"]));
    if (!row) { res.status(404).json({ error: "This client has not connected Google yet" }); return; }
    const token = await freshToken(row);
    if (!token) { res.status(401).json({ error: "Their Google access has ended. Send them the link again." }); return; }
    const h = { Authorization: `Bearer ${token}`, "Content-Type": "application/json" };
    const out: any = { ga4: null, search: null };

    if (row.ga4_property) {
      const base = `https://analyticsdata.googleapis.com/v1beta/properties/${row.ga4_property}:runReport`;
      const range = [{ startDate: "28daysAgo", endDate: "yesterday" }];
      const [tot, ch, pg] = await Promise.all([
        fetch(base, { method: "POST", headers: h, body: JSON.stringify({ dateRanges: range, metrics: [{ name: "activeUsers" }, { name: "sessions" }, { name: "screenPageViews" }, { name: "newUsers" }] }) }),
        fetch(base, { method: "POST", headers: h, body: JSON.stringify({ dateRanges: range, dimensions: [{ name: "sessionDefaultChannelGroup" }], metrics: [{ name: "sessions" }], orderBys: [{ metric: { metricName: "sessions" }, desc: true }], limit: 6 }) }),
        fetch(base, { method: "POST", headers: h, body: JSON.stringify({ dateRanges: range, dimensions: [{ name: "pagePath" }], metrics: [{ name: "screenPageViews" }], orderBys: [{ metric: { metricName: "screenPageViews" }, desc: true }], limit: 8 }) }),
      ]);
      if (tot.ok) {
        const t = (await tot.json()) as any;
        const v = t.rows?.[0]?.metricValues ?? [];
        out.ga4 = {
          users: Number(v[0]?.value ?? 0),
          sessions: Number(v[1]?.value ?? 0),
          views: Number(v[2]?.value ?? 0),
          newUsers: Number(v[3]?.value ?? 0),
          channels: ch.ok ? (((await ch.json()) as any).rows ?? []).map((r: any) => ({ name: r.dimensionValues[0].value, sessions: Number(r.metricValues[0].value) })) : [],
          pages: pg.ok ? (((await pg.json()) as any).rows ?? []).map((r: any) => ({ path: r.dimensionValues[0].value, views: Number(r.metricValues[0].value) })) : [],
        };
      } else {
        out.ga4 = { error: "Google would not share this property. Check it is the right one." };
      }
    }

    if (row.gsc_site) {
      const end = new Date(Date.now() - 2 * 86400000).toISOString().slice(0, 10);
      const start = new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10);
      const url = `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(row.gsc_site)}/searchAnalytics/query`;
      const [tot, q] = await Promise.all([
        fetch(url, { method: "POST", headers: h, body: JSON.stringify({ startDate: start, endDate: end }) }),
        fetch(url, { method: "POST", headers: h, body: JSON.stringify({ startDate: start, endDate: end, dimensions: ["query"], rowLimit: 10 }) }),
      ]);
      if (tot.ok) {
        const t = (await tot.json()) as any;
        const r0 = t.rows?.[0] ?? {};
        out.search = {
          clicks: Math.round(r0.clicks ?? 0),
          impressions: Math.round(r0.impressions ?? 0),
          position: typeof r0.position === "number" ? Math.round(r0.position * 10) / 10 : null,
          queries: q.ok ? (((await q.json()) as any).rows ?? []).map((r: any) => ({ query: r.keys[0], clicks: Math.round(r.clicks), impressions: Math.round(r.impressions), position: Math.round(r.position * 10) / 10 })) : [],
        };
      } else {
        out.search = { error: "Google would not share this site. Check it is the right one." };
      }
    }
    res.json(out);
  } catch (err) {
    req.log.error({ err }, "google analytics report failed");
    res.status(502).json({ error: "Could not reach Google" });
  }
});

router.delete("/google-analytics/clients/:client", async (req: Request, res: Response) => {
  if (!isAuthed(req)) { res.status(401).json({ error: "Unauthorized" }); return; }
  await ensureTable();
  await db.execute(sql`DELETE FROM google_client_tokens WHERE client = ${String(req.params["client"])}`);
  res.json({ ok: true });
});

export default router;
