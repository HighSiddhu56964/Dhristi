/**
 * Drishti Knowledge Graph Engine — Server Entry Point
 */

import "dotenv/config";
import express from "express";
import cors from "cors";
import http from "http";
import { Server as SocketIOServer } from "socket.io";
import graphRoutes from "./routes/graphRoutes.js";
import aviationRoutes from "./routes/aviationRoutes.js";
<<<<<<< HEAD
import countryRoutes from "./routes/countryRoutes.js";
import maritimeRoutes from "./routes/maritimeRoutes.js";
import orbitalRoutes from "./routes/orbitalRoutes.js";
import indiaRoutes from "./routes/indiaRoutes.js";
import { initAisStream } from "./services/aisStreamService.js";
=======
import predictRoutes from "./routes/predictRoutes.js";
import eventRoutes from "./routes/eventRoutes.js";
import alertRoutes from "./routes/alertRoutes.js";
import temporalRoutes from "./routes/temporalRoutes.js";
import { initNeo4j, closeNeo4j } from "./services/neo4jService.js";
import { initAisStream } from "./services/aisStreamService.js";
import { initRedis, closeRedis } from "./config/redis.js";
import { initAlertService } from "./services/alertService.js";
>>>>>>> 6f18492272acb2396f6894ee2272150ee1f05ea0

const app = express();
const server = http.createServer(app);
const io = new SocketIOServer(server, {
  cors: { origin: "*" }
});
const PORT = parseInt(process.env.PORT || "3000", 10);

// ─── Middleware ───────────────────────────────────────────────────────────────
app.use(cors());
app.use(express.json());

// ─── Routes ──────────────────────────────────────────────────────────────────
<<<<<<< HEAD
app.use("/graph", graphRoutes);
app.use("/api/aviation", aviationRoutes);

// Phase 4: Temporal Intelligence
app.use("/api/country", countryRoutes);
app.use("/api/maritime", maritimeRoutes);
app.use("/api/orbital", orbitalRoutes);
app.use("/api/india", indiaRoutes);
=======
app.use("/graph/predict", predictRoutes);
app.use("/graph", graphRoutes);
app.use("/api/aviation", aviationRoutes);
app.use("/api/events", eventRoutes);

// Phase 3: Alert routes (always registered, service gated by feature flag)
app.use("/api/alerts", alertRoutes);

// Phase 4: Temporal Intelligence
app.use("/api/temporal", temporalRoutes);
>>>>>>> 6f18492272acb2396f6894ee2272150ee1f05ea0

// ─── Serve static frontend ──────────────────────────────────────────────────
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

app.use(express.static(path.join(__dirname, "..", "public")));

app.get("/", (_req, res) => {
  res.sendFile(path.join(__dirname, "..", "public", "index.html"));
});

// ─── Health Check ────────────────────────────────────────────────────────────
app.get("/health", (_req, res) => {
  res.json({
    status: "ok",
    service: "Drishti Knowledge Graph Engine",
    timestamp: new Date().toISOString(),
  });
});

// ─── 404 ─────────────────────────────────────────────────────────────────────
app.use((_req, res) => {
  res.status(404).json({ error: "Not Found" });
});

// ─── Global Error Handler ────────────────────────────────────────────────────
app.use(
  (
    err: Error,
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction
  ) => {
    console.error("[Server] Unhandled error:", err);
    res.status(500).json({
      error: "Internal Server Error",
      message: err.message,
    });
  }
);

// ─── Start ───────────────────────────────────────────────────────────────
async function startServer() {
<<<<<<< HEAD
  console.log("[Server] Neo4j/Redis/Alerts decoupled for UI session.");
=======
  // Initialize Neo4j (non-fatal if unavailable)
  await initNeo4j();

  // Phase 3: Initialize Redis + Alert Service (feature-gated)
  if (process.env.ENABLE_ALERTS === 'true') {
    const redisOk = await initRedis();
    if (redisOk) {
      initAlertService(io);
      console.log("[Server] 🚨 Autonomous Alerting System ACTIVE");
    } else {
      // Alert service works without Redis (in-memory only, no persistence)
      initAlertService(io);
      console.log("[Server] 🚨 Alerting active (in-memory mode, Redis unavailable)");
    }

    // Emit a "System Startup" alert to verify UI
    import("./services/alertService.js").then(m => {
      m.emitGraphEvent("SYSTEM", "Drishti Engine", "core-01", { 
        message: "Neural pipeline synchronized. Autonomous alerting active.",
        status: "READY"
      });
    });
  } else {
    console.log("[Server] ⏸️  Alerting disabled (ENABLE_ALERTS != true)");
  }
>>>>>>> 6f18492272acb2396f6894ee2272150ee1f05ea0

  // Initialize AIS Stream WebSocket Service
  initAisStream(io);

  server.listen(PORT, () => {
    console.log(`
╔══════════════════════════════════════════════════════════╗
║  🔮  Drishti Knowledge Graph Engine                    ║
║  🌐  http://localhost:${PORT}                             ║
║  📡  POST /graph/query                                  ║
║  🌊  WSS  ws://localhost:${PORT}                             ║
║  📸  GET  /graph/snapshot                               ║
║  🚨  GET  /api/alerts                                   ║
║  💚  GET  /health                                       ║
╚══════════════════════════════════════════════════════════╝
    `);
  });
}

startServer();

// ─── Graceful Shutdown ───────────────────────────────────────────────────
const shutdown = async () => {
  console.log("\n[Server] Shutting down...");
<<<<<<< HEAD
=======
  await closeRedis();
  await closeNeo4j();
>>>>>>> 6f18492272acb2396f6894ee2272150ee1f05ea0
  process.exit(0);
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

export default app;
