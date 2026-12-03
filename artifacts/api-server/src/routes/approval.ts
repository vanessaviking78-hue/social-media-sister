import { Router, type IRouter, type Request, type Response, type NextFunction } from "express";
import { renderApprovalOg } from "../lib/approvalOg";
import { db } from "@workspace/db";
import { approvalBatchesTable, approvalImagesTable } from "@workspace/db/schema";
import { eq, and, desc } from "drizzle-orm";
import { randomBytes } from "crypto";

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

router.post("/approval/batches", requireAuth, async (req, res) => {
  try {
    const { name, clientName, presetId, imageUrls, expiryDays, alreadyApproved } = req.body as {
      name: string;
      clientName?: string;
      presetId?: number;
      imageUrls: string[];
      expiryDays?: number;
      alreadyApproved?: boolean; // photos filed straight into the client's library, no client sign off needed
    };

    if (!name || !imageUrls?.length) {
      return res.status(400).json({ error: "Name and at least one image URL required" });
    }

    const token = randomBytes(6).toString("hex");
    const expiresAt = expiryDays ? new Date(Date.now() + expiryDays * 24 * 60 * 60 * 1000) : null;

    const [batch] = await db.insert(approvalBatchesTable).values({
      name,
      clientName: clientName || "",
      presetId: presetId || null,
      token,
      expiresAt,
      status: alreadyApproved ? "reviewed" : "pending",
    }).returning();

    const images = await db.insert(approvalImagesTable).values(
      imageUrls.map((url) => ({
        batchId: batch.id,
        imageUrl: url,
        status: alreadyApproved ? "approved" : "pending",
        clientNote: "",
      }))
    ).returning();

    res.json({ batch, images });
  } catch (err: any) {
    console.error("Create approval batch error:", err);
    res.status(500).json({ error: err.message || "Failed to create batch" });
  }
});

router.get("/approval/batches", requireAuth, async (_req, res) => {
  try {
    const batches = await db.select().from(approvalBatchesTable).orderBy(desc(approvalBatchesTable.createdAt));

    const batchesWithImages = await Promise.all(
      batches.map(async (batch) => {
        const images = await db.select().from(approvalImagesTable).where(eq(approvalImagesTable.batchId, batch.id));
        const approved = images.filter((i) => i.status === "approved").length;
        const rejected = images.filter((i) => i.status === "rejected").length;
        const pending = images.filter((i) => i.status === "pending").length;
        return { ...batch, imageCount: images.length, approved, rejected, pending };
      })
    );

    res.json(batchesWithImages);
  } catch (err: any) {
    console.error("List approval batches error:", err);
    res.status(500).json({ error: err.message || "Failed to list batches" });
  }
});

router.get("/approval/batches/:id", requireAuth, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ error: "Invalid batch ID" });
    const [batch] = await db.select().from(approvalBatchesTable).where(eq(approvalBatchesTable.id, id));
    if (!batch) return res.status(404).json({ error: "Batch not found" });

    const images = await db.select().from(approvalImagesTable).where(eq(approvalImagesTable.batchId, batch.id));
    const rewritten = images.map((img) => ({ ...img, imageUrl: rewriteImageUrl(img.imageUrl, req) }));
    res.json({ ...batch, images: rewritten });
  } catch (err: any) {
    console.error("Get approval batch error:", err);
    res.status(500).json({ error: err.message || "Failed to get batch" });
  }
});

router.delete("/approval/batches/:id", requireAuth, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ error: "Invalid batch ID" });
    const [existing] = await db.select({ id: approvalBatchesTable.id }).from(approvalBatchesTable).where(eq(approvalBatchesTable.id, id));
    if (!existing) return res.status(404).json({ error: "Batch not found" });
    await db.delete(approvalImagesTable).where(eq(approvalImagesTable.batchId, id));
    await db.delete(approvalBatchesTable).where(eq(approvalBatchesTable.id, id));
    res.json({ success: true });
  } catch (err: any) {
    console.error("Delete approval batch error:", err);
    res.status(500).json({ error: err.message || "Failed to delete batch" });
  }
});

const squashName = (v: string | null | undefined) => (v || "").toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]/g, "");

// Link preview picture for a client approval link: "<CLIENT NAME> IMAGE APPROVAL".
router.get("/approval/og/:file", async (req, res) => {
  try {
    const token = String(req.params.file).replace(/\.(jpg|png)$/i, "");
    const [batch] = await db.select().from(approvalBatchesTable).where(eq(approvalBatchesTable.token, token));
    const jpg = await renderApprovalOg(batch?.clientName || "");
    res.set("Content-Type", "image/jpeg").set("Cache-Control", "public, max-age=3600").send(jpg);
  } catch {
    res.status(500).end();
  }
});

