import { SOL_MINT, type Holding } from './balances'
import { TRUSTED_ISSUED_MINTS } from './risk'
import type { TokenSnapshot } from './types'
import { PRESSURE_RATIO, HOLDERS_LEAVING_PCT, type TokenSignals } from './signals'

/**
 * The wallet watchdog: looks at what the person already holds and warns when big holders are selling, holders are
 * leaving or the pool's money is being pulled. It only warns; it never sells anything.
 */
export type WatchReason = 'big_selling' | 'holders_leaving' | 'liquidity_drop'
export type WatchResult = { mint: string; symbol: string; reasons: WatchReason[] }

export const MAX_WATCHED = 5
export const MIN_WATCH_USD = 1
/** Sells under this in 24h are noise, not pressure. */
export const MIN_SELL_PRESSURE_USD = 1_000
/** The pool lost at least this share of its money since the last check. */
export const LIQUIDITY_DROP = 0.3

const LIQUIDITY_KEY = 'watch:liquidity'

/** SOL and issued tokens (stablecoins, liquid staking) are not watched: their holder signals mean nothing here. */
export function pickWatched(holdings: Holding[]): Holding[] {
  return holdings
    .filter((h) => watchable(h.mint) && (h.usd ?? 0) >= MIN_WATCH_USD)
    .sort((a, b) => (b.usd ?? 0) - (a.usd ?? 0))
    .slice(0, MAX_WATCHED)
}

export function watchReasons(i: {
  signals: TokenSignals | null
  liquidityUsd: number | null
  prevLiquidityUsd: number | null
}): WatchReason[] {
  const reasons: WatchReason[] = []
  const s = i.signals
  if (s) {
    const sell = s.bigSellUsd ?? 0
    const buy = s.bigBuyUsd ?? 0
    if (sell >= MIN_SELL_PRESSURE_USD && sell >= buy * PRESSURE_RATIO) reasons.push('big_selling')
    if (s.holdersChange7dPct !== null && s.holdersChange7dPct <= HOLDERS_LEAVING_PCT) reasons.push('holders_leaving')
  }
  if (i.liquidityUsd !== null && i.prevLiquidityUsd && i.liquidityUsd <= i.prevLiquidityUsd * (1 - LIQUIDITY_DROP)) {
    reasons.push('liquidity_drop')
  }
  return reasons
}

export type WatchDeps = {
  fetchSignals(mint: string): Promise<TokenSignals | null>
  fetchLiquidity(mint: string): Promise<number | null>
  getItem(key: string): Promise<string | null>
  setItem(key: string, value: string): Promise<void>
}

export type WatchToken = { mint: string; symbol: string }

const watchable = (mint: string) => mint !== SOL_MINT && !TRUSTED_ISSUED_MINTS.has(mint)

/** The wallet's biggest tokens; with nothing worth watching there, the watchlist instead, so the watchdog is never idle. */
export function watchTargets(
  holdings: Holding[],
  watchlist: TokenSnapshot[],
): { source: 'wallet' | 'watchlist'; tokens: WatchToken[] } {
  const held = pickWatched(holdings)
  if (held.length > 0) return { source: 'wallet', tokens: held.map((h) => ({ mint: h.mint, symbol: h.symbol })) }
  return {
    source: 'watchlist',
    tokens: watchlist
      .filter((w) => watchable(w.address))
      .slice(0, MAX_WATCHED)
      .map((w) => ({ mint: w.address, symbol: w.symbol })),
  }
}

/** Checks each token; one whose data fails is reported quiet rather than breaking the rest. */
export async function checkHoldings(tokens: WatchToken[], deps: WatchDeps): Promise<WatchResult[]> {
  const prev: Record<string, number> = JSON.parse((await deps.getItem(LIQUIDITY_KEY)) ?? '{}')
  const next = { ...prev }
  const results = await Promise.all(
    tokens.map(async (h): Promise<WatchResult> => {
      const [signals, liquidityUsd] = await Promise.all([
        deps.fetchSignals(h.mint).catch(() => null),
        deps.fetchLiquidity(h.mint).catch(() => null),
      ])
      if (liquidityUsd !== null) next[h.mint] = liquidityUsd
      return {
        mint: h.mint,
        symbol: h.symbol,
        reasons: watchReasons({ signals, liquidityUsd, prevLiquidityUsd: prev[h.mint] ?? null }),
      }
    }),
  )
  await deps.setItem(LIQUIDITY_KEY, JSON.stringify(next))
  return results
}

export type WatchNotice = { titleKey: string; bodyKey: string; vars: Record<string, string | number>; url: string }

/** One notification at most: the token and its main reason, or how many tokens need a look. */
export function watchNotification(results: WatchResult[]): WatchNotice | null {
  const flagged = results.filter((r) => r.reasons.length > 0)
  if (flagged.length === 0) return null
  if (flagged.length === 1) {
    const r = flagged[0]
    return {
      titleKey: 'watch.one.title',
      bodyKey: `watch.reason.${r.reasons[0]}`,
      vars: { symbol: r.symbol },
      url: `salvio://scan?address=${r.mint}`,
    }
  }
  return {
    titleKey: 'watch.many.title',
    bodyKey: 'watch.many.body',
    vars: { count: flagged.length, symbols: flagged.map((r) => r.symbol).join(', ') },
    url: 'salvio://wallet',
  }
}
