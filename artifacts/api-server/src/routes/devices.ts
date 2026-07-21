import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, devicesTable, alertsTable, activityTable, locationsTable } from "@workspace/db";
import {
  CreateDeviceBody,
  UpdateDeviceBody,
  UpdateDeviceParams,
  GetDeviceParams,
  PushTelemetryParams,
  PushTelemetryBody,
} from "@workspace/api-zod";
import { computeDangerScore } from "../lib/ai-engine";

const router: IRouter = Router();

router.get("/devices", async (_req, res): Promise<void> => {
  const devices = await db.select().from(devicesTable).orderBy(devicesTable.createdAt);
  res.json(devices);
});

router.post("/devices", async (req, res): Promise<void> => {
  const parsed = CreateDeviceBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [device] = await db.insert(devicesTable).values({
    childId: parsed.data.childId,
    serialNumber: parsed.data.serialNumber,
    firmwareVersion: parsed.data.firmwareVersion ?? "1.0.0",
  }).returning();
  res.status(201).json(device);
});

router.get("/devices/:id", async (req, res): Promise<void> => {
  const params = GetDeviceParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [device] = await db.select().from(devicesTable).where(eq(devicesTable.id, params.data.id));
  if (!device) {
    res.status(404).json({ error: "Device not found" });
    return;
  }
  res.json(device);
});

router.patch("/devices/:id", async (req, res): Promise<void> => {
  const params = UpdateDeviceParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateDeviceBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [device] = await db.update(devicesTable).set(parsed.data).where(eq(devicesTable.id, params.data.id)).returning();
  if (!device) {
    res.status(404).json({ error: "Device not found" });
    return;
  }
  res.json(device);
});

router.post("/devices/:id/lock", async (req, res): Promise<void> => {
  const params = GetDeviceParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [device] = await db.update(devicesTable).set({ isLocked: true }).where(eq(devicesTable.id, params.data.id)).returning();
  if (!device) {
    res.status(404).json({ error: "Device not found" });
    return;
  }
  await db.insert(activityTable).values({
    childId: device.childId,
    eventType: "device_offline",
    description: "Bracelet verrouillé à distance",
    severity: "medium",
  });
  res.json(device);
});

router.post("/devices/:id/unlock", async (req, res): Promise<void> => {
  const params = GetDeviceParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [device] = await db.update(devicesTable).set({ isLocked: false }).where(eq(devicesTable.id, params.data.id)).returning();
  if (!device) {
    res.status(404).json({ error: "Device not found" });
    return;
  }
  await db.insert(activityTable).values({
    childId: device.childId,
    eventType: "device_online",
    description: "Bracelet déverrouillé",
    severity: null,
  });
  res.json(device);
});

router.post("/devices/:id/telemetry", async (req, res): Promise<void> => {
  const params = PushTelemetryParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = PushTelemetryBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [device] = await db.select().from(devicesTable).where(eq(devicesTable.id, params.data.id));
  if (!device) {
    res.status(404).json({ error: "Device not found" });
    return;
  }

  const telemetry = parsed.data;

  // Update device with latest sensor data
  await db.update(devicesTable).set({
    batteryLevel: telemetry.batteryLevel,
    heartRate: telemetry.heartRate ?? null,
    temperature: telemetry.temperature ?? null,
    stepCount: telemetry.stepCount ?? null,
    networkType: telemetry.networkType ?? null,
    isOnline: true,
    lastHeartbeat: new Date(),
    status: telemetry.isTampered ? "tampered" : "active",
  }).where(eq(devicesTable.id, params.data.id));

  // Run AI analysis
  const { dangerScore, factors } = computeDangerScore(telemetry);
  let alertTriggered = false;
  let alertType: string | null = null;

  // Auto-trigger alerts based on detected events
  if (telemetry.isFallDetected) {
    alertTriggered = true;
    alertType = "fall_detected";
    await db.insert(alertsTable).values({
      childId: device.childId,
      type: "fall_detected",
      severity: "critical",
      status: "active",
      message: "Chute violente détectée par le bracelet",
      latitude: telemetry.latitude,
      longitude: telemetry.longitude,
      dangerScore,
    });
    await db.insert(activityTable).values({
      childId: device.childId,
      eventType: "alert_triggered",
      description: "Chute violente détectée",
      severity: "critical",
    });
  } else if (telemetry.isTampered) {
    alertTriggered = true;
    alertType = "tamper_detected";
    await db.insert(alertsTable).values({
      childId: device.childId,
      type: "tamper_detected",
      severity: "high",
      status: "active",
      message: "Tentative de retrait du bracelet détectée",
      latitude: telemetry.latitude,
      longitude: telemetry.longitude,
      dangerScore,
    });
  } else if (dangerScore >= 70) {
    alertTriggered = true;
    alertType = "heart_rate_anomaly";
    await db.insert(alertsTable).values({
      childId: device.childId,
      type: "heart_rate_anomaly",
      severity: dangerScore >= 85 ? "critical" : "high",
      status: "active",
      message: `Score de danger élevé: ${Math.round(dangerScore)}/100 — ${factors.join(", ")}`,
      latitude: telemetry.latitude,
      longitude: telemetry.longitude,
      dangerScore,
    });
  }

  // Record location
  await db.insert(locationsTable).values({
    childId: device.childId,
    latitude: telemetry.latitude,
    longitude: telemetry.longitude,
    accuracy: 5,
    speed: 0,
  });

  // Re-fetch device to get current isLocked status
  const [updatedDevice] = await db.select().from(devicesTable).where(eq(devicesTable.id, params.data.id));

  res.json({
    dangerScore,
    alertTriggered,
    alertType,
    isLocked: updatedDevice?.isLocked ?? false,
    message: alertTriggered ? `Alerte déclenchée: ${alertType}` : "Télémétrie reçue",
  });
});

export default router;