router.get("/approval/public/:token", async (req, res) => {
  try {
    const { token } = req.params;
    const [batch] = await db.select().from(approvalBatchesTable).where(eq(approvalBatchesTable.token, token));
    if (!batch) return res.status(404).json({ error: "Approval link not found" });

    if (batch.expiresAt && new Date() > batch.expiresAt) {
      return res.status(410).json({ error: "This approval link has expired" });
    }

    // ?all=1 shows every photo for this client across all their batches, on one link.
    if (req.query.all === "1") {
      const mine = squashName(batch.clientName);
      const batches = (await db.select().from(approvalBatchesTable)).filter((b) => squashName(b.clientName) === mine);
      const ids = new Set(batches.map((b) => b.id));
      const imgs = (await db.select().from(approvalImagesTable)).filter((i) => ids.has(i.batchId)).sort((a, b) => a.id - b.id);
      return res.json({ name: `${batch.clientName} photos`, clientName: batch.clientName, status: batch.status, images: imgs.map((img) => ({ ...img, imageUrl: rewriteImageUrl(img.imageUrl, req) })) });
    }

    const images = await db.select().from(approvalImagesTable).where(eq(approvalImagesTable.batchId, batch.id));
    const rewritten = images.map((img) => ({ ...img, imageUrl: rewriteImageUrl(img.imageUrl, req) }));
    res.json({ name: batch.name, clientName: batch.clientName, status: batch.status, images: rewritten });
  } catch (err: any) {
    console.error("Public approval fetch error:", err);
    res.status(500).json({ error: err.message || "Failed to load approval" });
  }
});

router.put("/approval/public/:token/images/:imageId", async (req, res) => {
  try {
    const { token, imageId } = req.params;
    const parsedImageId = parseInt(imageId);
    if (isNaN(parsedImageId)) return res.status(400).json({ error: "Invalid image ID" });

    const { status, clientNote } = req.body as { status: "approved" | "rejected"; clientNote?: string };

    if (!["approved", "rejected"].includes(status)) {
      return res.status(400).json({ error: "Status must be 'approved' or 'rejected'" });
    }

    const [batch] = await db.select().from(approvalBatchesTable).where(eq(approvalBatchesTable.token, token));
    if (!batch) return res.status(404).json({ error: "Approval link not found" });

    if (batch.expiresAt && new Date() > batch.expiresAt) {
      return res.status(410).json({ error: "This approval link has expired" });
    }

    // An image may belong to any batch of the same client (the one-link-per-client review).
    const [img] = await db.select().from(approvalImagesTable).where(eq(approvalImagesTable.id, parsedImageId));
    const [imgBatch] = img ? await db.select().from(approvalBatchesTable).where(eq(approvalBatchesTable.id, img.batchId)) : [];
    const allowed = !!img && !!imgBatch && (img.batchId === batch.id || (req.query.all === "1" && squashName(imgBatch.clientName) === squashName(batch.clientName)));
    if (!allowed) return res.status(404).json({ error: "Image not found" });
    const [updated] = await db.update(approvalImagesTable)
      .set({ status, clientNote: clientNote || "", updatedAt: new Date() })
      .where(eq(approvalImagesTable.id, parsedImageId))
      .returning();

    if (!updated) return res.status(404).json({ error: "Image not found" });

    const allImages = await db.select().from(approvalImagesTable).where(eq(approvalImagesTable.batchId, batch.id));
    const allReviewed = allImages.every((i) => i.status !== "pending");
    if (allReviewed) {
      await db.update(approvalBatchesTable).set({ status: "reviewed" }).where(eq(approvalBatchesTable.id, batch.id));
    }

    res.json(updated);
  } catch (err: any) {
    console.error("Update approval image error:", err);
    res.status(500).json({ error: err.message || "Failed to update image" });
  }
});

function rewriteImageUrl(imageUrl: string, req: import("express").Request): string {
  try {
    const parsed = new URL(imageUrl);
    const pathMatch = parsed.pathname.match(/\/api\/content\/images\/carousel-images\/.+/);
    if (pathMatch) {
      const currentHost = (req.headers["x-forwarded-host"] as string) || req.headers.host || parsed.host;
      const protocol = (req.headers["x-forwarded-proto"] as string) || req.protocol || "https";
      return `${protocol}://${currentHost}${pathMatch[0]}`;
    }
  } catch {}
  return imageUrl;
}

