import { afterEach, describe, expect, it, vi } from 'vitest'
import app from '../src/index'
import { BLUE_CHIPS, HISTORY_COINS } from '../src/live'
import { BONK, makeEnv } from './helpers'

const CG = 'https://pro-api.coingecko.com/api/v3'
const TOK = `${CG}/onchain/networks/solana/tokens`

type Route = (url: string) => Response | undefined

function mockFetch(route: Route) {
  return vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url
    const res = route(url)
    if (!res) throw new Error(`Unexpected request: ${url}`)
    return res
  })
}

afterEach(() => {
  vi.restoreAllMocks()
})

const holdersChart = {
  data: {
    attributes: {
      token_holders_list: [
        ['2026-11-29T00:00:00Z', 1000],
        ['2026-12-02T00:00:00Z', 950],
        ['2026-12-06T00:00:00Z', 900],
      ],
    },
  },
}
const topHolders = {
  data: {
    attributes: {
      holders: [
        { rank: 1, address: 'A', label: null, amount: '1', percentage: '10.3951', value: '1' },
        { rank: 2, address: 'B', label: null, amount: '1', percentage: '9.4', value: '1' },
      ],
    },
  },
}
const trades = {
  data: [
    { attributes: { kind: 'sell', volume_in_usd: '2000.5' } },
    { attributes: { kind: 'sell', volume_in_usd: '1000' } },
    { attributes: { kind: 'buy', volume_in_usd: '1500' } },
  ],
}

function signalRoutes(fail: Partial<Record<'holders' | 'top' | 'trades', boolean>> = {}): Route {
  return (url) => {
    if (url === `${TOK}/${BONK}/holders_chart?days=7`)
      return fail.holders ? new Response('{}', { status: 500 }) : Response.json(holdersChart)
    if (url === `${TOK}/${BONK}/top_holders`)
      return fail.top ? new Response('{}', { status: 500 }) : Response.json(topHolders)
    if (url === `${TOK}/${BONK}/trades?trade_volume_in_usd_greater_than=1000`)
      return fail.trades ? new Response('{}', { status: 500 }) : Response.json(trades)
    return undefined
  }
}

describe('GET /v1/signals/:address', () => {
  it('summarizes holder trend, top holder and big trades', async () => {
    mockFetch(signalRoutes())
    const res = await app.request(`/v1/signals/${BONK}`, {}, makeEnv())
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({
      holdersNow: 900,
      holdersChange7dPct: -10,
      topHolderPct: 10.3951,
      bigBuys: 1,
      bigSells: 2,
      bigBuyUsd: 1500,
      bigSellUsd: 3000.5,
    })
  })

  it('keeps the parts that loaded when one source fails', async () => {
    mockFetch(signalRoutes({ trades: true }))
    const body: any = await (await app.request(`/v1/signals/${BONK}`, {}, makeEnv())).json()
    expect(body).toMatchObject({ holdersNow: 900, topHolderPct: 10.3951, bigBuys: null, bigSells: null })
  })

  it('returns 502 when every source fails', async () => {
    mockFetch(signalRoutes({ holders: true, top: true, trades: true }))
    const res = await app.request(`/v1/signals/${BONK}`, {}, makeEnv())
    expect(res.status).toBe(502)
  })

  it('caches for 10 minutes', async () => {
    const spy = mockFetch(signalRoutes())
    const env = makeEnv()
    await app.request(`/v1/signals/${BONK}`, {}, env)
    await app.request(`/v1/signals/${BONK}`, {}, env)
    expect(spy).toHaveBeenCalledTimes(3)
  })

  it('rejects a bad address', async () => {
    mockFetch(() => undefined)
    expect((await app.request('/v1/signals/abc!', {}, makeEnv())).status).toBe(400)
  })
})

describe('GET /v1/history/:coin', () => {
  it('returns daily prices for an allowed coin', async () => {
    mockFetch((url) =>
      url === `${CG}/coins/bonk/market_chart?vs_currency=usd&days=365&interval=daily`
        ? Response.json({
            prices: [
              [1, 0.5],
              [2, 1],
            ],
            market_caps: [],
            total_volumes: [],
          })
        : undefined,
    )
    const res = await app.request('/v1/history/bonk', {}, makeEnv())
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({
      coin: 'bonk',
      prices: [
        [1, 0.5],
        [2, 1],
      ],
    })
  })

  it('only serves the coins the lessons use', async () => {
    mockFetch(() => undefined)
    expect(HISTORY_COINS).toContain('solana')
    expect((await app.request('/v1/history/shitcoin', {}, makeEnv())).status).toBe(400)
  })
})

const hot = (n: number) => `Hot${n}`.padEnd(32, 'x')

function quizRoutes(): Route {
  return (url) => {
    if (url === `${CG}/onchain/networks/solana/trending_pools?page=1&include=base_token`)
      return Response.json({
        data: [0, 1, 2, 3, 4, 5].map((n) => ({ relationships: { base_token: { data: { id: `solana_${hot(n)}` } } } })),
      })
    const m = url.match(/tokens\/([^/]+)\/(info|pools)/)
    if (!m) return undefined
    const [, address, kind] = m
    if (address === hot(5)) return new Response('{}', { status: 500 })
    if (kind === 'info')
      return Response.json({
        data: {
          attributes: {
            address,
            name: `Name ${address}`,
            symbol: 'SYM',
            image_url: 'https://img/x.png',
            mint_authority: 'no',
            freeze_authority: 'no',
            gt_score: 60,
          },
        },
      })
    return Response.json({
      data: [
        {
          attributes: {
            reserve_in_usd: '50000',
            pool_created_at: new Date(Date.now() - 2 * 86_400_000).toISOString(),
            price_change_percentage: { h24: '312.5' },
            volume_usd: { h24: '880000' },
            transactions: { h24: { buys: 900, sells: 400 } },
          },
        },
      ],
    })
  }
}

describe('GET /v1/quiz', () => {
  it('mixes trending tokens with blue chips, each with its hype numbers and risk data', async () => {
    mockFetch(quizRoutes())
    vi.spyOn(Math, 'random').mockReturnValue(0)
    const res = await app.request('/v1/quiz', {}, makeEnv())
    expect(res.status).toBe(200)
    const { tokens } = (await res.json()) as { tokens: any[] }
    const trending = tokens.filter((t) => t.address.startsWith('Hot'))
    const chips = tokens.filter((t) => BLUE_CHIPS.includes(t.address))
    expect(trending.length).toBe(4)
    expect(chips.length).toBe(2)
    expect(tokens[0]).toMatchObject({
      symbol: 'SYM',
      imageUrl: 'https://img/x.png',
      change24hPct: 312.5,
      volume24hUsd: 880000,
      buys24h: 900,
      sells24h: 400,
      risk: { liquidityUsd: 50000, poolAgeDays: 2, mintAuthority: false, gtScore: 60 },
    })
  })

  it('caches the round', async () => {
    const spy = mockFetch(quizRoutes())
    const env = makeEnv()
    await app.request('/v1/quiz', {}, env)
    const calls = spy.mock.calls.length
    await app.request('/v1/quiz', {}, env)
    expect(spy.mock.calls.length).toBe(calls)
  })
})
