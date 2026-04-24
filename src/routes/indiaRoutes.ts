/**
 * India Intelligence Routes
 * API endpoints for district-level governance data
 */

import { Router, type Request, type Response } from "express";
import { DISTRICT_DATABASE, NATIONAL_AVERAGES, MAHARASHTRA_AVERAGES } from "../data/kolhapur_seed.js";
import { detectProblems } from "../services/india/problemDetectionService.js";
import { computeRiskIndex } from "../services/india/riskIndexService.js";
import { SCHEME_PROBLEM_MAP } from "../data/scheme_problem_map.js";
import { generateSolutions } from "../services/india/solutionEngineService.js";

const router = Router();

// GET /api/india/district/:name — Full district intelligence
router.get("/district/:name", async (req: Request, res: Response) => {
  try {
    const districtName = req.params.name as string;
    let baseline = DISTRICT_DATABASE[districtName];

    // Fallback: Use state averages if specific district data isn't available
    if (!baseline) {
      console.warn(`[IndiaRoutes] District ${districtName} not in DB. Using state fallback.`);
      baseline = {
        name: districtName,
        state: "Maharashtra",
        state_code: "MH",
        population: 2500000,
        area_km2: 5000,
        density_per_km2: 500,
        literacy_rate: MAHARASHTRA_AVERAGES.literacy_rate,
        sex_ratio: MAHARASHTRA_AVERAGES.sex_ratio,
        rural_population_pct: 50,
        urban_population_pct: 50,
        talukas: [],
        villages: 800,
        economy: {
          primary_crop: "Data Not Available",
          secondary_crops: [],
          gdp_estimate_cr: 25000,
          sugar_mills: 0,
          agri_workers_pct: 45,
          industry_workers_pct: 20,
          poverty_rate_pct: MAHARASHTRA_AVERAGES.poverty_rate_pct,
          bank_branches: 300,
        },
        health: {
          hospitals_govt: 10,
          phcs: 40,
          beds_per_1000: MAHARASHTRA_AVERAGES.beds_per_1000,
          imr: MAHARASHTRA_AVERAGES.imr,
          mmr: MAHARASHTRA_AVERAGES.mmr,
          doctor_per_1000: MAHARASHTRA_AVERAGES.doctor_per_1000,
          vaccination_pct: MAHARASHTRA_AVERAGES.vaccination_pct,
        },
        education: {
          schools_total: 2000,
          teacher_student_ratio: 25,
          dropout_rate_pct: MAHARASHTRA_AVERAGES.dropout_rate_pct,
          higher_ed_institutes: 20,
        },
        infrastructure: {
          road_length_km: 5000,
          road_density_per_km2: MAHARASHTRA_AVERAGES.road_density_per_km2,
          electrified_villages_pct: MAHARASHTRA_AVERAGES.electrified_villages_pct,
          piped_water_pct: MAHARASHTRA_AVERAGES.piped_water_pct,
          internet_penetration_pct: MAHARASHTRA_AVERAGES.internet_penetration_pct,
        },
        environment: {
          avg_rainfall_mm: 1000,
          historical_avg_rainfall: 1000,
          flood_prone_talukas: [],
          drought_prone_talukas: [],
          major_rivers: [],
          forest_cover_pct: 15,
        },
      };
    }

    const problems = detectProblems(baseline);
    const riskIndex = computeRiskIndex(baseline);

    // Map problems to schemes and generated solutions
    const schemeMatches = problems.map(p => ({
      problem: p.id,
      problem_name: p.name,
      severity: p.severity,
      schemes: SCHEME_PROBLEM_MAP[p.id] || [],
      solutions: generateSolutions(p.name, p.severity),
    }));

    res.json({
      district: baseline,
      problems,
      riskIndex,
      schemeMatches,
      comparisons: {
        national: NATIONAL_AVERAGES,
        state: MAHARASHTRA_AVERAGES,
      },
      timestamp: new Date().toISOString(),
    });
  } catch (err: any) {
    console.error("[IndiaRoutes] Error:", err);
    res.status(500).json({ error: err.message });
  }
});

