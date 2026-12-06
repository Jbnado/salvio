import { UpstreamError } from './cache';
import type { TokenRiskInput, TokenSnapshot } from './types';

const CG = 'https://pro-api.coingecko.com/api/v3';

export async function cgGet(path: string, apiKey: string): Promise<any> {
  const res = await fetch(`${CG}${path}`, { headers: { 'x-cg-pro-api-key': apiKey, accept: 'application/json' } });
  if (!res.ok) throw new UpstreamError(res.status);
  return res.json();
}

export const num = (v: unknown): number | null => {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

const yesNo = (v: unknown): boolean | null => (v === 'yes' || v === true ? true : v === 'no' || v === false ? false : null);

export async function fetchRisk(address: string, apiKey: string): Promise<TokenRiskInput> {
  return (await fetchRiskDetail(address, apiKey)).risk;
}

/** Risk input plus the token's deepest pool (its 24h numbers) and logo, from the same two calls. */
export async function fetchRiskDetail(
  address: string,
  apiKey: string,
): Promise<{ risk: TokenRiskInput; topPool: any | null; imageUrl: string | null }> {
  const [info, pools] = await Promise.all([
    cgGet(`/onchain/networks/solana/tokens/${address}/info`, apiKey),
    cgGet(`/onchain/networks/solana/tokens/${address}/pools`, apiKey),
  ]);
  const a = info?.data?.attributes ?? {};
  let liquidityUsd: number | null = null;
  let poolAgeDays: number | null = null;
  let topPool: any | null = null;
  for (const p of pools?.data ?? []) {
    const reserve = num(p?.attributes?.reserve_in_usd);
    if (reserve !== null && (liquidityUsd === null || reserve > liquidityUsd)) {
      liquidityUsd = reserve;
      topPool = p.attributes;
      const created = Date.parse(p?.attributes?.pool_created_at ?? '');
      poolAgeDays = Number.isFinite(created) ? Math.floor((Date.now() - created) / 86_400_000) : null;
    }
  }
  const honeypot = a.is_honeypot;
  const imageUrl = a.image_url && a.image_url !== 'missing.png' ? a.image_url : null;
  return { topPool, imageUrl, risk: {
    address,
    symbol: a.symbol ?? '',
    name: a.name ?? '',
    mintAuthority: yesNo(a.mint_authority),
    freezeAuthority: yesNo(a.freeze_authority),
    top10Pct: num(a.holders?.distribution_percentage?.top_10),
    liquidityUsd,
    poolAgeDays,
    gtScore: num(a.gt_score),
    isHoneypot: typeof honeypot === 'boolean' ? honeypot : null,
  } };
}

export async function fetchTokens(addresses: string[], apiKey: string): Promise<TokenSnapshot[]> {
  const json = await cgGet(`/onchain/networks/solana/tokens/multi/${addresses.join(',')}?include=top_pools`, apiKey);
  const pools = new Map<string, any>((json?.included ?? []).map((p: any) => [p.id, p]));
  return (json?.data ?? []).map((t: any): TokenSnapshot => {
    const a = t.attributes ?? {};
    const topPoolId = t.relationships?.top_pools?.data?.[0]?.id;
    const h24 = topPoolId ? pools.get(topPoolId)?.attributes?.price_change_percentage?.h24 : null;
    return {
      address: a.address,
      symbol: a.symbol ?? '',
      name: a.name ?? '',
      imageUrl: a.image_url && a.image_url !== 'missing.png' ? a.image_url : null,
      priceUsd: num(a.price_usd),
      change24hPct: num(h24),
    };
  });
}
