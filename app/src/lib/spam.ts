import { isLookalike } from './coach';
import type { RiskLevel } from './risk';

export type SpamReason = 'no_market_price' | 'red_risk' | 'url_in_name' | 'dust_from_lookalike';

export const DUST_LAMPORTS = 1_000_000; // 0.001 SOL
const URL_LIKE = /(https?:\/\/|www\.|\b[a-z0-9-]+\.(com|io|xyz|net|org|app|fun|gg|me|site|online|top|claim|live)\b)/i;

export function classifySpam(h: { symbol: string; name: string; usd: number | null }, risk: RiskLevel | null): SpamReason[] {
  const out: SpamReason[] = [];
  if (URL_LIKE.test(h.name) || URL_LIKE.test(h.symbol)) out.push('url_in_name');
  if (h.usd === null) out.push('no_market_price');
  if (risk === 'red') out.push('red_risk');
  return out;
}

export function dustFromLookalikes(incoming: { from: string; lamports: number }[], known: string[]): { from: string; looksLike: string }[] {
  return incoming.flatMap((tx) => {
    if (tx.lamports >= DUST_LAMPORTS) return [];
    const looksLike = isLookalike(tx.from, known);
    return looksLike ? [{ from: tx.from, looksLike }] : [];
  });
}
