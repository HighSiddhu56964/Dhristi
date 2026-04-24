import { useState, useEffect, useCallback, useRef } from 'react';
import { MapContainer, TileLayer, GeoJSON, useMap, useMapEvents, CircleMarker, Popup } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import '../../india.css';
import DistrictPanel from './DistrictPanel';
import PoliceInsightsPanel from './PoliceInsightsPanel';

// Simplified India states GeoJSON — loaded dynamically
const INDIA_BOUNDS: L.LatLngBoundsExpression = [[6.0, 68.0], [37.0, 98.0]];
const INDIA_CENTER: L.LatLngExpression = [22.5, 82.0];

// State risk scores (choropleth data)
const STATE_RISKS: Record<string, number> = {
  "Maharashtra": 42, "Karnataka": 48, "Tamil Nadu": 38, "Kerala": 25,
  "Rajasthan": 62, "Madhya Pradesh": 67, "Uttar Pradesh": 72,
  "Bihar": 78, "West Bengal": 55, "Gujarat": 40, "Andhra Pradesh": 52,
  "Telangana": 45, "Odisha": 65, "Punjab": 35, "Haryana": 44,
  "Jharkhand": 70, "Chhattisgarh": 68, "Uttarakhand": 50,
  "Himachal Pradesh": 32, "Goa": 22, "Assam": 60, "Meghalaya": 58,
  "Tripura": 55, "Manipur": 63, "Mizoram": 48, "Nagaland": 56,
  "Arunachal Pradesh": 54, "Sikkim": 30, "Jammu & Kashmir": 57,
  "Delhi": 28, "Chandigarh": 20, "Puducherry": 30,
};

function getRiskColor(score: number): string {
  if (score <= 30) return '#26A69A'; // teal — low risk
  if (score <= 45) return '#66BB6A'; // green — moderate low
  if (score <= 55) return '#FFA726'; // amber — moderate
  if (score <= 70) return '#FF7043'; // orange — high
  return '#EF5350';                   // coral — critical
}

function getRiskLabel(score: number): string {
  if (score <= 30) return 'Low Risk';
  if (score <= 55) return 'Moderate';
  if (score <= 70) return 'High Risk';
  return 'Critical';
}

// Available districts for Maharashtra (pilot state)
const MAHARASHTRA_DISTRICTS = [
  "Kolhapur", "Pune", "Mumbai", "Nagpur", "Nashik", "Aurangabad",
  "Solapur", "Satara", "Sangli", "Ratnagiri", "Sindhudurg",
  "Thane", "Raigad", "Ahmednagar", "Jalgaon", "Dhule",
  "Nanded", "Latur", "Osmanabad", "Beed", "Hingoli",
  "Parbhani", "Akola", "Amravati", "Yavatmal", "Wardha",
  "Chandrapur", "Gadchiroli", "Bhandara", "Gondia", "Washim", "Buldhana"
];

interface HoveredState {
  name: string;
  risk: number;
  position: { x: number; y: number };
}

// Component to handle map zoom events
function MapZoomHandler({ onZoomChange }: { onZoomChange: (zoom: number) => void }) {
  useMapEvents({
    zoomend: (e) => {
      onZoomChange(e.target.getZoom());
    },
  });
  return null;
}

// Component to programmatically zoom to state
function ZoomToState({ bounds }: { bounds: L.LatLngBounds | null }) {
  const map = useMap();
  useEffect(() => {
    if (bounds) {
      map.fitBounds(bounds, { padding: [30, 30], maxZoom: 11 });
    }
  }, [bounds, map]);
  return null;
}

