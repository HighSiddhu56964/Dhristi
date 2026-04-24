/**
 * CEP (Complex Event Processing) Rule Engine
 * 
 * Evaluates graph events against configurable rules to detect anomalies.
 * Rules are data-driven (loaded from config, not hardcoded logic).
 * 
 * Phase 3: Autonomous Alerting
 * Feature flag: ENABLE_ALERTS
 */

import { randomUUID } from "crypto";
import type {
  CEPRule,
  Alert,
  AlertTriggerType,
  GraphEvent,
} from "../models/Alert.js";

// ─── Default Rules ───────────────────────────────────────────────────────────

const DEFAULT_RULES: CEPRule[] = [
  {
    id: "rule-centrality-spike",
    name: "Centrality Spike Detector",
    trigger: "centrality_spike",
    threshold: 2.0, // betweenness > μ + 2σ
    window_seconds: 1800, // 30 min
    severity: "HIGH",
    action: "notify",
    enabled: true,
  },
  {
    id: "rule-confidence-collapse",
    name: "Confidence Collapse Alert",
    trigger: "confidence_collapse",
    threshold: 3, // 3+ contradicting sources
    window_seconds: 3600, // 1 hour
    severity: "CRITICAL",
    action: "flag_for_review",
    enabled: true,
  },
  {
    id: "rule-new-community",
    name: "New Community Detected",
    trigger: "new_community",
    threshold: 1, // delta >= 1 new cluster
    window_seconds: 3600,
    severity: "MEDIUM",
    action: "notify",
    enabled: true,
  },
  {
    id: "rule-cascade-threshold",
    name: "Cascade Activation Warning",
    trigger: "cascade_threshold",
    threshold: 0.70, // cascade probability > 70%
    window_seconds: 1800,
    severity: "CRITICAL",
    action: "auto_expand",
    enabled: true,
  },
];

// ─── Rule Store (in-memory, configurable) ────────────────────────────────────

let activeRules: CEPRule[] = [...DEFAULT_RULES];

export function getRules(): CEPRule[] {
  return activeRules;
}

export function setRules(rules: CEPRule[]): void {
  activeRules = rules;
}

export function addRule(rule: CEPRule): void {
  activeRules.push(rule);
}

export function removeRule(ruleId: string): boolean {
  const before = activeRules.length;
  activeRules = activeRules.filter((r) => r.id !== ruleId);
  return activeRules.length < before;
}

export function enableRule(ruleId: string, enabled: boolean): boolean {
  const rule = activeRules.find((r) => r.id === ruleId);
  if (!rule) return false;
  rule.enabled = enabled;
  return true;
}

// ─── Event Window (sliding window for temporal evaluation) ───────────────────

interface WindowEntry {
  event: GraphEvent;
  receivedAt: number;
}

const eventWindow: WindowEntry[] = [];
const MAX_WINDOW_SIZE = 5000;

function pruneWindow(): void {
  const now = Date.now();
  const maxAge = Math.max(...activeRules.map((r) => r.window_seconds)) * 1000;
  while (eventWindow.length > 0 && now - eventWindow[0].receivedAt > maxAge) {
    eventWindow.shift();
  }
  // Hard cap to prevent memory leaks
  while (eventWindow.length > MAX_WINDOW_SIZE) {
    eventWindow.shift();
  }
}

export function pushEvent(event: GraphEvent): void {
  eventWindow.push({ event, receivedAt: Date.now() });
  pruneWindow();
}

export function getWindowSize(): number {
  return eventWindow.length;
}

export function clearWindow(): void {
  eventWindow.length = 0;
}

// ─── Rule Evaluation ─────────────────────────────────────────────────────────

/**
 * Evaluate all enabled rules against the current event window.
 * Returns a list of triggered alerts (may be empty).
 */
export function evaluate(latestEvent: GraphEvent): Alert[] {
  pruneWindow();
  const alerts: Alert[] = [];

  for (const rule of activeRules) {
    if (!rule.enabled) continue;

    const triggered = evaluateRule(rule, latestEvent);
    if (triggered) {
      alerts.push(triggered);
    }
  }

  return alerts;
}

function evaluateRule(rule: CEPRule, latestEvent: GraphEvent): Alert | null {
  switch (rule.trigger) {
    case "centrality_spike":
      return evaluateCentralitySpike(rule, latestEvent);
    case "confidence_collapse":
      return evaluateConfidenceCollapse(rule, latestEvent);
    case "new_community":
      return evaluateNewCommunity(rule, latestEvent);
    case "cascade_threshold":
      return evaluateCascadeThreshold(rule, latestEvent);
    default:
      return null;
  }
}

// ─── Individual Rule Evaluators ──────────────────────────────────────────────

