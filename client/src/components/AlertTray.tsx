import { useState, useEffect, useRef } from "react";
import { io, type Socket } from "socket.io-client";
import { AlertTriangle, Bell, ChevronDown, ChevronUp, X, Check, Archive, Expand } from "lucide-react";

interface Alert {
  id: string;
  rule_id: string;
  rule_name: string;
  trigger: string;
  severity: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  action: string;
  entity_name: string;
  entity_id: string;
  message: string;
  details: Record<string, unknown>;
  confidence: number;
  status: "active" | "acknowledged" | "dismissed" | "archived";
  created_at: string;
}

interface AlertTrayProps {
  onExpandEntity?: (entityId: string, entityName: string) => void;
}

export default function AlertTray({ onExpandEntity }: AlertTrayProps) {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [expanded, setExpanded] = useState(false);
  const [selectedAlert, setSelectedAlert] = useState<string | null>(null);
  const socketRef = useRef<Socket | null>(null);
  const [flash, setFlash] = useState(false);

  // Fetch existing alerts on mount
  useEffect(() => {
    fetch("/api/alerts?limit=30&status=active")
      .then((r) => r.ok ? r.json() : [])
      .then((data) => setAlerts(data))
      .catch(() => {});

    // Connect to WebSocket for real-time alerts
    const socket = io(window.location.origin, { path: "/socket.io" });
    socketRef.current = socket;

    socket.on("alert", (alert: Alert) => {
      setAlerts((prev) => [alert, ...prev].slice(0, 100));
      setFlash(true);
      setTimeout(() => setFlash(false), 2000);
    });

    socket.on("alert-updated", ({ id, status }: { id: string; status: string }) => {
      setAlerts((prev) =>
        prev.map((a) => (a.id === id ? { ...a, status: status as Alert["status"] } : a))
      );
    });

    return () => { socket.disconnect(); };
  }, []);

  const activeAlerts = alerts.filter((a) => a.status === "active");
  const criticalCount = activeAlerts.filter((a) => a.severity === "CRITICAL").length;
  const highCount = activeAlerts.filter((a) => a.severity === "HIGH").length;

  const handleAck = async (id: string) => {
    await fetch(`/api/alerts/${id}/ack`, { method: "PATCH" });
    setAlerts((prev) => prev.map((a) => a.id === id ? { ...a, status: "acknowledged" } : a));
  };

  const handleDismiss = async (id: string) => {
    await fetch(`/api/alerts/${id}/dismiss`, { method: "PATCH" });
    setAlerts((prev) => prev.map((a) => a.id === id ? { ...a, status: "dismissed" } : a));
    if (selectedAlert === id) setSelectedAlert(null);
  };

  const handleArchive = async (id: string) => {
    await fetch(`/api/alerts/${id}/archive`, { method: "PATCH" });
    setAlerts((prev) => prev.filter((a) => a.id !== id));
    if (selectedAlert === id) setSelectedAlert(null);
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case "CRITICAL": return "#ef4444";
      case "HIGH": return "#f97316";
      case "MEDIUM": return "#eab308";
      default: return "#3b82f6";
    }
  };

  const getTriggerIcon = (trigger: string) => {
    switch (trigger) {
      case "centrality_spike": return "📊";
      case "confidence_collapse": return "⚠️";
      case "new_community": return "🏘️";
      case "cascade_threshold": return "🔗";
      case "SYSTEM": return "⚡";
      default: return "🔔";
    }
  };

  // Always show the tray, but it will be in a collapsed 'Standby' state if no alerts
  // if (activeAlerts.length === 0 && !expanded) return null;

  return (
    <div className="alert-tray" data-expanded={expanded}>
      {/* Collapsed bar */}
      <div
        className={`at-bar ${flash ? "at-flash" : ""} ${activeAlerts.length === 0 ? "at-standby" : ""}`}
        onClick={() => setExpanded(!expanded)}
      >
        <div className="at-bar-left">
          <Bell size={14} className="at-bell" />
          <span className="at-title">AUTONOMOUS ALERTS</span>
          {criticalCount > 0 && (
            <span className="at-badge at-critical">{criticalCount} CRITICAL</span>
          )}
          {highCount > 0 && (
            <span className="at-badge at-high">{highCount} HIGH</span>
          )}
          {activeAlerts.length > 0 && criticalCount === 0 && highCount === 0 && (
            <span className="at-badge at-default">{activeAlerts.length} ACTIVE</span>
          )}
        </div>
        <div className="at-bar-right">
          {expanded ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
        </div>
      </div>

      {/* Expanded alert list */}
      {expanded && (
        <div className="at-list">
          {activeAlerts.length === 0 ? (
            <div className="at-empty">No active alerts. System nominal.</div>
          ) : (
            activeAlerts.slice(0, 20).map((alert) => (
              <div
                key={alert.id}
                className={`at-item ${selectedAlert === alert.id ? "at-selected" : ""}`}
                onClick={() => setSelectedAlert(selectedAlert === alert.id ? null : alert.id)}
              >
                <div className="at-item-header">
                  <div className="at-item-left">
                    <span className="at-severity-dot" style={{ background: getSeverityColor(alert.severity) }} />
                    <span className="at-trigger-icon">{getTriggerIcon(alert.trigger)}</span>
                    <span className="at-entity-name">{alert.entity_name}</span>
                    <span className="at-rule-tag">{alert.rule_name}</span>
                  </div>
                  <div className="at-item-right">
                    <span className="at-confidence">CF {(alert.confidence * 100).toFixed(0)}%</span>
                    <span className="at-time">
                      {new Date(alert.created_at).toLocaleTimeString("en-US", { hour12: false, hour: "2-digit", minute: "2-digit", second: "2-digit" })}
                    </span>
                  </div>
                </div>

                {selectedAlert === alert.id && (
                  <div className="at-item-body">
                    <p className="at-message">{alert.message}</p>
                    <div className="at-details">
                      {Object.entries(alert.details).map(([key, val]) => (
                        <div key={key} className="at-detail-row">
                          <span className="at-detail-key">{key.replace(/_/g, " ")}</span>
                          <span className="at-detail-val">{String(val)}</span>
                        </div>
                      ))}
                    </div>
                    <div className="at-actions">
                      <button className="at-btn at-btn-ack" onClick={(e) => { e.stopPropagation(); handleAck(alert.id); }}>
                        <Check size={12} /> ACK
                      </button>
                      {alert.action === "auto_expand" && onExpandEntity && (
                        <button className="at-btn at-btn-expand" onClick={(e) => { e.stopPropagation(); onExpandEntity(alert.entity_id, alert.entity_name); }}>
                          <Expand size={12} /> EXPAND
                        </button>
                      )}
                      <button className="at-btn at-btn-archive" onClick={(e) => { e.stopPropagation(); handleArchive(alert.id); }}>
                        <Archive size={12} /> ARCHIVE
                      </button>
                      <button className="at-btn at-btn-dismiss" onClick={(e) => { e.stopPropagation(); handleDismiss(alert.id); }}>
                        <X size={12} /> DISMISS
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
