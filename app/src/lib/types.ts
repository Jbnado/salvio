export type TokenSnapshot = {
  address: string;
  symbol: string;
  name: string;
  imageUrl: string | null;
  priceUsd: number | null;
  change24hPct: number | null;
};

export type TokenRiskInput = {
  address: string;
  symbol: string;
  name: string;
  mintAuthority: boolean | null;
  freezeAuthority: boolean | null;
  top10Pct: number | null;
  liquidityUsd: number | null;
  poolAgeDays: number | null;
  gtScore: number | null;
  isHoneypot: boolean | null;
};

export type SwapQuote = {
  inAmount: string;
  outAmount: string;
  priceImpactPct: number;
  slippageBps: number;
  routeLabel: string;
  raw: unknown;
};