// GET /api/india/problems/:name — Detected problems only
router.get("/problems/:name", async (req: Request, res: Response) => {
  try {
    const baseline = DISTRICT_DATABASE[req.params.name as string];
    if (!baseline) {
      res.status(404).json({ error: "District not found" });
      return;
    }
    const problems = detectProblems(baseline);
    res.json({ problems });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/india/risk/:name — Risk index only
router.get("/risk/:name", async (req: Request, res: Response) => {
  try {
    const baseline = DISTRICT_DATABASE[req.params.name as string];
    if (!baseline) {
      res.status(404).json({ error: "District not found" });
      return;
    }
    const riskIndex = computeRiskIndex(baseline);
    res.json({ riskIndex });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/india/schemes/:problemId — Schemes for a problem
router.get("/schemes/:problemId", async (_req: Request, res: Response) => {
  const schemes = SCHEME_PROBLEM_MAP[_req.params.problemId as string] || [];
  res.json({ schemes });
});

// GET /api/india/news/:district — District news
router.get("/news/:district", async (req: Request, res: Response) => {
  const district = req.params.district as string;
  const getFallbackNews = () => {
    if (district.toLowerCase() === "kolhapur") {
      return [
        {
          title: `Flood Early Warning System Deployed in Kolhapur`,
          description: `To counter consistent Panchganga river overflows, a new set of telemetry sensors was installed near Radhanagari Dam.`,
          url: "#",
          source: "State Media",
          publishedAt: new Date().toISOString(),
          image: null,
        },
        {
          title: `Sugarcane Farmers Seek Higher FRP amid Heavy Rainfall`,
          description: `Local unions have pressed the administration for better relief concerning agricultural losses due to unseasonal rain.`,
          url: "#",
          source: "Agri News",
          publishedAt: new Date(Date.now() - 86400000).toISOString(),
          image: null,
        },
        {
          title: `Pothole Repair Drive Initiated near Kolhapur Highways`,
          description: `Following a spike in vehicular accidents along the state highways, municipal teams have begun emergency patching operations.`,
          url: "#",
          source: "Civic Watch",
          publishedAt: new Date(Date.now() - 172800000).toISOString(),
          image: null,
        },
        {
          title: `Kolhapur Medical College Enhances Rural OPD Programs`,
          description: `Mobile units are being launched this week to target healthcare deficits affecting deep rural corridors in the district.`,
          url: "#",
          source: "Health India",
          publishedAt: new Date(Date.now() - 259200000).toISOString(),
          image: null,
        }
      ];
    }
    return [
      {
        title: `Governance Initiatives launched in ${district}`,
        description: `The local administration in ${district} has announced new infrastructure and healthcare targets.`,
        url: "#",
        source: "State Media",
        publishedAt: new Date().toISOString(),
        image: null,
      },
      {
        title: `Agriculture subsidies released for ${district} farmers`,
        description: `Under PM-KISAN, the latest tranche has been disbursed covering over 60% of eligible farmers in ${district}.`,
        url: "#",
        source: "Gov Tracker",
        publishedAt: new Date(Date.now() - 86400000).toISOString(),
        image: null,
      },
      {
        title: `Healthcare gap identified in rural blocks of ${district}`,
        description: `A recent survey points to pending PHC upgrades and an immediate need for mobile medical units.`,
        url: "#",
        source: "Health Watch",
        publishedAt: new Date(Date.now() - 172800000).toISOString(),
        image: null,
      },
      {
        title: `Jal Jeevan Mission progress in ${district}`,
        description: `Piped water connections have reached an additional 15 villages this month.`,
        url: "#",
        source: "Infra News",
        publishedAt: new Date(Date.now() - 259200000).toISOString(),
        image: null,
      },
      {
        title: `Educational outcomes show improvement in ${district}`,
        description: `Local schools report lower dropout rates following the implementation of enhanced mid-day meals.`,
        url: "#",
        source: "Edu Insight",
        publishedAt: new Date(Date.now() - 345600000).toISOString(),
        image: null,
      }
    ];
  };

  try {
    const apiKey = process.env.NEWS_API_KEY;

    if (!apiKey) {
      res.json({ articles: getFallbackNews(), source: "static_fallback" });
      return;
    }

    const query = encodeURIComponent(`${district} India`);
    const url = `https://newsapi.org/v2/everything?q=${query}&sortBy=publishedAt&pageSize=8&language=en&apiKey=${apiKey}`;

    const response = await fetch(url, {
      headers: { "User-Agent": "Drishti/1.0" },
      signal: AbortSignal.timeout(8000),
    });

    if (!response.ok) {
      throw new Error(`NewsAPI returned ${response.status}`);
    }

    const data = await response.json();
    if (!data.articles || data.articles.length === 0) {
      res.json({ articles: getFallbackNews(), source: "static_fallback_empty_api" });
      return;
    }

    const articles = data.articles.map((a: any) => ({
      title: a.title,
      description: a.description,
      url: a.url,
      source: a.source?.name,
      publishedAt: a.publishedAt,
      image: a.urlToImage,
    }));

    res.json({ articles, source: "newsapi" });
  } catch (err: any) {
    console.error("[IndiaRoutes] News fetch error:", err);
    res.json({ articles: getFallbackNews(), source: "error", error: err.message });
  }
});

// GET /api/india/states — List all states with risk scores (for choropleth)
router.get("/states", async (_req: Request, res: Response) => {
  // Return hardcoded state risk scores for choropleth rendering
  const stateRisks: Record<string, number> = {
    "Maharashtra": 42, "Karnataka": 48, "Tamil Nadu": 38, "Kerala": 25,
    "Rajasthan": 62, "Madhya Pradesh": 67, "Uttar Pradesh": 72,
    "Bihar": 78, "West Bengal": 55, "Gujarat": 40, "Andhra Pradesh": 52,
    "Telangana": 45, "Odisha": 65, "Punjab": 35, "Haryana": 44,
    "Jharkhand": 70, "Chhattisgarh": 68, "Uttarakhand": 50,
    "Himachal Pradesh": 32, "Goa": 22, "Assam": 60, "Meghalaya": 58,
    "Tripura": 55, "Manipur": 63, "Mizoram": 48, "Nagaland": 56,
    "Arunachal Pradesh": 54, "Sikkim": 30, "Jammu and Kashmir": 57,
    "Ladakh": 45, "Delhi": 28, "Chandigarh": 20, "Puducherry": 30,
  };
  res.json({ states: stateRisks });
});

// In-memory GeoJSON cache
let geoJsonCache: { data: any; timestamp: number } | null = null;
const GEOJSON_CACHE_TTL = 24 * 60 * 60 * 1000; // 24 hours

// GET /api/india/geojson — Proxy India states GeoJSON
router.get("/geojson", async (_req: Request, res: Response) => {
  try {
    // Return cached if available
    if (geoJsonCache && Date.now() - geoJsonCache.timestamp < GEOJSON_CACHE_TTL) {
      res.json(geoJsonCache.data);
      return;
    }

    const sources = [
      "https://raw.githubusercontent.com/AnujTiwari/India-State-and-Country-Shapefile-Updated-on-2020/master/India_State_Boundary.geojson",
      "https://cdn.jsdelivr.net/gh/geohacker/india@master/state/india_state.geojson",
    ];

    for (const url of sources) {
      try {
        console.log(`[IndiaRoutes] Fetching State GeoJSON from: ${url}`);
        const response = await fetch(url, {
          headers: { "User-Agent": "Drishti/1.0" },
          signal: AbortSignal.timeout(10000),
        });
        if (response.ok) {
          const data = await response.json();
          if (data?.features?.length > 0) {
            geoJsonCache = { data, timestamp: Date.now() };
            res.json(data);
            return;
          }
        }
      } catch (e) {
        console.warn(`[IndiaRoutes] GeoJSON source failed: ${url}`);
      }
    }
    res.status(502).json({ error: "All GeoJSON sources failed" });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

let districtGeoJsonCache: { data: any; timestamp: number } | null = null;
import fs from 'fs';
import path from 'path';

// GET /api/india/hyperlocal/:district/:type — Hyperlocal simulated heatmaps
router.get("/hyperlocal/:district/:type", async (req: Request, res: Response) => {
  const district = req.params.district as string;
  const type = req.params.type as string;
  
  const typeToFileMap: Record<string, string> = {
    'crime': 'crime_simulation',
    'accident': 'accident_zones',
    'flood': 'flood_zones',
    'civic': 'civic_issues'
  };

  try {
    const fileSuffix = typeToFileMap[type.toLowerCase()] || type.toLowerCase();
    const filePath = path.join(process.cwd(), `src/data/${district.toLowerCase()}_${fileSuffix}.json`);
    if (fs.existsSync(filePath)) {
      const data = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
      res.json(data);
    } else {
      res.json([]);
    }
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/india/geojson/districts — Proxy India districts GeoJSON
router.get("/geojson/districts", async (_req: Request, res: Response) => {
  try {
    if (districtGeoJsonCache && Date.now() - districtGeoJsonCache.timestamp < GEOJSON_CACHE_TTL) {
      res.json(districtGeoJsonCache.data);
      return;
    }

    const sources = [
      "https://cdn.jsdelivr.net/gh/geohacker/india@master/district/india_district.geojson",
      "https://raw.githubusercontent.com/geohacker/india/master/district/india_district.geojson"
    ];

    for (const url of sources) {
      try {
        console.log(`[IndiaRoutes] Fetching District GeoJSON from: ${url}`);
        const response = await fetch(url, {
          headers: { "User-Agent": "Drishti/1.0" },
          signal: AbortSignal.timeout(20000),
        });
        if (response.ok) {
          const data = await response.json();
          if (data?.features?.length > 0) {
            districtGeoJsonCache = { data, timestamp: Date.now() };
            res.json(data);
            return;
          }
        }
      } catch (e) {
        console.warn(`[IndiaRoutes] District GeoJSON source failed: ${url}`);
      }
    }
    res.status(502).json({ error: "All District GeoJSON sources failed" });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
