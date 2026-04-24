import React, { useState, useEffect, useRef, useCallback } from 'react';
import ForceGraph2D from 'react-force-graph-2d';

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const TYPE_COLORS = {
  COUNTRY: '#00e5ff',
  LEADER: '#ab47bc',
  PERSON: '#7e57c2',
  ORGANIZATION: '#66bb6a',
  EVENT: '#ffa726',
  PROJECT: '#ef5350',
  TECHNOLOGY: '#29b6f6',
  LOCATION: '#ff7043',
  INDUSTRY: '#ffee58',
  DEFAULT: '#78909c',
};

const TYPE_ICONS = {
  COUNTRY: '🌍', LEADER: '👑', PERSON: '👤', ORGANIZATION: '🏢',
  EVENT: '📅', PROJECT: '🚀', TECHNOLOGY: '⚡', LOCATION: '📍', INDUSTRY: '🏭',
};

const KnowledgeGraphView = () => {
  const [meetings, setMeetings] = useState([]);
  const [selectedMeetingId, setSelectedMeetingId] = useState(null);
  const [graphData, setGraphData] = useState({ nodes: [], links: [] });
  const [loading, setLoading] = useState(true);
  const [selectedNode, setSelectedNode] = useState(null);
  const [error, setError] = useState(null);
  const [hoveredNode, setHoveredNode] = useState(null);
  const [stats, setStats] = useState({ nodes: 0, edges: 0 });
  const graphRef = useRef();
  const containerRef = useRef();
  const [dimensions, setDimensions] = useState({ width: 800, height: 600 });

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(`${API}/meetings`);
        const data = await res.json();
        if (data.success) setMeetings(data.data || []);
      } catch {}
      setLoading(false);
    })();
  }, []);

  useEffect(() => {
    const updateDimensions = () => {
      if (containerRef.current) {
        setDimensions({ width: containerRef.current.clientWidth, height: containerRef.current.clientHeight });
      }
    };
    updateDimensions();
    window.addEventListener('resize', updateDimensions);
    return () => window.removeEventListener('resize', updateDimensions);
  }, []);

  const loadGraphFromMeeting = useCallback((meeting) => {
    if (meeting?.raw_mom?.graph_data) {
      const fg = toForceGraphData(meeting.raw_mom.graph_data);
      setGraphData(fg);
      setStats({ nodes: fg.nodes.length, edges: fg.links.length });
      setError(null);
      return true;
    }
    return false;
  }, []);

  const loadGraph = useCallback(async (meetingId) => {
    setSelectedMeetingId(meetingId);
    setLoading(true);
    setError(null);
    setSelectedNode(null);

    const meeting = meetings.find(m => m.id === meetingId);

    // Try Neo4j first
    try {
      const res = await fetch(`${API}/graph/${meetingId}`);
      const data = await res.json();
      if (data.success && data.graph?.nodes?.length) {
        const fg = toForceGraphData(data.graph);
        setGraphData(fg);
        setStats({ nodes: fg.nodes.length, edges: fg.links.length });
        setLoading(false);
        return;
      }
    } catch {}

    // Fallback to raw_mom from meeting list
    if (loadGraphFromMeeting(meeting)) {
      setLoading(false);
      return;
    }

    // Last resort: fetch meeting directly
    try {
      const res = await fetch(`${API}/meetings/${meetingId}`);
      const data = await res.json();
      if (data.success && loadGraphFromMeeting(data.data)) {
        setLoading(false);
        return;
      }
    } catch {}

    setGraphData({ nodes: [], links: [] });
    setError('No graph data available.');
    setLoading(false);
  }, [meetings, loadGraphFromMeeting]);

  const loadAllEntities = useCallback(async () => {
    setSelectedMeetingId('all');
    setLoading(true);
    setError(null);

    // Try Neo4j
    try {
      const res = await fetch(`${API}/graph/entities`);
      const data = await res.json();
      if (data.success && data.graph?.nodes?.length) {
        const fg = toForceGraphData(data.graph);
        setGraphData(fg);
        setStats({ nodes: fg.nodes.length, edges: fg.links.length });
        setLoading(false);
        return;
      }
    } catch {}

    // Fallback: merge all meetings' raw_mom graph data
    const allNodes = [];
    const allEdges = [];
    meetings.forEach(m => {
      if (m.raw_mom?.graph_data) {
        const gd = m.raw_mom.graph_data;
        (gd.nodes || []).forEach(n => allNodes.push(n));
        (gd.edges || []).forEach(e => allEdges.push(e));
      }
    });
    if (allNodes.length) {
      const fg = toForceGraphData({ nodes: allNodes, edges: allEdges });
      setGraphData(fg);
      setStats({ nodes: fg.nodes.length, edges: fg.links.length });
      setError(null);
    } else {
      setError('No graph data found.');
      setGraphData({ nodes: [], links: [] });
    }
    setLoading(false);
  }, [meetings]);

  const handleZoomFit = () => {
    graphRef.current?.zoomToFit(400, 60);
  };

  return (
    <div className="flex-1 flex overflow-hidden">
      {/* Left: Meeting Selector */}
      <div className="w-[280px] border-r border-white/10 flex flex-col bg-black/20">
        <div className="p-5 border-b border-white/5">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <span className="material-symbols-outlined text-cyan-400">hub</span>
            Knowledge Graph
          </h2>
          <p className="text-[10px] text-white/30 mt-1 uppercase tracking-wider">Entity Relationship Explorer</p>
        </div>

        <div className="p-3">
          <button onClick={loadAllEntities}
            className={`w-full p-3 rounded-xl text-sm text-left transition-all flex items-center gap-3 border ${selectedMeetingId === 'all' ? 'border-cyan-400/50 bg-cyan-500/10' : 'border-white/5 hover:border-cyan-400/20 bg-white/5'}`}>
            <div className="w-8 h-8 rounded-lg bg-cyan-400/10 flex items-center justify-center">
              <span className="material-symbols-outlined text-cyan-400 text-sm">public</span>
            </div>
            <div>
              <p className="text-white font-medium text-xs">All Entities</p>
              <p className="text-white/30 text-[10px]">Global graph</p>
            </div>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-3 pb-3 space-y-1.5">
          {meetings.map(m => (
            <button key={m.id} onClick={() => loadGraph(m.id)}
              className={`w-full p-3 rounded-xl text-sm text-left transition-all border ${selectedMeetingId === m.id ? 'border-indigo-400/50 bg-indigo-500/10' : 'border-white/5 hover:border-indigo-400/20 bg-white/5'}`}>
              <h4 className="text-white font-medium text-xs truncate">{m.title || 'Untitled'}</h4>
              <div className="flex items-center gap-2 mt-1">
                <span className="text-white/20 text-[10px]">{new Date(m.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span>
                {m.raw_mom?.graph_data?.nodes && (
                  <span className="text-cyan-400/50 text-[10px]">{m.raw_mom.graph_data.nodes.length} entities</span>
                )}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Center: Graph */}
      <div className="flex-1 relative bg-[#060610]" ref={containerRef}>
        {/* HUD Overlay */}
        <div className="absolute top-4 left-4 z-10 flex items-center gap-4">
          <span className="text-[10px] font-mono text-cyan-400/40 tracking-[0.3em]">⊕ GRAPH VISUALIZATION</span>
          {stats.nodes > 0 && (
            <div className="flex items-center gap-3 text-[10px] text-white/30 font-mono">
              <span><span className="text-cyan-400">{stats.nodes}</span> nodes</span>
              <span><span className="text-indigo-400">{stats.edges}</span> edges</span>
            </div>
          )}
        </div>

        {/* Controls */}
        {graphData.nodes.length > 0 && (
          <div className="absolute bottom-4 left-4 z-10 flex gap-2">
            <button onClick={handleZoomFit} className="glass-panel px-3 py-2 rounded-lg text-xs text-white/50 hover:text-white flex items-center gap-1.5 transition-all">
              <span className="material-symbols-outlined text-sm">fit_screen</span> Fit
            </button>
          </div>
        )}

        {/* Legend */}
        <div className="absolute top-4 right-4 z-10 glass-panel p-3 rounded-xl backdrop-blur-xl">
          <p className="text-[9px] text-white/30 uppercase tracking-wider mb-2 font-bold">Entity Types</p>
          <div className="grid grid-cols-2 gap-x-4 gap-y-1.5">
            {Object.entries(TYPE_COLORS).filter(([k]) => k !== 'DEFAULT').map(([type, color]) => (
              <div key={type} className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full shadow-sm" style={{ backgroundColor: color, boxShadow: `0 0 6px ${color}60` }} />
                <span className="text-[9px] text-white/50 uppercase tracking-wider">{type}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Graph Render */}
        {!selectedMeetingId ? (
          <div className="h-full flex items-center justify-center">
            <div className="text-center text-white/15">
              <span className="material-symbols-outlined text-7xl block mb-4" style={{ textShadow: '0 0 40px rgba(0,229,255,0.2)' }}>hub</span>
              <p className="font-medium text-lg">Select a meeting to explore</p>
              <p className="text-xs mt-1 text-white/10">Or click "All Entities" for the global view</p>
            </div>
          </div>
        ) : loading ? (
          <div className="h-full flex items-center justify-center">
            <div className="text-center">
              <span className="material-symbols-outlined text-5xl text-cyan-400/30 animate-spin">progress_activity</span>
              <p className="text-white/20 text-xs mt-3 font-mono">Loading graph...</p>
            </div>
          </div>
        ) : error && graphData.nodes.length === 0 ? (
          <div className="h-full flex items-center justify-center">
            <div className="text-center text-white/30 max-w-md">
              <span className="material-symbols-outlined text-4xl text-amber-400/50 block mb-3">warning</span>
              <p className="text-sm">{error}</p>
            </div>
          </div>
        ) : graphData.nodes.length === 0 ? (
          <div className="h-full flex items-center justify-center">
            <div className="text-center text-white/20">
              <span className="material-symbols-outlined text-5xl block mb-4">blur_on</span>
              <p>No graph data for this meeting.</p>
            </div>
          </div>
        ) : (
          <ForceGraph2D
            ref={graphRef}
            graphData={graphData}
            width={dimensions.width}
            height={dimensions.height}
            backgroundColor="#060610"
            nodeRelSize={6}
            onNodeHover={node => setHoveredNode(node)}
            nodeCanvasObjectMode={() => 'replace'}
            nodeCanvasObject={(node, ctx, globalScale) => {
              // GUARD: skip if position not yet computed
              if (!isFinite(node.x) || !isFinite(node.y)) return;

              const isHovered = hoveredNode?.id === node.id;
              const isSelected = selectedNode?.id === node.id;
              const color = TYPE_COLORS[node.type] || TYPE_COLORS.DEFAULT;
              const size = isHovered || isSelected ? 12 : 8;

              // Outer glow pulse
              if (isHovered || isSelected) {
                const gradient = ctx.createRadialGradient(node.x, node.y, size, node.x, node.y, size + 20);
                gradient.addColorStop(0, color + '30');
                gradient.addColorStop(1, 'transparent');
                ctx.beginPath();
                ctx.arc(node.x, node.y, size + 20, 0, 2 * Math.PI);
                ctx.fillStyle = gradient;
                ctx.fill();
              }

              // Glow ring
              ctx.beginPath();
              ctx.arc(node.x, node.y, size + 3, 0, 2 * Math.PI);
              ctx.strokeStyle = color + (isHovered ? 'cc' : '40');
              ctx.lineWidth = 1;
              ctx.stroke();

              // Main circle with gradient
              const grad = ctx.createRadialGradient(node.x - 2, node.y - 2, 0, node.x, node.y, size);
              grad.addColorStop(0, color + '60');
              grad.addColorStop(1, color + '15');
              ctx.beginPath();
              ctx.arc(node.x, node.y, size, 0, 2 * Math.PI);
              ctx.fillStyle = grad;
              ctx.fill();
              ctx.strokeStyle = color;
              ctx.lineWidth = isHovered || isSelected ? 2.5 : 1.5;
              ctx.stroke();

              // Icon emoji inside
              const icon = TYPE_ICONS[node.type] || '●';
              const iconSize = Math.max(size * 0.8, 4);
              ctx.font = `${iconSize}px sans-serif`;
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText(icon, node.x, node.y);

              // Label below
              const label = node.label || node.id;
              const fontSize = Math.max(11 / globalScale, 3);
              ctx.font = `bold ${fontSize}px Inter, sans-serif`;
              ctx.fillStyle = isHovered || isSelected ? '#fff' : color;
              ctx.textAlign = 'center';
              ctx.textBaseline = 'top';
              ctx.fillText(label, node.x, node.y + size + 4);

              // Type label
              if (globalScale > 0.5) {
                ctx.font = `${fontSize * 0.65}px Inter, sans-serif`;
                ctx.fillStyle = color + '70';
                ctx.fillText(node.type, node.x, node.y + size + fontSize + 6);
              }
            }}
            linkCanvasObjectMode={() => 'replace'}
            linkCanvasObject={(link, ctx) => {
              const start = link.source;
              const end = link.target;
              if (!start || !end || !isFinite(start.x) || !isFinite(start.y) || !isFinite(end.x) || !isFinite(end.y)) return;

              const dx = end.x - start.x;
              const dy = end.y - start.y;
              const len = Math.sqrt(dx * dx + dy * dy);
              if (len === 0) return;

              // Edge line with gradient
              const gradient = ctx.createLinearGradient(start.x, start.y, end.x, end.y);
              const sColor = TYPE_COLORS[start.type] || '#ffffff';
              const tColor = TYPE_COLORS[end.type] || '#ffffff';
              gradient.addColorStop(0, sColor + '30');
              gradient.addColorStop(0.5, '#ffffff18');
              gradient.addColorStop(1, tColor + '30');

              ctx.beginPath();
              ctx.moveTo(start.x, start.y);
              ctx.lineTo(end.x, end.y);
              ctx.strokeStyle = gradient;
              ctx.lineWidth = 1.2;
              ctx.stroke();

              // Arrow at 70%
              const arrowPos = 0.7;
              const ax = start.x + dx * arrowPos;
              const ay = start.y + dy * arrowPos;
              const angle = Math.atan2(dy, dx);
              const arrowLen = 4;

              ctx.beginPath();
              ctx.moveTo(ax, ay);
              ctx.lineTo(ax - arrowLen * Math.cos(angle - 0.4), ay - arrowLen * Math.sin(angle - 0.4));
              ctx.moveTo(ax, ay);
              ctx.lineTo(ax - arrowLen * Math.cos(angle + 0.4), ay - arrowLen * Math.sin(angle + 0.4));
              ctx.strokeStyle = '#ffffff30';
              ctx.lineWidth = 1;
              ctx.stroke();

              // Edge label
              if (link.label) {
                const midX = (start.x + end.x) / 2;
                const midY = (start.y + end.y) / 2;
                const fontSize = 3.5;
                ctx.font = `bold ${fontSize}px Inter, sans-serif`;
                ctx.fillStyle = '#ffffff25';
                ctx.textAlign = 'center';
                ctx.save();
                ctx.translate(midX, midY);
                const textAngle = angle > Math.PI / 2 || angle < -Math.PI / 2 ? angle + Math.PI : angle;
                ctx.rotate(textAngle);
                ctx.fillText(link.label.replace(/_/g, ' '), 0, -4);
                ctx.restore();
              }
            }}
            onNodeClick={(node) => setSelectedNode(node)}
            d3AlphaDecay={0.015}
            d3VelocityDecay={0.25}
            warmupTicks={80}
            cooldownTime={5000}
          />
        )}
      </div>

      {/* Right: Node Details */}
      {selectedNode && (
        <div className="w-[280px] border-l border-white/10 bg-black/20 flex flex-col overflow-y-auto">
          <div className="p-5 border-b border-white/5">
            <div className="flex justify-between items-start">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">Entity Detail</h3>
              <button onClick={() => setSelectedNode(null)} className="text-white/20 hover:text-white transition-colors">
                <span className="material-symbols-outlined text-sm">close</span>
              </button>
            </div>
          </div>
          <div className="p-5 space-y-5">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-xl flex items-center justify-center text-2xl"
                style={{ backgroundColor: (TYPE_COLORS[selectedNode.type] || TYPE_COLORS.DEFAULT) + '15', border: `2px solid ${TYPE_COLORS[selectedNode.type] || TYPE_COLORS.DEFAULT}40` }}>
                {TYPE_ICONS[selectedNode.type] || '●'}
              </div>
              <div>
                <h4 className="text-white font-bold text-sm">{selectedNode.label}</h4>
                <span className="text-[10px] uppercase tracking-widest font-mono" style={{ color: TYPE_COLORS[selectedNode.type] || TYPE_COLORS.DEFAULT }}>
                  {selectedNode.type || 'Entity'}
                </span>
              </div>
            </div>

            <div className="glass-panel p-3 rounded-lg">
              <div className="text-[10px] text-white/30 uppercase tracking-wider mb-1">Node ID</div>
              <p className="text-white/50 text-xs font-mono truncate">{selectedNode.id}</p>
            </div>

            <div>
              <h4 className="text-[10px] text-white/30 uppercase tracking-wider mb-3 font-bold">Connections ({
                graphData.links.filter(l => (l.source?.id || l.source) === selectedNode.id || (l.target?.id || l.target) === selectedNode.id).length
              })</h4>
              <div className="space-y-2">
                {graphData.links.filter(l =>
                  (l.source?.id || l.source) === selectedNode.id || (l.target?.id || l.target) === selectedNode.id
                ).map((l, i) => {
                  const isSource = (l.source?.id || l.source) === selectedNode.id;
                  const otherNode = isSource ? l.target : l.source;
                  const otherLabel = otherNode?.label || otherNode;
                  const otherType = otherNode?.type;
                  const otherColor = TYPE_COLORS[otherType] || TYPE_COLORS.DEFAULT;
                  return (
                    <div key={i} className="flex items-center gap-2 p-2 rounded-lg bg-white/5 hover:bg-white/10 transition-colors cursor-pointer"
                      onClick={() => { if (otherNode?.id) setSelectedNode(otherNode); }}>
                      <span className="text-white/20 text-xs">{isSource ? '→' : '←'}</span>
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white/5" style={{ color: otherColor }}>
                        {l.label?.replace(/_/g, ' ')}
                      </span>
                      <span className="text-white/60 text-xs flex-1 truncate">{otherLabel}</span>
                      <span className="text-xs">{TYPE_ICONS[otherType] || ''}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

function toForceGraphData(graph) {
  const nodes = (graph.nodes || []).map(n => {
    const d = n.data || n;
    return { id: d.id || d.entityId, label: d.label, type: (d.type || 'Entity').toUpperCase(), meetingId: d.meetingId };
  });
  const nodeIds = new Set(nodes.map(n => n.id));
  const links = (graph.edges || []).filter(e => {
    const d = e.data || e;
    return nodeIds.has(d.source) && nodeIds.has(d.target);
  }).map(e => {
    const d = e.data || e;
    return { source: d.source, target: d.target, label: d.label || d.relationship || '' };
  });
  return { nodes, links };
}

export default KnowledgeGraphView;
