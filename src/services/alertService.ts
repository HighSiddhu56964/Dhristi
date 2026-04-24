/**
 * Alert Service — Autonomous Alerting Orchestrator
 * 
 * Bridges graph operations → CEP rule engine → Redis Streams → WebSocket.
 * Manages alert lifecycle: creation, acknowledgment, dismissal, archival.
 * 
 * Phase 3: Autonomous Alerting
 * Feature flag: ENABLE_ALERTS
 */

import { randomUUID } from "crypto";
import type { Server as SocketIOServer } from "socket.io";
import type { Alert, GraphEvent, GraphEventType, AlertStatus } from "../models/Alert.js";
import { evaluate, pushEvent, getRules } from "./cepRuleEngine";
import {
  publishToStream,
  readFromStream,
  STREAM_KEYS,
} from "../config/redis.js";

// ─── In-Memory Alert Store ───────────────────────────────────────────────────
// In production this would be Redis or a DB. For now, in-memory with a cap.

const alertStore: Alert[] = [];
const MAX_ALERTS = 500;

let ioInstance: SocketIOServer | null = null;

/**
 * Initialize the alert service with a Socket.IO instance for real-time push.
 */
export function initAlertService(io: SocketIOServer): void {
  ioInstance = io;
  console.log("[AlertService] ✅ Initialized with WebSocket transport");
}

// ─── Graph Event Ingestion ───────────────────────────────────────────────────

/**
 * Called by graph operations (extractor, algorithm runner, confidence updater)
 * to emit a graph event into the alerting pipeline.
 */
export async function emitGraphEvent(
  eventType: GraphEventType,
  entityName: string,
  entityId: string,
  data: Record<string, unknown> = {}
): Promise<Alert[]> {
  const event: GraphEvent = {
    id: randomUUID(),
    event_type: eventType,
    entity_name: entityName,
    entity_id: entityId,
    data,
    timestamp: new Date().toISOString(),
  };

  // 1. Push to sliding window for CEP evaluation
  pushEvent(event);

  // 2. Persist to Redis Stream (best-effort, non-blocking)
  publishToStream(STREAM_KEYS.GRAPH_EVENTS, {
    id: event.id,
    event_type: event.event_type,
    entity_name: event.entity_name,
    entity_id: event.entity_id,
    data: JSON.stringify(event.data),
    timestamp: event.timestamp,
  }).catch(() => {}); // Silently fail if Redis is down

  // 3. Evaluate CEP rules
  const triggered = evaluate(event);

  // 4. Process each triggered alert
  for (const alert of triggered) {
    await processAlert(alert);
  }

  return triggered;
}

// ─── Alert Processing ────────────────────────────────────────────────────────

async function processAlert(alert: Alert): Promise<void> {
  // Store in memory
  alertStore.unshift(alert);
  while (alertStore.length > MAX_ALERTS) {
    alertStore.pop();
  }

  // Persist to Redis Stream
  publishToStream(STREAM_KEYS.ALERTS, {
    id: alert.id,
    rule_id: alert.rule_id,
    rule_name: alert.rule_name,
    trigger: alert.trigger,
    severity: alert.severity,
    action: alert.action,
    entity_name: alert.entity_name,
    entity_id: alert.entity_id,
    message: alert.message,
    details: JSON.stringify(alert.details),
    confidence: String(alert.confidence),
    status: alert.status,
    created_at: alert.created_at,
  }).catch(() => {});

  // Push to WebSocket
  if (ioInstance) {
    ioInstance.emit("alert", alert);
  }

  console.log(
    `[AlertService] 🚨 [${alert.severity}] ${alert.rule_name}: ${alert.entity_name} — ${alert.message.slice(0, 80)}...`
  );
}

// ─── Alert CRUD ──────────────────────────────────────────────────────────────

export function getAlerts(
  limit: number = 50,
  status?: AlertStatus
): Alert[] {
  let filtered = alertStore;
  if (status) {
    filtered = filtered.filter((a) => a.status === status);
  }
  return filtered.slice(0, limit);
}

export function getAlertById(id: string): Alert | undefined {
  return alertStore.find((a) => a.id === id);
}

export function acknowledgeAlert(id: string): boolean {
  const alert = alertStore.find((a) => a.id === id);
  if (!alert || alert.status !== "active") return false;
  alert.status = "acknowledged";
  alert.acknowledged_at = new Date().toISOString();

  if (ioInstance) {
    ioInstance.emit("alert-updated", { id, status: "acknowledged" });
  }
  return true;
}

export function dismissAlert(id: string): boolean {
  const alert = alertStore.find((a) => a.id === id);
  if (!alert) return false;
  alert.status = "dismissed";

  if (ioInstance) {
    ioInstance.emit("alert-updated", { id, status: "dismissed" });
  }
  return true;
}

export function archiveAlert(id: string): boolean {
  const alert = alertStore.find((a) => a.id === id);
  if (!alert) return false;
  alert.status = "archived";

  if (ioInstance) {
    ioInstance.emit("alert-updated", { id, status: "archived" });
  }
  return true;
}

export function getAlertStats(): {
  total: number;
  active: number;
  critical: number;
  high: number;
  byTrigger: Record<string, number>;
} {
  const active = alertStore.filter((a) => a.status === "active");
  const byTrigger: Record<string, number> = {};
  for (const a of active) {
    byTrigger[a.trigger] = (byTrigger[a.trigger] || 0) + 1;
  }

  return {
    total: alertStore.length,
    active: active.length,
    critical: active.filter((a) => a.severity === "CRITICAL").length,
    high: active.filter((a) => a.severity === "HIGH").length,
    byTrigger,
  };
}

/**
 * Get CEP rules (exposed for API)
 */
export { getRules } from "./cepRuleEngine";
