import { Router, type IRouter, type Request, type Response } from "express";
import { db } from "@workspace/db";
import { clientPresetsTable } from "@workspace/db/schema";
import { eq } from "drizzle-orm";
import { randomBytes } from "crypto";
import { matchPagesToPresets } from "../lib/fuzzyMatch.js";

const router: IRouter = Router();

const GRAPH = "https://graph.facebook.com/v19.0";

export interface PageEntry {
  id: string;
  name: string;
  accessToken: string;
  instagramAccountId: string | null;
  instagramUsername: string | null;
}

export interface PendingEntry {
  presetId?: number;
  mode?: "bulk" | "onboarding";
  presetToken?: string;
  pages: PageEntry[];
  expiresAt: number;
}

export const pendingPageSelections = new Map<string, PendingEntry>();

function getAppId(): string {
  const id = process.env["META_APP_ID"];
  if (!id) throw new Error("META_APP_ID environment variable is not set");
  return id;
}

function getAppSecret(): string {
  const secret = process.env["META_APP_SECRET"];
  if (!secret) throw new Error("META_APP_SECRET environment variable is not set");
  return secret;
}

function getBaseUrl(req: Request): string {
  const explicit = process.env["PUBLIC_BASE_URL"];
  if (explicit) return explicit.replace(/\/+$/, "");
  return `${req.protocol}://${req.get("host")}`;
}

router.get("/meta/auth/start", (req: Request, res: Response) => {
  const presetId = Number(req.query["presetId"]);
  if (!presetId || isNaN(presetId)) {
    res.status(400).send("presetId required");
    return;
  }
  try {
    const appId = getAppId();
    const baseUrl = getBaseUrl(req);
    const redirectUri = `${baseUrl}/api/meta/auth/callback`;
    const state = Buffer.from(
      JSON.stringify({ presetId, business: req.query.business === "1", nonce: randomBytes(8).toString("hex") })
    ).toString("base64url");
    const scopes = [
      "instagram_basic",
      "instagram_content_publish",
      "instagram_manage_comments",
      "pages_read_engagement",
      "pages_show_list",
      "pages_manage_posts",
      "pages_manage_metadata",
      // Pages that live inside a Business portfolio (task access only) do not appear in /me/accounts. Opt in with ?business=1.
      ...(req.query.business === "1" ? ["business_management"] : []),
      // Inbox (DMs) and Hammered performance need these. Opt in with ?extended=1 so the normal connect cannot break if Meta rejects them.
      ...(req.query.extended === "1" ? ["instagram_manage_messages", "instagram_manage_insights", "pages_messaging"] : []),
    ].join(",");
    const url =
      `https://www.facebook.com/dialog/oauth` +
      `?client_id=${appId}` +
      `&redirect_uri=${encodeURIComponent(redirectUri)}` +
      `&scope=${scopes}` +
      `&state=${state}` +
      `&response_type=code`;
    res.redirect(url);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    res.status(500).send(`Configuration error: ${msg}`);
  }
});

router.get("/meta/auth/bulk-start", (req: Request, res: Response) => {
  try {
    const appId = getAppId();
    const baseUrl = getBaseUrl(req);
    const redirectUri = `${baseUrl}/api/meta/auth/callback`;
    const state = Buffer.from(
      JSON.stringify({ mode: "bulk", business: req.query.business === "1", nonce: randomBytes(8).toString("hex") })
    ).toString("base64url");
    const scopes = [
      "instagram_basic",
      "instagram_content_publish",
      "instagram_manage_comments",
      "pages_read_engagement",
      "pages_show_list",
      "pages_manage_posts",
      "pages_manage_metadata",
      // Pages that live inside a Business portfolio (task access only) do not appear in /me/accounts. Opt in with ?business=1.
      ...(req.query.business === "1" ? ["business_management"] : []),
      // Inbox (DMs) and Hammered performance need these. Opt in with ?extended=1 so the normal connect cannot break if Meta rejects them.
      ...(req.query.extended === "1" ? ["instagram_manage_messages", "instagram_manage_insights", "pages_messaging"] : []),
    ].join(",");
    const url =
      `https://www.facebook.com/dialog/oauth` +
      `?client_id=${appId}` +
      `&redirect_uri=${encodeURIComponent(redirectUri)}` +
      `&scope=${scopes}` +
      `&state=${state}` +
      `&response_type=code`;
    res.redirect(url);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    res.status(500).send(`Configuration error: ${msg}`);
  }
});

