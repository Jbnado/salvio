import type { Holding } from './balances'
import type { TokenSignals } from './signals'
import type { TokenSnapshot } from './types'
import { checkHoldings, pickWatched, watchNotification, watchReasons, watchTargets } from './watchdog'

const SOL = 'So11111111111111111111111111111111111111112'
const USDC = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v'
const h = (mint: string, symbol: string, usd: number | null): Holding => ({
  mint,
  symbol,
  imageUrl: null,
  amount: 1,
  usd,
  change24hPct: 0,
})
const quiet: TokenSignals = {
  holdersNow: 1000,
  holdersChange7dPct: 2,
  topHolderPct: 5,
  bigBuys: 3,
  bigSells: 2,
  bigBuyUsd: 9000,
  bigSellUsd: 8000,
}

describe('pickWatched', () => {
  it('watches the biggest positions, never SOL or stablecoins or dust', () => {
    const picked = pickWatched([
      h(SOL, 'SOL', 500),
      h(USDC, 'USDC', 300),
      h('A', 'BONK', 40),
      h('B', 'WIF', 90),
      h('C', 'DUST', 0.2),
      h('D', 'X', null),
    ])
    expect(picked.map((p) => p.symbol)).toEqual(['WIF', 'BONK'])
  })
  it('caps how many tokens it checks', () => {
    const many = Array.from({ length: 9 }, (_, i) => h(`M${i}`, `T${i}`, 10 + i))
    expect(pickWatched(many)).toHaveLength(5)
  })
})

describe('watchTargets', () => {
  const snap = (address: string, symbol: string) => ({ address, symbol }) as TokenSnapshot
  it('watches the wallet when it holds something worth watching', () => {
    expect(watchTargets([h('A', 'BONK', 40)], [snap('B', 'JUP')])).toEqual({
      source: 'wallet',
      tokens: [{ mint: 'A', symbol: 'BONK' }],
    })
  })
  it('an empty wallet (or only SOL and stablecoins) falls back to the watchlist, without SOL and stablecoins', () => {
    expect(watchTargets([h(SOL, 'SOL', 5)], [snap(SOL, 'SOL'), snap(USDC, 'USDC'), snap('B', 'JUP')])).toEqual({
      source: 'watchlist',
      tokens: [{ mint: 'B', symbol: 'JUP' }],
    })
  })
})

describe('watchReasons', () => {
  it('a quiet token raises nothing', () => {
    expect(watchReasons({ signals: quiet, liquidityUsd: 100_000, prevLiquidityUsd: 100_000 })).toEqual([])
  })
  it('big holders selling far more than buying', () => {
    expect(
      watchReasons({
        signals: { ...quiet, bigSellUsd: 40_000, bigBuyUsd: 5000 },
        liquidityUsd: null,
        prevLiquidityUsd: null,
      }),
    ).toEqual(['big_selling'])
  })
  it('small sells do not count as pressure', () => {
    expect(
      watchReasons({
        signals: { ...quiet, bigSellUsd: 900, bigBuyUsd: 0 },
        liquidityUsd: null,
        prevLiquidityUsd: null,
      }),
    ).toEqual([])
  })
  it('holders leaving over the week', () => {
    expect(
      watchReasons({ signals: { ...quiet, holdersChange7dPct: -8 }, liquidityUsd: null, prevLiquidityUsd: null }),
    ).toEqual(['holders_leaving'])
  })
  it('liquidity pulled since the last check', () => {
    expect(watchReasons({ signals: null, liquidityUsd: 60_000, prevLiquidityUsd: 100_000 })).toEqual(['liquidity_drop'])
    expect(watchReasons({ signals: null, liquidityUsd: 80_000, prevLiquidityUsd: 100_000 })).toEqual([])
  })
})

describe('checkHoldings', () => {
  it('checks each watched token, remembers liquidity for next time, and survives a failing lookup', async () => {
    const store = new Map<string, string>([['watch:liquidity', JSON.stringify({ A: 100_000 })]])
    const result = await checkHoldings(
      [
        { mint: 'A', symbol: 'BONK' },
        { mint: 'B', symbol: 'WIF' },
      ],
      {
        fetchSignals: async (m) =>
          m === 'B' ? Promise.reject(new Error('down')) : { ...quiet, bigSellUsd: 50_000, bigBuyUsd: 1000 },
        fetchLiquidity: async (m) => (m === 'A' ? 50_000 : 70_000),
        getItem: async (k) => store.get(k) ?? null,
        setItem: async (k, v) => void store.set(k, v),
      },
    )
    expect(result).toEqual([
      { mint: 'A', symbol: 'BONK', reasons: ['big_selling', 'liquidity_drop'] },
      { mint: 'B', symbol: 'WIF', reasons: [] },
    ])
    expect(JSON.parse(store.get('watch:liquidity')!)).toEqual({ A: 50_000, B: 70_000 })
  })
})

describe('watchNotification', () => {
  it('nothing to say when every token is quiet', () => {
    expect(watchNotification([{ mint: 'A', symbol: 'BONK', reasons: [] }])).toBeNull()
  })
  it('one token: opens its check', () => {
    expect(watchNotification([{ mint: 'A', symbol: 'BONK', reasons: ['big_selling'] }])).toEqual({
      titleKey: 'watch.one.title',
      bodyKey: 'watch.reason.big_selling',
      vars: { symbol: 'BONK' },
      url: 'salvio://scan?address=A',
    })
  })
  it('several tokens: one notification that opens the wallet', () => {
    const n = watchNotification([
      { mint: 'A', symbol: 'BONK', reasons: ['big_selling'] },
      { mint: 'B', symbol: 'WIF', reasons: ['holders_leaving'] },
    ])
    expect(n).toEqual({
      titleKey: 'watch.many.title',
      bodyKey: 'watch.many.body',
      vars: { count: 2, symbols: 'BONK, WIF' },
      url: 'salvio://wallet',
    })
  })
})