export default function IndiaMapView() {
  const [statesGeoJson, setStatesGeoJson] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [currentZoom, setCurrentZoom] = useState(5);
  const [selectedState, setSelectedState] = useState<string | null>(null);
  const [selectedDistrict, setSelectedDistrict] = useState<string | null>(null);
  const [hoveredState, setHoveredState] = useState<HoveredState | null>(null);
  const [zoomBounds, setZoomBounds] = useState<L.LatLngBounds | null>(null);
  const [activeLayer, setActiveLayer] = useState<string | null>(null);
  const geoJsonRef = useRef<L.GeoJSON | null>(null);
  const [districtsGeoJson, setDistrictsGeoJson] = useState<any>(null);
  const geoJsonDistrictsRef = useRef<L.GeoJSON | null>(null);

  const [hyperlayer, setHyperlayer] = useState<string | null>(null);
  const [hyperData, setHyperData] = useState<any[]>([]);
  const [selectedHyperNode, setSelectedHyperNode] = useState<any | null>(null);

  useEffect(() => {
    if (selectedDistrict && !hyperlayer) {
      setHyperlayer('crime');
    }
  }, [selectedDistrict, hyperlayer]);

  useEffect(() => {
    setSelectedHyperNode(null);
    if (!selectedDistrict || !hyperlayer) {
      setHyperData([]);
      return;
    }
    
    async function fetchHyper() {
      try {
        const res = await fetch(`/api/india/hyperlocal/${selectedDistrict}/${hyperlayer}`);
        if (res.ok) {
           const d = await res.json();
           setHyperData(d);
        } else {
           setHyperData([]);
        }
      } catch (err) {
         setHyperData([]);
      }
    }
    fetchHyper();
  }, [selectedDistrict, hyperlayer]);

  useEffect(() => {
    async function loadDistricts() {
      try {
        const res = await fetch('/api/india/geojson/districts');
        if (res.ok) {
           const data = await res.json();
           setDistrictsGeoJson(data);
        }
      } catch (err) {
        console.warn('[IndiaMap] Failed to load districts', err);
      }
    }
    loadDistricts();
  },[]);

  // GeoJSON CDN sources (multiple fallbacks)
  const GEOJSON_SOURCES = [
    '/geojson/india/india_states.geojson',
    '/api/india/geojson',
    'https://cdn.jsdelivr.net/gh/geohacker/india@master/state/india_state.geojson',
    'https://cdn.jsdelivr.net/gh/Subhash9325/GeoJson-Data-of-Indian-States@master/Indian_States',
  ];

  // Fetch India states GeoJSON with multiple fallbacks
  useEffect(() => {
    async function loadGeoJSON() {
      for (const src of GEOJSON_SOURCES) {
        try {
          console.log(`[IndiaMap] Trying GeoJSON source: ${src}`);
          const controller = new AbortController();
          const timeout = setTimeout(() => controller.abort(), 8000);
          const res = await fetch(src, { signal: controller.signal });
          clearTimeout(timeout);
          if (res.ok) {
            const data = await res.json();
            if (data?.features?.length > 0 || data?.type === 'FeatureCollection') {
              console.log(`[IndiaMap] ✅ Loaded GeoJSON from: ${src} (${data.features?.length || 0} features)`);
              setStatesGeoJson(data);
              setLoading(false);
              return;
            }
          }
        } catch (err) {
          console.warn(`[IndiaMap] ⚠ Source failed: ${src}`, err);
        }
      }
      console.error('[IndiaMap] All GeoJSON sources failed');
      setLoading(false);
    }
    loadGeoJSON();
  }, []);

  const getStateName = (feature: any): string => {
    return feature.properties?.NAME_1 || feature.properties?.name || feature.properties?.ST_NM || feature.properties?.state || '';
  };

  const stateStyle = useCallback((feature: any) => {
    const name = getStateName(feature);
    const risk = STATE_RISKS[name] ?? 50;
    const isSelected = selectedState === name;
    const baseColor = activeLayer ? getRiskColor(risk) : getRiskColor(risk);

    return {
      fillColor: baseColor,
      fillOpacity: isSelected ? 0.6 : 0.35,
      color: isSelected ? '#FF6B00' : 'rgba(255, 255, 255, 0.5)',
      weight: isSelected ? 2.5 : 0.8,
      dashArray: isSelected ? '' : '2',
    };
  }, [selectedState, activeLayer]);

  const onEachState = useCallback((feature: any, layer: L.Layer) => {
    const name = getStateName(feature);
    const risk = STATE_RISKS[name] ?? 50;
    layer.bindTooltip(`${name} (Risk: ${risk})`, { direction: 'top', sticky: true, className: 'india-tooltip' });

    layer.on({
      mouseover: (e: L.LeafletMouseEvent) => {
        const l = e.target;
        l.setStyle({
          weight: 2,
          color: '#FF6B00',
          fillOpacity: 0.55,
        });
        l.bringToFront();
        setHoveredState({
          name,
          risk,
          position: { x: e.originalEvent.clientX, y: e.originalEvent.clientY },
        });
      },
      mouseout: (e: L.LeafletMouseEvent) => {
        if (geoJsonRef.current) {
          geoJsonRef.current.resetStyle(e.target);
        }
        setHoveredState(null);
      },
      click: (e: L.LeafletMouseEvent) => {
        setSelectedState(name);
        setSelectedDistrict(null);
        if (geoJsonRef.current) { // Reset all state highlights
          geoJsonRef.current.eachLayer((l: any) => geoJsonRef.current?.resetStyle(l));
        }
        const bounds = e.target.getBounds();
        setZoomBounds(bounds);

        // If Maharashtra, show Kolhapur as default district after short delay
        if (name === "Maharashtra") {
          setTimeout(() => setSelectedDistrict("Kolhapur"), 600);
        }
      },
    });
  }, []);

  const districtStyle = useCallback((feature: any) => {
    const districtName = feature.properties?.district || feature.properties?.dtname || feature.properties?.NAME_2 || '';
    const baseRisk = STATE_RISKS[selectedState || ''] || 50;
    const districtRisk = Math.max(10, Math.min(100, baseRisk + (districtName.length * 1.5) - 10)); // pseudo-random stable risk per district
    const color = activeLayer ? getRiskColor(districtRisk) : 'transparent';
    const isSelected = selectedDistrict === districtName;

    return {
      fillColor: color,
      weight: isSelected ? 2 : 1,
      opacity: isSelected ? 1 : 0.6,
      color: isSelected ? '#FF6B00' : 'rgba(255, 107, 0, 0.3)',
      fillOpacity: activeLayer ? 0.6 : (isSelected ? 0.3 : 0),
    };
  }, [activeLayer, selectedState, selectedDistrict]);

  const onEachDistrict = useCallback((feature: any, layer: L.Layer) => {
    const districtName = feature.properties?.district || feature.properties?.dtname || feature.properties?.NAME_2 || '';
    const baseRisk = STATE_RISKS[selectedState || ''] || 50;
    const districtRisk = Math.max(10, Math.min(100, baseRisk + (districtName.length * 1.5) - 10));

    layer.on({
      mouseover: (e: L.LeafletMouseEvent) => {
        if (activeLayer) {
           layer.bindTooltip(`${districtName} (Risk: ${Math.round(districtRisk)})`, { direction: 'top', sticky: true, className: 'india-tooltip' });
        }
        const l = e.target;
        l.setStyle({ weight: 2, color: '#FF6B00', fillOpacity: 0.55 });
        l.bringToFront();
        setHoveredState({
          name: districtName,
          risk: Math.round(districtRisk),
          position: { x: e.originalEvent.clientX, y: e.originalEvent.clientY },
        });
      },
      mouseout: (e: L.LeafletMouseEvent) => {
        if (geoJsonDistrictsRef.current) {
          geoJsonDistrictsRef.current.resetStyle(e.target);
        }
        setHoveredState(null);
      },
      click: (e: L.LeafletMouseEvent) => {
        setSelectedDistrict(districtName);
        if (geoJsonDistrictsRef.current) {
          geoJsonDistrictsRef.current.eachLayer((l: any) => geoJsonDistrictsRef.current?.resetStyle(l)); // reset other districts
          e.target.setStyle({ weight: 3, color: '#FF6B00', fillOpacity: 0.4 });
        }
        setZoomBounds(e.target.getBounds());
      }
    });
  }, [activeLayer, selectedState, setSelectedDistrict]);

  const handleDistrictSelect = useCallback((district: string) => {
    setSelectedDistrict(district);
  }, []);

  const handleClosePanel = useCallback(() => {
    setSelectedDistrict(null);
  }, []);

  const handleBackToIndia = useCallback(() => {
    setSelectedState(null);
    setSelectedDistrict(null);
    setZoomBounds(null);
  }, []);

  const LAYERS = [
    { id: 'water', label: 'Water', icon: '💧', color: '#29B6F6' },
    { id: 'health', label: 'Health', icon: '🏥', color: '#EF5350' },
    { id: 'agriculture', label: 'Agri', icon: '🌾', color: '#66BB6A' },
    { id: 'infrastructure', label: 'Infra', icon: '🏗️', color: '#FFA726' },
    { id: 'education', label: 'Edu', icon: '📚', color: '#AB47BC' },
  ];

  const HYPER_LAYERS = [
    { id: 'crime', label: 'Crime', icon: '🚔', color: '#ff1744' },
    { id: 'accident', label: 'Accidents', icon: '🚗', color: '#ff9100' },
    { id: 'flood', label: 'Flood Risk', icon: '🌧️', color: '#00b0ff' },
    { id: 'civic', label: 'Civic Issues', icon: '🏙️', color: '#00e676' },
  ];

  const getHyperColor = (severity: number) => {
    if (severity <= 2) return '#66BB6A';
    if (severity <= 3) return '#FFA726';
    if (severity <= 4) return '#FF7043';
    return '#EF5350';
  };

  return (
    <div className="india-view india-map-wrapper">
      <MapContainer
        center={INDIA_CENTER}
        zoom={5}
        minZoom={5}
        maxZoom={12}
        maxBounds={INDIA_BOUNDS}
        maxBoundsViscosity={1.0}
        style={{ width: '100%', height: '100%' }}
        zoomControl={true}
        attributionControl={false}
      >
        <TileLayer
          url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
          attribution="CartoDB"
          subdomains="abcd"
        />

        <MapZoomHandler onZoomChange={setCurrentZoom} />
        <ZoomToState bounds={zoomBounds} />

        {statesGeoJson && !selectedState && (
          <GeoJSON
            key={`states-${activeLayer}`}
            data={statesGeoJson}
            style={stateStyle}
            onEachFeature={onEachState}
            ref={(ref) => { geoJsonRef.current = ref as L.GeoJSON; }}
          />
        )}

        {districtsGeoJson && selectedState && (
          <GeoJSON
            key={`districts-${selectedState}-${activeLayer}-${selectedDistrict || 'all'}`}
            data={districtsGeoJson}
            filter={(feature) => {
               if (selectedDistrict) {
                 const dn = feature.properties?.district || feature.properties?.dtname || feature.properties?.NAME_2 || '';
                 return dn === selectedDistrict;
               }
               return (feature.properties?.st_nm || feature.properties?.NAME_1) === selectedState;
            }}
            style={districtStyle}
            onEachFeature={onEachDistrict}
            ref={(ref) => { geoJsonDistrictsRef.current = ref as L.GeoJSON; }}
          />
        )}

        {hyperData.map((pt, idx) => (
          <CircleMarker
            key={`hyperpt-${idx}`}
            center={[pt.latitude, pt.longitude]}
            radius={pt.severity * 3 + 4}
            eventHandlers={{ click: () => setSelectedHyperNode(pt) }}
            pathOptions={{
              color: getHyperColor(pt.severity),
              fillColor: getHyperColor(pt.severity),
              fillOpacity: 0.6,
              weight: selectedHyperNode?.id === pt.id ? 4 : 2
            }}
          />
        ))}
      </MapContainer>

      {/* Header Badge */}
      <div className="india-header-badge">
        <span className="badge-icon">🇮🇳</span>
        <div>
          <div className="badge-title">INDIA INTELLIGENCE</div>
          <div className="badge-sub">
            {selectedState ? `${selectedState} ${selectedDistrict ? `› ${selectedDistrict}` : ''}` : `ZOOM: ${currentZoom}x • ${Object.keys(STATE_RISKS).length} STATES TRACKED`}
          </div>
        </div>
        {selectedState && (
          <button
            onClick={handleBackToIndia}
            style={{
              background: 'rgba(255,107,0,0.1)',
              border: '1px solid rgba(255,107,0,0.3)',
              color: '#FF6B00',
              padding: '4px 10px',
              borderRadius: '4px',
              cursor: 'pointer',
              fontFamily: 'JetBrains Mono',
              fontSize: '8px',
              letterSpacing: '1px',
              marginLeft: '10px',
            }}
          >
            ← INDIA
          </button>
        )}
      </div>

      {/* Layer Toggle Panel */}
      <div className="india-layer-panel">
        {!selectedDistrict ? (
          <>
            <div className="layer-title">STATE HEATMAP LAYERS</div>
            {LAYERS.map(l => (
              <button
                key={l.id}
                className={`india-layer-btn ${activeLayer === l.id ? 'active' : ''}`}
                onClick={() => setActiveLayer(activeLayer === l.id ? null : l.id)}
              >
                <span className="dot" style={{ background: l.color }} />
                {l.icon} {l.label}
              </button>
            ))}
          </>
        ) : (
          <>
            <div className="layer-title">HYPERLOCAL INTELLIGENCE</div>
            {HYPER_LAYERS.map(l => (
              <button
                key={l.id}
                className={`india-layer-btn ${hyperlayer === l.id ? 'active' : ''}`}
                onClick={() => setHyperlayer(hyperlayer === l.id ? null : l.id)}
              >
                <span className="dot" style={{ background: l.color }} />
                {l.icon} {l.label}
              </button>
            ))}
            <div style={{ fontSize: '7px', color: '#ff6b00', opacity: 0.7, marginTop: '8px', textAlign: 'center' }}>
              Select layer to view AI-simulated hotspots
            </div>
          </>
        )}
      </div>

      {/* Hover Tooltip */}
      {hoveredState && (
        <div
          style={{
            position: 'fixed',
            left: hoveredState.position.x + 12,
            top: hoveredState.position.y - 40,
            background: 'linear-gradient(135deg, rgba(20,8,0,0.96), rgba(40,16,0,0.94))',
            border: '1px solid rgba(255,107,0,0.5)',
            borderRadius: '6px',
            padding: '8px 14px',
            zIndex: 9999,
            pointerEvents: 'none',
            backdropFilter: 'blur(10px)',
            boxShadow: '0 4px 20px rgba(255,107,0,0.15)',
          }}
        >
          <div style={{ fontSize: '11px', fontWeight: 700, color: '#FF6B00', marginBottom: '4px' }}>
            {hoveredState.name}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{
              fontSize: '9px',
              padding: '2px 6px',
              borderRadius: '3px',
              background: getRiskColor(hoveredState.risk) + '22',
              color: getRiskColor(hoveredState.risk),
              fontWeight: 600,
            }}>
              Risk: {hoveredState.risk}/100
            </span>
            <span style={{ fontSize: '8px', color: '#BF8040' }}>
              {getRiskLabel(hoveredState.risk)}
            </span>
          </div>
        </div>
      )}

      {/* District List Sidebar (when state is selected but no district) */}
      {selectedState && !selectedDistrict && selectedState === "Maharashtra" && (
        <div style={{
          position: 'absolute',
          top: 0,
          right: 0,
          width: '320px',
          height: '100%',
          background: 'linear-gradient(180deg, rgba(20,8,0,0.97), rgba(10,4,0,0.99))',
          borderLeft: '1px solid rgba(255,107,0,0.25)',
          zIndex: 1001,
          display: 'flex',
          flexDirection: 'column',
          animation: 'indiaSlideIn 0.35s cubic-bezier(0.16,1,0.3,1)',
          backdropFilter: 'blur(20px)',
        }}>
          <div style={{
            padding: '16px 20px',
            borderBottom: '1px solid rgba(255,107,0,0.2)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}>
            <div>
              <div style={{ fontSize: '12px', fontWeight: 700, color: '#FF6B00', letterSpacing: '1px' }}>
                {selectedState}
              </div>
              <div style={{ fontSize: '8px', color: '#BF8040', letterSpacing: '1px' }}>
                SELECT A DISTRICT
              </div>
            </div>
            <button className="dp-close" onClick={handleBackToIndia}>✕</button>
          </div>
          <div style={{ flex: 1, overflowY: 'auto', padding: '8px 12px' }}>
            {MAHARASHTRA_DISTRICTS.map(d => (
              <button
                key={d}
                onClick={() => handleDistrictSelect(d)}
                style={{
                  width: '100%',
                  padding: '10px 14px',
                  background: d === "Kolhapur" ? 'rgba(255,107,0,0.08)' : 'transparent',
                  border: '1px solid ' + (d === "Kolhapur" ? 'rgba(255,107,0,0.3)' : 'rgba(255,107,0,0.08)'),
                  borderRadius: '4px',
                  color: d === "Kolhapur" ? '#FF6B00' : '#FFCC80',
                  fontFamily: 'JetBrains Mono, monospace',
                  fontSize: '10px',
                  textAlign: 'left',
                  cursor: 'pointer',
                  marginBottom: '4px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  transition: 'all 0.15s',
                }}
                onMouseEnter={e => {
                  e.currentTarget.style.background = 'rgba(255,107,0,0.1)';
                  e.currentTarget.style.borderColor = 'rgba(255,107,0,0.3)';
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.background = d === "Kolhapur" ? 'rgba(255,107,0,0.08)' : 'transparent';
                  e.currentTarget.style.borderColor = d === "Kolhapur" ? 'rgba(255,107,0,0.3)' : 'rgba(255,107,0,0.08)';
                }}
              >
                <span>{d}</span>
                {d === "Kolhapur" && (
                  <span style={{
                    fontSize: '7px',
                    padding: '2px 6px',
                    background: 'rgba(255,107,0,0.15)',
                    borderRadius: '3px',
                    color: '#FF6B00',
                    letterSpacing: '1px',
                  }}>
                    PILOT
                  </span>
                )}
                <span style={{ fontSize: '8px', color: '#BF8040' }}>→</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* District Intelligence Panel */}
      {selectedDistrict && (
        <DistrictPanel 
          district={selectedDistrict} 
          state={selectedState || "Maharashtra"}
          onClose={handleClosePanel} 
        />
      )}

      {selectedHyperNode && (
        <PoliceInsightsPanel 
          data={selectedHyperNode} 
          onClose={() => setSelectedHyperNode(null)} 
        />
      )}

      {/* Loading overlay */}
      {loading && (
        <div style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'rgba(10,5,0,0.8)',
          zIndex: 2000,
        }}>
          <div className="india-loading">
            <div className="india-spinner" />
            <div className="india-loading-text">LOADING INDIA INTELLIGENCE...</div>
          </div>
        </div>
      )}
    </div>
  );
}
