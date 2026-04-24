import { useState, useEffect } from 'react';

const AVIATION_API = '/api/aviation/flights';

// Military detection helpers
const MILITARY_CALLSIGNS = ['RCH', 'QID', 'BART', 'TEST', 'NAVY', 'AF', 'HOUND', 'RRR', 'CV', 'CNV', 'PAT', 'SPAR'];
const HIGH_VALUE_CALLSIGNS = ['AF1', 'SAM', 'EXEC', 'C17', 'C130', 'B52'];

function determineAircraftType(callsign) {
  if (!callsign) return 'CIVILIAN';
  const callsignUpper = callsign.trim().toUpperCase();
  
  for (let hv of HIGH_VALUE_CALLSIGNS) {
    if (callsignUpper.includes(hv)) return 'HIGH_VALUE';
  }
  for (let mil of MILITARY_CALLSIGNS) {
    if (callsignUpper.startsWith(mil)) return 'MILITARY';
  }
  return 'CIVILIAN';
}

export function useAirspaceEngine() {
  const [flights, setFlights] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let intervalId;

    const fetchFlights = async () => {
      try {
        const response = await fetch(AVIATION_API);
        if (!response.ok) {
          throw new Error(`Aviation Proxy Error: ${response.status}`);
        }
        const data = await response.json();
        
        // Backend returns: { flights: [ { id, name, longitude, latitude, altitude, velocity, heading, type, origin }, ... ] }
        const liveFlights = data.flights || [];
        
        setFlights(liveFlights);
        setLoading(false);
      } catch (e) {
        console.error("Failed to fetch airspace data:", e);
      }
    };

    fetchFlights();
    // OpenSky limits to 10s for unauthenticated users, we'll poll every 15s to be safe
    intervalId = setInterval(fetchFlights, 15000);

    return () => clearInterval(intervalId);
  }, []);

  return { flights, loading };
}
