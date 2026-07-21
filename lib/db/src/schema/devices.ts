import { pgTable, text, serial, integer, boolean, real, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { childrenTable } from "./children";

export const devicesTable = pgTable("devices", {
  id: serial("id").primaryKey(),
  childId: integer("child_id").notNull().references(() => childrenTable.id, { onDelete: "cascade" }),
  serialNumber: text("serial_number").notNull().unique(),
  status: text("status").notNull().default("active"),
  batteryLevel: integer("battery_level").notNull().default(100),
  isOnline: boolean("is_online").notNull().default(false),
  lastHeartbeat: timestamp("last_heartbeat", { withTimezone: true }),
  firmwareVersion: text("firmware_version"),
  heartRate: integer("heart_rate"),
  temperature: real("temperature"),
  stepCount: integer("step_count"),
  networkType: text("network_type"),
  signalStrength: integer("signal_strength"),
  isLocked: boolean("is_locked").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertDeviceSchema = createInsertSchema(devicesTable).omit({ id: true, createdAt: true });
export type InsertDevice = z.infer<typeof insertDeviceSchema>;
export type Device = typeof devicesTable.$inferSelect;
