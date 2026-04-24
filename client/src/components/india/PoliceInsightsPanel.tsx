import React from 'react';
import '../../india.css';

interface CrimeNode {
  id: string;
  type: string;
  severity: number;
  date: string;
  zoneType: string;
  description: string;
  insight: string;
  latitude: number;
  longitude: number;
}

interface PoliceInsightsPanelProps {
  data: CrimeNode | null;
  onClose: () => void;
}

export default function PoliceInsightsPanel({ data, onClose }: PoliceInsightsPanelProps) {
  if (!data) return null;

  return (
    <div className="police-panel-wrapper" style={{
      position: 'absolute',
      top: 0,
      left: 0,
      width: '380px',
      height: '100%',
      background: 'linear-gradient(180deg, rgba(20,8,0,0.97), rgba(10,4,0,0.99))',
      borderRight: '1px solid rgba(255,107,0,0.25)',
      zIndex: 1001,
      display: 'flex',
      flexDirection: 'column',
      animation: 'indiaSlideInLeft 0.35s cubic-bezier(0.16,1,0.3,1)',
      backdropFilter: 'blur(20px)',
    }}>
      <style>
        {`
          @keyframes indiaSlideInLeft {
            from { transform: translateX(-100%); opacity: 0; }
            to { transform: translateX(0); opacity: 1; }
          }
        `}
      </style>
      <div className="dp-header" style={{ padding: '16px 20px', borderBottom: '1px solid rgba(255,107,0,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <div style={{ fontSize: '13px', fontWeight: 700, color: '#FF6B00', letterSpacing: '1px' }}>POLICE INSIGHTS</div>
          <div style={{ fontSize: '9px', color: '#BF8040', letterSpacing: '1px', marginTop: '2px' }}>CRIME HOTSPOT ANALYSIS</div>
        </div>
        <button onClick={onClose} style={{ background: 'transparent', border: 'none', color: '#FF6B00', fontSize: '18px', cursor: 'pointer' }}>✕</button>
      </div>

      <div style={{ padding: '20px', overflowY: 'auto', flex: 1 }}>
        <div style={{
          background: 'rgba(255, 107, 0, 0.05)',
          border: '1px solid rgba(255, 107, 0, 0.2)',
          padding: '16px',
          borderRadius: '6px',
          marginBottom: '20px'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
            <div style={{ color: '#FF6B00', fontSize: '12px', fontWeight: 'bold' }}>{data.type.toUpperCase()}</div>
            <span style={{ 
              background: 'rgba(239, 83, 80, 0.2)', 
              color: '#EF5350', 
              fontSize: '10px', 
              fontWeight: 'bold',
              padding: '2px 8px',
              borderRadius: '4px'
            }}>Severity: Level {data.severity}</span>
          </div>
          <div style={{ color: '#FFCC80', fontSize: '15px', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span>📍</span> {data.zoneType}
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px dashed rgba(255,107,0,0.2)', paddingTop: '10px' }}>
            <span style={{ color: '#BF8040', fontSize: '11px', display: 'flex', alignItems: 'center', gap: '4px' }}>
               <span>🕒</span> {data.date}
            </span>
          </div>
        </div>

        <div style={{ marginBottom: '24px' }}>
          <div style={{ color: '#FF6B00', fontSize: '11px', letterSpacing: '1px', marginBottom: '8px' }}>INCIDENT LOG</div>
          <p style={{ color: '#FFF3E0', fontSize: '13px', lineHeight: '1.6', opacity: 0.9 }}>
            {data.description}
          </p>
        </div>

        <div style={{
           background: 'rgba(255, 23, 68, 0.08)',
           borderLeft: '4px solid #ff1744',
           padding: '16px',
           borderRadius: '4px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
            <span style={{ fontSize: '18px' }}>🚨</span>
            <span style={{ color: '#ff1744', fontSize: '12px', fontWeight: 'bold', letterSpacing: '1px' }}>AI PATTERN INSIGHT</span>
          </div>
          <p style={{ color: '#FFF', fontSize: '13px', lineHeight: '1.6', letterSpacing: '0.2px' }}>
            {data.insight}
          </p>
          <div style={{ fontSize: '9px', color: '#ff6b00', marginTop: '14px', opacity: 0.7, borderTop: '1px solid rgba(255,107,0,0.1)', paddingTop: '8px' }}>
            AUTOMATED INTELLIGENCE / SIMULATED PARAMETERS.
          </div>
        </div>
      </div>
    </div>
  );
}
