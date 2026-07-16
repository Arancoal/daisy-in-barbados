import type { Comp, Listing } from "@/lib/data";

export type RateSuggestion = {
  source: "manual_comps" | "api";
  suggestedPrice: number;
  low: number;
  high: number;
  explanation: string[];
  compsUsed?: Comp[];
  providerError?: string;
};

/**
 * Manual-comps calculator.
 *
 * NOTE ON SCOPE: we deliberately do NOT scrape Airbnb (or any OTA) for
 * competitor prices. Airbnb's Terms of Service prohibit automated
 * scraping and their anti-bot systems block it in practice, so a scraper
 * would be both against ToS and unreliable. Instead this uses comps the
 * admin enters by hand (see the "Rate Suggestions" tab), or a licensed
 * rate-intelligence API (see callProviderApi below) if one is configured.
 */
export function computeManualSuggestion(listing: Listing): RateSuggestion {
  const { comps, bedrooms, hasPool, poolPremiumPct } = listing;

  const relevant = comps.filter((c) => Math.abs(c.bedrooms - bedrooms) <= 1);
  const pool = poolPremiumPct / 100;

  const adjusted = relevant.map((c) => {
    // If a comp has a pool and our listing doesn't, discount that comp's
    // price down to what it would likely be without a pool, so we're
    // comparing like-for-like.
    const adjPrice = c.hasPool && !hasPool ? c.price * (1 - pool) : c.price;
    return { ...c, adjPrice };
  });

  if (adjusted.length === 0) {
    return {
      source: "manual_comps",
      suggestedPrice: listing.pricing.basePrice,
      low: listing.pricing.basePrice,
      high: listing.pricing.basePrice,
      explanation: [
        "No comparable listings entered yet — add a few nearby competitors in the Rate Suggestions tab to get a suggested price."
      ]
    };
  }

  const avg =
    adjusted.reduce((sum, c) => sum + c.adjPrice, 0) / adjusted.length;
  const prices = adjusted.map((c) => c.adjPrice).sort((a, b) => a - b);
  const low = prices[0];
  const high = prices[prices.length - 1];

  const explanation = [
    `Averaged ${adjusted.length} nearby ${bedrooms}-bedroom (±1) comp${adjusted.length > 1 ? "s" : ""}.`,
    hasPool
      ? "Your listing has a pool, so no adjustment was needed for that feature."
      : `Your listing has no pool, so comps with a pool were discounted ${listing.poolPremiumPct}% before averaging, to keep the comparison fair.`,
    `Suggested nightly rate: $${avg.toFixed(0)} (range seen in comps after adjustment: $${low.toFixed(0)}–$${high.toFixed(0)}).`
  ];

  return {
    source: "manual_comps",
    suggestedPrice: Math.round(avg),
    low: Math.round(low),
    high: Math.round(high),
    explanation,
    compsUsed: adjusted
  };
}

/**
 * Adapter for a licensed rate-intelligence provider (PriceLabs, Beyond
 * Pricing, AirDNA, etc). These services legally aggregate market/comp
 * data (rather than scraping Airbnb directly) and expose it via API.
 *
 * This function is intentionally generic: plug in RATE_API_PROVIDER,
 * RATE_API_KEY and RATE_API_LISTING_ID in .env.local once the client has
 * an account, and fill in the fetch call for that provider's documented
 * endpoint. Until then it returns null so the UI falls back to the
 * manual comps calculator above.
 */
export async function callProviderApi(listing: Listing): Promise<RateSuggestion | null> {
  const provider = process.env.RATE_API_PROVIDER;
  const apiKey = process.env.RATE_API_KEY;
  const listingId = process.env.RATE_API_LISTING_ID;

  if (!provider || !apiKey || !listingId) {
    return null;
  }

  try {
    if (provider === "pricelabs") {
      // Example shape only — replace with PriceLabs' documented Customer
      // API / Dynamic Pricing API endpoint and response fields once the
      // client has an account and API key (see help.pricelabs.co).
      // const res = await fetch(`https://api.pricelabs.co/v1/listings/${listingId}/prices`, {
      //   headers: { Authorization: `Bearer ${apiKey}` }
      // });
      // const json = await res.json();
      // return { source: "api", suggestedPrice: json.price, ... };
      return {
        source: "api",
        suggestedPrice: listing.pricing.basePrice,
        low: listing.pricing.basePrice,
        high: listing.pricing.basePrice,
        explanation: [
          "RATE_API_PROVIDER is set to 'pricelabs' but the API call is a placeholder — wire up the real endpoint in lib/pricing.ts once you have PriceLabs API credentials."
        ],
        providerError: "Not yet implemented — see comment in lib/pricing.ts"
      };
    }

    return {
      source: "api",
      suggestedPrice: listing.pricing.basePrice,
      low: listing.pricing.basePrice,
      high: listing.pricing.basePrice,
      explanation: [`Unknown provider "${provider}" — falling back to manual comps.`],
      providerError: `Unknown provider: ${provider}`
    };
  } catch (err) {
    return null;
  }
}

export async function getRateSuggestion(listing: Listing): Promise<RateSuggestion> {
  if (listing.pricingMode === "api") {
    const apiResult = await callProviderApi(listing);
    if (apiResult) return apiResult;
  }
  return computeManualSuggestion(listing);
}
