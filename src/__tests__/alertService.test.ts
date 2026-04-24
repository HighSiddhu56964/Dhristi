/**
 * Tests for Alert Service
 * Phase 3: Autonomous Alerting
 */

import {
  emitGraphEvent,
  getAlerts,
  acknowledgeAlert,
  dismissAlert,
  archiveAlert,
  getAlertStats,
  initAlertService,
} from "../services/alertService";
import { clearWindow } from "../services/cepRuleEngine";

// Mock socket.io
const mockEmit = jest.fn();
const mockIo = { emit: mockEmit } as any;

describe("Alert Service", () => {
  beforeAll(() => {
    initAlertService(mockIo);
  });

  beforeEach(() => {
    clearWindow();
    mockEmit.mockClear();
  });

  describe("emitGraphEvent", () => {
    test("should return triggered alerts for centrality spike", async () => {
      const alerts = await emitGraphEvent(
        "algorithm_completed",
        "Strait of Hormuz",
        "soh-1",
        {
          betweenness_score: 20.0,
          betweenness_mean: 5.0,
          betweenness_stddev: 3.0,
        }
      );

      const spikeAlerts = alerts.filter((a) => a.trigger === "centrality_spike");
      expect(spikeAlerts.length).toBeGreaterThanOrEqual(1);
    });

    test("should emit alerts via WebSocket", async () => {
      await emitGraphEvent(
        "algorithm_completed",
        "TestNode",
        "tn-1",
        {
          betweenness_score: 50.0,
          betweenness_mean: 5.0,
          betweenness_stddev: 3.0,
        }
      );

      // Should have emitted at least one alert event
      const alertCalls = mockEmit.mock.calls.filter(([event]) => event === "alert");
      expect(alertCalls.length).toBeGreaterThanOrEqual(1);
    });

    test("should return empty array when no rules trigger", async () => {
      const alerts = await emitGraphEvent(
        "node_created",
        "SimpleNode",
        "sn-1",
        {}
      );

      expect(alerts.length).toBe(0);
    });
  });

  describe("Alert lifecycle", () => {
    test("should store alerts and allow retrieval", async () => {
      await emitGraphEvent(
        "algorithm_completed",
        "TestEntity",
        "te-1",
        {
          betweenness_score: 30.0,
          betweenness_mean: 5.0,
          betweenness_stddev: 3.0,
        }
      );

      const allAlerts = getAlerts(50);
      expect(allAlerts.length).toBeGreaterThanOrEqual(1);
    });

    test("should acknowledge an alert", async () => {
      const triggered = await emitGraphEvent(
        "algorithm_completed",
        "AckTest",
        "at-1",
        {
          betweenness_score: 25.0,
          betweenness_mean: 5.0,
          betweenness_stddev: 3.0,
        }
      );

      const spikeAlert = triggered.find((a) => a.trigger === "centrality_spike");
      if (spikeAlert) {
        const success = acknowledgeAlert(spikeAlert.id);
        expect(success).toBe(true);

        const updated = getAlerts(100).find((a) => a.id === spikeAlert.id);
        expect(updated?.status).toBe("acknowledged");
      }
    });

    test("should dismiss an alert", async () => {
      const triggered = await emitGraphEvent(
        "algorithm_completed",
        "DismissTest",
        "dt-1",
        {
          betweenness_score: 25.0,
          betweenness_mean: 5.0,
          betweenness_stddev: 3.0,
        }
      );

      const alert = triggered[0];
      if (alert) {
        const success = dismissAlert(alert.id);
        expect(success).toBe(true);
      }
    });

    test("should archive an alert", async () => {
      const triggered = await emitGraphEvent(
        "algorithm_completed",
        "ArchiveTest",
        "art-1",
        {
          betweenness_score: 25.0,
          betweenness_mean: 5.0,
          betweenness_stddev: 3.0,
        }
      );

      const alert = triggered[0];
      if (alert) {
        const success = archiveAlert(alert.id);
        expect(success).toBe(true);
      }
    });

    test("should return false when acknowledging non-existent alert", () => {
      const success = acknowledgeAlert("non-existent-id");
      expect(success).toBe(false);
    });
  });

  describe("Alert statistics", () => {
    test("should return valid stats structure", () => {
      const stats = getAlertStats();
      expect(stats).toHaveProperty("total");
      expect(stats).toHaveProperty("active");
      expect(stats).toHaveProperty("critical");
      expect(stats).toHaveProperty("high");
      expect(stats).toHaveProperty("byTrigger");
      expect(typeof stats.total).toBe("number");
      expect(typeof stats.active).toBe("number");
    });
  });
});
