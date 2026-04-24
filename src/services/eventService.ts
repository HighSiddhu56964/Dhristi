import { randomUUID } from 'crypto';
import type { IntelligenceEvent, EventType, EventSeverity } from '../models/IntelligenceEvent.js';

// In-memory store for now. Can be migrated to Redis or MongoDB later.
const eventStore: IntelligenceEvent[] = [];

export async function logEvent(
  entity_name: string,
  event_type: EventType,
  description: string,
  severity: EventSeverity = 'LOW'
): Promise<IntelligenceEvent> {
  const event: IntelligenceEvent = {
    id: randomUUID(),
    entity_name,
    event_type,
    description,
    timestamp: new Date().toISOString(),
    severity
  };
  
  eventStore.unshift(event);
  
  // Keep only the last 1000 events to prevent memory leaks
  if (eventStore.length > 1000) {
    eventStore.pop();
  }
  
  console.log("[Event] [" + severity + "] " + event_type + " on " + entity_name + ": " + description);
  return event;
}

export async function getEvents(limit: number = 50, severity?: EventSeverity): Promise<IntelligenceEvent[]> {
  let filtered = eventStore;
  if (severity) {
    filtered = filtered.filter(e => e.severity === severity);
  }
  return filtered.slice(0, limit);
}