router.get("/meta/auth/callback", async (req: Request, res: Response) => {
  const code = req.query["code"] as string | undefined;
  const stateRaw = req.query["state"] as string | undefined;
  const oauthError = req.query["error"] as string | undefined;
  const baseUrl = getBaseUrl(req);
  const front = `${baseUrl}/oauth/meta/result`;
  const redirectUri = `${baseUrl}/api/meta/auth/callback`;

  // Log everything Facebook sent back — this is the primary diagnostic tool
  req.log.info({
    allQueryKeys: Object.keys(req.query),
    hasCode: !!code,
    codePrefix: code ? `${code.slice(0, 10)}…` : null,
    hasState: !!stateRaw,
    stateSample: stateRaw ? stateRaw.slice(0, 40) : null,
    oauthError: oauthError ?? null,
    oauthErrorReason: (req.query["error_reason"] as string) ?? null,
    oauthErrorDescription: (req.query["error_description"] as string) ?? null,
    redirectUriBuilt: redirectUri,
    host: req.get("host"),
    baseUrl,
  }, "meta/auth/callback hit");

  // Parse state early so every error branch can route to the right destination
  let stateObj: { presetId?: unknown; mode?: string; nonce?: string; token?: string; business?: boolean } = {};
  let isOnboarding = false;
  let onboardingPresetToken: string | undefined;
  let onboardFront = "";

  if (stateRaw) {
    try {
      stateObj = JSON.parse(Buffer.from(stateRaw, "base64url").toString()) as typeof stateObj;
      isOnboarding = stateObj.mode === "onboarding";
      onboardingPresetToken = stateObj.token;
      if (isOnboarding && onboardingPresetToken) {
        onboardFront = `${baseUrl}/onboard/${onboardingPresetToken}`;
      }
      req.log.info({ mode: stateObj.mode, hasPresetId: !!stateObj.presetId, hasToken: !!stateObj.token }, "state decoded");
    } catch {
      req.log.warn({ stateSample: stateRaw.slice(0, 40) }, "state decode failed — not valid base64url JSON");
    }
  }

  // Route any error to the right page (onboarding or internal), preserving context
  function routeError(msg: string) {
    req.log.warn({ msg, isOnboarding, hasOnboardFront: !!onboardFront }, "routing OAuth error");
    if (isOnboarding && onboardFront) {
      res.redirect(`${onboardFront}?error=${encodeURIComponent(msg)}`);
    } else {
      res.redirect(`${front}?error=${encodeURIComponent(msg)}`);
    }
  }

  if (oauthError) {
    req.log.warn({ oauthError }, "Facebook returned OAuth error");
    routeError(oauthError);
    return;
  }

  if (!code) {
    req.log.warn({ stateRaw: stateRaw?.slice(0, 40) }, "callback received with no code — possible redirect_uri mismatch or cancelled flow");
    routeError("missing_code");
    return;
  }

  if (!stateRaw) {
    req.log.warn({ hasCode: !!code }, "callback received with no state");
    routeError("missing_state");
    return;
  }

  const isBulk = stateObj.mode === "bulk";
  let presetId = 0;

  if (!isBulk && !isOnboarding) {
    presetId = Number(stateObj.presetId);
    if (!presetId || isNaN(presetId)) {
      routeError("invalid_state");
      return;
    }
  }

  if (isOnboarding && !onboardingPresetToken) {
    routeError("invalid_state");
    return;
  }

  try {
    const appId = getAppId();
    const appSecret = getAppSecret();
    req.log.info({ redirectUri, appId, isBulk, isOnboarding }, "exchanging code for token");

    const tokenRes = await fetch(
      `${GRAPH}/oauth/access_token` +
        `?client_id=${appId}` +
        `&redirect_uri=${encodeURIComponent(redirectUri)}` +
        `&client_secret=${appSecret}` +
        `&code=${code}`
    );
    const tokenData = (await tokenRes.json()) as { access_token?: string; error?: { message: string } };
    if (!tokenRes.ok || !tokenData.access_token) {
      throw new Error(tokenData.error?.message ?? "Token exchange failed");
    }

    const longRes = await fetch(
      `${GRAPH}/oauth/access_token` +
        `?grant_type=fb_exchange_token` +
        `&client_id=${appId}` +
        `&client_secret=${appSecret}` +
        `&fb_exchange_token=${tokenData.access_token}`
    );
    const longData = (await longRes.json()) as { access_token?: string };
    const longToken = longData.access_token ?? tokenData.access_token;

    // Fetch ALL pages with pagination — Facebook defaults to 25 per page
    type RawPage = { id: string; name: string; access_token: string };
    type PagesResponse = {
      data?: RawPage[];
      error?: { message: string; code?: number; type?: string };
      paging?: { cursors?: { before?: string; after?: string }; next?: string };
    };

    const allRawPages: RawPage[] = [];
    let nextUrl: string | null =
      `${GRAPH}/me/accounts?access_token=${longToken}&fields=id,name,access_token&limit=100`;
    let pagesFetchPage = 0;

    while (nextUrl) {
      pagesFetchPage += 1;
      const pagesRes = await fetch(nextUrl);
      const pagesData = (await pagesRes.json()) as PagesResponse;

      req.log.info({
        fetchPage: pagesFetchPage,
        status: pagesRes.status,
        dataCount: pagesData.data?.length ?? 0,
        hasPagingNext: !!pagesData.paging?.next,
        afterCursor: pagesData.paging?.cursors?.after ?? null,
        apiError: pagesData.error ?? null,
        pageNames: pagesData.data?.map((p) => p.name) ?? [],
      }, "Raw /me/accounts page fetch");

      if (!pagesRes.ok || !pagesData.data) {
        throw new Error(pagesData.error?.message ?? "Failed to fetch pages");
      }

      allRawPages.push(...pagesData.data);

      // Follow cursor-based next page if present
      nextUrl = pagesData.paging?.next ?? null;
    }

    // Optional: also pull Pages that sit inside Business portfolios (owned or client pages).
    if (stateObj.business) {
      try {
        const known = new Set(allRawPages.map((p) => p.id));
        const bizRes = await fetch(`${GRAPH}/me/businesses?fields=id,name&limit=100&access_token=${longToken}`);
        const bizData = (await bizRes.json()) as { data?: { id: string; name: string }[]; error?: { message: string } };
        req.log.info({ status: bizRes.status, count: bizData.data?.length ?? 0, apiError: bizData.error ?? null }, "Business portfolios fetched");
        const edgeJobs: Promise<RawPage[]>[] = [];
        for (const biz of bizData.data ?? []) {
          for (const edge of ["owned_pages", "client_pages"]) {
            edgeJobs.push((async () => {
              const found: RawPage[] = [];
              let url: string | null = `${GRAPH}/${biz.id}/${edge}?fields=id,name,access_token&limit=100&access_token=${longToken}`;
              let guard = 0;
              while (url && guard < 10) {
                guard += 1;
                const r = await fetch(url);
                const d = (await r.json()) as PagesResponse;
                if (!r.ok || !d.data) {
                  req.log.warn({ biz: biz.name, edge, apiError: d.error ?? null }, "Business pages fetch failed");
                  break;
                }
                found.push(...d.data);
                url = d.paging?.next ?? null;
              }
              return found;
            })().catch(() => [] as RawPage[]));
          }
        }
        // Run every portfolio in parallel so the callback stays well inside the proxy timeout.
        const results = await Promise.all(edgeJobs);
        const needToken: RawPage[] = [];
        for (const list of results) {
          for (const p of list) {
            if (known.has(p.id)) continue;
            known.add(p.id);
            if (p.access_token) allRawPages.push(p);
            else needToken.push(p);
          }
        }
        // Business-owned Pages usually come back without a token on the portfolio edge; ask for it on the Page itself.
        const resolved = await Promise.all(
          needToken.map(async (p) => {
            try {
              const r = await fetch(`${GRAPH}/${p.id}?fields=id,name,access_token&access_token=${longToken}`);
              const d = (await r.json()) as { id?: string; name?: string; access_token?: string };
              return d.access_token ? ({ id: p.id, name: d.name ?? p.name, access_token: d.access_token } as RawPage) : null;
            } catch {
              return null;
            }
          })
        );
        for (const p of resolved) if (p) allRawPages.push(p);
        req.log.info({ businessPagesWithoutToken: needToken.length, tokenResolved: resolved.filter(Boolean).length }, "Business page tokens resolved");
        req.log.info({ totalAfterBusiness: allRawPages.length }, "Pages after adding Business portfolio pages");
      } catch (bizErr) {
        req.log.warn({ err: bizErr instanceof Error ? bizErr.message : String(bizErr) }, "Business pages fetch threw; continuing with /me/accounts only");
      }
    }

    req.log.info({
      totalPagesFromFacebook: allRawPages.length,
      fetchBatches: pagesFetchPage,
      allPageNames: allRawPages.map((p) => p.name),
    }, "All Facebook pages fetched (full paginated list)");

    if (allRawPages.length === 0) {
      if (isBulk) {
        res.redirect(`${baseUrl}/presets/bulk-connect/review?error=no_pages`);
      } else if (isOnboarding) {
        res.redirect(`${onboardFront}?error=no_pages`);
      } else {
        res.redirect(`${front}?error=no_pages&presetId=${presetId}`);
      }
      return;
    }

    const pages: PageEntry[] = await Promise.all(
      allRawPages.map(async (page) => {
        // Fetch both instagram_business_account (Business) and connected_instagram_account (Creator fallback)
        const igRes = await fetch(
          `${GRAPH}/${page.id}?fields=instagram_business_account,connected_instagram_account&access_token=${page.access_token}`
        );
        const igRawBody = await igRes.text();

        let igData: {
          instagram_business_account?: { id: string };
          connected_instagram_account?: { id: string };
          error?: { message: string; type: string; code: number };
        } = {};
        try { igData = JSON.parse(igRawBody); } catch { /* ignore parse failure */ }

        if (!igRes.ok) {
          req.log.warn({
            pageId: page.id,
            pageName: page.name,
            igFetchStatus: igRes.status,
            igFetchBody: igRawBody.slice(0, 500),
          }, "IG business account fetch returned non-OK status");
        } else {
          req.log.info({
            pageId: page.id,
            pageName: page.name,
            hasBusinessAccount: !!igData.instagram_business_account,
            businessAccountId: igData.instagram_business_account?.id ?? null,
            hasConnectedAccount: !!igData.connected_instagram_account,
            connectedAccountId: igData.connected_instagram_account?.id ?? null,
            apiError: igData.error ?? null,
          }, "IG business account fetch result");
        }

        // Business account takes priority; fall back to connected (Creator) account
        const igId =
          igData.instagram_business_account?.id ??
          igData.connected_instagram_account?.id ??
          null;

        let instagramUsername: string | null = null;
        if (igId) {
          try {
            const igUserRes = await fetch(
              `${GRAPH}/${igId}?fields=username,name&access_token=${page.access_token}`
            );
            const igUserRawBody = await igUserRes.text();
            let igUserData: { username?: string; name?: string; error?: { message: string } } = {};
            try { igUserData = JSON.parse(igUserRawBody); } catch { /* ignore */ }

            if (!igUserRes.ok) {
              req.log.warn({
                igId, pageId: page.id,
                igUserFetchStatus: igUserRes.status,
                igUserFetchBody: igUserRawBody.slice(0, 300),
              }, "IG username fetch returned non-OK status");
            } else {
              instagramUsername = igUserData.username ?? null;
              req.log.info({
                igId, pageId: page.id,
                instagramUsername,
                apiError: igUserData.error ?? null,
              }, "IG username fetch result");
            }
          } catch (err: unknown) {
            req.log.warn({ igId, pageId: page.id, err }, "IG username fetch threw unexpectedly");
          }
        }

        req.log.info({
          pageId: page.id,
          pageName: page.name,
          igId,
          instagramUsername,
        }, "Page IG resolution complete");

        return {
          id: page.id,
          name: page.name,
          accessToken: page.access_token,
          instagramAccountId: igId,
          instagramUsername,
        };
      })
    );

    if (isBulk) {
      const key = randomBytes(16).toString("hex");
      pendingPageSelections.set(key, { mode: "bulk", pages, expiresAt: Date.now() + 10 * 60 * 1000 });
      res.redirect(`${baseUrl}/presets/bulk-connect/review?key=${key}`);
      return;
    }

    if (isOnboarding) {
      const [preset] = await db
        .select({ id: clientPresetsTable.id })
        .from(clientPresetsTable)
        .where(eq(clientPresetsTable.clientPortalToken, onboardingPresetToken!));
      if (!preset) {
        res.redirect(`${onboardFront}?error=invalid_token`);
        return;
      }
      if (pages.length === 1) {
        const page = pages[0]!;
        await db
          .update(clientPresetsTable)
          .set({
            metaPageAccessToken: page.accessToken,
            metaFacebookPageId: page.id,
            metaFacebookPageName: page.name,
            metaInstagramAccountId: page.instagramAccountId,
            metaInstagramUsername: page.instagramUsername,
            onboardingConnectedAt: new Date(),
          })
          .where(eq(clientPresetsTable.id, preset.id));
        res.redirect(`${onboardFront}/success`);
        return;
      }
      const key = randomBytes(16).toString("hex");
      pendingPageSelections.set(key, {
        mode: "onboarding",
        presetToken: onboardingPresetToken!,
        pages,
        expiresAt: Date.now() + 10 * 60 * 1000,
      });
      res.redirect(`${onboardFront}/choose-page?key=${key}`);
      return;
    }

    if (pages.length === 1) {
      const page = pages[0]!;
      req.log.info({
        presetId,
        pageId: page.id,
        pageName: page.name,
        instagramAccountId: page.instagramAccountId,
        instagramUsername: page.instagramUsername,
      }, "Saving single-page Meta connection to preset");
      await db
        .update(clientPresetsTable)
        .set({
          metaPageAccessToken: page.accessToken,
          metaFacebookPageId: page.id,
          metaFacebookPageName: page.name,
          metaInstagramAccountId: page.instagramAccountId,
          metaInstagramUsername: page.instagramUsername,
        })
        .where(eq(clientPresetsTable.id, presetId));
      req.log.info({ presetId, instagramAccountId: page.instagramAccountId }, "Single-page Meta connection saved");
      res.redirect(
        `${front}?success=1&presetId=${presetId}` +
          `&pageName=${encodeURIComponent(page.name)}` +
          `&hasInstagram=${page.instagramAccountId ? "1" : "0"}`
      );
      return;
    }

    const key = randomBytes(16).toString("hex");
    pendingPageSelections.set(key, { presetId, pages, expiresAt: Date.now() + 5 * 60 * 1000 });
    res.redirect(`${front}?select=1&key=${key}&presetId=${presetId}`);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    req.log.error({ err, msg, isBulk, isOnboarding }, "meta/auth/callback unhandled error");
    if (isBulk) {
      res.redirect(`${baseUrl}/presets/bulk-connect/review?error=${encodeURIComponent(msg)}`);
    } else {
      routeError(msg);
    }
  }
});

