export type EventType = 'NODE_ADDED' | 'EDGE_CONFIRMED' | 'ANOMALY_DETECTED' | 'GRAPH_UPDATED';
export type EventSeverity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export interface IntelligenceEvent {
  id: string;
  entity_name: string;
  event_type: EventType;
  description: string;
  timestamp: string;
  severity: EventSeverity;
}
