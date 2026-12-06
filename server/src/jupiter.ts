import type { SwapQuote } from './types';

const JUP = 'https://api.jup.ag/swap/v2';
export const MAX_SLIPPAGE_BPS = 300;

export class JupiterError extends Error {
  constructor(public status: number) {
    super(`jupiter status ${status}`);
  }
}

type RouteStep = { bps?: number; percent?: number | null; swapInfo?: { label?: string; inputMint?: string; outputMint?: string } };

/**
 * Human-readable route: venues that share a hop are a split ("Orca 70% · Raydium 30%"),
 * hops through an intermediate token are joined with an arrow.
 */
export function describeRoute(plan: RouteStep[] | undefined): string {
  const hops: { input?: string; legs: Map<string, number | null> }[] = [];
  for (const step of plan ?? []) {
    const label = step?.swapInfo?.label;
    if (!label) continue;
    const share = typeof step.bps === 'number' ? step.bps : typeof step.percent === 'number' ? step.percent * 100 : null;
    let hop = hops[hops.length - 1];
    if (!hop || hop.input !== step.swapInfo?.inputMint) {
      hop = { input: step.swapInfo?.inputMint, legs: new Map() };
      hops.push(hop);
    }
    const prev = hop.legs.get(label);
    hop.legs.set(label, share === null ? (prev ?? null) : (prev ?? 0) + share);
  }
  return hops
    .map((hop) =>
      [...hop.legs]
        .sort((a, b) => (b[1] ?? 0) - (a[1] ?? 0))
        .map(([label, bps]) => (bps === null ? label : `${label} ${bps < 50 ? '<1' : Math.round(bps / 100)}%`))
        .join(' · '),
    )
    .join(' → ');
}

export async function fetchQuote(
  p: { inputMint: string; outputMint: string; amount: string; slippageBps: number },
  apiKey: string,
): Promise<SwapQuote> {
  const qs = new URLSearchParams({ inputMint: p.inputMint, outputMint: p.outputMint, amount: p.amount, slippageBps: String(p.slippageBps) });
  const res = await fetch(`${JUP}/quote?${qs}`, { headers: { 'x-api-key': apiKey } });
  if (!res.ok) throw new JupiterError(res.status);
  const raw: any = await res.json();
  return {
    inAmount: String(raw.inAmount),
    outAmount: String(raw.outAmount),
    priceImpactPct: Math.round(Number(raw.priceImpactPct ?? 0) * 100 * 10_000) / 10_000,
    slippageBps: Number(raw.slippageBps),
    routeLabel: describeRoute(raw.routePlan),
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
  const json: any = await res.json();
  if (typeof json.swapTransaction !== 'string' || !json.swapTransaction) throw new JupiterError(502);
  return { txBase64: json.swapTransaction, lastValidBlockHeight: Number(json.lastValidBlockHeight) };
}
