import { useEffect, useRef, useState } from 'react';

interface Props {
  onSelectCountry: (code: string, name: string) => void;
  selectedCountryCode: string | null;
}

const GEOJSON_URL = 'https://raw.githubusercontent.com/datasets/geo-countries/master/data/countries.geojson';

export default function Interactive2DMap({ onSelectCountry, selectedCountryCode }: Props) {
  const mapRef = useRef<HTMLDivElement>(null);
  const leafletMapRef = useRef<any>(null);
  const geoLayerRef = useRef<any>(null);
  const [loading, setLoading] = useState(true);
  const selectedRef = useRef(selectedCountryCode);
  selectedRef.current = selectedCountryCode;

  const [hoverTooltip, setHoverTooltip] = useState<{ x: number, y: number, name: string, summary?: string, thumbnail?: string } | null>(null);
  const tooltipTimeoutRef = useRef<any>(null);
  const hoverCacheRef = useRef<Record<string, any>>({});

  const highlightStyle = {
    weight: 2,
    color: '#00e5ff',
    fillColor: '#00e5ff',
    fillOpacity: 0.15,
    dashArray: '',
  };

  const selectedStyle = {
    weight: 4,
    color: '#00ff41',
    fillColor: '#00ff41',
    fillOpacity: 0.35,
    dashArray: '',
    className: 'pulsing-neon-border'
  };

  const defaultStyle = {
    weight: 0.5,
    color: 'rgba(0, 255, 65, 0.25)',
    fillColor: 'rgba(0, 255, 65, 0.04)',
    fillOpacity: 1,
    dashArray: '',
  };

  const getFeatureCode = (feature: any): string => {
    return feature?.properties?.ISO_A2 || feature?.properties?.iso_a2 || feature?.properties?.['ISO3166-1-Alpha-2'] || feature?.properties?.['ISO_A2_EH'] || '';
  };

  const getFeatureName = (feature: any): string => {
    return feature?.properties?.ADMIN || feature?.properties?.name || feature?.properties?.ADMIN || '';
  };

  // Initialize on mount
  useEffect(() => {
    let isMounted = true;

    const initMap = async () => {
      if (!document.getElementById('leaflet-css-2d')) {
        const link = document.createElement('link');
        link.id = 'leaflet-css-2d';
        link.rel = 'stylesheet';
        link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
        document.head.appendChild(link);
      }

      if (!(window as any).L) {
        await new Promise((resolve, reject) => {
          const script = document.createElement('script');
          script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
          script.onload = resolve;
          script.onerror = reject;
          document.body.appendChild(script);
        });
      }

      if (!mapRef.current || !isMounted) return;
      const L = (window as any).L;

      if (leafletMapRef.current) {
        leafletMapRef.current.remove();
        leafletMapRef.current = null;
      }

      const map = L.map(mapRef.current, {
        zoomControl: false,
        attributionControl: false,
        minZoom: 2,
        maxZoom: 8,
        worldCopyJump: true,
      }).setView([20, 0], 2.5);

      L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_nolabels/{z}/{x}/{y}{r}.png', {
        maxZoom: 19,
      }).addTo(map);

      L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_only_labels/{z}/{x}/{y}{r}.png', {
        maxZoom: 19,
        pane: 'overlayPane',
      }).addTo(map);

      leafletMapRef.current = map;

      // Handle resize intelligently to prevent absolute black rectangles
      const resizeObserver = new ResizeObserver(() => {
        if (leafletMapRef.current) leafletMapRef.current.invalidateSize(true);
      });
      resizeObserver.observe(mapRef.current);

      try {
        const res = await fetch(GEOJSON_URL);
        const geoData = await res.json();
        
        if (!isMounted) return;

        geoLayerRef.current = L.geoJSON(geoData, {
          style: (feature: any) => {
            const code = getFeatureCode(feature);
            if (code === selectedRef.current) return selectedStyle;
            return defaultStyle;
          },
          onEachFeature: (feature: any, layer: any) => {
            const code = getFeatureCode(feature);
            const name = getFeatureName(feature);

            layer.on({
              mouseover: (e: any) => {
                const target = e.target;
                if (getFeatureCode(target.feature) !== selectedRef.current) {
                  target.setStyle(highlightStyle);
                  target.bringToFront();
                }

                if (tooltipTimeoutRef.current) clearTimeout(tooltipTimeoutRef.current);
                const x = e.originalEvent.pageX;
                const y = e.originalEvent.pageY;

                if (hoverCacheRef.current[name]) {
                  if (isMounted) setHoverTooltip({ x, y, name, ...hoverCacheRef.current[name] });
                } else {
                  if (isMounted) setHoverTooltip({ x, y, name });
                  tooltipTimeoutRef.current = setTimeout(async () => {
                    try {
                      // Fetch Wikipedia summary and thumbnail on hover
                      const wikiRes = await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(name)}`);
                      const wikiData = await wikiRes.json();
                      if (!isMounted) return;
                      
                      const summary = wikiData.extract?.substring(0, 150) + (wikiData.extract?.length > 150 ? '...' : '') || '';
                      const thumbnail = wikiData.thumbnail?.source || '';
                      hoverCacheRef.current[name] = { summary, thumbnail };
                      setHoverTooltip(prev => prev && prev.name === name ? { ...prev, summary, thumbnail } : prev);
                    } catch (e) {}
                  }, 400); // 400ms debounce
                }
              },
              mousemove: (e: any) => {
                 if (isMounted) setHoverTooltip(prev => prev ? { ...prev, x: e.originalEvent.pageX, y: e.originalEvent.pageY } : prev);
              },
              mouseout: (e: any) => {
                const target = e.target;
                const fc = getFeatureCode(target.feature);
                if (fc !== selectedRef.current) {
                  target.setStyle(defaultStyle);
                }
                
                if (tooltipTimeoutRef.current) clearTimeout(tooltipTimeoutRef.current);
                if (isMounted) setHoverTooltip(null);
              },
              click: (e: any) => {
                if (code && name) {
                  onSelectCountry(code, name);
                  if (typeof e.target.getBounds === 'function' && leafletMapRef.current) {
                    try {
                      leafletMapRef.current.fitBounds(e.target.getBounds(), { padding: [100, 100], maxZoom: 5, animate: true, duration: 1.5 });
                    } catch (err) {
                      console.warn('Map fit bounds failed', err);
                    }
                  }
                  if (isMounted) setHoverTooltip(null); // Hide tooltip when clicked
                }
              },
            });
          },
        });

        if (isMounted) {
          geoLayerRef.current.addTo(map);
          setLoading(false);
        }
      } catch (err) {
        if (isMounted) {
          console.error('[Interactive2DMap] Failed to load GeoJSON:', err);
          setLoading(false);
        }
      }
    };

    initMap();

    return () => {
      isMounted = false;
      if (tooltipTimeoutRef.current) clearTimeout(tooltipTimeoutRef.current);
      if (leafletMapRef.current) {
        leafletMapRef.current.remove();
        leafletMapRef.current = null;
      }
    };
  }, [onSelectCountry]);

  useEffect(() => {
    if (!geoLayerRef.current) return;
    geoLayerRef.current.eachLayer((layer: any) => {
      const code = getFeatureCode(layer.feature);
      if (code === selectedCountryCode) {
        layer.setStyle(selectedStyle);
        layer.bringToFront();
      } else {
        layer.setStyle(defaultStyle);
      }
    });
  }, [selectedCountryCode]);

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%' }}>
      {loading && (
        <div style={{
          position: 'absolute', inset: 0, zIndex: 1000,
          background: 'rgba(0,0,0,0.85)', display: 'flex',
          alignItems: 'center', justifyContent: 'center',
          flexDirection: 'column', gap: '12px',
        }}>
          <div className="spinner-sm" />
          <span style={{ color: 'var(--green)', fontSize: '10px', letterSpacing: '2px', fontWeight: 700 }}>
            LOADING GEOPOLITICAL MAP...
          </span>
        </div>
      )}
      <div ref={mapRef} style={{ width: '100%', height: '100%' }} />

      {/* Hover Preview Tooltip */}
      {hoverTooltip && hoverTooltip.name !== selectedCountryCode && (
        <div style={{
          position: 'fixed',
          left: hoverTooltip.x + 15,
          top: hoverTooltip.y + 15,
          width: '280px',
          background: 'rgba(5, 10, 5, 0.95)',
          border: '1px solid rgba(0, 255, 65, 0.3)',
          borderRadius: '4px',
          padding: '12px',
          boxShadow: '0 4px 20px rgba(0,0,0,0.8), 0 0 15px rgba(0, 255, 65, 0.1)',
          backdropFilter: 'blur(10px)',
          pointerEvents: 'none',
          zIndex: 9999,
          color: '#fff',
          fontFamily: 'monospace'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: hoverTooltip.summary ? '8px' : '0' }}>
            {hoverTooltip.thumbnail && (
              <img src={hoverTooltip.thumbnail} alt={hoverTooltip.name} style={{ width: '40px', height: '40px', objectFit: 'cover', borderRadius: '4px' }} />
            )}
            <strong style={{ color: '#00e5ff', fontSize: '14px', letterSpacing: '1px' }}>{hoverTooltip.name}</strong>
          </div>
          {hoverTooltip.summary && (
            <p style={{ margin: 0, fontSize: '11px', color: '#888', lineHeight: 1.4 }}>
              {hoverTooltip.summary}
            </p>
          )}
        </div>
      )}

      <style>{`
        .leaflet-container { background: #0a0a0a !important; }
        .leaflet-tile-pane { filter: saturate(0.3) brightness(0.8); }
      `}</style>
    </div>
  );
}

