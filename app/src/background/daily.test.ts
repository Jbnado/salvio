import { isDailyDue, localDay, notificationContent, runDaily, type DailyDeps } from './daily'
import type { TokenSnapshot } from '../lib/types'

const snap = (address: string, symbol: string, change24hPct: number): TokenSnapshot => ({
  address,
  symbol,
  name: symbol,
  imageUrl: null,
  priceUsd: 1,
  change24hPct,
})

describe('isDailyDue', () => {
  it('is due once per local day after 9:00', () => {
    expect(isDailyDue(null, new Date(2026, 11, 6, 9, 5))).toBe(true)
    expect(isDailyDue(null, new Date(2026, 11, 6, 8, 59))).toBe(false)
    expect(isDailyDue('2026-12-06', new Date(2026, 11, 6, 20, 0))).toBe(false)
    expect(isDailyDue('2026-12-05', new Date(2026, 11, 6, 10, 0))).toBe(true)
  })
  it('formats the local day', () => {
    expect(localDay(new Date(2026, 0, 2, 23, 0))).toBe('2026-01-02')
  })
})

function deps(
  over: Partial<DailyDeps> = {},
): DailyDeps & { store: Map<string, string>; sent: unknown[]; widgets: unknown[] } {
  const store = new Map<string, string>()
  const sent: unknown[] = []
  const widgets: unknown[] = []
  return {
    store,
    sent,
    widgets,
    now: () => new Date(2026, 11, 6, 10, 0),
    getItem: async (k) => store.get(k) ?? null,
    setItem: async (k, v) => void store.set(k, v),
    loadWatchlist: async () => ['a', 'b'],
    fetchWatch: async () => [snap('a', 'SOL', 2), snap('b', 'BONK', -15)],
    fetchHoldings: async () => [],
    fetchSignals: async () => null,
    fetchLiquidity: async () => null,
    notify: async (n) => void sent.push(n),
    updateWidget: async (s) => void widgets.push(s),
    ...over,
  }
}

describe('runDaily', () => {
  it('updates the widget, sends the daily summary and big-move alerts once', async () => {
    const d = deps()
    await runDaily(d)
    expect(d.widgets).toHaveLength(1)
    expect(d.sent).toEqual([
      {
        titleKey: 'daily.watchlist',
        bodyKey: 'daily.watchlist.body',
        vars: { top: 'BONK -15.0%' },
        url: 'salvio://wallet',
      },
      {
        titleKey: 'alert.bigMove.title',
        bodyKey: 'alert.bigMove.body',
        vars: { symbol: 'BONK', change: '-15.0%' },
        url: 'salvio://scan?address=b',
      },
    ])
    await runDaily(d)
    expect(d.sent).toHaveLength(2) // nothing new the same day
    expect(d.widgets).toHaveLength(2) // widget still refreshes
  })

  it('uses the saved wallet when there is one', async () => {
    const d = deps({
      fetchHoldings: async () => [{ mint: 'a', symbol: 'SOL', imageUrl: null, amount: 1, usd: 50, change24hPct: 0 }],
    })
    await d.setItem('owner:mainnet', 'OWNER')
    await runDaily(d)
    expect(d.sent[0]).toMatchObject({ titleKey: 'daily.wallet.flat', vars: { total: '$50.00' } })
  })

  it('the wallet watchdog warns once a day about a held token big wallets are dumping, and saves what it saw', async () => {
    const d = deps({
      fetchHoldings: async () => [
        { mint: 'MEME', symbol: 'MEME', imageUrl: null, amount: 1000, usd: 80, change24hPct: -3 },
      ],
      fetchSignals: async () => ({
        holdersNow: 500,
        holdersChange7dPct: 1,
        topHolderPct: 10,
        bigBuys: 1,
        bigSells: 6,
        bigBuyUsd: 2000,
        bigSellUsd: 30000,
      }),
    })
    await d.setItem('owner:mainnet', 'OWNER')
    await runDaily(d)
    expect(d.sent).toContainEqual({
      titleKey: 'watch.one.title',
      bodyKey: 'watch.reason.big_selling',
      vars: { symbol: 'MEME' },
      url: 'salvio://scan?address=MEME',
    })
    expect(JSON.parse(d.store.get('watch:last')!).results).toEqual([
      { mint: 'MEME', symbol: 'MEME', reasons: ['big_selling'] },
    ])
    const before = d.sent.length
    await runDaily(d)
    expect(d.sent).toHaveLength(before) // not again the same day
  })

  it('no wallet saved: the watchdog checks the watchlist instead', async () => {
    const d = deps()
    await runDaily(d)
    const last = JSON.parse(d.store.get('watch:last')!)
    expect(last.source).toBe('watchlist')
    expect(last.results.map((r: { symbol: string }) => r.symbol)).toEqual(['SOL', 'BONK'])
  })

  it('nothing worth watching anywhere (only SOL): the watchdog stays quiet', async () => {
    const SOL = 'So11111111111111111111111111111111111111112'
    const d = deps({
      fetchWatch: async () => [snap(SOL, 'SOL', 1)],
      fetchSignals: async () => {
        throw new Error('should not be called')
      },
    })
    await runDaily(d)
    expect(d.store.has('watch:last')).toBe(false)
  })

  it('keeps going when the network fails', async () => {
    const d = deps({
      fetchWatch: async () => {
        throw new Error('offline')
      },
    })
    await expect(runDaily(d)).resolves.toBeUndefined()
    expect(d.sent).toEqual([])
  })
})

describe('notificationContent', () => {
  it('credits CoinGecko on every notification, since all of them carry its data', () => {
    const tr = (key: string, vars?: Record<string, string | number>) => (vars ? `${key}:${vars.symbol}` : key)
    expect(
      notificationContent(
        { titleKey: 'alert.bigMove.title', bodyKey: 'alert.bigMove.body', vars: { symbol: 'BONK' }, url: 'salvio://x' },
        tr,
      ),
    ).toEqual({
      title: 'alert.bigMove.title:BONK',
      body: 'alert.bigMove.body:BONK',
      subtitle: 'attribution.coingecko',
      data: { url: 'salvio://x' },
    })
  })
})
