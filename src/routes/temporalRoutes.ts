import { Router } from "express";
import { getSnapshots, createSnapshot, getGraphAtSnapshot } from "../services/temporalService.js";

const router = Router();

/**
 * GET /api/temporal/snapshots
 * List all available graph snapshots.
 */
router.get("/snapshots", async (req, res) => {
  try {
    const snapshots = await getSnapshots();
    res.json(snapshots);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch snapshots" });
  }
});

/**
 * POST /api/temporal/snapshot
 * Create a new snapshot of the current graph.
 */
router.post("/snapshot", async (req, res) => {
  const { name, description } = req.body;
  if (!name) {
    return res.status(400).json({ error: "Snapshot name is required" });
  }

  try {
    const snapshot = await createSnapshot(name, description);
    if (snapshot) {
      res.status(201).json(snapshot);
    } else {
      res.status(500).json({ error: "Failed to create snapshot" });
    }
  } catch (error) {
    res.status(500).json({ error: "Internal server error" });
  }
});

/**
 * GET /api/temporal/graph/:id
 * Retrieve the graph state at a specific snapshot.
 */
router.get("/graph/:id", async (req, res) => {
  try {
    const graph = await getGraphAtSnapshot(req.params.id);
    res.json(graph);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch graph for snapshot" });
  }
});

export default router;