router.get("/meta/auth/pages", (req: Request, res: Response) => {
  const key = req.query["key"] as string | undefined;
  if (!key) {
    res.status(400).json({ error: "key required" });
    return;
  }
  const entry = pendingPageSelections.get(key);
  if (!entry || entry.expiresAt < Date.now()) {
    pendingPageSelections.delete(key);
    res.status(404).json({ error: "expired" });
    return;
  }
  res.json({
    presetId: entry.presetId,
    pages: entry.pages.map((p) => ({ id: p.id, name: p.name, hasInstagram: !!p.instagramAccountId })),
  });
});

router.post("/meta/auth/select-page", async (req: Request, res: Response) => {
  const { key, pageId } = req.body as { key?: string; pageId?: string };
  if (!key || !pageId) {
    res.status(400).json({ error: "key and pageId required" });
    return;
  }
  const entry = pendingPageSelections.get(key);
  if (!entry || entry.expiresAt < Date.now()) {
    pendingPageSelections.delete(key);
    res.status(404).json({ error: "expired" });
    return;
  }
  const page = entry.pages.find((p) => p.id === pageId);
  if (!page) {
    res.status(400).json({ error: "page not found" });
    return;
  }
  req.log.info({
    presetId: entry.presetId,
    pageId: page.id,
    pageName: page.name,
    instagramAccountId: page.instagramAccountId,
    instagramUsername: page.instagramUsername,
  }, "Saving selected-page Meta connection to preset");
  await db
    .update(clientPresetsTable)
    .set({
      metaPageAccessToken: page.accessToken,
      metaFacebookPageId: page.id,
      metaFacebookPageName: page.name,
      metaInstagramAccountId: page.instagramAccountId,
      metaInstagramUsername: page.instagramUsername,
    })
    .where(eq(clientPresetsTable.id, entry.presetId!));
  req.log.info({ presetId: entry.presetId, instagramAccountId: page.instagramAccountId }, "Selected-page Meta connection saved");
  pendingPageSelections.delete(key);
  res.json({
    success: true,
    pageName: page.name,
    presetId: entry.presetId,
    hasInstagram: !!page.instagramAccountId,
  });
});