function evaluateCentralitySpike(rule: CEPRule, event: GraphEvent): Alert | null {
  if (event.event_type !== "algorithm_completed") return null;

  const data = event.data as Record<string, number>;
  const betweenness = data.betweenness_score ?? 0;
  const mean = data.betweenness_mean ?? 0;
  const stddev = data.betweenness_stddev ?? 1;

  // Check if betweenness > μ + threshold*σ
  if (stddev > 0 && betweenness > mean + rule.threshold * stddev) {
    return createAlert(rule, event, {
      betweenness,
      mean,
      stddev,
      deviations: ((betweenness - mean) / stddev).toFixed(2),
    });
  }
  return null;
}

function evaluateConfidenceCollapse(rule: CEPRule, event: GraphEvent): Alert | null {
  if (event.event_type !== "confidence_updated") return null;

  const windowMs = rule.window_seconds * 1000;
  const cutoff = Date.now() - windowMs;

  // Count contradicting events (confidence_updated with confirmed=false) for same entity
  const contradictions = eventWindow.filter(
    (w) =>
      w.receivedAt >= cutoff &&
      w.event.event_type === "confidence_updated" &&
      w.event.entity_id === event.entity_id &&
      (w.event.data as Record<string, unknown>).confirmed === false
  );

  if (contradictions.length >= rule.threshold) {
    return createAlert(rule, event, {
      contradiction_count: contradictions.length,
      window_seconds: rule.window_seconds,
      entity: event.entity_name,
    });
  }
  return null;
}

function evaluateNewCommunity(rule: CEPRule, event: GraphEvent): Alert | null {
  if (event.event_type !== "algorithm_completed") return null;

  const data = event.data as Record<string, number>;
  const newCommunities = data.new_communities ?? 0;

  if (newCommunities >= rule.threshold) {
    return createAlert(rule, event, {
      new_communities: newCommunities,
      total_communities: data.total_communities ?? 0,
    });
  }
  return null;
}

function evaluateCascadeThreshold(rule: CEPRule, event: GraphEvent): Alert | null {
  if (event.event_type !== "algorithm_completed" && event.event_type !== "edge_created") return null;

  const data = event.data as Record<string, number>;
  const cascadeProbability = data.cascade_probability ?? 0;

  if (cascadeProbability > rule.threshold) {
    return createAlert(rule, event, {
      cascade_probability: cascadeProbability,
      threshold: rule.threshold,
    });
  }
  return null;
}

// ─── Alert Factory ───────────────────────────────────────────────────────────

function createAlert(
  rule: CEPRule,
  event: GraphEvent,
  details: Record<string, unknown>
): Alert {
  return {
    id: randomUUID(),
    rule_id: rule.id,
    rule_name: rule.name,
    trigger: rule.trigger,
    severity: rule.severity,
    action: rule.action,
    entity_name: event.entity_name,
    entity_id: event.entity_id,
    message: formatAlertMessage(rule, event, details),
    details,
    confidence: computeAlertConfidence(rule, details),
    status: "active",
    created_at: new Date().toISOString(),
  };
}

function formatAlertMessage(
  rule: CEPRule,
  event: GraphEvent,
  details: Record<string, unknown>
): string {
  switch (rule.trigger) {
    case "centrality_spike":
      return `Entity "${event.entity_name}" betweenness centrality spiked to ${details.deviations}σ above mean — potential critical junction point detected.`;
    case "confidence_collapse":
      return `Entity "${event.entity_name}" received ${details.contradiction_count} contradicting source signals within ${rule.window_seconds}s — edge reliability degraded.`;
    case "new_community":
      return `${details.new_communities} new community cluster(s) detected in graph. Total communities: ${details.total_communities}.`;
    case "cascade_threshold":
      return `Cascade activation probability for "${event.entity_name}" reached ${((details.cascade_probability as number) * 100).toFixed(1)}% — exceeds ${(rule.threshold * 100).toFixed(0)}% threshold.`;
    default:
      return `Alert triggered: ${rule.name} on ${event.entity_name}`;
  }
}

function computeAlertConfidence(
  rule: CEPRule,
  details: Record<string, unknown>
): number {
  // Confidence is a function of how far past the threshold we are
  switch (rule.trigger) {
    case "centrality_spike": {
      const dev = parseFloat(String(details.deviations || "2"));
      return Math.min(0.5 + (dev - rule.threshold) * 0.15, 0.99);
    }
    case "confidence_collapse": {
      const count = (details.contradiction_count as number) || 0;
      return Math.min(0.6 + (count - rule.threshold) * 0.1, 0.99);
    }
    case "cascade_threshold": {
      const prob = (details.cascade_probability as number) || 0;
      return Math.min(prob, 0.99);
    }
    default:
      return 0.7;
  }
}
