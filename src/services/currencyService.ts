/**
 * CurrencyService: Provides real-time currency conversion rates.
 * Uses the @fawazahmed0/currency-api with automatic failover.
 */
export class CurrencyService {
  private static PRIMARY_URL = 'https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies';
  private static FALLBACK_URL = 'https://latest.currency-api.pages.dev/v1/currencies';

  /**
   * Fetches the exchange rate for a specific currency relative to USD.
   * @param currencyCode - The ISO 4217 currency code (e.g., 'inr', 'eur').
   */
  static async getExchangeRate(currencyCode: string): Promise<number | null> {
    const code = currencyCode.toLowerCase().trim();
    if (code === 'usd') return 1.0;

    try {
      // Try Primary URL first
      return await this.fetchFromSource(this.PRIMARY_URL, code);
    } catch (error) {
      console.warn(`CurrencyService: Primary URL failed for ${code}. Attempting fallback...`);
      try {
        // Try Fallback URL
        return await this.fetchFromSource(this.FALLBACK_URL, code);
      } catch (fallbackError) {
        console.error(`CurrencyService: Both sources failed for ${code}.`, fallbackError);
        return null;
      }
    }
  }

  private static async fetchFromSource(baseUrl: string, code: string): Promise<number | null> {
    const response = await fetch(`${baseUrl}/usd.json`);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    
    const data: any = await response.json();
    // The API returns data as { "date": "...", "usd": { "inr": 83.2, ... } }
    if (data && data.usd && data.usd[code]) {
      return data.usd[code];
    }
    return null;
  }

  /**
   * Helper to get a human-readable string for the prompt.
   */
  static async getCurrencyContext(currencyCode: string): Promise<string> {
    const rate = await this.getExchangeRate(currencyCode);
    if (!rate) return '';
    return `REAL-TIME CURRENCY DATA: 1 USD = ${rate} ${currencyCode.toUpperCase()} (Source: Currency-API 2025-2026 Baseline).`;
  }
}
