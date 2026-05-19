import { Router, type IRouter } from "express";
import { eq, and } from "drizzle-orm";
import { db, geofencesTable } from "@workspace/db";
import {
  CreateGeofenceBody,
  UpdateGeofenceBody,
  UpdateGeofenceParams,
  DeleteGeofenceParams,
  ListGeofencesQueryParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/geofences", async (req, res): Promise<void> => {
  const query = ListGeofencesQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }
  const conditions = [];
  if (query.data.childId != null) {
    conditions.push(eq(geofencesTable.childId, query.data.childId));
  }
  const geofences = await db.select().from(geofencesTable)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(geofencesTable.createdAt);
  res.json(geofences);
});

router.post("/geofences", async (req, res): Promise<void> => {
  const parsed = CreateGeofenceBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [geofence] = await db.insert(geofencesTable).values({
    childId: parsed.data.childId,
    name: parsed.data.name,
    latitude: parsed.data.latitude,
    longitude: parsed.data.longitude,
    radiusMeters: parsed.data.radiusMeters,
    color: parsed.data.color ?? "#3B82F6",
    isActive: true,
  }).returning();
  res.status(201).json(geofence);
});

router.patch("/geofences/:id", async (req, res): Promise<void> => {
  const params = UpdateGeofenceParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateGeofenceBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [geofence] = await db.update(geofencesTable).set(parsed.data).where(eq(geofencesTable.id, params.data.id)).returning();
  if (!geofence) {
    res.status(404).json({ error: "Geofence not found" });
    return;
  }
  res.json(geofence);
});

router.delete("/geofences/:id", async (req, res): Promise<void> => {
  const params = DeleteGeofenceParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [g] = await db.delete(geofencesTable).where(eq(geofencesTable.id, params.data.id)).returning();
  if (!g) {
    res.status(404).json({ error: "Geofence not found" });
    return;
  }
  res.sendStatus(204);
});

export default router;
