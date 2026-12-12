import { bigMoves, dailyMessage, summarize } from './portfolio'
import type { Holding } from './balances'
import type { TokenSnapshot } from './types'

const snap = (
  address: string,
  symbol: string,
  priceUsd: number | null,
  change24hPct: number | null,
): TokenSnapshot => ({
  address,
  symbol,
  name: symbol,
  imageUrl: null,
  priceUsd,
  change24hPct,
})
const hold = (symbol: string, usd: number | null, change24hPct: number | null): Holding => ({
  mint: symbol,
  symbol,
  imageUrl: null,
  amount: 1,
  usd,
  change24hPct,
})

const watch = [
  snap('a', 'SOL', 100, 3),
  snap('b', 'USDC', 1, 0),
  snap('c', 'BONK', 0.00002, -12),
  snap('d', 'JUP', 0.5, 10),
]

describe('summarize', () => {
  it('uses the wallet when it has value', () => {
    const s = summarize([hold('SOL', 90, 10), hold('USDC', 10, 0)], watch)
    expect(s.source).toBe('wallet')
    expect(s.totalUsd).toBe(100)
    // value-weighted: yesterday SOL = 90/1.1 = 81.818..., USDC = 10 → (100 / 91.818 - 1) * 100 ≈ 8.91
    expect(s.change24hPct).toBeCloseTo(8.91, 1)
    expect(s.top.map((x) => x.symbol)).toEqual(['SOL', 'USDC'])
  })

  it('falls back to the watchlist when the wallet is empty', () => {
    const s = summarize([hold('SPAM', null, null)], watch)
    expect(s.source).toBe('watchlist')
    expect(s.totalUsd).toBeNull()
    expect(s.change24hPct).toBeNull()
    expect(s.top.map((x) => x.symbol)).toEqual(['SOL', 'USDC', 'BONK'])
  })
})

describe('dailyMessage', () => {
  it('reports wallet total and change', () => {
    expect(dailyMessage(summarize([hold('SOL', 90, 10), hold('USDC', 10, 0)], watch))).toEqual({
      titleKey: 'daily.wallet.up',
      bodyVars: { total: '$100.00', change: '+8.9%', top: 'SOL +10.0%' },
    })
  })
  it('reports the watchlist biggest mover when wallet empty', () => {
    expect(dailyMessage(summarize([], watch))).toEqual({
      titleKey: 'daily.watchlist',
      bodyVars: { top: 'BONK -12.0%' },
    })
  })
})

describe('bigMoves', () => {
  it('uses a 10% threshold', () => {
    expect(bigMoves(watch, {}, '2026-12-06')).toEqual(['c', 'd'])
  })
  it('alerts once per day per token', () => {
    expect(bigMoves(watch, { c: '2026-12-06', d: '2026-12-05' }, '2026-12-06')).toEqual(['d'])
  })
})
