import { useState, useMemo, useEffect, useCallback } from 'react';
import { Canvas } from '@react-three/fiber';
// @ts-ignore
import { GlobeRenderer } from './globe/GlobeRenderer';
// @ts-ignore
import { SatelliteSwarm } from './globe/SatelliteSwarm';
// @ts-ignore
import { FlightSwarm } from './globe/FlightSwarm';
// @ts-ignore
import { VesselSwarm } from './globe/VesselSwarm';
// @ts-ignore
import { useOrbitalEngine } from './globe/OrbitalEngine';
// @ts-ignore
import { useAirspaceEngine } from './globe/AirspaceEngine';
// @ts-ignore
import { useMaritimeEngine } from './globe/MaritimeEngine';
import Interactive2DMap from './Interactive2DMap';
import CountryIntelPanel from './CountryIntelPanel';

export default function GlobeView() {
  const [activeDomain, setActiveDomain] = useState('ALL');
  const [globeMode, setGlobeMode] = useState('REALISTIC');
  const [mapProjection, setMapProjection] = useState('3D');
  const [selectedCountry, setSelectedCountry] = useState<{ code: string; name: string } | null>(null);

  const { satellites, loading: orbitLoading } = useOrbitalEngine();
  const { flights, loading: flightsLoading } = useAirspaceEngine();
  const { vessels, loading: vesselsLoading } = useMaritimeEngine();

  // AviationStack flight data for Airspace
  const [aviationFlights, setAviationFlights] = useState<any[]>([]);
  const [aviationLoading, setAviationLoading] = useState(false);

  useEffect(() => {
    if (activeDomain === 'AIRSPACE' || activeDomain === 'ALL') {
      setAviationLoading(true);
      fetch('/api/aviation/flights')
        .then(r => r.json())
        .then(data => {
          if (data.flights) {
            setAviationFlights(data.flights);
          }
          setAviationLoading(false);
        })
        .catch(() => setAviationLoading(false));
    }
  }, [activeDomain]);

  const [timeScale, setTimeScale] = useState(1);
  const [selectedData, setSelectedData] = useState<any>(null);
  const [activeFilter, setActiveFilter] = useState('ALL');

  // Merge aviation data with engine flights when in AIRSPACE/ALL
  const mergedFlights = useMemo(() => {
    const engineFlights = flights || [];
    const avFlights = aviationFlights.map((f: any) => ({
      id: f.id,
      name: f.name || 'Unknown',
      latitude: f.latitude || 0,
      longitude: f.longitude || 0,
      altitude: f.altitude !== undefined ? `${f.altitude}m` : 'N/A',
      velocity: f.velocity || 0,
      heading: f.heading || 0,
      type: f.type || 'CIVILIAN',
      source: f.source || 'opensky',
      departure: f.departure || 'Unknown',
      arrival: f.arrival || 'Unknown',
      _rawAltitude: f.altitude || 0
    })).filter((f: any) => f.latitude && f.longitude);
    
    return [...engineFlights, ...avFlights].map(f => {
       if (typeof f.altitude === 'string' && f._rawAltitude !== undefined) {
           f.altitudeStr = f.altitude;
           f.altitude = f._rawAltitude;
       }
       return f;
    });
  }, [flights, aviationFlights]);

  const activeDataset = useMemo(() => {
    if (activeDomain === 'ALL') {
      return [...(satellites || []), ...(mergedFlights || []), ...(vessels || [])];
    }
    if (activeDomain === 'ORBITAL') return satellites;
    if (activeDomain === 'AIRSPACE') return mergedFlights;
    if (activeDomain === 'MARITIME') return vessels;
    return [];
  }, [activeDomain, satellites, mergedFlights, vessels]);

  const filteredData = useMemo(() => {
    if (activeFilter === 'ALL') return activeDataset;
    return activeDataset.filter((d: any) => d.type === activeFilter);
  }, [activeDataset, activeFilter]);

  useEffect(() => { setSelectedData(null); }, [activeDomain]);

  const currentLoading = activeDomain === 'ALL'
    ? (orbitLoading || flightsLoading || vesselsLoading || aviationLoading)
    : activeDomain === 'ORBITAL' ? orbitLoading
    : activeDomain === 'AIRSPACE' ? (flightsLoading || aviationLoading)
    : vesselsLoading;

  const handleSelectCountry = useCallback((code: string, name: string) => {
    setSelectedCountry({ code, name });
  }, []);

  const handleCloseCountryPanel = useCallback(() => {
    setSelectedCountry(null);
  }, []);

  // Reset country selection when switching projection
  useEffect(() => {
    setSelectedCountry(null);
  }, [mapProjection]);

  const is2D = mapProjection === '2D';

  return (
    <div className="globe-view">
      {/* Globe HUD Controls */}
      <div className="globe-hud">
        <div className="domain-switcher">
          {['ALL', 'ORBITAL', 'AIRSPACE', 'MARITIME'].map(domain => (
            <button
              key={domain}
              onClick={() => { setActiveDomain(domain); setActiveFilter('ALL'); }}
              className={`domain-btn ${activeDomain === domain ? 'active' : ''}`}
            >
              {domain === 'ALL' ? '◉ ALL' : domain}
            </button>
          ))}
        </div>
        <div className="filter-bar">
          {['ALL', 'MILITARY', 'HIGH_VALUE', 'CIVILIAN'].map(f => (
            <button
              key={f}
              onClick={() => setActiveFilter(f)}
              className={`filter-btn ${activeFilter === f ? `active ${f.toLowerCase()}` : ''}`}
            >
              {f} {activeFilter === f && `[${filteredData.length}]`}
            </button>
          ))}
        </div>
      </div>

      {/* Render Mode Switcher */}
      <div className="globe-controls">
        <div className="render-modes">
          <button
            onClick={() => setMapProjection(is2D ? '3D' : '2D')}
            className={`mode-btn ${is2D ? 'active-green' : ''}`}
          >
            {is2D ? '2D' : '3D'}
          </button>
          {!is2D && ['TACTICAL', 'REALISTIC', 'THERMAL'].map(mode => (
            <button
              key={mode}
              onClick={() => setGlobeMode(mode)}
              className={`mode-btn ${globeMode === mode ? (mode === 'THERMAL' ? 'active-orange' : 'active') : ''}`}
            >
              {mode}
            </button>
          ))}
        </div>
        {!is2D && (
          <div className="time-control">
            <span className="time-label">T-SCALE: {timeScale}x</span>
            <input
              type="range"
              min="1"
              max="5000"
              value={timeScale}
              onChange={(e) => setTimeScale(parseInt(e.target.value))}
            />
          </div>
        )}
      </div>

      {/* FLAT 2D MODE — Interactive Leaflet Map */}
      {is2D && (
        <div className="interactive-map-wrapper">
          <div className={`interactive-map-container ${selectedCountry ? 'with-panel' : ''}`}>
            <Interactive2DMap
              onSelectCountry={handleSelectCountry}
              selectedCountryCode={selectedCountry?.code || null}
            />
            {/* UTC timestamp bar */}
            <div className="map-timestamp">
              {new Date().toUTCString().replace('GMT', 'UTC').toUpperCase()}
            </div>
          </div>

          {selectedCountry && (
            <CountryIntelPanel
              countryCode={selectedCountry.code}
              countryName={selectedCountry.name}
              onClose={handleCloseCountryPanel}
            />
          )}
        </div>
      )}

      {/* 3D MODE — Three.js Canvas */}
      {!is2D && (
        <>
          {/* Target Info Panel */}
          {selectedData && (
            <div className="target-panel">
              <div className="target-header">
                <span className="target-icon">⊕</span>
                <span className="target-name">{selectedData.name || 'UNKNOWN'}</span>
                <span className={`target-type type-${(selectedData.type || '').toLowerCase()}`}>{selectedData.type}</span>
              </div>
              <div className="target-grid">
                <span className="tg-label">LAT</span><span className="tg-val">{selectedData.latitude}°</span>
                <span className="tg-label">LON</span><span className="tg-val">{selectedData.longitude}°</span>
                <span className="tg-label">VEL</span><span className="tg-val">{selectedData.velocity} m/s</span>
                <span className="tg-label">ALT</span><span className="tg-val">{selectedData.altitude}</span>
                {selectedData.departure && (
                  <><span className="tg-label">DEP</span><span className="tg-val">{selectedData.departure}</span></>
                )}
                {selectedData.arrival && (
                  <><span className="tg-label">ARR</span><span className="tg-val">{selectedData.arrival}</span></>
                )}
                {selectedData.source === 'aviationstack' && (
                  <><span className="tg-label">SRC</span><span className="tg-val">AVIATIONSTACK</span></>
                )}
                {selectedData.source === 'opensky' && (
                  <><span className="tg-label">SRC</span><span className="tg-val">OPENSKY</span></>
                )}
              </div>
            </div>
          )}

          {currentLoading && (
            <div className="globe-loading">
              <div className="spinner-sm" />
              <span>ACQUIRING {activeDomain} TELEMETRY...</span>
            </div>
          )}

          <Canvas camera={{ position: [0, 0, 5], fov: 45 }} className="globe-canvas">
            <color attach="background" args={['#000800']} />
            <GlobeRenderer mode={globeMode} is2D={false} />

            {!orbitLoading && (activeDomain === 'ORBITAL' || activeDomain === 'ALL') && (
              <SatelliteSwarm
                satellites={activeDomain === 'ALL' ? satellites : filteredData}
                timeScale={timeScale}
                onSelect={setSelectedData}
                selectedSatData={selectedData}
                is2D={false}
              />
            )}

            {!(flightsLoading && aviationLoading) && (activeDomain === 'AIRSPACE' || activeDomain === 'ALL') && (
              <FlightSwarm
                flights={activeDomain === 'ALL' ? mergedFlights : filteredData}
                onSelect={setSelectedData}
                selectedFlightData={selectedData}
                is2D={false}
              />
            )}

            {!vesselsLoading && (activeDomain === 'MARITIME' || activeDomain === 'ALL') && (
              <VesselSwarm
                vessels={activeDomain === 'ALL' ? vessels : filteredData}
                onSelect={setSelectedData}
                selectedVesselData={selectedData}
                is2D={false}
              />
            )}
          </Canvas>
        </>
      )}
    </div>
  );
}
