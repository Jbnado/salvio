import type { DexComparison } from './compare';
import type { SwapQuote, TokenRiskInput, TokenSnapshot } from './types';

export type { SwapQuote, TokenRiskInput, TokenSnapshot } from './types';

const base = () => process.env.EXPO_PUBLIC_API_URL ?? '';

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
  ) {
    super(`api ${status} ${code}`);
  }
}

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${base()}${path}`, init);
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, (body as { error?: string }).error ?? 'unknown');
  return body as T;
}

export async function getTokens(addresses: string[]): Promise<TokenSnapshot[]> {
  if (addresses.length === 0) return [];
  const { tokens } = await call<{ tokens: TokenSnapshot[] }>(`/v1/tokens?addresses=${addresses.join(',')}`);
  return tokens;
}

export async function getRisk(address: string): Promise<TokenRiskInput | null> {
  try {
    return await call<TokenRiskInput>(`/v1/risk/${address}`);
  } catch (e) {
    if (e instanceof ApiError && (e.status === 404 || e.status === 400)) return null;
    throw e;
  }
}

export type SeekerInfo = { genesis: boolean; skr: number | null };

/** Cosmetic (banner + featured SKR lesson): any failure just means "show the normal app". */
export async function getSeeker(owner: string): Promise<SeekerInfo> {
  try {
    return await call<SeekerInfo>(`/v1/seeker/${owner}`);
  } catch {
    return { genesis: false, skr: null };
  }
}

export type FaucetResult =
  | { ok: true; signature: string }
  | { ok: false; reason: 'rate_limited' | 'empty' | 'error'; retryAfterSec?: number };

export async function requestFaucet(address: string): Promise<FaucetResult> {
  let res: Response;
  try {
    res = await fetch(`${base()}/v1/faucet`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ address }),
    });
  } catch {
    return { ok: false, reason: 'error' };
  }
  const body: any = await res.json().catch(() => ({}));
  if (res.ok) return { ok: true, signature: body.signature };
  if (res.status === 429) return { ok: false, reason: 'rate_limited', retryAfterSec: body.retryAfterSec };
  if (res.status === 503) return { ok: false, reason: 'empty' };
  return { ok: false, reason: 'error' };
}

export async function getFaucetAddress(): Promise<string> {
  return (await call<{ address: string }>('/v1/faucet/address')).address;
}

export async function getSwapQuote(p: { inputMint: string; outputMint: string; amount: string; slippageBps: number }): Promise<SwapQuote> {
  const qs = `inputMint=${p.inputMint}&outputMint=${p.outputMint}&amount=${p.amount}&slippageBps=${p.slippageBps}`;
  return call<SwapQuote>(`/v1/swap/quote?${qs}`);
}

export async function getSwapCompare(p: { inputMint: string; outputMint: string; amount: string }): Promise<DexComparison> {
  return call<DexComparison>(`/v1/swap/compare?inputMint=${p.inputMint}&outputMint=${p.outputMint}&amount=${p.amount}`);
}

export async function getSwapTx(quoteRaw: unknown, userPublicKey: string): Promise<{ txBase64: string; lastValidBlockHeight: number }> {
  return call<{ txBase64: string; lastValidBlockHeight: number }>('/v1/swap/tx', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ quote: quoteRaw, userPublicKey }),
  });
}
