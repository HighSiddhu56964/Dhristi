import { Router, type Request, type Response } from "express";
import { getActiveShips } from "../services/aisStreamService.js";

const router = Router();

router.get("/", async (_req: Request, res: Response) => {
  try {
    const ships = getActiveShips();
    
    // Map to the contract expected by MaritimeEngine.jsx
    // Original format: { status, count, data: [ { mmsi, lat, lon, sog, heading, name, path, type }, ... ] }
    res.json({
      status: "LIVE",
      count: ships.length,
      data: ships.map(s => ({
        mmsi: s.properties.mmsi,
        name: s.label,
        lat: s.properties.latitude,
        lon: s.properties.longitude,
        sog: s.properties.speed,
        heading: s.properties.heading,
        type: s.type,
        path: [] // path tracking not implemented in service yet
      }))
    });
  } catch (err) {
    console.error("[MaritimeRoute] Error:", err);
    res.status(500).json({ error: "Failed to fetch maritime data", data: [] });
  }
});

export default router;
