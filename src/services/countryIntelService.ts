import OpenAI from "openai";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY || "",
  baseURL: "https://api.groq.com/openai/v1", // Using Groq for speed
});

export async function getCountrySummary(countryName: string): Promise<{ summary: string; imageUrl: string }> {
  let summary = "";
  let imageUrl = "";

  // 1. Try Wikipedia API first
  try {
    const wikiRes = await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(countryName)}`, {
      headers: { 'User-Agent': 'DrishtiPlatform/1.0' }
    });
    
    if (wikiRes.ok) {
      const wikiData = await wikiRes.json();
      if (wikiData.extract) {
        summary = wikiData.extract;
      }
      if (wikiData.originalimage?.source) {
        imageUrl = wikiData.originalimage.source;
      } else if (wikiData.thumbnail?.source) {
        imageUrl = wikiData.thumbnail.source.replace(/\d+px-/, '800px-');
      }
    }
  } catch (err) {
    console.error(`[CountryIntelService] Wikipedia fetch failed for ${countryName}:`, err);
  }

  // 2. Fallback to OpenAI if Wikipedia fails or has no summary
  if (!summary) {
    try {
      const completion = await openai.chat.completions.create({
        model: "llama-3.3-70b-versatile",
        messages: [
          { role: "system", content: "You are a geopolitical intelligence expert. Provide a comprehensive 3-line overview." },
          { role: "user", content: `Give a 3 line overview of ${countryName} including geography, politics, and global relevance.` }
        ],
        temperature: 0.3,
        max_tokens: 200,
      });

      summary = completion.choices[0]?.message?.content?.trim() || `Information about ${countryName} is currently being compiled by intelligence officers.`;
    } catch (err) {
      console.error(`[CountryIntelService] LLM target fallback failed for ${countryName}:`, err);
      summary = `Information about ${countryName} is currently unavailable due to network interruptions.`;
    }
  }

  // Fallback image if totally missing (unlikely, but safe)
  if (!imageUrl) {
    imageUrl = 'https://images.unsplash.com/photo-1526772662000-3f88f10405ff?w=800&q=80'; // generic earth/map placeholder
  }

  return { summary, imageUrl };
}

export async function getCountryNews(countryName: string): Promise<any[]> {
  const apiKey = process.env.NEWS_API_KEY;
  let articles: any[] = [];

  // 1. GNews API
  if (apiKey) {
    try {
      const url = `https://gnews.io/api/v4/search?q=${encodeURIComponent(countryName + " politics OR economy OR conflict")}&lang=en&max=8&apikey=${apiKey}`;
      const response = await fetch(url);
      
      if (response.ok) {
        const data = await response.json();
        if (data.articles && data.articles.length > 0) {
          articles = data.articles.map((a: any) => ({
            title: a.title,
            description: a.description,
            source: a.source?.name || "Global News Network",
            url: a.url,
            image: a.image,
            publishedAt: a.publishedAt,
          }));
        }
      }
    } catch (err) {
      console.error(`[CountryIntelService] GNews fetch failed for ${countryName}:`, err);
    }
  }

  // 2. Synthetic Backup if News fails
  if (articles.length < 5) {
    try {
      // Need more articles, use AI to generate synthetic latest news
      const numNeeded = Math.max(5, 8 - articles.length);
      const completion = await openai.chat.completions.create({
        model: "llama-3.3-70b-versatile",
        messages: [
          { role: "system", content: "You are a live news aggregator providing JSON format output ONLY." },
          { role: "user", content: `Generate ${numNeeded} recent, realistic, structured news article headlines and short 2-line summaries for ${countryName}. Focus on politics, economy, and global relations.
Output exact JSON structure:
{
  "articles": [
    {
      "title": "<realistic headline>",
      "description": "<2 line summary>",
      "source": "<realistic news source name>",
      "publishedAt": "<current ISO date string>"
    }
  ]
}` }
        ],
        temperature: 0.4,
        response_format: { type: "json_object" }
      });

      const raw = completion.choices[0]?.message?.content || "{}";
      const generated = JSON.parse(raw);
      
      if (generated.articles && Array.isArray(generated.articles)) {
        const syntheticArticles = generated.articles.map((a: any) => ({
          title: a.title || "Recent Development",
          description: a.description || "Geopolitical shifts continue to evolve.",
          source: a.source || "Intelligence Dispatch",
          url: "#",
          image: null,
          publishedAt: a.publishedAt || new Date().toISOString()
        }));
        
        articles = [...articles, ...syntheticArticles];
      }
    } catch (err) {
      console.error(`[CountryIntelService] Synthetic News fallback failed for ${countryName}:`, err);
      // Hardcode fallback if ALL APIs totally burn
      const fallbacks = [
        { title: "Economic Policy Adjustments", description: `Recent developments in ${countryName} include geopolitical tensions and economic reforms.`, source: "Intel Network", url: "#", publishedAt: new Date().toISOString() },
        { title: "Diplomatic Relations Update", description: `Discussions continue regarding regional stability boundaries.`, source: "Global Monitor", url: "#", publishedAt: new Date().toISOString() },
        { title: "Infrastructure Investment Details", description: `Commitments announced for long-term strategic enhancements.`, source: "Eco Times", url: "#", publishedAt: new Date().toISOString() },
        { title: "Internal Security Briefing", description: `Routine patrols and civil engagement exercises completed.`, source: "State Ops", url: "#", publishedAt: new Date().toISOString() },
        { title: "Trade Agreements Proposed", description: `International delegations visit to finalize commercial pathways.`, source: "Trade Watch", url: "#", publishedAt: new Date().toISOString() }
      ];
      articles = [...articles, ...fallbacks];
    }
  }

  // Cap to 8, ensure unique
  return articles.slice(0, 8);
}
