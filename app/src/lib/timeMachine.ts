/** Daily [timestamp ms, price usd] points, oldest first, as CoinGecko's market_chart returns them. */
export type PricePoint = [number, number];

/** The last `days` days plus the day the money went in. */
export function windowOf(prices: PricePoint[], days: number): PricePoint[] {
  return prices.slice(Math.max(0, prices.length - days - 1));
}

export type LumpSum = { startMs: number; finalUsd: number; changePct: number; worstUsd: number; worstMs: number; bestUsd: number };

/** "If you had put $X in on day one": where it ended, and how low and high it went on the way. */
export function lumpSum(prices: PricePoint[], days: number, usd: number): LumpSum | null {
  const w = windowOf(prices, days).filter(([, p]) => p > 0);
  if (w.length < 2) return null;
  const [startMs, start] = w[0];
  const end = w[w.length - 1][1];
  let worst = w[0];
  let best = w[0][1];
  for (const pt of w) {
    if (pt[1] < worst[1]) worst = pt;
    if (pt[1] > best) best = pt[1];
  }
  const value = (p: number) => (usd * p) / start;
  return {
    startMs,
    finalUsd: value(end),
    changePct: ((end - start) / start) * 100,
    worstUsd: value(worst[1]),
    worstMs: worst[0],
    bestUsd: value(best),
  };
}

/** The same money split into equal buys spread evenly over the window (dollar-cost averaging). */
export function inParts(prices: PricePoint[], days: number, usd: number, parts: number): { investedUsd: number; finalUsd: number } | null {
  const w = windowOf(prices, days).filter(([, p]) => p > 0);
  if (w.length < 2 || parts < 1) return null;
  const end = w[w.length - 1][1];
  const each = usd / parts;
  let finalUsd = 0;
  for (let k = 0; k < parts; k++) {
    const i = parts === 1 ? 0 : Math.round((k * (w.length - 1)) / (parts - 1));
    finalUsd += (each * end) / w[i][1];
  }
  return { investedUsd: usd, finalUsd };
}

export type Line = { key: string; vars: Record<string, string> };

/** Under 1% apart is a tie: the point is the lesson, not a rounding error. */
const TIE = 0.01;

/** What the numbers mean in words: how deep the worst moment cut, and whether spreading the buys helped this time. */
export function timeMachineTakeaway(
  lump: LumpSum,
  parts: { investedUsd: number; finalUsd: number } | null,
  usd: number,
): { dip: Line | null; parts: Line | null } {
  const dipPct = Math.round(((usd - lump.worstUsd) / usd) * 100);
  const dip = dipPct > 0 ? { key: 'tm.take.dip', vars: { pct: `${dipPct}%` } } : null;
  if (!parts) return { dip, parts: null };
  const gap = (lump.finalUsd - parts.finalUsd) / usd;
  const key = Math.abs(gap) < TIE ? 'tm.take.same' : gap > 0 ? 'tm.take.lumpWon' : 'tm.take.partsWon';
  return { dip, parts: { key, vars: {} } };
}
