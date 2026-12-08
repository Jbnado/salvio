import { formatCount, formatPct, formatShare, formatUsd } from './format'

/** Live on-chain signals from CoinGecko for one token (server: GET /v1/signals/:address). */
export type TokenSignals = {
  holdersNow: number | null
  holdersChange7dPct: number | null
  topHolderPct: number | null
  bigBuys: number | null
  bigSells: number | null
  bigBuyUsd: number | null
  bigSellUsd: number | null
}

export type Tone = 'good' | 'neutral' | 'bad'
export type SignalLine = { key: string; tone: Tone; vars: Record<string, string | number> }

export const HOLDERS_LEAVING_PCT = -5
export const HOLDERS_FLAT_PCT = 1
export const WHALE_PCT = 20
/** Big sells (or buys) at least this many times the other side count as pressure. */
export const PRESSURE_RATIO = 3

export function describeSignals(s: TokenSignals): SignalLine[] {
  const lines: SignalLine[] = []

  if (s.holdersNow !== null && s.holdersChange7dPct !== null) {
    const vars = { count: formatCount(s.holdersNow), change: formatPct(s.holdersChange7dPct) }
    const c = s.holdersChange7dPct
    if (c <= HOLDERS_LEAVING_PCT) lines.push({ key: 'signals.holders.leaving', tone: 'bad', vars })
    else if (c < HOLDERS_FLAT_PCT) lines.push({ key: 'signals.holders.flat', tone: 'neutral', vars })
    else lines.push({ key: 'signals.holders.growing', tone: 'good', vars })
  }

  if (s.topHolderPct !== null) {
    const vars = { pct: formatShare(s.topHolderPct) }
    lines.push(
      s.topHolderPct >= WHALE_PCT
        ? { key: 'signals.top.whale', tone: 'bad', vars }
        : { key: 'signals.top.ok', tone: 'neutral', vars },
    )
  }

  if (s.bigBuys !== null && s.bigSells !== null) {
    if (s.bigBuys + s.bigSells === 0) {
      lines.push({ key: 'signals.trades.none', tone: 'neutral', vars: {} })
    } else {
      const buyUsd = s.bigBuyUsd ?? 0
      const sellUsd = s.bigSellUsd ?? 0
      const vars = {
        buys: formatCount(s.bigBuys),
        sells: formatCount(s.bigSells),
        buyUsd: formatUsd(buyUsd),
        sellUsd: formatUsd(sellUsd),
      }
      if (sellUsd >= buyUsd * PRESSURE_RATIO && sellUsd > 0)
        lines.push({ key: 'signals.trades.selling', tone: 'bad', vars })
      else if (buyUsd >= sellUsd * PRESSURE_RATIO && buyUsd > 0)
        lines.push({ key: 'signals.trades.buying', tone: 'good', vars })
      else lines.push({ key: 'signals.trades.balanced', tone: 'neutral', vars })
    }
  }
  return lines
}
