import type { SwapQuote } from './types';

const JUP = 'https://api.jup.ag/swap/v2';
export const MAX_SLIPPAGE_BPS = 300;

export class JupiterError extends Error {
  constructor(public status: number) {
    super(`jupiter status ${status}`);
  }
}

export type RouteStep = { bps?: number; percent?: number | null; swapInfo?: { label?: string; inputMint?: string; outputMint?: string } };

const shareBps = (s: RouteStep) => (typeof s.bps === 'number' ? s.bps : typeof s.percent === 'number' ? s.percent * 100 : null);
const pct = (bps: number) => `${bps < 50 ? '<1' : Math.round(bps / 100)}%`;

/**
 * Human-readable route as paths from the input token to the output token, each with its share of the input:
 * "BisonFi → Scorch 94% · Raydium CLMM 6%". A step's bps is its share of the amount of its own input token,
 * so a path's share is the product along it. Falls back to plain labels when the plan lacks mints.
 */
/** The fields of Jupiter's /quote response we read; the whole object is passed back to /swap untouched. */
type JupiterQuote = {
  inAmount?: unknown;
  outAmount?: unknown;
  priceImpactPct?: unknown;
  slippageBps?: unknown;
  routePlan?: RouteStep[];
  inputMint?: string;
  outputMint?: string;
};

export function describeRoute(plan: RouteStep[] | undefined, inputMint?: string, outputMint?: string): string {
  const steps = (plan ?? []).filter((s) => s?.swapInfo?.label);
  const paths = new Map<string, number>();
  const walk = (mint: string, share: number, labels: string[]) => {
    if (labels.length > 4) return;
    for (const s of steps) {
      if (s.swapInfo!.inputMint !== mint) continue;
      const bps = shareBps(s);
      if (bps === null) continue;
      const next = share * (bps / 10_000);
      const path = [...labels, s.swapInfo!.label!];
      if (s.swapInfo!.outputMint === outputMint) paths.set(path.join(' → '), (paths.get(path.join(' → ')) ?? 0) + next);
      else if (s.swapInfo!.outputMint) walk(s.swapInfo!.outputMint, next, path);
    }
  };
  if (inputMint && outputMint) walk(inputMint, 10_000, []);
  if (paths.size)
    return [...paths]
      .sort((a, b) => b[1] - a[1])
      .map(([p, bps]) => `${p} ${pct(bps)}`)
      .join(' · ');
  return [...new Set(steps.map((s) => s.swapInfo!.label!))].join(' · ');
}

export async function fetchQuote(
  p: { inputMint: string; outputMint: string; amount: string; slippageBps: number; dexes?: string },
  apiKey: string,
): Promise<SwapQuote> {
  const qs = new URLSearchParams({ inputMint: p.inputMint, outputMint: p.outputMint, amount: p.amount, slippageBps: String(p.slippageBps) });
  if (p.dexes) qs.set('dexes', p.dexes);
  const res = await fetch(`${JUP}/quote?${qs}`, { headers: { 'x-api-key': apiKey } });
  if (!res.ok) throw new JupiterError(res.status);
  const raw = (await res.json()) as JupiterQuote;
  return {
    inAmount: String(raw.inAmount),
    outAmount: String(raw.outAmount),
    priceImpactPct: Math.round(Number(raw.priceImpactPct ?? 0) * 100 * 10_000) / 10_000,
    slippageBps: Number(raw.slippageBps),
    routeLabel: describeRoute(raw.routePlan, raw.inputMint ?? p.inputMint, raw.outputMint ?? p.outputMint),
    raw,
  };
}

export async function buildSwapTx(quote: unknown, taker: string, apiKey: string): Promise<{ txBase64: string; lastValidBlockHeight: number }> {
  const res = await fetch(`${JUP}/swap`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-api-key': apiKey },
    body: JSON.stringify({ quoteResponse: quote, taker }),
  });
  if (!res.ok) throw new JupiterError(res.status);
  const json = (await res.json()) as { swapTransaction?: unknown; lastValidBlockHeight?: unknown };
  if (typeof json.swapTransaction !== 'string' || !json.swapTransaction) throw new JupiterError(502);
  return { txBase64: json.swapTransaction, lastValidBlockHeight: Number(json.lastValidBlockHeight) };
}

/** Big Solana DEXs, by Jupiter's label for them and the name people know. */
export const COMPARE_DEXES = [
  { label: 'Raydium CLMM', name: 'Raydium' },
  { label: 'Whirlpool', name: 'Orca' },
  { label: 'Meteora DLMM', name: 'Meteora' },
] as const;

export type DexComparison = {
  best: { outAmount: string; routeLabel: string };
  dexes: { name: string; outAmount: string | null }[];
};

/** Jupiter's combined quote next to a quote restricted to each single DEX, for the swap lesson. */
export async function compareDexes(p: { inputMint: string; outputMint: string; amount: string }, apiKey: string): Promise<DexComparison> {
  const base = { ...p, slippageBps: 50 };
  const [best, ...single] = await Promise.all([
    fetchQuote(base, apiKey),
    ...COMPARE_DEXES.map((d) => fetchQuote({ ...base, dexes: d.label }, apiKey).catch(() => null)),
  ]);
  return {
    best: { outAmount: best.outAmount, routeLabel: best.routeLabel },
    dexes: COMPARE_DEXES.map((d, i) => ({ name: d.name, outAmount: single[i]?.outAmount ?? null })),
  };
}
