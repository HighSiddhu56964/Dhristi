import { useState, useEffect } from 'react';
import type { NodeData } from '../types';
import { X, Loader2 } from 'lucide-react';

interface PredictivePanelProps {
  node: NodeData;
  onClose: () => void;
}

export default function PredictivePanel({ node, onClose }: PredictivePanelProps) {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'Analysis' | 'Scenarios' | 'Triggers'>('Analysis');
  const [animate, setAnimate] = useState(false);

  useEffect(() => {
    let active = true;
    const fetchPrediction = async () => {
      try {
        setLoading(true);
        const res = await fetch(`/graph/predict/${node.id}?nodeLabel=${encodeURIComponent(node.label)}&nodeType=${encodeURIComponent(node.type)}`);
        if (!res.ok) throw new Error("Failed to load prediction briefing");
        const json = await res.json();
        if (active) {
          setData(json);
          setTimeout(() => setAnimate(true), 50);
        }
      } catch (err: any) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    };
    fetchPrediction();
    return () => { active = false; };
  }, [node]);

  const tabs = ['Analysis', 'Scenarios', 'Triggers'];

  return (
    <div className="predictive-panel">
      <div className="predictive-inner">
        <div className="pp-header">
          <div className="pp-title">AGENTIC FORECAST <span className="pp-label">// {data?.entity.label || node.label}</span></div>
          {!loading && data && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div className="pp-verified-badge">REAL-TIME VERIFIED</div>
              <div className="pp-confidence">{data.entity.modelConfidence}% CONFIDENCE</div>
            </div>
          )}
        <button className="pp-close" onClick={onClose}><X size={18} /></button>
      </div>

      <div className="pp-tab-bar">
        {tabs.map(t => (
          <button 
            key={t} 
            className={`pp-tab ${activeTab === t ? 'active' : ''}`}
            onClick={() => { setActiveTab(t as any); setAnimate(false); setTimeout(() => setAnimate(true), 10); }}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="pp-content">
        {loading ? (
          <PredictiveSkeleton />
        ) : error ? (
          <div className="pp-error">ERROR: {error}</div>
        ) : data ? (
          <>
            {activeTab === 'Analysis' && <TabAnalysis data={data} animate={animate} />}
            {activeTab === 'Scenarios' && <TabScenarios data={data.scenarios} animate={animate} />}
            {activeTab === 'Triggers' && <TabTriggers escalations={data.escalationTriggers} deescalations={data.deescalationTriggers} animate={animate} />}
          </>
        ) : null}
      </div>
      </div>
    </div>
  );
}

function formatVal(v: number | string): string {
  if (typeof v === 'string') return v;
  if (v >= 1_000_000_000) return `$${(v / 1_000_000_000).toFixed(1)}B`;
  if (v >= 1_000_000) return `$${(v / 1_000_000).toFixed(1)}M`;
  return v.toLocaleString();
}

function formatPct(v: number): string {
  return typeof v === 'number' ? `${v.toFixed(1)}%` : String(v);
}

// ======================= TAB 1: ANALYSIS =======================
function TabAnalysis({ data, animate }: { data: any, animate: boolean }) {
  if (!data) return null;
  return (
    <div className="pp-tab-page">
      <div className="t1-section">
        <div className="sec-title">LIVE STRATEGIC TELEMETRY & THRESHOLDS</div>
        
        {/* Indicators Section */}
        <div className="ind-list" style={{ marginBottom: '24px' }}>
          {data.indicators?.map((ind: any, i: number) => {
            // Dynamic Scaling: If values are low, zoom in by using a 50-unit max instead of 100.
            const isLowValue = ind.currentValue < 50 && ind.escalationThreshold < 50 && ind.historicalBaseline < 50;
            const maxScale = isLowValue ? 50 : 100;
            
            const pct = Math.min((ind.currentValue / maxScale) * 100, 100);
            const safePct = Math.min((ind.historicalBaseline / maxScale) * 100, 100);
            const threshPct = Math.min((ind.escalationThreshold / maxScale) * 100, 100);
            
            const isCritical = ind.currentValue >= ind.escalationThreshold;
            const isWarn = ind.currentValue >= ind.escalationThreshold * 0.85;
            const colorCls = isCritical ? 'ind-crit' : isWarn ? 'ind-warn' : 'ind-safe';
            
            // Logic for status badge
            let statusLabel = "STABLE";
            let statusCls = "sc-best";
            if (ind.daysToThreshold <= 30) { statusLabel = "CRITICAL"; statusCls = "sc-worst"; }
            else if (ind.daysToThreshold <= 90) { statusLabel = "WARNING"; statusCls = "sc-warn"; }

            return (
              <div key={i} className="ind-row-complex">
                <div className="ind-header-row">
                  <div className="ind-name">{ind.name}</div>
                  <div className={`ind-status-badge ${statusCls}`}>{statusLabel}</div>
                </div>
                
                <div className="ind-track-wrap">
                  <div className="ind-track">
                    <div className={`ind-bar ${colorCls}`} style={{ width: animate ? `${pct}%` : '0%' }}></div>
                    <div className="ind-thresh-safe" style={{ left: `${safePct}%` }}></div>
                    <div className="ind-thresh-crit" style={{ left: `${threshPct}%` }}></div>
                  </div>
                  <div className="ind-nums">
                    <div className="ind-num-group">
                      <span className="ind-label-sm">CURRENT:</span>
                      <span className="ind-cur">{ind.currentValue} {ind.currentUnit}</span>
                    </div>
                    <div className="ind-num-group">
                      <span className="ind-label-sm">SAFETY LIMIT:</span>
                      <span className="ind-thresh-val">{ind.escalationThreshold} {ind.currentUnit}</span>
                    </div>
                    {ind.daysToThreshold && <span className="ind-days">{ind.daysToThreshold} Days until Threshold</span>}
                  </div>
                </div>
                <div className="ind-footer-meta">
                   <span>Baseline: {ind.historicalBaseline} {ind.currentUnit}</span>
                   {ind.significance && <span className="ind-significance">“{ind.significance}”</span>}
                </div>
              </div>
            );
          })}
        </div>



        {/* Metric Comparison Section */}
        <div className="metric-grid">
          <div className="mg-header">CRITICAL METRIC</div>
          <div className="mg-header">2025 (PAST)</div>
          <div className="mg-header">2026 (CURRENT)</div>
          <div className="mg-header">2027 (FUTURE)</div>
          {data.trajectory.metricComparison?.map((m: any, i: number) => (
            <div key={i} className="mg-row">
              <div className="mg-col name">{m.metric} <span className="mg-unit">({m.unit})</span></div>
              <div className={`mg-col val trend-${m.pastTrend}`}>{m.pastValue} <span className="mg-yr">[{m.pastYear}]</span></div>
              <div className="mg-col val">{m.presentValue}</div>
              <div className={`mg-col val trend-${m.futureTrend}`}>{m.projectedValue} <span className="mg-yr">[{m.projectedYear}]</span></div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ======================= TAB 2: SCENARIOS =======================
function TabScenarios({ data, animate }: { data: any[], animate: boolean }) {
  if (!data) return null;
  return (
    <div className="pp-tab-page">
      <div className="sec-title">A. PROBABILISTIC SCENARIOS</div>
      <div className="scenarios-row">
        {data.map((sc, i) => {
          const t = sc.type;
          const cls = t === 'best' ? 'sc-best' : t === 'worst' ? 'sc-worst' : 'sc-base';
          return (
            <div key={i} className={`sc-card ${cls}`}>
              <div className="sc-top">
                <div className="sc-prob">{sc.probability}%</div>
                <div className="sc-name">{sc.name}</div>
              </div>
              <div className="sc-desc">{sc.description}</div>
              <div className="sc-bar-track">
                <div className="sc-bar-fill" style={{ width: animate ? `${sc.probability}%` : '0%' }}></div>
              </div>
              <div className="sc-conds">
                {sc.keyConditions?.map((c: string, j: number) => (
                  <span key={j} className="sc-chip">{c}</span>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      <div className="sec-title" style={{marginTop: '20px'}}>B. ECONOMIC IMPACT (% GDP)</div>
      <div className="ei-chart">
        {data.map((sc, i) => {
          const val = sc.economicImpactGDPPercent;
          const isPos = val > 0;
          const w = Math.min(Math.abs(val) * 10, 100); 
          return (
            <div key={i} className="ei-row">
              <div className="ei-label">{sc.name}</div>
              <div className="ei-track">
                <div className="ei-centerline"></div>
                <div className={`ei-bar ${isPos ? 'pos' : 'neg'}`} 
                     style={{ 
                       width: animate ? `${w}%` : '0%', 
                       left: isPos ? '50%' : `calc(50% - ${w}%)` 
                     }}>
                  <span className="ei-val">{val > 0 ? '+'+val : val}%</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Affected Entities removed to optimize tokens */}
    </div>
  );
}



// ======================= TAB 4: TRIGGERS =======================
function TabTriggers({ escalations, deescalations, animate }: { escalations: any[], deescalations: any[], animate: boolean }) {
  if (!escalations || !deescalations) return null;
  return (
    <div className="pp-tab-page">
      <div className="sec-title">ESCALATION TRIGGERS (90-DAY)</div>
      <div className="trig-list">
        {escalations.map((t, i) => {
          const cls = t.severity === 'critical' ? 'sc-worst' : t.severity === 'high' ? 'sc-warn' : 'sc-base';
          return (
            <div key={i} className={`trig-card ${cls}`}>
               <div className="trig-dot"></div>
               <div className="trig-center">
                 <div className="trig-ev">{t.event}</div>
                 <div className="trig-fin">Impact: {t.financialImpact}</div>
                 <div className="trig-lead">{t.leadTime} warning</div>
               </div>
               <div className="trig-prob">{t.probability90Days}%</div>
            </div>
          );
        })}
      </div>

      <div className="sec-title" style={{marginTop: '20px'}}>DE-ESCALATION TRIGGERS (90-DAY)</div>
      <div className="trig-list">
        {deescalations.map((t, i) => (
          <div key={i} className={`trig-card sc-best`}>
             <div className="trig-dot"></div>
             <div className="trig-center">
               <div className="trig-ev">{t.event}</div>
               <div className="trig-fin">Impact: {t.financialImpact}</div>
               <div className="trig-actors">
                 {t.keyActors?.map((a: string, j: number) => <span key={j} className="sc-chip">{a}</span>)}
               </div>
             </div>
             <div className="trig-prob">{t.probability90Days}%</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function PredictiveSkeleton() {
  return (
    <div className="pp-skeleton">
      <div className="skl-title">INITIALIZING QUANTITATIVE AGENTS...</div>
      <Loader2 size={24} className="skl-spin" />
      <div className="skl-bars">
        <div className="skl-b w70"></div>
        <div className="skl-b w40"></div>
        <div className="skl-b w90"></div>
        <div className="skl-b w50"></div>
      </div>
    </div>
  );
}
