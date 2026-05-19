import { Router, type IRouter } from "express";
import { eq, desc, and } from "drizzle-orm";
import { db, alertsTable, childrenTable } from "@workspace/db";
import {
  CreateAlertBody,
  UpdateAlertBody,
  UpdateAlertParams,
  GetAlertParams,
  ListAlertsQueryParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/alerts", async (req, res): Promise<void> => {
  const query = ListAlertsQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }

  const conditions = [];
  if (query.data.childId != null) {
    conditions.push(eq(alertsTable.childId, query.data.childId));
  }
  if (query.data.status != null) {
    conditions.push(eq(alertsTable.status, query.data.status));
  }

  const alerts = await db
    .select({
      id: alertsTable.id,
      childId: alertsTable.childId,
      childName: childrenTable.name,
      type: alertsTable.type,
      severity: alertsTable.severity,
      status: alertsTable.status,
      message: alertsTable.message,
      latitude: alertsTable.latitude,
      longitude: alertsTable.longitude,
      dangerScore: alertsTable.dangerScore,
      resolvedAt: alertsTable.resolvedAt,
      createdAt: alertsTable.createdAt,
    })
    .from(alertsTable)
    .leftJoin(childrenTable, eq(alertsTable.childId, childrenTable.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(alertsTable.createdAt))
    .limit(query.data.limit ?? 50);

  res.json(alerts);
});

router.post("/alerts", async (req, res): Promise<void> => {
  const parsed = CreateAlertBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [alert] = await db.insert(alertsTable).values({
    childId: parsed.data.childId,
    type: parsed.data.type,
    severity: parsed.data.severity,
    status: "active",
    message: parsed.data.message,
    latitude: parsed.data.latitude,
    longitude: parsed.data.longitude,
    dangerScore: parsed.data.dangerScore ?? null,
  }).returning();
  res.status(201).json({ ...alert, childName: null });
});

router.get("/alerts/:id", async (req, res): Promise<void> => {
  const params = GetAlertParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [alert] = await db
    .select({
      id: alertsTable.id,
      childId: alertsTable.childId,
      childName: childrenTable.name,
      type: alertsTable.type,
      severity: alertsTable.severity,
      status: alertsTable.status,
      message: alertsTable.message,
      latitude: alertsTable.latitude,
      longitude: alertsTable.longitude,
      dangerScore: alertsTable.dangerScore,
      resolvedAt: alertsTable.resolvedAt,
      createdAt: alertsTable.createdAt,
    })
    .from(alertsTable)
    .leftJoin(childrenTable, eq(alertsTable.childId, childrenTable.id))
    .where(eq(alertsTable.id, params.data.id));
  if (!alert) {
    res.status(404).json({ error: "Alert not found" });
    return;
  }
  res.json(alert);
});

router.patch("/alerts/:id", async (req, res): Promise<void> => {
  const params = UpdateAlertParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateAlertBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const updateData: Record<string, unknown> = { ...parsed.data };
  if (parsed.data.status === "resolved") {
    updateData.resolvedAt = new Date();
  }
  const [alert] = await db.update(alertsTable).set(updateData).where(eq(alertsTable.id, params.data.id)).returning();
  if (!alert) {
    res.status(404).json({ error: "Alert not found" });
    return;
  }
  res.json({ ...alert, childName: null });
});

export default router;
