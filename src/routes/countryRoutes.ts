/**
 * Country Intelligence Routes
 * Provides AI-generated country intel and live news
 */

import { Router, Request, Response } from "express";
import { getCountrySummary, getCountryNews } from "../services/countryIntelService";

const router = Router();

// Country code → name mapping for common countries
const COUNTRY_NAMES: Record<string, string> = {
  AF: "Afghanistan", AL: "Albania", DZ: "Algeria", AO: "Angola", AR: "Argentina",
  AM: "Armenia", AU: "Australia", AT: "Austria", AZ: "Azerbaijan", BD: "Bangladesh",
  BY: "Belarus", BE: "Belgium", BR: "Brazil", BG: "Bulgaria", CA: "Canada",
  CL: "Chile", CN: "China", CO: "Colombia", CD: "DR Congo", CG: "Congo",
  HR: "Croatia", CU: "Cuba", CY: "Cyprus", CZ: "Czech Republic", DK: "Denmark",
  EG: "Egypt", ET: "Ethiopia", FI: "Finland", FR: "France", GE: "Georgia",
  DE: "Germany", GH: "Ghana", GR: "Greece", HU: "Hungary", IN: "India",
  ID: "Indonesia", IR: "Iran", IQ: "Iraq", IE: "Ireland", IL: "Israel",
  IT: "Italy", JP: "Japan", JO: "Jordan", KZ: "Kazakhstan", KE: "Kenya",
  KP: "North Korea", KR: "South Korea", KW: "Kuwait", LB: "Lebanon",
  LY: "Libya", MY: "Malaysia", MX: "Mexico", MA: "Morocco", MM: "Myanmar",
  NP: "Nepal", NL: "Netherlands", NZ: "New Zealand", NG: "Nigeria",
  NO: "Norway", OM: "Oman", PK: "Pakistan", PS: "Palestine", PA: "Panama",
  PE: "Peru", PH: "Philippines", PL: "Poland", PT: "Portugal", QA: "Qatar",
  RO: "Romania", RU: "Russia", SA: "Saudi Arabia", RS: "Serbia",
  SG: "Singapore", SK: "Slovakia", ZA: "South Africa", ES: "Spain",
  LK: "Sri Lanka", SD: "Sudan", SE: "Sweden", CH: "Switzerland",
  SY: "Syria", TW: "Taiwan", TH: "Thailand", TR: "Turkey", UA: "Ukraine",
  AE: "UAE", GB: "United Kingdom", US: "United States", UZ: "Uzbekistan",
  VE: "Venezuela", VN: "Vietnam", YE: "Yemen", ZW: "Zimbabwe",
  SS: "South Sudan", TN: "Tunisia", UG: "Uganda", TZ: "Tanzania",
  MZ: "Mozambique", MG: "Madagascar", ML: "Mali", NE: "Niger",
  TD: "Chad", CF: "Central African Republic", CM: "Cameroon",
  SN: "Senegal", SO: "Somalia", ER: "Eritrea", DJ: "Djibouti",
  BH: "Bahrain",
};

// ─── GET /api/country/:code/summary ──────────────────────────────────────────
router.get("/:code/summary", async (req: Request, res: Response) => {
  const code = (req.params.code as string || "").toUpperCase();
  const name = COUNTRY_NAMES[code] || String(req.query.name || code);

  try {
    const { summary, imageUrl } = await getCountrySummary(name);
    res.json({
      code,
      name,
      summary,
      imageUrl,
      updatedAt: new Date().toISOString(),
    });
  } catch (err: any) {
    console.error("[CountryIntel] Summary Error:", err.message);
    res.json({
      code,
      name,
      summary: "Data temporarily unavailable.",
      imageUrl: "https://images.unsplash.com/photo-1526772662000-3f88f10405ff?w=800&q=80"
    });
  }
});

// ─── GET /api/country/:code/news ─────────────────────────────────────────────
router.get("/:code/news", async (req: Request, res: Response) => {
  const code = (req.params.code as string || "").toUpperCase();
  const name = COUNTRY_NAMES[code] || String(req.query.name || code);

  try {
    const articles = await getCountryNews(name);
    res.json({ articles, country: name, code });
  } catch (err: any) {
    console.error("[CountryNews] Error:", err.message);
    res.json({ articles: [], country: name, code });
  }
});

export default router;
