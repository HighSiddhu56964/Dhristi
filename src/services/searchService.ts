/**
 * SearchService: Provides real-time web intelligence to the LLM pipeline.
 * Uses native fetch to avoid external dependencies.
 */
export class SearchService {
  private static TAVILY_API_KEY = process.env.TAVILY_API_KEY;

  /**
   * Performs a web search using Tavily (optimized for AI/LLM retrieval).
   */
  static async search(query: string, limit: number = 5): Promise<string> {
    if (!this.TAVILY_API_KEY || this.TAVILY_API_KEY.trim() === '' || this.TAVILY_API_KEY.includes('your_key')) {
      console.warn('SearchService: TAVILY_API_KEY is missing or invalid. Skipping real-time search.');
      return '';
    }

    try {
      const response = await fetch('https://api.tavily.com/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          api_key: this.TAVILY_API_KEY.trim(),
          query: query,
          search_depth: "advanced",
          include_answer: true,
          max_results: limit
        })
      });

      if (!response.ok) {
        const errText = await response.text();
        console.error(`SearchService API Error (${response.status}):`, errText);
        return '';
      }

      const data: any = await response.json();
      const results = data.results || [];
      const context = results.map((r: any) => `Source: ${r.url}\nContent: ${r.content}`).join('\n\n---\n\n');
      
      return `REAL-TIME WEB INTELLIGENCE FOR: "${query}"\n\n${context}`;
    } catch (error) {
      console.error('SearchService Error:', error);
      return '';
    }
  }

  /**
   * Fetches latest news specifically for a node label from HIGH-AUTHORITY sources.
   * Prioritizes official reports and verified journalism for "genuine" intelligence.
   */
  static async getLatestIntelligence(entityName: string): Promise<string> {
    const query = `latest official data budget expenditure beneficiaries currency exchange rate vs USD and confirmed reports for ${entityName} 2025 2026 site:reuters.com OR site:bloomberg.com OR site:imf.org OR site:worldbank.org OR site:un.org OR site:india.gov.in OR site:pib.gov.in`;
    return await this.search(query, 5);
  }
}
