<<<<<<< HEAD
import { useState, useCallback, useRef, useEffect, lazy, Suspense } from "react";
=======
import { useState, useCallback, useRef, useEffect } from "react";
>>>>>>> 6f18492272acb2396f6894ee2272150ee1f05ea0
import StatusBar from "./components/StatusBar";
import JarvisPanel from "./components/JarvisPanel";
import GlobeView from "./components/GlobeView";
import GraphCanvas from "./components/GraphCanvas";
import IntelPanel from "./components/IntelPanel";
import PredictivePanel from "./components/PredictivePanel";
import Legend from "./components/Legend";
import { IntelligenceTimeline } from "./components/IntelligenceTimeline";
import AlertTray from "./components/AlertTray";
import { TemporalSlider } from "./components/TemporalSlider";
import type { GraphPayload, NodeData } from "./types";
import { sanitizeGraphData, mergeGraphData } from "./types";
import { io } from "socket.io-client";
import "../src/predictive.css";
import "../src/alerts.css";

<<<<<<< HEAD
// Lazy load the India map to avoid loading Leaflet on every page
const IndiaMapView = lazy(() => import("./components/india/IndiaMapView"));

=======
>>>>>>> 6f18492272acb2396f6894ee2272150ee1f05ea0
const MediaGalleryItem = ({ node }: { node: any }) => {
  const [wikiImage, setWikiImage] = useState<string | null>(null);
  
  useEffect(() => {
    fetch(`/graph/entity/${encodeURIComponent(node.label || node.id)}`)
      .then(r => r.json())
      .then(w => {
         if (w.thumbnail) setWikiImage(w.thumbnail);
      })
      .catch(() => {});
  }, [node]);

  const defaultAvatar = `https://ui-avatars.com/api/?name=${encodeURIComponent(node.label || node.id)}&background=001100&color=00ff41&size=200&font-size=0.33&length=2`;
  const fallbackSVG = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200"><rect width="200" height="200" fill="%23001100"/><text x="50%" y="50%" font-family="monospace" font-size="20" fill="%2300ff41" dominant-baseline="middle" text-anchor="middle">INTEL</text></svg>';

  return (
    <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', padding: '12px', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      <div style={{ width: '120px', height: '120px', marginBottom: '12px', overflow: 'hidden', borderRadius: '4px', border: '1px solid rgba(0, 255, 65, 0.3)' }}>
        <img 
          src={wikiImage || defaultAvatar} 
          alt={node.label || node.id} 
          style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block', opacity: 0.85, filter: 'contrast(1.2)' }} 
          onError={(e) => { e.currentTarget.src = fallbackSVG; }}
        />
      </div>
      <div style={{ fontSize: '11px', fontWeight: 'bold', color: 'var(--green)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', width: '100%' }}>
        {node.label || node.id}
      </div>
      <div style={{ fontSize: '8px', color: 'var(--text-dim)' }}>{node.type}</div>
    </div>
  );
};

export default function App() {
<<<<<<< HEAD
  const [activeView, setActiveView] = useState<'globe' | 'india' | 'graph'>('globe');
=======
  const [activeView, setActiveView] = useState<'globe' | 'graph'>('globe');
>>>>>>> 6f18492272acb2396f6894ee2272150ee1f05ea0
  const [graphData, setGraphData] = useState<GraphPayload | null>(null);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedNode, setSelectedNode] = useState<NodeData | null>(null);
  const [expanding, setExpanding] = useState(false);
  const [predictiveNode, setPredictiveNode] = useState<NodeData | null>(null);
  const [reEvalLoading, setReEvalLoading] = useState(false);
  const [reEvalResult, setReEvalResult] = useState<any>(null);
  const [searchInput, setSearchInput] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [showSitRep, setShowSitRep] = useState(false);
  const [showMediaGallery, setShowMediaGallery] = useState(false);
  const [currentSnapshotId, setCurrentSnapshotId] = useState<string | undefined>();
  const [showTelemetry, setShowTelemetry] = useState(true);
