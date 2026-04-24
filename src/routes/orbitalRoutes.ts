import { Router, type Request, type Response } from "express";

const router = Router();

const MIRRORS = [
  "https://celestrak.org/NORAD/elements/gp.php",
  "http://celestrak.org/NORAD/elements/gp.php",
  "https://celestrak.com/NORAD/elements/gp.php",
  "https://www.celestrak.com/NORAD/elements/gp.php"
];

// Fallback for when basic TLE fetch fails
const FALLBACK_TLE_URL = "https://www.amsat.org/tle/current/nasabare.txt";

// Simple cache for TLE data
const tleCache = new Map<string, { data: string, timestamp: number }>();
const CACHE_TTL = 30 * 60 * 1000; // 30 minutes for TLEs

router.get("/tle", async (req: Request, res: Response) => {
  try {
    const group = (req.query.group as string) || "active";
    
    // Check cache
    const cached = tleCache.get(group);
    if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
      console.log(`[Orbital] Returning cached TLE for group: ${group}`);
      res.send(cached.data);
      return;
    }

    let lastError: Error | null = null;
    
    for (const mirror of MIRRORS) {
      try {
        const url = `${mirror}?GROUP=${group}&FORMAT=tle`;
        console.log(`[Orbital] Trying mirror: ${mirror} for group: ${group}`);
        
        const response = await fetch(url, {
          headers: {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.6099.130 Safari/537.36",
            "Accept": "*/*",
            "Accept-Language": "en-US,en;q=0.9",
            "Referer": "https://celestrak.org/"
          }
        });

        if (response.ok) {
          const data = await response.text();
          if (data && data.length > 100) {
            tleCache.set(group, { data, timestamp: Date.now() });
            res.send(data);
            return;
          }
        }
        console.warn(`[Orbital] Mirror ${mirror} failed with status: ${response.status}`);
      } catch (e: any) {
        lastError = e;
        console.warn(`[Orbital] Mirror ${mirror} crashed: ${e.message}`);
      }
    }

    console.warn("[Orbital] All mirrors failed. Trying ultimate fallback...");
    try {
      const response = await fetch(FALLBACK_TLE_URL, {
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.6099.130 Safari/537.36"
        }
      });
      if (response.ok) {
        const data = await response.text();
        if (data && data.length > 100) {
          tleCache.set(group, { data, timestamp: Date.now() });
          res.send(data);
          return;
        }
      }
    } catch (e: any) {
      console.error("[Orbital] Ultimate fallback also failed:", e.message);
    }

    throw lastError || new Error("All Celestrak mirrors failed (likely rate-limited or blocked)");
  } catch (err: any) {
    console.error("[OrbitalRoute] Fatal Error:", err);
    res.status(500).send(`Failed to fetch TLE data: ${err.message}`);
  }
});

export default router;
