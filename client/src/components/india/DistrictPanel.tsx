import { useState, useEffect } from 'react';

interface Problem {
  id: string;
  name: string;
  severity: number;
  affected_talukas: string[];
  description: string;
  recommended_schemes: string[];
  causal_chain: string[];
  category: string;
}

interface SchemeInfo {
  name: string;
  ministry: string;
  description: string;
  benefit: string;
  url: string;
  active: boolean;
}

interface RiskIndex {
  score: number;
  rating: string;
  breakdown: Record<string, number>;
}

interface NewsArticle {
  title: string;
  description: string;
  url: string;
  source: string;
  publishedAt: string;
  image: string;
}

interface DistrictData {
  district: any;
  problems: Problem[];
  riskIndex: RiskIndex;
  schemeMatches: { problem: string; problem_name: string; severity: number; schemes: SchemeInfo[]; solutions: string[] }[];
  comparisons: { national: any; state: any };
}

interface DistrictPanelProps {
  district: string;
  state: string;
  onClose: () => void;
}

function SeverityBar({ severity }: { severity: number }) {
  const dots = [1, 2, 3, 4, 5];
  return (
    <div className="severity-bar">
      {dots.map(d => {
        const filled = d <= Math.round(severity);
        const cls = severity <= 2 ? 'low' : severity <= 3.5 ? 'mid' : 'high';
        return <div key={d} className={`sev-dot ${filled ? `filled ${cls}` : ''}`} />;
      })}
    </div>
  );
}

function TrendIndicator({ value, benchmark, invert = false }: { value: number; benchmark: number; invert?: boolean }) {
  const better = invert ? value < benchmark : value > benchmark;
  return (
    <span className={`stat-trend ${better ? 'up' : 'down'}`}>
      {better ? '▲' : '▼'} vs nat'l
    </span>
  );
}

