import { Router, type IRouter } from "express";
import { eq, desc } from "drizzle-orm";
import { db, locationsTable, childrenTable, devicesTable, geofencesTable, alertsTable } from "@workspace/db";
import {
  ListLocationsQueryParams,
  RecordLocationBody,
} from "@workspace/api-zod";

const router: IRouter = Router();

function isInsideCircle(lat: number, lng: number, centerLat: number, centerLng: number, radiusM: number): boolean {
  const R = 6371000;
  const dLat = ((lat - centerLat) * Math.PI) / 180;
  const dLng = ((lng - centerLng) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((centerLat * Math.PI) / 180) * Math.cos((lat * Math.PI) / 180) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const d = R * c;
  return d <= radiusM;
}

router.get("/locations", async (req, res): Promise<void> => {
  const query = ListLocationsQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }
  const locations = await db
    .select()
    .from(locationsTable)
    .where(eq(locationsTable.childId, query.data.childId))
    .orderBy(desc(locationsTable.recordedAt))
    .limit(query.data.limit ?? 100);
  res.json(locations);
});

router.post("/locations", async (req, res): Promise<void> => {
  const parsed = RecordLocationBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [loc] = await db.insert(locationsTable).values({
    childId: parsed.data.childId,
    latitude: parsed.data.latitude,
    longitude: parsed.data.longitude,
    accuracy: parsed.data.accuracy ?? 5,
    speed: parsed.data.speed ?? null,
    heading: parsed.data.heading ?? null,
  }).returning();

  // Check geofence compliance
  const geofences = await db.select().from(geofencesTable)
    .where(eq(geofencesTable.childId, parsed.data.childId));

  for (const fence of geofences) {
    if (!fence.isActive) continue;
    const inside = isInsideCircle(parsed.data.latitude, parsed.data.longitude, fence.latitude, fence.longitude, fence.radiusMeters);
    if (!inside) {
      await db.insert(alertsTable).values({
        childId: parsed.data.childId,
        type: "geofence_exit",
        severity: "high",
        status: "active",
        message: `Sortie de la zone sécurisée: ${fence.name}`,
        latitude: parsed.data.latitude,
        longitude: parsed.data.longitude,
      });
    }
  }

  res.status(201).json(loc);
});

router.get("/locations/current", async (_req, res): Promise<void> => {
  const children = await db.select().from(childrenTable);
  const result = [];

  for (const child of children) {
    const [lastLoc] = await db
      .select()
      .from(locationsTable)
      .where(eq(locationsTable.childId, child.id))
      .orderBy(desc(locationsTable.recordedAt))
      .limit(1);

    const [device] = await db.select().from(devicesTable).where(eq(devicesTable.childId, child.id)).limit(1);

    if (!lastLoc) continue;

    const geofences = await db.select().from(geofencesTable).where(eq(geofencesTable.childId, child.id));
    let isInsideGeofence = false;
    let geofenceName: string | null = null;
    for (const fence of geofences) {
      if (!fence.isActive) continue;
      if (isInsideCircle(lastLoc.latitude, lastLoc.longitude, fence.latitude, fence.longitude, fence.radiusMeters)) {
        isInsideGeofence = true;
        geofenceName = fence.name;
        break;
      }
    }

    result.push({
      childId: child.id,
      childName: child.name,
      avatarColor: child.avatarColor,
      latitude: lastLoc.latitude,
      longitude: lastLoc.longitude,
      accuracy: lastLoc.accuracy,
      isInsideGeofence,
      geofenceName,
      dangerScore: 0,
      batteryLevel: device?.batteryLevel ?? 100,
      updatedAt: lastLoc.recordedAt,
    });
  }

  res.json(result);
});

export default router;
