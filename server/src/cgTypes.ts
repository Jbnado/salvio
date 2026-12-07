/**
 * Shapes of the CoinGecko / GeckoTerminal responses we read. Every field is optional: this is someone else's
 * data, so code reads it defensively (num(), ?? fallbacks) instead of trusting it.
 */

/** CoinGecko sends most decimals as strings. */
type Num = string | number | null;
type Windows<T> = Partial<Record<'m5' | 'm15' | 'm30' | 'h1' | 'h6' | 'h24', T>>;

export type GtRef = { data?: { id?: string } | null };
export type GtResource<A, R = Record<string, GtRef>> = { id?: string; type?: string; attributes?: A; relationships?: R };

export type GtTokenAttrs = { address?: string; name?: string; symbol?: string; image_url?: string | null; price_usd?: Num };

export type GtTokenInfoAttrs = GtTokenAttrs & {
  mint_authority?: unknown;
  freeze_authority?: unknown;
  holders?: { distribution_percentage?: { top_10?: Num } };
  gt_score?: Num;
  is_honeypot?: unknown;
};

export type GtPoolAttrs = {
  address?: string;
  name?: string;
  pool_created_at?: string | null;
  base_token_price_usd?: Num;
  fdv_usd?: Num;
  reserve_in_usd?: Num;
  price_change_percentage?: Windows<Num>;
  transactions?: Windows<{ buys?: Num; sells?: Num }>;
  volume_usd?: Windows<Num>;
  community_sus_report?: Num;
};

export type GtPoolRels = { base_token?: GtRef; quote_token?: GtRef };
export type GtPool = GtResource<GtPoolAttrs, GtPoolRels>;

/** A list of pools with their base tokens in `included` (search, trending, new pools). */
export type GtPoolList = { data?: GtPool[]; included?: GtResource<GtTokenAttrs>[] };

export type GtTokenInfo = { data?: GtResource<GtTokenInfoAttrs> };
export type GtTokenPools = { data?: GtPool[] };
export type GtTokensMulti = {
  data?: GtResource<GtTokenAttrs, { top_pools?: { data?: { id?: string }[] } }>[];
  included?: GtPool[];
};

export type GtHoldersChart = { data?: { attributes?: { token_holders_list?: [string, Num][] } } };
export type GtTopHolders = { data?: { attributes?: { holders?: { percentage?: Num }[] } } };
export type GtTrades = { data?: GtResource<{ volume_in_usd?: Num; kind?: string }>[] };
export type GtOhlcv = { data?: { attributes?: { ohlcv_list?: unknown[][] } } };

export type CgMarketChart = { prices?: unknown[] };
export type CgExchangeRates = { rates?: Record<string, { name?: string; unit?: string; value?: Num; type?: string }> };
