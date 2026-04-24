/**
 * Data Context Layer
 *
 * Fetches real-time context from GDELT news API first.
 * Falls back to AI-generated context if GDELT fails or returns no results.
 */

import OpenAI from "openai";
import {
  fetchGdeltArticles,
  buildContextFromArticles,
} from "./gdeltService.js";
import { SearchService } from "./searchService.js";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
  baseURL: "https://api.groq.com/openai/v1",
});

// ─── AI Fallback Prompt ──────────────────────────────────────────────────────

const FALLBACK_SYSTEM_PROMPT = `You are a world-class intelligence analyst and geopolitical researcher.
Given a user query, produce a DETAILED, multi-domain contextual briefing (600–1000 words) that covers:

1. **Geopolitical context** — relevant countries, alliances, conflicts, sanctions, treaties
2. **Economic impact** — GDP effects, market disruptions, inflation, currency impacts
3. **Trade relationships** — imports/exports, supply chains, trade routes, tariffs
4. **Organizations involved** — international bodies (UN, OPEC, NATO), companies, NGOs
5. **Key infrastructure** — pipelines, ports, shipping lanes, military bases
6. **Key persons** — political leaders, CEOs, diplomats involved
7. **Historical precedents** — past events that are analogous

Use REAL names of countries, companies, people, places, and organizations.
Be factual and specific. Include numbers and data where appropriate.
Write as a single cohesive briefing, not bullet points.`;

// ─── Main Context Function ──────────────────────────────────────────────────

export async function fetchContextData(query: string): Promise<{
  context: string;
  source: "web_search" | "ai_fallback";
  articleCount: number;
}> {
  // ── PHASE 1: Real-time Web Search (High-Authority Sources) ───────────
  try {
    console.log("[Context] Attempting Real-time Web Intelligence fetch...");
    const webContext = await SearchService.getLatestIntelligence(query);

    if (webContext && webContext.length > 500) {
      console.log(`[Context] Web Intelligence success — ${webContext.length} chars`);
      return { context: webContext, source: "web_search", articleCount: 5 };
    }
    console.warn("[Context] Web Search returned insufficient data, falling back to AI");
  } catch (err) {
    console.error("[Context] Web Search failed:", err);
  }

  // ── Fallback: AI-generated context ────────────────────────────────────
  console.log("[Context] Using AI fallback...");
  const response = await openai.chat.completions.create({
    model: "llama-3.3-70b-versatile",
    temperature: 0.4,
    max_tokens: 1500,
    messages: [
      { role: "system", content: FALLBACK_SYSTEM_PROMPT },
      { role: "user", content: query },
    ],
  });

  const content = response.choices[0]?.message?.content;
  if (!content) {
    throw new Error("Both GDELT and AI fallback returned empty responses.");
  }

  console.log(`[Context] AI fallback success — ${content.length} chars`);
  return { context: content, source: "ai_fallback", articleCount: 0 };
}