export default function DistrictPanel({ district, state, onClose }: DistrictPanelProps) {
  const [data, setData] = useState<DistrictData | null>(null);
  const [news, setNews] = useState<NewsArticle[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'overview' | 'problems' | 'schemes' | 'solutions' | 'news'>('overview');
  const [expandedProblem, setExpandedProblem] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    setData(null);
    setNews([]);
    setActiveTab('overview');

    fetch(`/api/india/district/${encodeURIComponent(district)}`)
      .then(r => r.json())
      .then(d => {
        setData(d);
        setLoading(false);
      })
      .catch(err => {
        console.error('[DistrictPanel] Failed to load:', err);
        setLoading(false);
      });

    fetch(`/api/india/news/${encodeURIComponent(district)}`)
      .then(r => r.json())
      .then(d => setNews(d.articles || []))
      .catch(() => {});
  }, [district]);

  if (loading) {
    return (
      <div className="district-panel">
        <div className="dp-header">
          <div>
            <h2>{district}</h2>
            <div className="dp-state">{state}</div>
          </div>
          <button className="dp-close" onClick={onClose}>✕</button>
        </div>
        <div className="dp-body">
          <div className="india-loading">
            <div className="india-spinner" />
            <div className="india-loading-text">ANALYZING {district.toUpperCase()}...</div>
          </div>
        </div>
      </div>
    );
  }

  if (!data || !data.district) {
    return (
      <div className="district-panel">
        <div className="dp-header">
          <div>
            <h2>{district}</h2>
            <div className="dp-state">{state}</div>
          </div>
          <button className="dp-close" onClick={onClose}>✕</button>
        </div>
        <div className="dp-body">
          <div style={{ textAlign: 'center', padding: '40px 20px', color: '#BF8040', fontSize: '11px' }}>
            ⚠ Intelligence data not available for {district}.<br />
            <span style={{ fontSize: '9px', color: '#7a5030' }}>Only pilot district (Kolhapur) has full data in this version.</span>
          </div>
        </div>
      </div>
    );
  }

  const d = data.district;
  const risk = data.riskIndex;
  const natl = data.comparisons.national;

  const TABS = [
    { id: 'overview' as const, label: 'OVERVIEW', icon: '📊' },
    { id: 'problems' as const, label: 'PROBLEMS', icon: '⚠️', count: data.problems.length },
    { id: 'schemes' as const, label: 'SCHEMES', icon: '🏛️' },
    { id: 'solutions' as const, label: 'SOLUTIONS', icon: '💡' },
    { id: 'news' as const, label: 'NEWS', icon: '📰', count: news.length },
  ];

  return (
    <div className="district-panel">
      {/* Header */}
      <div className="dp-header">
        <div>
          <h2>{district}</h2>
          <div className="dp-state">{state} • {d.state_code || 'MH'}</div>
        </div>
        <button className="dp-close" onClick={onClose}>✕</button>
      </div>

      {/* Tab Bar */}
      <div style={{
        display: 'flex',
        borderBottom: '1px solid rgba(255,107,0,0.15)',
        padding: '0 12px',
      }}>
        {TABS.map(t => (
          <button
            key={t.id}
            onClick={() => setActiveTab(t.id)}
            style={{
              flex: 1,
              padding: '8px 4px',
              background: 'transparent',
              border: 'none',
              borderBottom: activeTab === t.id ? '2px solid #FF6B00' : '2px solid transparent',
              color: activeTab === t.id ? '#FF6B00' : '#BF8040',
              fontFamily: 'JetBrains Mono, monospace',
              fontSize: '8px',
              letterSpacing: '0.5px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '4px',
              transition: 'all 0.2s',
            }}
          >
            <span>{t.icon}</span>
            {t.label}
            {t.count !== undefined && (
              <span style={{
                fontSize: '7px',
                padding: '1px 4px',
                borderRadius: '6px',
                background: activeTab === t.id ? 'rgba(255,107,0,0.2)' : 'rgba(255,107,0,0.08)',
                color: '#FF6B00',
              }}>{t.count}</span>
            )}
          </button>
        ))}
      </div>

      {/* Body */}
      <div className="dp-body">
        {/* ═══ OVERVIEW TAB ═══ */}
        {activeTab === 'overview' && (
          <>
            {/* Risk Gauge */}
            <div className="risk-gauge">
              <div className={`risk-circle ${risk.score <= 35 ? 'low' : risk.score <= 60 ? 'mid' : 'high'}`}>
                {risk.score}
              </div>
              <div className="risk-info">
                <div className="risk-label">COMPOSITE RISK INDEX</div>
                <div className="risk-desc">
                  {risk.rating} risk district. {risk.score <= 40 ? 'Performing well on most governance metrics.' :
                    risk.score <= 60 ? 'Moderate gaps in healthcare and infrastructure.' :
                    'Critical intervention needed across multiple sectors.'}
                </div>
              </div>
            </div>

            {/* Stat Cards */}
            <div className="dp-section-title">📊 DISTRICT OVERVIEW</div>
            <div className="stat-grid">
              <div className="stat-card">
                <div className="stat-value">{(d.population / 100000).toFixed(1)}L</div>
                <div className="stat-label">Population</div>
              </div>
              <div className="stat-card">
                <div className="stat-value">{d.area_km2.toLocaleString()}</div>
                <div className="stat-label">Area (km²)</div>
              </div>
              <div className="stat-card">
                <div className="stat-value">{d.literacy_rate}%</div>
                <div className="stat-label">Literacy</div>
                <TrendIndicator value={d.literacy_rate} benchmark={natl.literacy_rate} />
              </div>
              <div className="stat-card">
                <div className="stat-value">₹{(d.economy.gdp_estimate_cr / 1000).toFixed(0)}K Cr</div>
                <div className="stat-label">GDP Est.</div>
              </div>
              <div className="stat-card">
                <div className="stat-value">{d.health.imr}</div>
                <div className="stat-label">IMR</div>
                <TrendIndicator value={d.health.imr} benchmark={natl.imr} invert />
              </div>
              <div className="stat-card">
                <div className="stat-value">{d.sex_ratio}</div>
                <div className="stat-label">Sex Ratio</div>
                <TrendIndicator value={d.sex_ratio} benchmark={natl.sex_ratio} />
              </div>
            </div>

            {/* Risk Breakdown */}
            <div className="dp-section-title">🎯 RISK BREAKDOWN</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginBottom: '20px' }}>
              {Object.entries(risk.breakdown).map(([key, value]) => (
                <div key={key} style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <span style={{ fontSize: '8px', color: '#BF8040', width: '80px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                    {key}
                  </span>
                  <div style={{ flex: 1, height: '6px', background: 'rgba(255,107,0,0.08)', borderRadius: '3px', overflow: 'hidden' }}>
                    <div style={{
                      width: `${value}%`,
                      height: '100%',
                      borderRadius: '3px',
                      background: value <= 35 ? '#26A69A' : value <= 60 ? '#FFA726' : '#EF5350',
                      transition: 'width 0.8s ease-out',
                    }} />
                  </div>
                  <span style={{ fontSize: '9px', color: '#FFCC80', width: '30px', textAlign: 'right' }}>{value}</span>
                </div>
              ))}
            </div>

            {/* Key Indicators */}
            <div className="dp-section-title">🏥 KEY INDICATORS</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px', fontSize: '9px' }}>
              {[
                { label: 'Beds/1000', value: d.health.beds_per_1000, natl: natl.beds_per_1000 },
                { label: 'PHCs', value: d.health.phcs, natl: null },
                { label: 'Piped Water', value: `${d.infrastructure.piped_water_pct}%`, natl: `${natl.piped_water_pct}%` },
                { label: 'Electrification', value: `${d.infrastructure.electrified_villages_pct}%`, natl: `${natl.electrified_villages_pct}%` },
                { label: 'Primary Crop', value: d.economy.primary_crop, natl: null },
                { label: 'Sugar Mills', value: d.economy.sugar_mills, natl: null },
                { label: 'Avg Rainfall', value: `${d.environment.avg_rainfall_mm}mm`, natl: null },
                { label: 'Talukas', value: d.talukas.length, natl: null },
              ].map(({ label, value, natl: n }) => (
                <div key={label} style={{
                  padding: '6px 8px',
                  background: 'rgba(255,107,0,0.03)',
                  border: '1px solid rgba(255,107,0,0.08)',
                  borderRadius: '3px',
                }}>
                  <div style={{ color: '#BF8040', fontSize: '7px', letterSpacing: '0.5px', textTransform: 'uppercase' }}>{label}</div>
                  <div style={{ color: '#FFCC80', fontWeight: 600 }}>
                    {value}
                    {n && <span style={{ fontSize: '7px', color: '#7a5030', marginLeft: '4px' }}>nat'l: {n}</span>}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {/* ═══ PROBLEMS TAB ═══ */}
        {activeTab === 'problems' && (
          <>
            <div className="dp-section-title">⚠️ DETECTED PROBLEMS ({data.problems.length})</div>
            {data.problems.map(p => (
              <div
                key={p.id}
                className="problem-card"
                onClick={() => setExpandedProblem(expandedProblem === p.id ? null : p.id)}
              >
                <div className="pc-header">
                  <span className="pc-name">{p.name}</span>
                  <SeverityBar severity={p.severity} />
                </div>
                <div className="pc-desc">{p.description}</div>
                {expandedProblem === p.id && (
                  <div style={{ marginTop: '8px', paddingTop: '8px', borderTop: '1px solid rgba(255,107,0,0.1)' }}>
                    <div style={{ fontSize: '8px', color: '#BF8040', marginBottom: '6px', letterSpacing: '1px' }}>
                      CAUSAL CHAIN
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', marginBottom: '8px' }}>
                      {p.causal_chain.map((c, i) => (
                        <span key={i} style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <span style={{
                            fontSize: '8px',
                            padding: '2px 6px',
                            background: 'rgba(255,107,0,0.08)',
                            border: '1px solid rgba(255,107,0,0.15)',
                            borderRadius: '3px',
                            color: '#FFCC80',
                          }}>{c}</span>
                          {i < p.causal_chain.length - 1 && <span style={{ color: '#FF6B00', fontSize: '8px' }}>→</span>}
                        </span>
                      ))}
                    </div>
                    <div style={{ fontSize: '8px', color: '#BF8040', marginBottom: '4px', letterSpacing: '1px' }}>
                      AFFECTED TALUKAS
                    </div>
                    <div className="pc-talukas">
                      {p.affected_talukas.join(' • ')}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </>
        )}

        {/* ═══ SCHEMES TAB ═══ */}
        {activeTab === 'schemes' && (
          <>
            <div className="dp-section-title">🏛️ MATCHED GOVERNMENT SCHEMES</div>
            {data.schemeMatches.map(sm => (
              <div key={sm.problem} style={{ marginBottom: '16px' }}>
                <div style={{
                  fontSize: '9px',
                  color: '#FF6B00',
                  fontWeight: 600,
                  marginBottom: '6px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                }}>
                  <span style={{
                    width: '6px', height: '6px', borderRadius: '50%',
                    background: sm.severity <= 2 ? '#26A69A' : sm.severity <= 3.5 ? '#FFA726' : '#EF5350',
                  }} />
                  For: {sm.problem_name}
                </div>
                {sm.schemes.map((s, i) => (
                  <div key={i} className="scheme-card">
                    <div className="sc-name">{s.name}</div>
                    <div className="sc-ministry">{s.ministry}</div>
                    <div className="sc-benefit">{s.benefit}</div>
                    <a
                      href={s.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        fontSize: '8px',
                        color: '#FF6B00',
                        textDecoration: 'none',
                        marginTop: '4px',
                        display: 'inline-block',
                      }}
                    >
                      Learn more →
                    </a>
                  </div>
                ))}
              </div>
            ))}
          </>
        )}

        {/* ═══ SOLUTIONS TAB ═══ */}
        {activeTab === 'solutions' && (
          <>
            <div className="dp-section-title">💡 ACTIONABLE GOVERNANCE SOLUTIONS</div>
            {data.schemeMatches.map(sm => (
              <div key={`sol-${sm.problem}`} style={{ marginBottom: '16px' }}>
                <div style={{
                  fontSize: '9px',
                  color: '#FF6B00',
                  fontWeight: 600,
                  marginBottom: '8px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                }}>
                  <span style={{
                    width: '6px', height: '6px', borderRadius: '50%',
                    background: sm.severity <= 2 ? '#26A69A' : sm.severity <= 3.5 ? '#FFA726' : '#EF5350',
                  }} />
                  For: {sm.problem_name}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  {(sm.solutions || []).map((sol, i) => (
                    <div key={i} style={{
                      padding: '8px 10px',
                      background: 'rgba(255,107,0,0.05)',
                      borderLeft: '2px solid rgba(255,107,0,0.4)',
                      borderRadius: '0 4px 4px 0',
                      fontSize: '9px',
                      lineHeight: '1.4',
                      color: '#FFCC80',
                    }}>
                      <div style={{ display: 'flex', gap: '8px', alignItems: 'flex-start' }}>
                        <span style={{ fontSize: '10px', marginTop: '-1px' }}>↳</span>
                        <div>{sol}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </>
        )}

        {/* ═══ NEWS TAB ═══ */}
        {activeTab === 'news' && (
          <>
            <div className="dp-section-title">📰 LATEST INTELLIGENCE ({news.length})</div>
            {news.length === 0 && (
              <div style={{ textAlign: 'center', padding: '30px', color: '#BF8040', fontSize: '10px' }}>
                No recent news found for {district}
              </div>
            )}
            {news.map((article, i) => (
              <a
                key={i}
                href={article.url}
                target="_blank"
                rel="noopener noreferrer"
                style={{ textDecoration: 'none' }}
              >
                <div className="news-card">
                  {article.image && (
                    <img
                      src={article.image}
                      alt=""
                      style={{
                        width: '100%',
                        height: '80px',
                        objectFit: 'cover',
                        borderRadius: '3px',
                        marginBottom: '6px',
                        opacity: 0.8,
                      }}
                      onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }}
                    />
                  )}
                  <div className="nc-title">{article.title}</div>
                  <div className="nc-meta">
                    <span>{article.source}</span>
                    <span>{article.publishedAt ? new Date(article.publishedAt).toLocaleDateString() : ''}</span>
                  </div>
                </div>
              </a>
            ))}
          </>
        )}
      </div>
    </div>
  );
}