<<<<<<< HEAD
  const [evolutionLevel, setEvolutionLevel] = useState(1);
  const [isEvolutionActive, setIsEvolutionActive] = useState(false);
=======
>>>>>>> 6f18492272acb2396f6894ee2272150ee1f05ea0
  const graphRef = useRef<any>(null);
  const aisEnabled = useRef(false);

  const handleSnapshotSelect = useCallback(async (id: string) => {
    setLoading(true);
    setCurrentSnapshotId(id);
    try {
      const res = await fetch(`/api/temporal/graph/${id}`);
      if (!res.ok) throw new Error("Failed to load snapshot");
      const raw = await res.json();
      setGraphData(sanitizeGraphData(raw));
    } catch (e) {
      setError("Failed to load historical snapshot: " + (e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  // Setup WebSocket for Live AIS Streaming
  import("react").then((react) => {
    react.useEffect(() => {
      const socket = io(window.location.origin, { path: "/socket.io" });
      socket.on("connect", () => console.log("[Socket] Connected to server for real-time intel"));
      socket.on("ais-graph-update", (payload: GraphPayload) => {
        if (!aisEnabled.current) aisEnabled.current = true;
        setGraphData(prev => {
          if (!prev) return payload; // If no graph, this becomes the graph
          return mergeGraphData(prev, payload);
        });
      });
      return () => { socket.disconnect(); };
    }, []);
  });

  const handleQuery = useCallback(async (q: string) => {
    if (!q.trim()) return;
    setLoading(true);
    setError(null);
    setSelectedNode(null);
    setQuery(q);
    try {
      const res = await fetch("/graph/query", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: q }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || `Request failed: ${res.status}`);
      }
      const raw = await res.json();
      const sanitized = sanitizeGraphData(raw);
      setGraphData(sanitized);
      setActiveView('graph');

      // Auto-create a snapshot for this intelligence query
      fetch("/api/temporal/snapshot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          name: `Query: ${q.slice(0, 30)}...`, 
          description: `Automatic snapshot for query: ${q}` 
        }),
      }).catch(() => {}); // Best effort
    } catch (e: unknown) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  const handleNodeClick = useCallback((node: NodeData) => {
    setSelectedNode(node);
  }, []);

  const handleClosePanel = useCallback(() => {
    setSelectedNode(null);
  }, []);

  const handleExpand = useCallback(async (nodeId: string, label: string) => {
    if (!graphData) return;
    setExpanding(true);
    try {
      const res = await fetch("/graph/expand", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nodeId, label }),
      });
      if (!res.ok) throw new Error("Expansion failed");
      const raw = await res.json();
      const incoming = sanitizeGraphData(raw);
      setGraphData((prev) => prev ? mergeGraphData(prev, incoming) : incoming);
    } catch (e) {
      setError("Failed to expand node: " + (e as Error).message);
    } finally {
      setExpanding(false);
    }
  }, [graphData]);

  const handleApplySuggestions = useCallback((newNodes: any[], newEdges: any[]) => {
    setGraphData(prev => {
      if (!prev) return prev;
      const incoming: GraphPayload = { nodes: newNodes, edges: newEdges, meta: prev.meta };
      return mergeGraphData(prev, incoming);
    });
  }, []);