router.get("/approval/approved-images", requireAuth, async (req, res) => {
  try {
    const clientName = req.query.clientName as string || "";
    const batches = await db.select().from(approvalBatchesTable);
    const norm = (v: string | null | undefined) => (v || "").trim().toLowerCase();
    const target = norm(clientName);
    const relevantBatches = clientName
      ? batches.filter((b) => norm(b.clientName) === target)
      : batches;

    const allApproved: { id: number; imageUrl: string; batchName: string; clientName: string; presetId: number | null }[] = [];
    for (const batch of relevantBatches) {
      const images = await db.select().from(approvalImagesTable)
        .where(and(eq(approvalImagesTable.batchId, batch.id), eq(approvalImagesTable.status, "approved")));
      for (const img of images) {
        allApproved.push({ id: img.id, imageUrl: rewriteImageUrl(img.imageUrl, req), batchName: batch.name, clientName: batch.clientName, presetId: batch.presetId ?? null });
      }
    }

    res.set("Cache-Control", "no-store");
    res.json(allApproved);
  } catch (err: any) {
    console.error("List approved images error:", err);
    res.status(500).json({ error: err.message || "Failed to list approved images" });
  }
});

// Removes one approved image for good, from the Approved Photos picker.
router.delete("/approval/images/:id", requireAuth, async (req, res) => {
  try {
    const id = parseInt(String(req.params.id));
    if (isNaN(id)) return res.status(400).json({ error: "Invalid image id" });
    const deleted = await db.delete(approvalImagesTable).where(eq(approvalImagesTable.id, id)).returning();
    if (!deleted.length) return res.status(404).json({ error: "Image not found" });
    res.json({ ok: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message || "Failed to delete image" });
  }
});

// Photo Review: every client's photos with their status, so each one can be approved or rejected.
router.get("/approval/review-images", requireAuth, async (req, res) => {
  try {
    const status = String(req.query.status || "approved");
    const rows = await db.select({
      id: approvalImagesTable.id,
      imageUrl: approvalImagesTable.imageUrl,
      status: approvalImagesTable.status,
      batchName: approvalBatchesTable.name,
      clientName: approvalBatchesTable.clientName,
      token: approvalBatchesTable.token,
      expiresAt: approvalBatchesTable.expiresAt,
    }).from(approvalImagesTable)
      .innerJoin(approvalBatchesTable, eq(approvalImagesTable.batchId, approvalBatchesTable.id))
      .where(["approved", "rejected", "pending"].includes(status) ? eq(approvalImagesTable.status, status) : undefined);
    res.set("Cache-Control", "no-store");
    res.json(rows.map((r) => ({ ...r, imageUrl: rewriteImageUrl(r.imageUrl, req) })));
  } catch (err: any) {
    res.status(500).json({ error: err.message || "Failed to list photos" });
  }
});

// Approve or reject one photo. A rejected photo drops out of the Approved Photos bank straight away.
router.patch("/approval/images/:id/status", requireAuth, async (req, res) => {
  try {
    const id = parseInt(String(req.params.id));
    const status = String((req.body as { status?: string })?.status || "");
    if (isNaN(id) || !["approved", "rejected"].includes(status)) return res.status(400).json({ error: "Bad request" });
    const [updated] = await db.update(approvalImagesTable).set({ status, updatedAt: new Date() }).where(eq(approvalImagesTable.id, id)).returning();
    if (!updated) return res.status(404).json({ error: "Image not found" });
    res.json({ ok: true, status: updated.status });
  } catch (err: any) {
    res.status(500).json({ error: err.message || "Failed to update photo" });
  }
});

router.patch("/approval/batches/:id", requireAuth, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ error: "Invalid batch id" });
    const { clientName, presetId } = req.body as { clientName?: string; presetId?: number | null };
    const updates: Record<string, unknown> = {};
    if (clientName !== undefined) updates.clientName = clientName;
    if (presetId !== undefined) updates.presetId = presetId;
    if (Object.keys(updates).length === 0) return res.status(400).json({ error: "Nothing to update" });
    const [updated] = await db.update(approvalBatchesTable).set(updates).where(eq(approvalBatchesTable.id, id)).returning();
    if (!updated) return res.status(404).json({ error: "Batch not found" });
    res.json(updated);
  } catch (err: any) {
    console.error("Update approval batch error:", err);
    res.status(500).json({ error: err.message || "Failed to update batch" });
  }
});

export default router;
