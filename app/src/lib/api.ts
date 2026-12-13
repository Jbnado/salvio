import type { DexComparison } from './compare'
import type { QuizToken } from './quiz'
import type { TokenSignals } from './signals'
import type { PricePoint } from './timeMachine'
import type { SwapQuote, TokenRiskInput, TokenSnapshot } from './types'

export type { SwapQuote, TokenRiskInput, TokenSnapshot } from './types'

const base = () => process.env.EXPO_PUBLIC_API_URL ?? ''

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
  ) {
    super(`api ${status} ${code}`)
  }
}

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${base()}${path}`, init)
  const body = await res.json().catch(() => ({}))
  if (!res.ok) throw new ApiError(res.status, (body as { error?: string }).error ?? 'unknown')
  return body as T
}

export async function getTokens(addresses: string[]): Promise<TokenSnapshot[]> {
  if (addresses.length === 0) return []
  const { tokens } = await call<{ tokens: TokenSnapshot[] }>(`/v1/tokens?addresses=${addresses.join(',')}`)
  return tokens
}

export async function getRisk(address: string): Promise<TokenRiskInput | null> {
  try {
    return await call<TokenRiskInput>(`/v1/risk/${address}`)
  } catch (e) {
    if (e instanceof ApiError && (e.status === 404 || e.status === 400)) return null
    throw e
  }
}

/** Holder trend, largest holder and big trades for the scanner. null when CoinGecko has nothing for this token. */
export async function getSignals(address: string): Promise<TokenSignals | null> {
  try {
    return await call<TokenSignals>(`/v1/signals/${address}`)
  } catch (e) {
    if (e instanceof ApiError && (e.status === 404 || e.status === 400)) return null
    throw e
  }
}

/** One year of daily USD prices for a coin the lessons use (CoinGecko coin id). */
export async function getHistory(coin: string): Promise<PricePoint[]> {
  return (await call<{ prices: PricePoint[] }>(`/v1/history/${coin}`)).prices
}

/** The current "Trap or not?" round: trending Solana tokens mixed with established ones. */
export async function getQuiz(): Promise<QuizToken[]> {
  return (await call<{ tokens: QuizToken[] }>('/v1/quiz')).tokens
}

export type SeekerInfo = { genesis: boolean; skr: number | null }

/** Cosmetic (banner + featured SKR lesson): any failure just means "show the normal app". */
export async function getSeeker(owner: string): Promise<SeekerInfo> {
  try {
    return await call<SeekerInfo>(`/v1/seeker/${owner}`)
  } catch {
    return { genesis: false, skr: null }
  }
}

/** "alice.skr" → owner wallet, or null when nobody owns it. Any other failure throws: never guess where money goes. */
export async function resolveSkr(name: string): Promise<string | null> {
  try {
    return (await call<{ owner: string }>(`/v1/skr/${encodeURIComponent(name)}`)).owner
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) return null
    throw e
  }
}

export type FaucetResult =
  { ok: true; signature: string } | { ok: false; reason: 'rate_limited' | 'empty' | 'error'; retryAfterSec?: number }

export async function requestFaucet(address: string): Promise<FaucetResult> {
  let res: Response
  try {
    res = await fetch(`${base()}/v1/faucet`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ address }),
    })
  } catch {
    return { ok: false, reason: 'error' }
  }
  const body: any = await res.json().catch(() => ({}))
  if (res.ok) return { ok: true, signature: body.signature }
  if (res.status === 429) return { ok: false, reason: 'rate_limited', retryAfterSec: body.retryAfterSec }
  if (res.status === 503) return { ok: false, reason: 'empty' }
  return { ok: false, reason: 'error' }
}

export async function getFaucetAddress(): Promise<string> {
  return (await call<{ address: string }>('/v1/faucet/address')).address
}

export async function getSwapQuote(p: {
  inputMint: string
  outputMint: string
  amount: string
  slippageBps: number
}): Promise<SwapQuote> {
  const qs = `inputMint=${p.inputMint}&outputMint=${p.outputMint}&amount=${p.amount}&slippageBps=${p.slippageBps}`
  return call<SwapQuote>(`/v1/swap/quote?${qs}`)
}

export async function getSwapCompare(p: {
  inputMint: string
  outputMint: string
  amount: string
}): Promise<DexComparison> {
  return call<DexComparison>(`/v1/swap/compare?inputMint=${p.inputMint}&outputMint=${p.outputMint}&amount=${p.amount}`)
}

export async function getSwapTx(
  quoteRaw: unknown,
  userPublicKey: string,
): Promise<{ txBase64: string; lastValidBlockHeight: number }> {
  return call<{ txBase64: string; lastValidBlockHeight: number }>('/v1/swap/tx', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ quote: quoteRaw, userPublicKey }),
  })
}

export type FxRates = Record<string, { unit: string; perUsd: number }>

export async function getFx(): Promise<FxRates> {
  return (await call<{ rates: FxRates }>('/v1/fx')).rates
}

export type FoundToken = {
  address: string
  symbol: string
  name: string
  imageUrl: string | null
  priceUsd: number | null
  liquidityUsd: number | null
  change24hPct: number | null
  /** When the token's deepest pool opened; under a day old, change24hPct counts from launch. */
  createdAt?: string | null
}

export type LaunchedToken = {
  address: string
  symbol: string
  name: string
  imageUrl: string | null
  poolAddress: string
  createdAt: string | null
  priceUsd: number | null
  liquidityUsd: number | null
  fdvUsd: number | null
  change1hPct: number | null
  buys1h: number | null
  sells1h: number | null
  susReports: number | null
}

export type ChartRange = '1d' | '7d' | '30d' | '1y'
export type ChartPoint = { t: number; usd: number }

export async function searchTokens(q: string): Promise<FoundToken[]> {
  return (await call<{ tokens: FoundToken[] }>(`/v1/search?q=${encodeURIComponent(q.trim())}`)).tokens
}

export async function getTrending(): Promise<FoundToken[]> {
  return (await call<{ tokens: FoundToken[] }>('/v1/trending')).tokens
}

/** The five biggest 24h risers among Solana's busiest, deep-pooled tokens. */
export async function getGainers(): Promise<FoundToken[]> {
  return (await call<{ tokens: FoundToken[] }>('/v1/gainers')).tokens
}

export async function getRadar(): Promise<LaunchedToken[]> {
  return (await call<{ tokens: LaunchedToken[] }>('/v1/radar')).tokens
}

export type Chart = { points: ChartPoint[]; createdAt: string | null }

export async function getChart(address: string, range: ChartRange): Promise<Chart> {
  const r = await call<{ points: ChartPoint[]; createdAt?: string | null }>(`/v1/chart/${address}?range=${range}`)
  return { points: r.points, createdAt: r.createdAt ?? null }
}