// System user route: reads every page the business system user can see (clinic pages shared to the business
// portfolio) using its never-expiring token, then opens the same review screen as the Facebook login route.
// It never touches a saved preset until the review screen is saved, and the token is never sent back to the browser.
router.post("/meta/auth/system-user-start", async (req: Request, res: Response) => {
  const appPassword = process.env["APP_PASSWORD"];
  if (appPassword) {
    const provided = (req.headers["x-app-password"] as string | undefined)?.trim().toLowerCase();
    if (provided !== appPassword.trim().toLowerCase()) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }
  }

  const bodyToken = (req.body as { token?: string } | undefined)?.token;
  const token = (bodyToken || process.env["META_SYSTEM_USER_TOKEN"] || "").trim();
  if (!token) {
    res.status(400).json({ error: "No system user token supplied. Paste it in, or set META_SYSTEM_USER_TOKEN." });
    return;
  }

  try {
    const pages: PageEntry[] = [];
    let url: string | null =
      `${GRAPH}/me/accounts?fields=id,name,access_token,instagram_business_account{id,username}&limit=100&access_token=${encodeURIComponent(token)}`;
    let guard = 0;
    while (url && guard < 10) {
      guard++;
      const r = await fetch(url);
      const data = (await r.json()) as {
        data?: Array<{
          id: string;
          name: string;
          access_token?: string;
          instagram_business_account?: { id: string; username?: string };
        }>;
        paging?: { next?: string };
        error?: { message?: string };
      };
      if (data.error) {
        res.status(400).json({ error: `Meta said: ${data.error.message ?? "unknown error"}` });
        return;
      }
      for (const p of data.data ?? []) {
        if (!p.access_token) continue;
        pages.push({
          id: p.id,
          name: p.name,
          accessToken: p.access_token,
          instagramAccountId: p.instagram_business_account?.id ?? null,
          instagramUsername: p.instagram_business_account?.username ?? null,
        });
      }
      url = data.paging?.next ?? null;
    }

    if (pages.length === 0) {
      res.status(404).json({ error: "The system user can not see any pages yet. Share a page to the portfolio and assign it to the system user." });
      return;
    }

    const key = randomBytes(16).toString("hex");
    pendingPageSelections.set(key, { mode: "bulk", pages, expiresAt: Date.now() + 10 * 60 * 1000 });
    res.json({
      key,
      count: pages.length,
      pages: pages.map((p) => ({ id: p.id, name: p.name, hasInstagram: !!p.instagramAccountId, instagramUsername: p.instagramUsername })),
      reviewPath: `/presets/bulk-connect/review?key=${key}`,
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    res.status(500).json({ error: msg });
  }
});

// A plain paste page for the system user token, so it can be copied straight from Meta without passing through anyone else.
router.get("/meta/auth/system-user", (_req: Request, res: Response) => {
  res.type("html").send(`<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Connect pages</title>
<style>body{font-family:system-ui,sans-serif;max-width:560px;margin:40px auto;padding:0 16px;color:#111}input,button{font-size:16px;padding:12px;width:100%;box-sizing:border-box;margin-top:10px}button{background:#e6007e;color:#fff;border:0;border-radius:8px;cursor:pointer}#msg{margin-top:16px;line-height:1.5}</style></head>
<body><h2>Connect pages</h2><p>Paste the system user token from Meta, then press the button. It is checked and used once, and it is not shown back to you.</p>
<input id="t" type="password" placeholder="Paste token here" autocomplete="off"><button id="go">Read my pages</button><div id="msg"></div>
<script>
var pw=""; try{pw=localStorage.getItem("cybersuite-pw")||"";}catch(e){}
document.getElementById("go").onclick=async function(){
  var m=document.getElementById("msg"); var t=document.getElementById("t").value.trim();
  if(!t){m.textContent="Please paste the token first.";return;}
  m.textContent="Checking with Meta...";
  try{
    var r=await fetch("/api/meta/auth/system-user-start",{method:"POST",headers:{"Content-Type":"application/json","x-app-password":pw},body:JSON.stringify({token:t})});
    var d=await r.json();
    document.getElementById("t").value="";
    if(!r.ok){m.textContent=d.error||"Something went wrong.";return;}
    m.textContent="Found "+d.count+" page(s). Opening the review screen...";
    location.href=d.reviewPath;
  }catch(e){m.textContent="Could not reach the server.";}
};
</script></body></html>`);
});

router.get("/meta/auth/bulk-pending", async (req: Request, res: Response) => {
  const key = req.query["key"] as string | undefined;
  if (!key) {
    res.status(400).json({ error: "key required" });
    return;
  }
  const entry = pendingPageSelections.get(key);
  if (!entry || entry.expiresAt < Date.now()) {
    pendingPageSelections.delete(key);
    res.status(404).json({ error: "Session expired. Please reconnect via Facebook." });
    return;
  }
  if (entry.mode !== "bulk") {
    res.status(400).json({ error: "Not a bulk session" });
    return;
  }

  const allPresets = await db
    .select({ id: clientPresetsTable.id, name: clientPresetsTable.name, metaFacebookPageId: clientPresetsTable.metaFacebookPageId })
    .from(clientPresetsTable)
    .orderBy(clientPresetsTable.name);

  const presetsForMatch = allPresets.map((p) => ({ id: p.id, name: p.name }));
  const matched = matchPagesToPresets(entry.pages, presetsForMatch);

  const presetMap = new Map(allPresets.map((p) => [p.id, p]));

  const pages = matched.map((p) => ({
    id: p.id,
    name: p.name,
    hasInstagram: !!p.instagramAccountId,
    suggestedPresetId: p.suggestedPresetId,
    matchScore: p.matchScore,
    existingConnection: p.suggestedPresetId
      ? !!(presetMap.get(p.suggestedPresetId)?.metaFacebookPageId)
      : false,
  }));

  const presets = allPresets.map((p) => ({
    id: p.id,
    name: p.name,
    alreadyConnected: !!p.metaFacebookPageId,
  }));

  res.json({ pages, presets });
});

router.post("/meta/auth/bulk-save", async (req: Request, res: Response) => {
  const { key, assignments } = req.body as {
    key?: string;
    assignments?: Array<{ pageId: string; presetId: number }>;
  };

  if (!key || !assignments || !Array.isArray(assignments)) {
    res.status(400).json({ error: "key and assignments required" });
    return;
  }

  const entry = pendingPageSelections.get(key);
  if (!entry || entry.expiresAt < Date.now()) {
    pendingPageSelections.delete(key);
    res.status(404).json({ error: "Session expired. Please reconnect via Facebook." });
    return;
  }
  if (entry.mode !== "bulk") {
    res.status(400).json({ error: "Not a bulk session" });
    return;
  }

  const presetIds = assignments.map((a) => a.presetId);
  const uniquePresetIds = new Set(presetIds);
  if (uniquePresetIds.size !== presetIds.length) {
    res.status(400).json({ error: "Duplicate preset assignments detected. Each preset can only be linked to one page." });
    return;
  }

  let saved = 0;
  const failedDetails: string[] = [];

  for (const assignment of assignments) {
    const page = entry.pages.find((p) => p.id === assignment.pageId);
    if (!page) {
      failedDetails.push(`Page ${assignment.pageId} not found in session`);
      continue;
    }
    try {
      await db
        .update(clientPresetsTable)
        .set({
          metaPageAccessToken: page.accessToken,
          metaFacebookPageId: page.id,
          metaFacebookPageName: page.name,
          metaInstagramAccountId: page.instagramAccountId,
          metaInstagramUsername: page.instagramUsername,
        })
        .where(eq(clientPresetsTable.id, assignment.presetId));
      saved++;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      failedDetails.push(`Preset ${assignment.presetId}: ${msg}`);
    }
  }

  pendingPageSelections.delete(key);
  res.json({ saved, failed: failedDetails.length, failedDetails });
});

export default router;
