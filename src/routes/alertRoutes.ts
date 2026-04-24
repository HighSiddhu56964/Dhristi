/**
 * Alert API Routes
 * 
 * REST endpoints for alert management:
 *   GET    /api/alerts             — List alerts (with optional status filter)
 *   GET    /api/alerts/stats       — Get alert statistics
 *   GET    /api/alerts/rules       — List CEP rules
 *   GET    /api/alerts/:id         — Get single alert
 *   PATCH  /api/alerts/:id/ack     — Acknowledge an alert
 *   PATCH  /api/alerts/:id/dismiss — Dismiss an alert
 *   PATCH  /api/alerts/:id/archive — Archive an alert
 * 
 * Phase 3: Autonomous Alerting
 * Feature flag: ENABLE_ALERTS
 */

import { Router, type Request, type Response } from "express";
import {
  getAlerts,
  getAlertById,
  acknowledgeAlert,
  dismissAlert,
  archiveAlert,
  getAlertStats,
  getRules,
} from "../services/alertService.js";
import type { AlertStatus } from "../models/Alert.js";

const router = Router();

// GET /api/alerts
router.get("/", (req: Request, res: Response): void => {
  const limit = parseInt(req.query.limit as string) || 50;
  const status = req.query.status as AlertStatus | undefined;
  const alerts = getAlerts(limit, status);
  res.json(alerts);
});

// GET /api/alerts/stats
router.get("/stats", (_req: Request, res: Response): void => {
  const stats = getAlertStats();
  res.json(stats);
});

// GET /api/alerts/rules
router.get("/rules", (_req: Request, res: Response): void => {
  const rules = getRules();
  res.json(rules);
});

// GET /api/alerts/:id
router.get("/:id", (req: Request, res: Response): void => {
<<<<<<< HEAD
  const alert = getAlertById(req.params.id as string);
=======
  const alert = getAlertById(req.params.id);
>>>>>>> 6f18492272acb2396f6894ee2272150ee1f05ea0
  if (!alert) {
    res.status(404).json({ error: "Alert not found" });
    return;
  }
  res.json(alert);
});

// PATCH /api/alerts/:id/ack
router.patch("/:id/ack", (req: Request, res: Response): void => {
<<<<<<< HEAD
  const success = acknowledgeAlert(req.params.id as string);
=======
  const success = acknowledgeAlert(req.params.id);
>>>>>>> 6f18492272acb2396f6894ee2272150ee1f05ea0
  if (!success) {
    res.status(404).json({ error: "Alert not found or already processed" });
    return;
  }
  res.json({ status: "acknowledged" });
});

// PATCH /api/alerts/:id/dismiss
router.patch("/:id/dismiss", (req: Request, res: Response): void => {
<<<<<<< HEAD
  const success = dismissAlert(req.params.id as string);
=======
  const success = dismissAlert(req.params.id);
>>>>>>> 6f18492272acb2396f6894ee2272150ee1f05ea0
  if (!success) {
    res.status(404).json({ error: "Alert not found" });
    return;
  }
  res.json({ status: "dismissed" });
});

// PATCH /api/alerts/:id/archive
router.patch("/:id/archive", (req: Request, res: Response): void => {
<<<<<<< HEAD
  const success = archiveAlert(req.params.id as string);
=======
  const success = archiveAlert(req.params.id);
>>>>>>> 6f18492272acb2396f6894ee2272150ee1f05ea0
  if (!success) {
    res.status(404).json({ error: "Alert not found" });
    return;
  }
  res.json({ status: "archived" });
});

export default router;
