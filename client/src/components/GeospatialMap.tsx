import { useEffect, useRef, useState } from 'react';

interface Props {
  locationName: string;
  nodeType?: string;
}

export default function GeospatialMap({ locationName, nodeType }: Props) {
  const mapRef = useRef<HTMLDivElement>(null);
  const leafletMapRef = useRef<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // 1. Inject Leaflet CSS
    if (!document.getElementById('leaflet-css')) {
      const link = document.createElement('link');
      link.id = 'leaflet-css';
      link.rel = 'stylesheet';
      link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
      document.head.appendChild(link);
    }

    // 2. Inject Leaflet JS
    const loadLeaflet = async () => {
      if (!(window as any).L) {
        await new Promise((resolve, reject) => {
          const script = document.createElement('script');
          script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
          script.onload = resolve;
          script.onerror = reject;
          document.body.appendChild(script);
        });
      }

      if (!mapRef.current) return;
      const L = (window as any).L;

      // Initialize map if not already initialized
      if (!leafletMapRef.current) {
        leafletMapRef.current = L.map(mapRef.current, {
          zoomControl: false,
          attributionControl: false
        }).setView([0, 0], 2);

        // Dark theme map tiles (CartoDB Dark Matter)
        L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
          maxZoom: 19
        }).addTo(leafletMapRef.current);
      }

      fetchGeoData(L);
    };

    const fetchGeoData = async (L: any) => {
      setLoading(true);
      setError(null);
      
      const type = (nodeType || '').toLowerCase();
      // Classify the entity to determine the best visual representation and avoid heavy processing
      const isPin = ['city', 'port', 'base', 'facility', 'location'].includes(type);
      const isTheater = ['country'].includes(type); // Use a theater circle for countries to avoid border conflicts
      const isArea = ['strait', 'sea', 'ocean', 'canal', 'region'].includes(type); // Use exact polygons only for geographic features
      
      // We only request the heavy GeoJSON polygon if we actually need it for an area.
      const requestPolygon = isArea ? '&polygon_geojson=1' : '';

      try {
        const res = await fetch(`https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(locationName)}&format=json${requestPolygon}&limit=1`);
        const data = await res.json();

        if (data && data.length > 0) {
          const location = data[0];
          const lat = parseFloat(location.lat);
          const lon = parseFloat(location.lon);
          
          // Clear existing layers
          leafletMapRef.current.eachLayer((layer: any) => {
            if (layer instanceof L.GeoJSON || layer instanceof L.Circle || layer instanceof L.CircleMarker) {
              leafletMapRef.current.removeLayer(layer);
            }
          });

          let boundsToFit;

          if (isArea && location.geojson) {
            // Render exact polygon for seas, straits, canals
            const geoJsonLayer = L.geoJSON(location.geojson, {
              style: {
                color: '#ff003c',
                weight: 2,
                fillColor: '#ff003c',
                fillOpacity: 0.35,
                className: 'pulse-glow'
              }
            }).addTo(leafletMapRef.current);
            boundsToFit = geoJsonLayer.getBounds();
          } else if (isTheater) {
            // Render a massive theater-of-operations circle for Countries to avoid political border rendering conflicts (e.g. Indian map perspective)
            // It is much faster and lightweight to render a circle.
            const circleLayer = L.circle([lat, lon], {
              color: '#ff003c',
              fillColor: '#ff003c',
              fillOpacity: 0.2,
              radius: 600000, // 600km radius for a generic country theater
              className: 'pulse-glow'
            }).addTo(leafletMapRef.current);
            boundsToFit = circleLayer.getBounds();
          } else {
            // Default to PIN for cities, bases, ports (Lightweight)
            const markerLayer = L.circleMarker([lat, lon], {
              color: '#ff003c',
              fillColor: '#ff003c',
              fillOpacity: 0.8,
              radius: 8,
              className: 'pulse-glow'
            }).addTo(leafletMapRef.current);
            
            // Create a much larger bounding box around the pin to show the surrounding region context
            const pad = 4.0; // roughly 400km bounding box to see the country/state
            boundsToFit = L.latLngBounds([lat - pad, lon - pad], [lat + pad, lon + pad]);
          }

          // Zoom map to fit the generated bounds. Max zoom of 5-6 keeps it zoomed out enough to see regional context.
          leafletMapRef.current.fitBounds(boundsToFit, { padding: [20, 20], maxZoom: isPin ? 5 : 6 });
          setLoading(false);
        } else {
          setError("Geospatial telemetry not found.");
          setLoading(false);
        }
      } catch (err) {
        setError("Error fetching geospatial data.");
        setLoading(false);
      }
    };

    loadLeaflet();

    return () => {
      if (leafletMapRef.current) {
        leafletMapRef.current.remove();
        leafletMapRef.current = null;
      }
    };
  }, [locationName, nodeType]);

  return (
    <div style={{ position: 'relative', width: '100%', height: '220px', borderRadius: '8px', overflow: 'hidden', border: '1px solid rgba(255, 0, 60, 0.3)' }}>
      {loading && (
        <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.7)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#ff003c', fontFamily: 'monospace', fontSize: '12px' }}>
          [ SYNCHRONIZING SATELLITE TELEMETRY... ]
        </div>
      )}
      {error && (
        <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.8)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#ff003c', fontFamily: 'monospace', fontSize: '12px' }}>
          [ {error} ]
        </div>
      )}
      <div ref={mapRef} style={{ width: '100%', height: '100%' }} />
      <style>{`
        .pulse-glow {
          filter: drop-shadow(0 0 8px rgba(255, 0, 60, 0.8));
          animation: map-pulse 2.5s infinite;
        }
        @keyframes map-pulse {
          0% { filter: drop-shadow(0 0 5px rgba(255, 0, 60, 0.4)); opacity: 0.8; }
          50% { filter: drop-shadow(0 0 15px rgba(255, 0, 60, 1)); opacity: 1; }
          100% { filter: drop-shadow(0 0 5px rgba(255, 0, 60, 0.4)); opacity: 0.8; }
        }
      `}</style>
    </div>
  );
}
