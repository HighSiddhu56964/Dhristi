/**
 * Tests for CEP Rule Engine
 * Phase 3: Autonomous Alerting
 */

import {
  evaluate,
  pushEvent,
  clearWindow,
  getWindowSize,
  getRules,
  addRule,
  removeRule,
  enableRule,
  setRules,
} from "../services/cepRuleEngine";
import type { GraphEvent, CEPRule } from "../models/Alert";

// ─── Helpers ─────────────────────────────────────────────────────────────────

function makeEvent(
  overrides: Partial<GraphEvent> = {}
): GraphEvent {
  return {
    id: `evt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    event_type: "algorithm_completed",
    entity_name: "TestEntity",
    entity_id: "test-entity-1",
    data: {},
    timestamp: new Date().toISOString(),
    ...overrides,
  };
}

// ─── Tests ───────────────────────────────────────────────────────────────────

describe("CEP Rule Engine", () => {
  beforeEach(() => {
    clearWindow();
  });

  // === Rule Management ===

  describe("Rule management", () => {
    test("should return default rules", () => {
      const rules = getRules();
      expect(rules.length).toBeGreaterThanOrEqual(4);
      expect(rules.find((r) => r.trigger === "centrality_spike")).toBeDefined();
      expect(rules.find((r) => r.trigger === "confidence_collapse")).toBeDefined();
      expect(rules.find((r) => r.trigger === "new_community")).toBeDefined();
      expect(rules.find((r) => r.trigger === "cascade_threshold")).toBeDefined();
    });

    test("should add and remove a custom rule", () => {
      const before = getRules().length;
      const customRule: CEPRule = {
        id: "test-custom-rule",
        name: "Test Rule",
        trigger: "centrality_spike",
        threshold: 5.0,
        window_seconds: 60,
        severity: "LOW",
        action: "notify",
        enabled: true,
      };
      addRule(customRule);
      expect(getRules().length).toBe(before + 1);

      const removed = removeRule("test-custom-rule");
      expect(removed).toBe(true);
      expect(getRules().length).toBe(before);
    });

    test("should toggle rule enablement", () => {
      const rules = getRules();
      const ruleId = rules[0].id;
      enableRule(ruleId, false);
      expect(getRules().find((r) => r.id === ruleId)?.enabled).toBe(false);
      enableRule(ruleId, true);
      expect(getRules().find((r) => r.id === ruleId)?.enabled).toBe(true);
    });
  });

  // === Event Window ===

  describe("Event window", () => {
    test("should push events into the window", () => {
      expect(getWindowSize()).toBe(0);
      pushEvent(makeEvent());
      pushEvent(makeEvent());
      expect(getWindowSize()).toBe(2);
    });

    test("should clear the window", () => {
      pushEvent(makeEvent());
      pushEvent(makeEvent());
      clearWindow();
      expect(getWindowSize()).toBe(0);
    });
  });

  // === Centrality Spike Rule ===

  describe("centrality_spike rule", () => {
    test("should trigger when betweenness > μ + threshold*σ", () => {
      const event = makeEvent({
        event_type: "algorithm_completed",
        data: {
          betweenness_score: 15.0,
          betweenness_mean: 5.0,
          betweenness_stddev: 3.0, // 15 > 5 + 2*3 = 11 → triggered
        },
      });

      const alerts = evaluate(event);
      const spikeAlert = alerts.find((a) => a.trigger === "centrality_spike");
      expect(spikeAlert).toBeDefined();
      expect(spikeAlert?.severity).toBe("HIGH");
      expect(spikeAlert?.entity_name).toBe("TestEntity");
    });

    test("should NOT trigger when betweenness is within threshold", () => {
      const event = makeEvent({
        event_type: "algorithm_completed",
        data: {
          betweenness_score: 8.0,
          betweenness_mean: 5.0,
          betweenness_stddev: 3.0, // 8 < 5 + 2*3 = 11 → not triggered
        },
      });

      const alerts = evaluate(event);
      const spikeAlert = alerts.find((a) => a.trigger === "centrality_spike");
      expect(spikeAlert).toBeUndefined();
    });

    test("should NOT trigger for non-algorithm events", () => {
      const event = makeEvent({
        event_type: "node_created",
        data: {
          betweenness_score: 100.0,
          betweenness_mean: 5.0,
          betweenness_stddev: 3.0,
        },
      });

      const alerts = evaluate(event);
      const spikeAlert = alerts.find((a) => a.trigger === "centrality_spike");
      expect(spikeAlert).toBeUndefined();
    });
  });

  // === Confidence Collapse Rule ===

  describe("confidence_collapse rule", () => {
    test("should trigger when 3+ contradictions in window", () => {
      // Pre-load 3 contradicting events for the same entity
      for (let i = 0; i < 3; i++) {
        pushEvent(
          makeEvent({
            event_type: "confidence_updated",
            entity_id: "entity-x",
            data: { confirmed: false },
          })
        );
      }

      // Now evaluate the 4th event
      const event = makeEvent({
        event_type: "confidence_updated",
        entity_id: "entity-x",
        entity_name: "Entity X",
        data: { confirmed: false },
      });

      const alerts = evaluate(event);
      const collapseAlert = alerts.find((a) => a.trigger === "confidence_collapse");
      expect(collapseAlert).toBeDefined();
      expect(collapseAlert?.severity).toBe("CRITICAL");
    });

    test("should NOT trigger when fewer than threshold contradictions", () => {
      // Only 1 contradiction
      pushEvent(
        makeEvent({
          event_type: "confidence_updated",
          entity_id: "entity-y",
          data: { confirmed: false },
        })
      );

      const event = makeEvent({
        event_type: "confidence_updated",
        entity_id: "entity-y",
        data: { confirmed: false },
      });

      const alerts = evaluate(event);
      const collapseAlert = alerts.find((a) => a.trigger === "confidence_collapse");
      expect(collapseAlert).toBeUndefined();
    });
  });

  // === New Community Rule ===

  describe("new_community rule", () => {
    test("should trigger when new communities detected", () => {
      const event = makeEvent({
        event_type: "algorithm_completed",
        data: { new_communities: 2, total_communities: 5 },
      });

      const alerts = evaluate(event);
      const communityAlert = alerts.find((a) => a.trigger === "new_community");
      expect(communityAlert).toBeDefined();
      expect(communityAlert?.severity).toBe("MEDIUM");
    });

    test("should NOT trigger when no new communities", () => {
      const event = makeEvent({
        event_type: "algorithm_completed",
        data: { new_communities: 0, total_communities: 3 },
      });

      const alerts = evaluate(event);
      const communityAlert = alerts.find((a) => a.trigger === "new_community");
      expect(communityAlert).toBeUndefined();
    });
  });

  // === Cascade Threshold Rule ===

  describe("cascade_threshold rule", () => {
    test("should trigger when cascade probability exceeds threshold", () => {
      const event = makeEvent({
        event_type: "algorithm_completed",
        data: { cascade_probability: 0.85 },
      });

      const alerts = evaluate(event);
      const cascadeAlert = alerts.find((a) => a.trigger === "cascade_threshold");
      expect(cascadeAlert).toBeDefined();
      expect(cascadeAlert?.severity).toBe("CRITICAL");
      expect(cascadeAlert?.action).toBe("auto_expand");
    });

    test("should NOT trigger when cascade probability is below threshold", () => {
      const event = makeEvent({
        event_type: "algorithm_completed",
        data: { cascade_probability: 0.3 },
      });

      const alerts = evaluate(event);
      const cascadeAlert = alerts.find((a) => a.trigger === "cascade_threshold");
      expect(cascadeAlert).toBeUndefined();
    });
  });

  // === Alert Structure ===

  describe("Alert output structure", () => {
    test("should produce a well-formed alert", () => {
      const event = makeEvent({
        event_type: "algorithm_completed",
        entity_name: "Strait of Hormuz",
        entity_id: "soh-1",
        data: {
          betweenness_score: 20.0,
          betweenness_mean: 5.0,
          betweenness_stddev: 3.0,
        },
      });

      const alerts = evaluate(event);
      const alert = alerts.find((a) => a.trigger === "centrality_spike");
      expect(alert).toBeDefined();
      expect(alert).toHaveProperty("id");
      expect(alert).toHaveProperty("rule_id");
      expect(alert).toHaveProperty("rule_name");
      expect(alert).toHaveProperty("trigger", "centrality_spike");
      expect(alert).toHaveProperty("severity");
      expect(alert).toHaveProperty("action");
      expect(alert).toHaveProperty("entity_name", "Strait of Hormuz");
      expect(alert).toHaveProperty("entity_id", "soh-1");
      expect(alert).toHaveProperty("message");
      expect(alert).toHaveProperty("details");
      expect(alert).toHaveProperty("confidence");
      expect(alert).toHaveProperty("status", "active");
      expect(alert).toHaveProperty("created_at");
      expect(alert!.confidence).toBeGreaterThanOrEqual(0);
      expect(alert!.confidence).toBeLessThanOrEqual(1);
    });
  });

  // === Disabled Rules ===

  describe("Disabled rules", () => {
    test("should not trigger disabled rules", () => {
      // Disable centrality_spike rule
      const rule = getRules().find((r) => r.trigger === "centrality_spike");
      expect(rule).toBeDefined();
      enableRule(rule!.id, false);

      const event = makeEvent({
        event_type: "algorithm_completed",
        data: {
          betweenness_score: 100.0,
          betweenness_mean: 5.0,
          betweenness_stddev: 3.0,
        },
      });

      const alerts = evaluate(event);
      const spikeAlert = alerts.find((a) => a.trigger === "centrality_spike");
      expect(spikeAlert).toBeUndefined();

      // Re-enable
      enableRule(rule!.id, true);
    });
  });
});
