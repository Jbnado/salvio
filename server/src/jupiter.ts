import type { SwapQuote } from './types';

const JUP = 'https://api.jup.ag/swap/v2';
export const MAX_SLIPPAGE_BPS = 300;

export class JupiterError extends Error {
  constructor(public status: number) {
    super(`jupiter status ${status}`);
  }
}

export async function fetchQuote(
  p: { inputMint: string; outputMint: string; amount: string; slippageBps: number },
  apiKey: string,
): Promise<SwapQuote> {
  const qs = new URLSearchParams({ inputMint: p.inputMint, outputMint: p.outputMint, amount: p.amount, slippageBps: String(p.slippageBps) });
  const res = await fetch(`${JUP}/quote?${qs}`, { headers: { 'x-api-key': apiKey } });
  if (!res.ok) throw new JupiterError(res.status);
  const raw: any = await res.json();
  const labels = (raw.routePlan ?? []).map((s: any) => s?.swapInfo?.label).filter(Boolean);
  return {
    inAmount: String(raw.inAmount),
    outAmount: String(raw.outAmount),
    priceImpactPct: Math.round(Number(raw.priceImpactPct ?? 0) * 100 * 10_000) / 10_000,
    slippageBps: Number(raw.slippageBps),
    routeLabel: labels.join(' → '),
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
