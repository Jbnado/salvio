import { UpstreamError } from './cache';
import type { CgMarketChart, GtHoldersChart, GtPoolList, GtTopHolders, GtTrades } from './cgTypes';
import { cgGet, fetchRiskDetail, num } from './coingecko';
import type { TokenRiskInput } from './types';

const TOK = '/onchain/networks/solana/tokens';

// ---------- Live signals for the token scanner ----------

export type TokenSignals = {
  holdersNow: number | null;
  holdersChange7dPct: number | null;
  topHolderPct: number | null;
  bigBuys: number | null;
  bigSells: number | null;
  bigBuyUsd: number | null;
  bigSellUsd: number | null;
};

const round2 = (n: number) => Math.round(n * 100) / 100;

/** Holder trend (7 days), the largest single holder, and trades over $1,000 in the last 24 hours. */
export async function fetchSignals(address: string, apiKey: string): Promise<TokenSignals> {
  const [holders, top, trades] = await Promise.allSettled([
    cgGet<GtHoldersChart>(`${TOK}/${address}/holders_chart?days=7`, apiKey),
    cgGet<GtTopHolders>(`${TOK}/${address}/top_holders`, apiKey),
    cgGet<GtTrades>(`${TOK}/${address}/trades?trade_volume_in_usd_greater_than=1000`, apiKey),
  ]);
  if ([holders, top, trades].every((r) => r.status === 'rejected')) {
    throw holders.status === 'rejected' ? holders.reason : new UpstreamError(502);
  }

  const out: TokenSignals = {
    holdersNow: null,
    holdersChange7dPct: null,
    topHolderPct: null,
    bigBuys: null,
    bigSells: null,
    bigBuyUsd: null,
    bigSellUsd: null,
  };

  if (holders.status === 'fulfilled') {
    const list = holders.value?.data?.attributes?.token_holders_list ?? [];
    const counts = list.map(([, n]) => num(n)).filter((n): n is number => n !== null);
    if (counts.length) out.holdersNow = counts[counts.length - 1];
    if (counts.length >= 2 && counts[0] > 0) out.holdersChange7dPct = round2(((counts[counts.length - 1] - counts[0]) / counts[0]) * 100);
  }
  if (top.status === 'fulfilled') {
    out.topHolderPct = num(top.value?.data?.attributes?.holders?.[0]?.percentage);
  }
  if (trades.status === 'fulfilled') {
    let buys = 0, sells = 0, buyUsd = 0, sellUsd = 0;
    for (const t of trades.value?.data ?? []) {
      const usd = num(t?.attributes?.volume_in_usd) ?? 0;
      if (t?.attributes?.kind === 'buy') (buys++, (buyUsd += usd));
      else if (t?.attributes?.kind === 'sell') (sells++, (sellUsd += usd));
    }
    Object.assign(out, { bigBuys: buys, bigSells: sells, bigBuyUsd: round2(buyUsd), bigSellUsd: round2(sellUsd) });
  }
  return out;
}

// ---------- Price history for the "time machine" lesson ----------

export const HISTORY_COINS = ['solana', 'bonk', 'jupiter-exchange-solana', 'dogwifcoin', 'usd-coin'];

export async function fetchHistory(coin: string, apiKey: string): Promise<{ coin: string; prices: [number, number][] }> {
  const json = await cgGet<CgMarketChart>(`/coins/${coin}/market_chart?vs_currency=usd&days=365&interval=daily`, apiKey);
  const prices = (json?.prices ?? []).filter((p: unknown) => Array.isArray(p) && p.length === 2) as [number, number][];
  return { coin, prices };
}

// ---------- "Trap or not?" live quiz ----------

/** Established Solana tokens mixed into every round, so not every answer is "trap". */
export const BLUE_CHIPS = [
  'JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN', // JUP
  'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263', // BONK
  'EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm', // WIF
  'jtojtomepa8beP8AuQc6eXt5FriJwfFMwQx2v2f9mCL', // JTO
  'HZ1JovNiVvGrGNiiYvEozEVgZ58xaU3RKwX8eACQBCt3', // PYTH
  '4k3Dyjzvzp8eMZWUXbBCjEvwSkkk59S5iCNLY3QrkX6R', // RAY
  'orcaEKTdK7LKz57vaAYr9QeNsVEPfiu6QeMU1kektZE', // ORCA
];

const QUOTE_MINTS = new Set([
  'So11111111111111111111111111111111111111112',
  'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
  'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB',
]);

export const QUIZ_TRENDING = 4;
export const QUIZ_BLUE_CHIPS = 2;

export type QuizToken = {
  address: string;
  symbol: string;
  name: string;
  imageUrl: string | null;
  change24hPct: number | null;
  volume24hUsd: number | null;
  buys24h: number | null;
  sells24h: number | null;
  risk: TokenRiskInput;
};

function shuffle<T>(items: T[], random: () => number): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

async function quizToken(address: string, apiKey: string): Promise<QuizToken> {
  const { risk, topPool, imageUrl } = await fetchRiskDetail(address, apiKey);
  return {
    address,
    symbol: risk.symbol,
    name: risk.name,
    imageUrl,
    change24hPct: num(topPool?.price_change_percentage?.h24),
    volume24hUsd: num(topPool?.volume_usd?.h24),
    buys24h: num(topPool?.transactions?.h24?.buys),
    sells24h: num(topPool?.transactions?.h24?.sells),
    risk,
  };
}

/** Loads candidates in order and keeps the first `want` that resolve. */
async function firstOk(addresses: string[], want: number, apiKey: string): Promise<QuizToken[]> {
  const settled = await Promise.allSettled(addresses.map((a) => quizToken(a, apiKey)));
  return settled.flatMap((s) => (s.status === 'fulfilled' ? [s.value] : [])).slice(0, want);
}

export async function buildQuiz(apiKey: string, random: () => number = Math.random): Promise<{ tokens: QuizToken[] }> {
  const trending = await cgGet<GtPoolList>('/onchain/networks/solana/trending_pools?page=1&include=base_token', apiKey);
  const seen = new Set<string>();
  const hot: string[] = [];
  for (const p of trending?.data ?? []) {
    const id: string = p?.relationships?.base_token?.data?.id ?? '';
    const address = id.replace(/^solana_/, '');
    if (!address || QUOTE_MINTS.has(address) || BLUE_CHIPS.includes(address) || seen.has(address)) continue;
    seen.add(address);
    hot.push(address);
  }
  // Fetch a couple of spares so one failing token does not shrink the round.
  const [hotTokens, chipTokens] = await Promise.all([
    firstOk(shuffle(hot, random).slice(0, QUIZ_TRENDING + 2), QUIZ_TRENDING, apiKey),
    firstOk(shuffle(BLUE_CHIPS, random).slice(0, QUIZ_BLUE_CHIPS + 1), QUIZ_BLUE_CHIPS, apiKey),
  ]);
  if (hotTokens.length + chipTokens.length === 0) throw new UpstreamError(502);
  return { tokens: shuffle([...hotTokens, ...chipTokens], random) };
}
