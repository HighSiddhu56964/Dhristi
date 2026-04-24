import { Router, type Request, type Response } from "express";
import OpenAI from "openai";
import { SearchService } from "../services/searchService.js";
import { CurrencyService } from "../services/currencyService.js";

const router = Router();

// Cache: Map<nodeId, { data: any, timestamp: number }>
const predictionCache = new Map<string, { data: any; timestamp: number }>();
const CACHE_TTL = 15 * 60 * 1000; // 15 minutes

const GROQ_API_KEY = process.env.GROQ_API_KEY || process.env.OPENAI_API_KEY; // Reusing API key structure

const openai = new OpenAI({
  apiKey: GROQ_API_KEY,
  baseURL: "https://api.groq.com/openai/v1",
});

const SYSTEM_PROMPT = `You are a quantitative geopolitical forecasting model. You produce structured probabilistic forecasts calibrated against OFFICIAL DATA (IMF, World Bank, UN, Government reports, and verified OSINT). Every prediction is expressed as a specific number or percentage.
Given an entity from a geopolitical knowledge graph, return a complete predictive intelligence briefing as a single JSON object. 

SOURCE FIDELITY: You must prioritize official figures for all 2025/2026 values. If exact data is classified or unavailable, use the highest-confidence estimates from credible international organizations. 

IMPORTANT: For the "metricComparison" section, you MUST use these exact metrics based on the entity type. NEVER use percentage growth rates; ALWAYS use absolute values:
- RESOURCE: "Market Price (per Unit)", "Global Daily Production"
- COUNTRY: "Annual Nominal GDP", "Annual Inflation Rate (%)", "Currency Exchange Rate (vs USD)"
- SCHEME: "Total Budget Allocation", "Total Active Beneficiaries"
- COMPANY: "Total Market Capitalization", "Annual Net Revenue"
- ORGANIZATION: "Total Annual Budget", "Current Member Count"
- INFRASTRUCTURE: "Daily Operating Capacity", "Current Utilization (%)"
- PERSON: "Estimated Net Worth ($)", "Global Influence Reach"
- EVENT: "Total Financial Cost", "Total People Affected"
- OTHER TYPES: Select the 2 most critical ABSOLUTE metrics for that entity.

TEMPORAL ALIGNMENT: Strictly use 2025 for "pastYear", 2026 for the current data, and 2027 for "projectedYear".

UNITS: Every numerical value in "pastValue", "presentValue", and "projectedValue" MUST include its unit/legend (e.g., "$1.2T", "5.4% GDP", "85/100 Index", "1.2M Barrels", "High Severity").

Return ONLY this JSON structure with no markdown, no explanation, no preamble:
{
  "entity": { "label": "string", "type": "string", "modelConfidence": 0 },
  "trajectory": {
    "metricComparison": [
      { "metric": "string", "unit": "string", "pastValue": "string", "pastYear": 0, "presentValue": "string", "projectedValue": "string", "projectedYear": 0, "pastTrend": "positive"|"negative"|"neutral", "futureTrend": "positive"|"negative"|"uncertain" }
    ]
  },
  "scenarios": [
    {
      "name": "string",
      "probability": 0,
      "type": "best"|"base"|"worst",
      "description": "string",
      "economicImpactGDPPercent": 0,
      "oilPriceImpact": "string",
      "timeHorizonMonths": 0,
      "keyConditions": ["string"]
    }
  ],
  "indicators": [
    {
      "name": "string",
      "currentValue": 0,
      "currentUnit": "string",
      "escalationThreshold": 0,
      "historicalBaseline": 0,
      "trend": "rising"|"falling"|"stable",
      "daysToThreshold": 0,
      "significance": "string"
    }
  ],
  "escalationTriggers": [
    { "event": "string", "probability90Days": 0, "severity": "critical"|"high"|"medium", "financialImpact": "string", "leadTime": "string" }
  ],
  "deescalationTriggers": [
    { "event": "string", "probability90Days": 0, "financialImpact": "string", "keyActors": ["string"] }
  ]
}
Calibration rules: scenario probabilities must sum to exactly 100. Indicator values must be real numbers on a 0–100 index scale. Every financial impact must include a specific dollar amount or percentage range.`;

router.get("/:nodeId", async (req: Request, res: Response): Promise<void> => {
  const nodeId = req.params.nodeId as string;
  const nodeLabel = req.query.nodeLabel as string;
  const nodeType = req.query.nodeType as string;

  if (!nodeId || !nodeLabel || !nodeType) {
    res.status(400).json({ error: "Missing required query parameters: nodeLabel, nodeType" });
    return;
  }

  // Helper Mapping for Real-time Currency
  const countryToCurrency: Record<string, string> = {
    'india': 'inr', 'russia': 'rub', 'china': 'cny', 'iran': 'irr', 'turkey': 'try',
    'brazil': 'brl', 'japan': 'jpy', 'uk': 'gbp', 'united kingdom': 'gbp', 'eu': 'eur',
    'european union': 'eur', 'canada': 'cad', 'australia': 'aud', 'south africa': 'zar',
    'israel': 'ils', 'saudi arabia': 'sar', 'uae': 'aed', 'pakistan': 'pkr', 'nigeria': 'ngn'
  };

  // Check cache
  const cached = predictionCache.get(nodeId);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    console.log(`[Predict] Returning cached briefing for ${nodeId}`);
    res.json(cached.data);
    return;
  }

  console.log(`[Predict] Generating briefing with Real-time Web Intelligence for ${nodeId} (${nodeLabel})`);

  try {
    // PHASE 1: Fetch Real-time Web Intelligence
    const realTimeIntel = await SearchService.getLatestIntelligence(nodeLabel);

    // PHASE 2: Fetch Real-time Currency if applicable
    let currencyIntel = '';
    const lowerLabel = nodeLabel.toLowerCase();
    const curCode = countryToCurrency[lowerLabel];
    if (curCode || nodeType.toUpperCase() === 'COUNTRY') {
      // Try to find code if not in map (very basic check)
      const targetCode = curCode || 'usd'; 
      currencyIntel = await CurrencyService.getCurrencyContext(targetCode);
    }

    const userPrompt = `Generate a complete predictive intelligence briefing for: ${nodeLabel} (type: ${nodeType}). 
    
    ${realTimeIntel ? `REAL-TIME WEB INTELLIGENCE FOR ${nodeLabel}:
    ${realTimeIntel}` : ''}

    ${currencyIntel ? `REAL-TIME CURRENCY DATA:
    ${currencyIntel}` : ''}
    
    INSTRUCTION: Use the above real-time data as your primary GROUND TRUTH for current 2025/2026 figures. Override any conflicting training data.`;

    const response = await openai.chat.completions.create({
      model: "llama-3.3-70b-versatile", 
      temperature: 0.1,
      max_tokens: 4096,
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: userPrompt }
      ]
    });

    const rawText = response.choices[0]?.message?.content || "";
    // Clean potential markdown code blocks
    const jsonStr = rawText.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
    
    let parsedData;
    try {
      parsedData = JSON.parse(jsonStr);
    } catch (e) {
      console.error("[Predict] Parsing error. Groq output:", rawText);
      throw new Error("Failed to parse agentic JSON output");
    }

    // Set cache
    predictionCache.set(nodeId, { data: parsedData, timestamp: Date.now() });

    res.json(parsedData);
  } catch (err: any) {
    console.error("[Predict] Agentic error:", err);
    res.status(500).json({ error: "Failed to generate predictive briefing", message: err.message });
  }
});

export default router;
