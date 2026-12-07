export type DexComparison = {
  best: { outAmount: string; routeLabel: string };
  dexes: { name: string; outAmount: string | null }[];
};

import { formatAmount } from './format';

export type CompareRows = {
  jupiter: number;
  route: string;
  dexes: { name: string; amount: number; lessThanJupiter: number }[];
};

const ui = (raw: string, decimals: number) => Number(raw) / 10 ** decimals;
const round = (n: number) => Math.round(n * 1e6) / 1e6;

/** The swap lesson's table: what each DEX alone would give against Jupiter's combined route. */
export function compareRows(cmp: DexComparison, decimals: number): CompareRows {
  const jupiter = ui(cmp.best.outAmount, decimals);
  const dexes = cmp.dexes
    .filter((d): d is { name: string; outAmount: string } => d.outAmount !== null)
    .map((d) => {
      const amount = ui(d.outAmount, decimals);
      return { name: d.name, amount, lessThanJupiter: round(Math.max(0, jupiter - amount)) };
    })
    .sort((a, b) => b.amount - a.amount);
  return { jupiter, route: cmp.best.routeLabel, dexes };
}

/** The table's point in one sentence: how much more the combined route gives than the worst single DEX. */
export function compareTakeaway(rows: CompareRows): { key: string; vars: Record<string, string> } {
  const worst = rows.dexes.reduce<CompareRows['dexes'][number] | null>((w, d) => (!w || d.lessThanJupiter > w.lessThanJupiter ? d : w), null);
  if (!worst || worst.lessThanJupiter <= 0) return { key: 'compare.take.same', vars: {} };
  return { key: 'compare.take.gain', vars: { dex: worst.name, usdc: formatAmount(worst.lessThanJupiter) } };
}
