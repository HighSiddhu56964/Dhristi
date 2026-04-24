import React, { useState, useEffect } from 'react';

interface GraphSnapshot {
  id: string;
  name: string;
  timestamp: string;
  nodeCount: number;
  edgeCount: number;
  description?: string;
}

interface TemporalSliderProps {
  onSnapshotSelect: (snapshotId: string) => void;
  currentSnapshotId?: string;
}

export const TemporalSlider: React.FC<TemporalSliderProps> = ({ onSnapshotSelect, currentSnapshotId }) => {
  const [snapshots, setSnapshots] = useState<GraphSnapshot[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchSnapshots = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/temporal/snapshots');
      if (!res.ok) throw new Error('Failed to fetch snapshots');
      const data = await res.json();
      setSnapshots(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error fetching snapshots');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSnapshots();
  }, []);

  const handleCreateSnapshot = async () => {
    const name = prompt("Enter snapshot name (e.g., 'Initial Analysis', 'Post-Red Sea Update')");
    if (!name) return;

    try {
      const res = await fetch('/api/temporal/snapshot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, description: 'User-created snapshot' }),
      });
      if (res.ok) {
        fetchSnapshots();
      }
    } catch (err) {
      console.error("Failed to create snapshot:", err);
    }
  };

  if (loading && snapshots.length === 0) return <div className="temporal-loading">Loading timeline...</div>;

  return (
    <div className="temporal-slider-container">
      <div className="ts-header">
        <h3>TEMPORAL INTELLIGENCE</h3>
        <button className="btn-ts-add" onClick={handleCreateSnapshot} title="Capture Current State">
          📸 SNAPSHOT
        </button>
      </div>

      <div className="ts-timeline">
        {snapshots.length === 0 ? (
          <div className="ts-empty">No snapshots recorded yet.</div>
        ) : (
          <div className="ts-items">
            {snapshots.map((s, index) => (
              <div 
                key={s.id} 
                className={`ts-item ${currentSnapshotId === s.id ? 'active' : ''}`}
                onClick={() => onSnapshotSelect(s.id)}
              >
                <div className="ts-node-point" />
                <div className="ts-info">
                  <span className="ts-name">{s.name}</span>
                  <span className="ts-time">{new Date(s.timestamp).toLocaleString()}</span>
                  <span className="ts-meta">{s.nodeCount} nodes | {s.edgeCount} edges</span>
                </div>
                {index < snapshots.length - 1 && <div className="ts-line" />}
              </div>
            ))}
          </div>
        )}
      </div>

      <style dangerouslySetInnerHTML={{ __html: `
        .temporal-slider-container {
          position: absolute;
          bottom: 0;
          left: 0;
          right: 0;
          background: rgba(10, 15, 25, 0.85);
          backdrop-filter: blur(12px);
          border-top: 1px solid rgba(0, 255, 128, 0.2);
          padding: 12px 20px;
          color: var(--text-dim);
          font-family: 'Inter', sans-serif;
          z-index: 240;
          box-shadow: 0 -10px 30px rgba(0, 0, 0, 0.5);
        }

        .ts-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 15px;
        }

        .ts-header h3 {
          font-size: 0.7rem;
          letter-spacing: 3px;
          color: var(--accent);
          margin: 0;
          text-transform: uppercase;
          font-weight: 800;
          text-shadow: 0 0 10px rgba(0, 255, 128, 0.4);
        }

        .btn-ts-add {
          background: rgba(0, 255, 128, 0.05);
          border: 1px solid var(--accent);
          color: var(--accent);
          font-size: 0.65rem;
          padding: 5px 12px;
          cursor: pointer;
          border-radius: 2px;
          transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
          letter-spacing: 1px;
          animation: pulse-border 2s infinite;
        }

        @keyframes pulse-border {
          0% { box-shadow: 0 0 0 0 rgba(0, 255, 128, 0.4); }
          70% { box-shadow: 0 0 0 6px rgba(0, 255, 128, 0); }
          100% { box-shadow: 0 0 0 0 rgba(0, 255, 128, 0); }
        }

        .btn-ts-add:hover {
          background: var(--accent);
          color: #000;
          transform: translateY(-1px);
        }

        .ts-timeline {
          overflow-x: auto;
          padding-bottom: 10px;
          scrollbar-width: thin;
          scrollbar-color: var(--accent) transparent;
        }

        .ts-items {
          display: flex;
          gap: 50px;
          padding: 10px 20px;
          align-items: flex-start;
        }

        .ts-item {
          position: relative;
          min-width: 160px;
          cursor: pointer;
          transition: all 0.4s;
          opacity: 0.6;
        }

        .ts-item:hover, .ts-item.active {
          opacity: 1;
        }

        .ts-item.active .ts-node-point {
          background: var(--accent);
          box-shadow: 0 0 15px var(--accent);
          transform: scale(1.4);
        }

        .ts-node-point {
          width: 8px;
          height: 8px;
          background: #444;
          border-radius: 50%;
          margin-bottom: 12px;
          border: 2px solid var(--bg);
          position: relative;
          z-index: 2;
          transition: all 0.3s;
        }

        .ts-line {
          position: absolute;
          top: 4px;
          left: 10px;
          width: calc(100% + 50px);
          height: 1px;
          background: linear-gradient(90deg, var(--accent) 0%, rgba(0, 255, 128, 0.1) 100%);
          z-index: 1;
          opacity: 0.3;
        }

        .ts-info {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }

        .ts-name {
          font-size: 0.75rem;
          color: var(--text);
          white-space: nowrap;
          font-weight: 500;
        }

        .ts-time {
          font-size: 0.6rem;
          color: var(--text-dim);
          font-family: 'Courier New', monospace;
        }

        .ts-meta {
          font-size: 0.55rem;
          color: var(--accent);
          background: rgba(0, 255, 128, 0.1);
          padding: 2px 6px;
          border-radius: 10px;
          align-self: flex-start;
          margin-top: 4px;
        }
      `}} />
    </div>
  );
};
