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

export interface KVLike {
  get(key: string): Promise<string | null>;
  put(key: string, value: string, opts?: { expirationTtl?: number }): Promise<void>;
}

export type Env = {
  CACHE: KVLike;
  FAUCET: KVLike;
  COINGECKO_API_KEY: string;
  JUPITER_API_KEY: string;
  FAUCET_SECRET_KEY: string;
  DEVNET_RPC_URL: string;
  MAINNET_RPC_URL: string;
};
