import { Router, type Request, type Response } from "express";
import { getEvents } from "../services/eventService.js";
import type { EventSeverity } from "../models/IntelligenceEvent.js";

const router = Router();

// GET /api/events
router.get("/", async (req: Request, res: Response): Promise<void> => {
  try {
    const limit = parseInt(req.query.limit as string) || 50;
    const severity = req.query.severity as EventSeverity | undefined;

    const events = await getEvents(limit, severity);
    res.json(events);
  } catch (err) {
    console.error("[EventRoutes] Error fetching events:", err);
    res.status(500).json({ error: "Failed to fetch events" });
  }
});

export default router;
