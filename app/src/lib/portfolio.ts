import type { Holding } from './balances'
import type { TokenSnapshot } from './types'

export type PortfolioLine = { symbol: string; usd: number | null; change24hPct: number | null }
export type PortfolioSummary = {
  totalUsd: number | null
  change24hPct: number | null
  top: PortfolioLine[]
  source: 'wallet' | 'watchlist'
}

export const BIG_MOVE_PCT = 10

export function summarize(holdings: Holding[], watch: TokenSnapshot[]): PortfolioSummary {
  const valued = holdings.filter((h) => h.usd !== null && h.usd > 0)
  if (valued.length > 0) {
    const total = valued.reduce((a, h) => a + h.usd!, 0)
    const yesterday = valued.reduce(
      (a, h) => a + (h.change24hPct === null ? h.usd! : h.usd! / (1 + h.change24hPct / 100)),
      0,
    )
    const top = [...valued].sort((a, b) => b.usd! - a.usd!).slice(0, 3)
    return {
      totalUsd: total,
      change24hPct: yesterday > 0 ? (total / yesterday - 1) * 100 : null,
      top: top.map(({ symbol, usd, change24hPct }) => ({ symbol, usd, change24hPct })),
      source: 'wallet',
    }
  }
  return {
    totalUsd: null,
    change24hPct: null,
    top: watch.slice(0, 3).map((w) => ({ symbol: w.symbol, usd: w.priceUsd, change24hPct: w.change24hPct })),
    source: 'watchlist',
  }
}

const pct = (n: number) => (n >= 0 ? '+' : '') + n.toFixed(1) + '%'
const usd = (n: number) => '$' + n.toFixed(2)

function biggestMover(lines: PortfolioLine[]): string {
  const moving = lines.filter((l) => l.change24hPct !== null)
  if (moving.length === 0) return lines[0]?.symbol ?? ''
  const m = moving.reduce((a, b) => (Math.abs(b.change24hPct!) > Math.abs(a.change24hPct!) ? b : a))
  return m.symbol + ' ' + pct(m.change24hPct!)
}

export function dailyMessage(s: PortfolioSummary): { titleKey: string; bodyVars: Record<string, string | number> } {
  if (s.source === 'watchlist') return { titleKey: 'daily.watchlist', bodyVars: { top: biggestMover(s.top) } }
  const c = s.change24hPct
  const titleKey =
    c === null || Math.abs(c) < 0.05 ? 'daily.wallet.flat' : c > 0 ? 'daily.wallet.up' : 'daily.wallet.down'
  return {
    titleKey,
    bodyVars: { total: usd(s.totalUsd ?? 0), change: c === null ? '—' : pct(c), top: biggestMover(s.top) },
  }
}

/** Mints that moved >= 10% in 24h and weren't alerted yet today. */
export function bigMoves(watch: TokenSnapshot[], lastAlerted: Record<string, string>, today: string): string[] {
  return watch
    .filter(
      (w) => w.change24hPct !== null && Math.abs(w.change24hPct) >= BIG_MOVE_PCT && lastAlerted[w.address] !== today,
    )
    .map((w) => w.address)
}
