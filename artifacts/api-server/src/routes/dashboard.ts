import { Router, type IRouter } from "express";
import { eq, desc, count, and } from "drizzle-orm";
import { db, childrenTable, devicesTable, alertsTable, locationsTable, activityTable } from "@workspace/db";
import { GetActivityFeedQueryParams } from "@workspace/api-zod";
import { computeDangerScore, getRiskLevel } from "../lib/ai-engine";

const router: IRouter = Router();

router.get("/dashboard/summary", async (_req, res): Promise<void> => {
  const children = await db.select().from(childrenTable);
  const devices = await db.select().from(devicesTable);
  const activeAlerts = await db.select().from(alertsTable).where(eq(alertsTable.status, "active"));
  const allAlerts = await db.select().from(alertsTable);

  const onlineDevices = devices.filter((d) => d.isOnline).length;
  const batteryLow = devices.filter((d) => d.batteryLevel < 20).length;

  const alertsByType: Record<string, number> = {};
  const alertsBySeverity: Record<string, number> = {};
  for (const alert of allAlerts) {
    alertsByType[alert.type] = (alertsByType[alert.type] ?? 0) + 1;
    alertsBySeverity[alert.severity] = (alertsBySeverity[alert.severity] ?? 0) + 1;
  }

  res.json({
    totalChildren: children.length,
    onlineDevices,
    activeAlerts: activeAlerts.length,
    totalAlerts: allAlerts.length,
    allSafe: activeAlerts.length === 0,
    avgDangerScore: 0,
    batteryLow,
    alertsByType,
    alertsBySeverity,
  });
});

router.get("/dashboard/ai-scores", async (_req, res): Promise<void> => {
  const children = await db.select().from(childrenTable);
  const result = [];

  for (const child of children) {
    const [device] = await db.select().from(devicesTable).where(eq(devicesTable.childId, child.id)).limit(1);
    const [lastLoc] = await db.select().from(locationsTable)
      .where(eq(locationsTable.childId, child.id))
      .orderBy(desc(locationsTable.recordedAt))
      .limit(1);

    // Compute danger score from device data
    let dangerScore = 0;
    let factors: string[] = [];
    let riskLevel: "safe" | "low" | "medium" | "high" | "critical" = "safe";

    if (device) {
      const { dangerScore: ds, factors: f, riskLevel: rl } = computeDangerScore({
        heartRate: device.heartRate ?? undefined,
        temperature: device.temperature ?? undefined,
        batteryLevel: device.batteryLevel,
        latitude: lastLoc?.latitude ?? 0,
        longitude: lastLoc?.longitude ?? 0,
        stepCount: device.stepCount ?? undefined,
      });
      dangerScore = ds;
      factors = f;
      riskLevel = rl;
    }

    // Check for active alerts — they raise the score
    const [criticalAlert] = await db.select().from(alertsTable)
      .where(and(eq(alertsTable.childId, child.id), eq(alertsTable.status, "active")))
      .orderBy(desc(alertsTable.createdAt))
      .limit(1);

    if (criticalAlert) {
      dangerScore = Math.max(dangerScore, criticalAlert.dangerScore ?? 50);
      riskLevel = getRiskLevel(dangerScore);
    }

    result.push({
      childId: child.id,
      childName: child.name,
      avatarColor: child.avatarColor,
      dangerScore,
      riskLevel,
      factors,
      heartRate: device?.heartRate ?? null,
      temperature: device?.temperature ?? null,
      isMoving: (device?.stepCount ?? 0) > 0,
      updatedAt: device?.lastHeartbeat ?? child.createdAt,
    });
  }

  res.json(result);
});

router.get("/dashboard/activity-feed", async (req, res): Promise<void> => {
  const query = GetActivityFeedQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }

  const activity = await db
    .select({
      id: activityTable.id,
      childId: activityTable.childId,
      childName: childrenTable.name,
      avatarColor: childrenTable.avatarColor,
      eventType: activityTable.eventType,
      description: activityTable.description,
      severity: activityTable.severity,
      createdAt: activityTable.createdAt,
    })
    .from(activityTable)
    .leftJoin(childrenTable, eq(activityTable.childId, childrenTable.id))
    .orderBy(desc(activityTable.createdAt))
    .limit(query.data.limit ?? 20);

  res.json(activity);
});

export default router;
