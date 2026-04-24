import React, { useEffect, useState } from "react";

export interface IntelligenceEvent {
  id: string;
  entity_name: string;
  event_type: 'NODE_ADDED' | 'EDGE_CONFIRMED' | 'ANOMALY_DETECTED' | 'GRAPH_UPDATED';
  description: string;
  timestamp: string;
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
}

export const IntelligenceTimeline: React.FC = () => {
  const [events, setEvents] = useState<IntelligenceEvent[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchEvents = async () => {
    try {
      const res = await fetch("/api/events?limit=20");
      if (res.ok) {
        const data = await res.json();
        setEvents(data);
      }
    } catch (err) {
      console.error("Failed to fetch events", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEvents();
    const interval = setInterval(fetchEvents, 5000); // Poll every 5s
    return () => clearInterval(interval);
  }, []);

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'CRITICAL': return '#ef4444'; // red
      case 'HIGH': return '#f97316'; // orange
      case 'MEDIUM': return '#eab308'; // yellow
      default: return '#3b82f6'; // blue
    }
  };

  if (loading && events.length === 0) {
    return (
      <div className="panel" style={{ height: "100%", padding: "16px", color: "var(--text-dim)" }}>
        Loading intelligence feed...
      </div>
    );
  }

  return (
    <div className="panel" style={{ height: "100%", display: "flex", flexDirection: "column" }}>
      <div className="panel-header" style={{ 
        padding: "12px 16px", 
        borderBottom: "1px solid var(--border)",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between"
      }}>
        <h2 style={{ fontSize: "14px", fontWeight: 600, color: "var(--text-primary)", margin: 0 }}>
          <span style={{ color: "var(--accent)" }}>LIVE</span> EVENT LOG
        </h2>
        <span style={{ fontSize: "10px", color: "var(--text-dim)", background: "rgba(255,255,255,0.05)", padding: "2px 6px", borderRadius: "4px" }}>
          {events.length} Events
        </span>
      </div>

      <div style={{ flex: 1, overflowY: "auto", padding: "16px", display: "flex", flexDirection: "column", gap: "16px" }}>
        {events.length === 0 ? (
          <div style={{ color: "var(--text-dim)", fontSize: "12px", textAlign: "center", marginTop: "20px" }}>
            No recent intelligence events detected.
          </div>
        ) : (
          events.map((event, i) => (
            <div key={event.id} style={{ display: "flex", gap: "12px", position: "relative" }}>
              {/* Timeline line connecting items */}
              {i !== events.length - 1 && (
                <div style={{
                  position: "absolute",
                  left: "5px",
                  top: "16px",
                  bottom: "-16px",
                  width: "1px",
                  background: "var(--border)",
                  zIndex: 0
                }} />
              )}
              
              {/* Indicator Dot */}
              <div style={{
                width: "10px",
                height: "10px",
                borderRadius: "50%",
                background: getSeverityColor(event.severity),
                boxShadow: "0 0 8px " + getSeverityColor(event.severity) + "80",
                marginTop: "4px",
                zIndex: 1
              }} />

              {/* Event Content */}
              <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: "4px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                  <span style={{ fontSize: "12px", fontWeight: 600, color: "var(--text-primary)" }}>
                    {event.entity_name}
                  </span>
                  <span style={{ fontSize: "10px", color: "var(--text-dim)" }}>
                    {new Date(event.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                  </span>
                </div>
                <div style={{ fontSize: "10px", color: getSeverityColor(event.severity), fontWeight: 600 }}>
                  {event.event_type.replace('_', ' ')}
                </div>
                <div style={{ fontSize: "11px", color: "var(--text-secondary)", lineHeight: 1.4 }}>
                  {event.description}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
