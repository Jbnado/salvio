import type { TokenSnapshot } from './types'

export const SOL_MINT = 'So11111111111111111111111111111111111111112'
export const USDC_MINT = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v'
export const BONK_MINT = 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263'
export const JUP_MINT = 'JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN'
export const DEFAULT_WATCHLIST = [SOL_MINT, USDC_MINT, BONK_MINT, JUP_MINT]
export const LAMPORTS_PER_SOL = 1_000_000_000

export type Holding = {
  mint: string
  symbol: string
  imageUrl: string | null
  amount: number
  usd: number | null
  change24hPct: number | null
}

const shortMint = (m: string) => `${m.slice(0, 4)}…${m.slice(-4)}`

export function mergeBalances(
  raw: { mint: string; uiAmount: number }[],
  solLamports: number,
  snapshots: TokenSnapshot[],
): Holding[] {
  const byMint = new Map(snapshots.map((s) => [s.address, s]))
  const totals = new Map<string, number>()
  for (const e of [
    ...(solLamports > 0 ? [{ mint: SOL_MINT, uiAmount: solLamports / LAMPORTS_PER_SOL }] : []),
    ...raw,
  ]) {
    totals.set(e.mint, (totals.get(e.mint) ?? 0) + e.uiAmount)
  }
  const holdings = [...totals]
    .map(([mint, uiAmount]) => ({ mint, uiAmount }))
    .filter((e) => e.uiAmount > 0)
    .map((e): Holding => {
      const s = byMint.get(e.mint)
      const price = s?.priceUsd ?? null
      return {
        mint: e.mint,
        symbol: s?.symbol ?? (e.mint === SOL_MINT ? 'SOL' : shortMint(e.mint)),
        imageUrl: s?.imageUrl ?? null,
        amount: e.uiAmount,
        usd: price === null ? null : e.uiAmount * price,
        change24hPct: s?.change24hPct ?? null,
      }
    })
  return holdings.sort((a, b) => (a.usd === null ? (b.usd === null ? 0 : 1) : b.usd === null ? -1 : b.usd - a.usd))
}