<<<<<<< HEAD
  const handleSwitchView = useCallback((view: 'globe' | 'india' | 'graph') => {
=======
  const handleSwitchView = useCallback((view: 'globe' | 'graph') => {
>>>>>>> 6f18492272acb2396f6894ee2272150ee1f05ea0
    if (view === 'graph' && !graphData) return;
    setActiveView(view);
  }, [graphData]);

  const handleReEvaluate = useCallback(async () => {
    if (!graphData || reEvalLoading) return;
    setReEvalLoading(true);
    setReEvalResult(null);
    try {
      const res = await fetch("/graph/re-evaluate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nodes: graphData.nodes, edges: graphData.edges }),
      });
      if (!res.ok) throw new Error("Re-evaluation failed");
      const data = await res.json();
      setReEvalResult(data);
    } catch (e) {
      setError("Re-evaluation failed: " + (e as Error).message);
    } finally {
      setReEvalLoading(false);
    }
  }, [graphData, reEvalLoading]);

  const handleApplyReEval = useCallback(() => {
    if (!reEvalResult?.newNodes || !reEvalResult?.newEdges) return;
<<<<<<< HEAD
    
    // Tag new nodes and edges
    const taggedNodes = (reEvalResult.newNodes || []).map((n: any) => ({
      ...n,
      metadata: { ...n.metadata, isNew: true }
    }));
    const taggedEdges = (reEvalResult.newEdges || []).map((e: any) => ({
      ...e,
      metadata: { ...e.metadata, isNew: true }
    }));

    setGraphData(prev => {
      if (!prev) return prev;
      const incoming: GraphPayload = { nodes: taggedNodes, edges: taggedEdges, meta: prev.meta };
      return mergeGraphData(prev, incoming);
    });
    
    setIsEvolutionActive(true);
    setEvolutionLevel(0); // Start at "Before"
    
    // Smoothly animate to "After"
    setTimeout(() => {
      let val = 0;
      const interval = setInterval(() => {
        val += 0.05;
        if (val >= 1) {
          setEvolutionLevel(1);
          clearInterval(interval);
        } else {
          setEvolutionLevel(val);
        }
      }, 50);
    }, 500);

=======
    setGraphData(prev => {
      if (!prev) return prev;
      const incoming: GraphPayload = { nodes: reEvalResult.newNodes, edges: reEvalResult.newEdges, meta: prev.meta };
      return mergeGraphData(prev, incoming);
    });
>>>>>>> 6f18492272acb2396f6894ee2272150ee1f05ea0
    setReEvalResult(null);
  }, [reEvalResult]);

  const graphStats = graphData ? { nodes: graphData.nodes.length, edges: graphData.edges.length } : null;

  return (
    <div className="dashboard">
      <StatusBar 
        activeView={activeView} 
        graphStats={graphStats} 
        showTelemetry={showTelemetry}
        onToggleTelemetry={() => setShowTelemetry(!showTelemetry)}
<<<<<<< HEAD
        onSwitchView={handleSwitchView}
=======
>>>>>>> 6f18492272acb2396f6894ee2272150ee1f05ea0
      />

      {/* Main Content Area */}
      <div className="dashboard-body">
        {/* Main Viewport — Globe or Graph */}
        <div className="main-viewport">
          {/* Graph Header when in graph mode */}
          {activeView === 'graph' && graphData && (
            <div className="graph-header">
              <div className="gh-left">
                <span className="gh-icon">⓿</span>
                <h2>Knowledge Graph</h2>
                <div className="gh-query">Query: &quot;{query}&quot;</div>
              </div>
              <div className="gh-right">
                <span className="gh-stat">{graphData.nodes.length}</span> nodes
                <span className="gh-sep">·</span>
                <span className="gh-stat">{graphData.edges.length}</span> edges
                <span className="gh-sep">·</span>
                
                <div className={`gh-search-container ${isSearching ? 'active' : ''}`}>
                  <button className="gh-search-toggle" onClick={() => setIsSearching(!isSearching)}>
                    🔍
                  </button>
                  {isSearching && (
                    <div className="gh-search-input-wrap">
                      <input 
                        type="text" 
                        placeholder="Search entities..." 
                        value={searchInput}
                        onChange={(e) => setSearchInput(e.target.value)}
                        autoFocus
                      />
                      {searchInput && (
                        <div className="gh-search-results">
                          {graphData.nodes
                            .filter(n => (n.label || n.id).toLowerCase().includes(searchInput.toLowerCase()))
                            .slice(0, 6)
                            .map(n => (
                              <div 
                                key={n.id} 
                                className="gh-search-item"
                                onClick={() => {
                                  handleNodeClick(n);
                                  graphRef.current?.highlightNode(n.id);
                                  setSearchInput('');
                                  setIsSearching(false);
                                }}
                              >
                                <span className="item-label">{n.label || n.id}</span>
                                <span className="item-type">{n.type}</span>
                              </div>
                            ))
                          }
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <span className="gh-sep">·</span>
                <button className="btn-predictive" onClick={() => setShowSitRep(true)}>
                  📄 SITREP
                </button>
                <button className="btn-predictive" onClick={() => setShowMediaGallery(true)}>
                  🖼️ MEDIA
                </button>
                <span className="gh-sep">·</span>
                <button className="btn-predictive" onClick={() => {
                    // Synthesize an aggregate node representing the entire graph event
                    const aggregateNode = {
                      id: `scenario-${Date.now()}`,
                      label: query || 'Current Geopolitical Scenario',
                      type: 'EVENT',
                      properties: {
                        description: `Multi-actor scenario with ${graphData.nodes.length} entities and ${graphData.edges.length} relationships`,
                        nodes: graphData.nodes.length,
                        edges: graphData.edges.length,
                      }
                    };
                    setPredictiveNode(aggregateNode as any);
                  }}>
                  PREDICTIVE ANALYSIS
                </button>
                <button className="btn-reevaluate" onClick={handleReEvaluate} disabled={reEvalLoading}>
                  {reEvalLoading ? '⟳ ANALYZING...' : '⚡ RE-EVALUATE'}
                </button>
              </div>
            </div>
          )}

          <div className="viewport-content">
            {activeView === 'globe' && <GlobeView />}
<<<<<<< HEAD
            {activeView === 'india' && (
              <Suspense fallback={
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', background: '#0a0500' }}>
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: '24px', marginBottom: '8px' }}>🇮🇳</div>
                    <div style={{ fontSize: '10px', color: '#FF6B00', letterSpacing: '2px' }}>LOADING INDIA INTELLIGENCE...</div>
                  </div>
                </div>
              }>
                <IndiaMapView />
              </Suspense>
            )}
            {activeView === 'graph' && graphData && (
              <div className="graph-container">
                <GraphCanvas 
                  ref={graphRef} 
                  data={graphData} 
                  onNodeClick={handleNodeClick} 
                  evolutionLevel={evolutionLevel}
                  isEvolutionActive={isEvolutionActive}
                />

                {isEvolutionActive && (
                  <div className="evolution-slider-dock">
                    <div className="es-label">INTELLIGENCE EVOLUTION</div>
                    <div className="es-controls">
                      <span className={evolutionLevel < 0.1 ? 'active' : ''}>ORIGINAL</span>
                      <input 
                        type="range" 
                        min="0" 
                        max="1" 
                        step="0.01" 
                        value={evolutionLevel} 
                        onChange={(e) => setEvolutionLevel(parseFloat(e.target.value))}
                      />
                      <span className={evolutionLevel > 0.9 ? 'active' : ''}>ENRICHED</span>
                    </div>
                  </div>
                )}
=======
            {activeView === 'graph' && graphData && (
              <div className="graph-container">
                <GraphCanvas ref={graphRef} data={graphData} onNodeClick={handleNodeClick} />
>>>>>>> 6f18492272acb2396f6894ee2272150ee1f05ea0
              </div>
            )}
          </div>

          {/* Loading Overlay */}
          {loading && (
            <div className="loading-overlay">
              <div className="spinner-lg" />
              <p>Generating intelligence graph...</p>
              <p className="sub">Analyzing GDELT + knowledge extraction</p>
            </div>
          )}

          {error && <div className="error-box">⚠ {error}</div>}
          {activeView === 'graph' && graphData && <Legend />}
          
          {activeView === 'graph' && (
            <TemporalSlider 
              onSnapshotSelect={handleSnapshotSelect} 
              currentSnapshotId={currentSnapshotId} 
            />
          )}
        </div>

        {/* Telemetry Column: Live Event Log (60%) + Autonomous Alerts (40%) */}
        {showTelemetry && (
          <div className="telemetry-column" style={{ 
            width: "320px", 
            flexShrink: 0,
            borderLeft: "1px solid var(--border)", 
            borderRight: "1px solid var(--border)", 
            background: "rgba(0, 5, 0, 0.4)", 
            zIndex: 5, 
            height: "100%", 
            display: "flex",
            flexDirection: "column",
            animation: "panelSlideIn 0.3s ease-out"
          }}>
            <div style={{ flex: 0.6, overflow: "hidden", display: "flex", flexDirection: "column" }}>
              <div className="telemetry-header" style={{ 
                padding: "10px 16px", 
                borderBottom: "1px solid var(--border)", 
                fontSize: "9px", 
                letterSpacing: "2px", 
                color: "var(--text-dim)", 
                fontWeight: "bold",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center"
              }}>
                <span>DASHBOARD</span>
                <button 
                  onClick={() => setShowTelemetry(false)}
                  style={{ background: "none", border: "none", color: "var(--text-dim)", cursor: "pointer", fontSize: "12px" }}
                >
                  ✕
                </button>
              </div>
              <div style={{ flex: 1, overflow: "hidden" }}>
                <IntelligenceTimeline />
              </div>
            </div>
            <div style={{ flex: 0.4, overflow: "hidden", display: "flex", flexDirection: "column", borderTop: "2px solid var(--border-strong)" }}>
              <AlertTray
                onExpandEntity={(entityId, entityName) => {
                  handleExpand(entityId, entityName);
                }}
              />
            </div>
          </div>
        )}

        {/* Intel Panel */}
        <IntelPanel
          node={selectedNode}
          graphData={graphData}
          onClose={handleClosePanel}
          onNavigate={handleNodeClick}
          onExpand={handleExpand}
          onPredict={(n) => setPredictiveNode(n)}
          expanding={expanding}
        />

        {/* Predictive Panel */}
        {predictiveNode && (
          <PredictivePanel
            node={predictiveNode}
            onClose={() => setPredictiveNode(null)}
          />
        )}

        {/* Jarvis Sidebar */}
        <JarvisPanel
          onQuery={handleQuery}
          onSwitchView={handleSwitchView}
          activeView={activeView}
          loading={loading}
          graphStats={graphStats}
        />
      </div>

      {/* Re-Evaluation Results Overlay */}
      {reEvalResult && (
        <div className="reeval-overlay" onClick={() => setReEvalResult(null)}>
          <div className="reeval-panel" onClick={(e) => e.stopPropagation()}>
            <div className="reeval-header">
              <h3>⚡ PALANTIR RE-EVALUATION</h3>
              <button className="ip-close" onClick={() => setReEvalResult(null)}>✕</button>
            </div>
            <div className="reeval-body">
              {reEvalResult.deepInsights && (
                <div className="result-section">
                  <h3>DEEP INTELLIGENCE FINDINGS</h3>
                  <ul>
<<<<<<< HEAD
                    {reEvalResult.deepInsights.map((item: string, i: number) => (
                      <li key={i}>{item}</li>
                    ))}
=======
                    {Array.isArray(reEvalResult.deepInsights) 
                      ? reEvalResult.deepInsights.map((item: any, i: number) => (
                          <li key={i}>{typeof item === 'object' ? JSON.stringify(item) : String(item)}</li>
                        ))
                      : <li>{typeof reEvalResult.deepInsights === 'object' ? JSON.stringify(reEvalResult.deepInsights) : String(reEvalResult.deepInsights)}</li>}
>>>>>>> 6f18492272acb2396f6894ee2272150ee1f05ea0
                  </ul>
                </div>
              )}
              {reEvalResult.threatAssessment && (
                <div className="result-section">
                  <h3>THREAT ASSESSMENT</h3>
                  <ul>
<<<<<<< HEAD
                    {reEvalResult.threatAssessment.map((item: string, i: number) => (
                      <li key={i}>{item}</li>
                    ))}
=======
                    {Array.isArray(reEvalResult.threatAssessment)
                      ? reEvalResult.threatAssessment.map((item: any, i: number) => (
                          <li key={i}>{typeof item === 'object' ? JSON.stringify(item) : String(item)}</li>
                        ))
                      : <li>{typeof reEvalResult.threatAssessment === 'object' ? JSON.stringify(reEvalResult.threatAssessment) : String(reEvalResult.threatAssessment)}</li>}
>>>>>>> 6f18492272acb2396f6894ee2272150ee1f05ea0
                  </ul>
                </div>
              )}
              {(reEvalResult.newNodes?.length > 0 || reEvalResult.newEdges?.length > 0) && (
                <div className="result-section suggestions">
                  <h3>DISCOVERED INTELLIGENCE</h3>
                  <div className="summary-boxes">
                    <div className="s-box">
                      <strong>+{reEvalResult.newNodes?.length || 0}</strong>ENTITIES
                    </div>
                    <div className="s-box">
                      <strong>+{reEvalResult.newEdges?.length || 0}</strong>CONNECTIONS
                    </div>
                  </div>
                  <button className="btn-primary" style={{ marginTop: '12px' }} onClick={handleApplyReEval}>
                    INJECT INTO GRAPH
                  </button>
                </div>
              )}
              <button className="btn-outline mt-4" onClick={() => { setReEvalResult(null); handleReEvaluate(); }}>
                RE-EVALUATE AGAIN (DEEPER)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SitRep Modal */}
      {showSitRep && (
        <div className="reeval-overlay" onClick={() => setShowSitRep(false)}>
          <div className="reeval-panel" onClick={(e) => e.stopPropagation()}>
            <div className="reeval-header">
              <h3>📄 SITUATION REPORT (SITREP)</h3>
              <button className="ip-close" onClick={() => setShowSitRep(false)}>✕</button>
            </div>
            <div className="reeval-body">
              <div className="result-section">
                <h3>OVERVIEW</h3>
                <p style={{ fontSize: '12px', color: 'var(--text-primary)', marginBottom: '10px' }}>
                  <strong>Subject:</strong> {query || 'Current Geopolitical Scan'} <br />
                  <strong>Generated:</strong> {new Date().toUTCString()} <br />
                  <strong>Entities Tracked:</strong> {graphData?.nodes.length || 0} <br />
                  <strong>Relations Established:</strong> {graphData?.edges.length || 0}
                </p>
                <p style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                  This report is an autonomous compilation of the current intelligence graph. 
                  High-value targets and critical infrastructure have been mapped based on the latest available SIGINT and OSINT streams.
                </p>
              </div>
              <div className="result-section mt-4">
                <h3>KEY ENTITIES (TOP 5)</h3>
                <ul>
                  {graphData?.nodes.slice(0, 5).map(n => (
                    <li key={n.id}><strong>{n.label || n.id}</strong> ({n.type})</li>
                  ))}
                </ul>
              </div>
              <div className="result-section mt-4">
                <h3>THREAT ASSESSMENT</h3>
                <p style={{ fontSize: '11px', color: 'var(--amber)' }}>
                  ⚠️ Preliminary analysis suggests elevated activity levels. Monitor closely.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Media Gallery Modal */}
      {showMediaGallery && (
        <div className="reeval-overlay" onClick={() => setShowMediaGallery(false)}>
          <div className="reeval-panel" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '800px', width: '90%' }}>
            <div className="reeval-header">
              <h3>🖼️ INTELLIGENCE MEDIA GALLERY</h3>
              <button className="ip-close" onClick={() => setShowMediaGallery(false)}>✕</button>
            </div>
            <div className="reeval-body" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: '16px' }}>
              {graphData?.nodes.slice(0, 8).map((n) => (
                <MediaGalleryItem key={n.id} node={n} />
              ))}
              {(!graphData || graphData.nodes.length === 0) && (
                 <div style={{ gridColumn: '1 / -1', textAlign: 'center', color: 'var(--text-muted)', fontSize: '12px', padding: '40px' }}>
                   No media assets found for the current intelligence view.
                 </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
