import { useState, useEffect } from 'react';

interface StatusBarProps {
<<<<<<< HEAD
  activeView: 'globe' | 'india' | 'graph';
  graphStats: { nodes: number; edges: number } | null;
  showTelemetry: boolean;
  onToggleTelemetry: () => void;
  onSwitchView: (view: 'globe' | 'india' | 'graph') => void;
}

export default function StatusBar({ activeView, graphStats, showTelemetry, onToggleTelemetry, onSwitchView }: StatusBarProps) {
=======
  activeView: 'globe' | 'graph';
  graphStats: { nodes: number; edges: number } | null;
  showTelemetry: boolean;
  onToggleTelemetry: () => void;
}

export default function StatusBar({ activeView, graphStats, showTelemetry, onToggleTelemetry }: StatusBarProps) {
>>>>>>> 6f18492272acb2396f6894ee2272150ee1f05ea0
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const interval = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(interval);
  }, []);

  const utcStr = time.toISOString().split('.')[0] + 'Z';

  return (
    <div className="status-bar">
      <div className="sb-left">
        <span className="sb-brand">
          <span className="sb-pulse" />
          DRISHTI
        </span>
        <span className="sb-sep">|</span>
        <span className="sb-label">INTELLIGENCE PLATFORM</span>
      </div>
      <div className="sb-center">
<<<<<<< HEAD
        <button 
          className={`sb-chip ${activeView === 'globe' ? 'active' : ''}`}
          onClick={() => onSwitchView('globe')}
        >
          GLOBE {activeView === 'globe' ? '●' : '○'}
        </button>
        <button 
          className={`sb-chip ${activeView === 'india' ? 'active' : ''}`} 
          style={activeView === 'india' ? { color: '#FF6B00', borderColor: '#FF6B00', cursor: 'pointer' } : { cursor: 'pointer' }}
          onClick={() => onSwitchView('india')}
        >
          INDIA {activeView === 'india' ? '●' : '○'}
        </button>
        <button 
          className={`sb-chip ${activeView === 'graph' ? 'active' : ''}`}
          onClick={() => onSwitchView('graph')}
        >
          GRAPH {activeView === 'graph' ? '●' : '○'}
        </button>
=======
        <span className={`sb-chip ${activeView === 'globe' ? 'active' : ''}`}>
          GLOBE {activeView === 'globe' ? '●' : '○'}
        </span>
        <span className={`sb-chip ${activeView === 'graph' ? 'active' : ''}`}>
          GRAPH {activeView === 'graph' ? '●' : '○'}
        </span>
>>>>>>> 6f18492272acb2396f6894ee2272150ee1f05ea0
        {graphStats && (
          <>
            <span className="sb-sep">|</span>
            <span className="sb-metric">{graphStats.nodes} nodes</span>
            <span className="sb-metric">{graphStats.edges} edges</span>
          </>
        )}
      </div>
      <div className="sb-right">
        <button 
          className={`sb-indicator ${showTelemetry ? 'online' : ''}`}
          onClick={onToggleTelemetry}
          style={{ 
            cursor: 'pointer', 
            marginRight: '12px',
            background: showTelemetry ? 'rgba(0, 255, 65, 0.1)' : 'rgba(255, 174, 66, 0.1)',
            borderColor: showTelemetry ? 'var(--green)' : 'var(--amber)',
            color: showTelemetry ? 'var(--green)' : 'var(--amber)'
          }}
        >
          {showTelemetry ? '📡 TELEMETRY: ACTIVE' : '📡 TELEMETRY: STASHED'}
        </button>
        <span className="sb-time">{utcStr}</span>
        <span className="sb-indicator online">SYSTEMS ONLINE</span>
      </div>
    </div>
  );
}
