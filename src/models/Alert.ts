/**
 * Alert system types for the Drishti CEP (Complex Event Processing) engine.
 * Phase 3: Autonomous Alerting
 */

// ─── CEP Rule Definition ─────────────────────────────────────────────────────

export type AlertTriggerType = 
  | 'centrality_spike'
  | 'confidence_collapse'
  | 'new_community'
  | 'cascade_threshold';

export type AlertSeverity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export type AlertAction = 'notify' | 'auto_expand' | 'flag_for_review';

export interface CEPRule {
  id: string;
  name: string;
  trigger: AlertTriggerType;
  threshold: number;
  window_seconds: number;
  severity: AlertSeverity;
  action: AlertAction;
  enabled: boolean;
}

// ─── Alert Instance ──────────────────────────────────────────────────────────

export type AlertStatus = 'active' | 'acknowledged' | 'dismissed' | 'archived';

export interface Alert {
  id: string;
  rule_id: string;
  rule_name: string;
  trigger: AlertTriggerType;
  severity: AlertSeverity;
  action: AlertAction;
  entity_name: string;
  entity_id: string;
  message: string;
  details: Record<string, unknown>;
  confidence: number;
  status: AlertStatus;
  created_at: string;
  acknowledged_at?: string;
}

// ─── Graph Event (emitted by graph operations, consumed by CEP) ──────────────

export type GraphEventType =
  | 'node_created'
  | 'edge_created'
  | 'algorithm_completed'
  | 'confidence_updated'
  | 'community_changed'
  | 'graph_expanded';

export interface GraphEvent {
  id: string;
  event_type: GraphEventType;
  entity_name: string;
  entity_id: string;
  data: Record<string, unknown>;
  timestamp: string;
}
