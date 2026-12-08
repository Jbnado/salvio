import { afterEach, describe, expect, it, vi } from 'vitest'
import app from '../src/index'
import { BONK, makeEnv } from './helpers'

const CG = 'https://pro-api.coingecko.com/api/v3'
const SOL = 'So11111111111111111111111111111111111111112'
const NEWT = 'NEWtokenAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAApump'
const POOL = 'PooLAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA'

function mockFetch(route: (url: string) => Response | undefined) {
  return vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url
    const res = route(url)
    if (!res) throw new Error(`Unexpected request: ${url}`)
    return res
  })
}
afterEach(() => vi.restoreAllMocks())

const token = (address: string, symbol: string) => ({
  id: `solana_${address}`,
  type: 'token',
  attributes: { address, symbol, name: `${symbol} coin`, image_url: 'missing.png' },
})
const pool = (address: string, base: string, attrs: Record<string, unknown>, network = 'solana') => ({
  id: `${network}_${address}`,
  type: 'pool',
  attributes: { address, ...attrs },
  relationships: { base_token: { data: { id: `${network}_${base}` } }, quote_token: { data: { id: `solana_${SOL}` } } },
})

describe('GET /v1/fx', () => {
  it('turns BTC-based rates into "1 USD = x" for the currencies the app offers', async () => {
    mockFetch((u) =>
      u === `${CG}/exchange_rates`
        ? Response.json({
            rates: {
              btc: { name: 'Bitcoin', unit: 'BTC', value: 1, type: 'crypto' },
              usd: { name: 'US Dollar', unit: '$', value: 100000, type: 'fiat' },
              brl: { name: 'Brazil Real', unit: 'R$', value: 550000, type: 'fiat' },
              eur: { name: 'Euro', unit: '€', value: 90000, type: 'fiat' },
            },
          })
        : undefined,
    )
    const res = await app.request('/v1/fx', {}, makeEnv())
    expect(res.status).toBe(200)
    const body: any = await res.json()
    expect(body.rates.usd).toEqual({ unit: '$', perUsd: 1 })
    expect(body.rates.brl).toEqual({ unit: 'R$', perUsd: 5.5 })
    expect(body.rates.eur.perUsd).toBeCloseTo(0.9, 9)
    expect(body.rates.btc).toBeUndefined() // fiat only
  })
})

describe('GET /v1/search', () => {
  it('finds Solana tokens by name, one entry per token (deepest pool), other chains dropped', async () => {
    mockFetch((u) =>
      u === `${CG}/onchain/search/pools?query=bonk&include=base_token`
        ? Response.json({
            data: [
              pool('p1', BONK, {
                reserve_in_usd: '1000',
                base_token_price_usd: '0.00002',
                price_change_percentage: { h24: '1.5' },
              }),
              pool('p2', BONK, {
                reserve_in_usd: '9000000',
                base_token_price_usd: '0.000021',
                price_change_percentage: { h24: '-2' },
              }),
              pool('p3', '0xabc', { reserve_in_usd: '5' }, 'eth'),
            ],
            included: [token(BONK, 'Bonk')],
          })
        : undefined,
    )
    const res = await app.request('/v1/search?q=BONK', {}, makeEnv())
    expect(res.status).toBe(200)
    expect(((await res.json()) as any).tokens).toEqual([
      {
        address: BONK,
        symbol: 'Bonk',
        name: 'Bonk coin',
        imageUrl: null,
        priceUsd: 0.000021,
        liquidityUsd: 9000000,
        change24hPct: -2,
        createdAt: null,
      },
    ])
  })

  it('rejects an empty or huge query', async () => {
    expect((await app.request('/v1/search?q=', {}, makeEnv())).status).toBe(400)
    expect((await app.request(`/v1/search?q=${'a'.repeat(60)}`, {}, makeEnv())).status).toBe(400)
  })
})

describe('GET /v1/radar', () => {
  it('lists tokens launched just now with what a quick check needs, skipping SOL/USDC as the base', async () => {
    const created = new Date(Date.now() - 30 * 60_000).toISOString()
    mockFetch((u) =>
      u === `${CG}/onchain/networks/solana/new_pools?include=base_token&include_gt_community_data=true`
        ? Response.json({
            data: [
              pool(POOL, NEWT, {
                pool_created_at: created,
                reserve_in_usd: '4200',
                fdv_usd: '9000',
                base_token_price_usd: '0.0001',
                price_change_percentage: { h1: '35' },
                transactions: { h1: { buys: 40, sells: 12 } },
                community_sus_report: 2,
              }),
              pool('p9', SOL, { pool_created_at: created }),
            ],
            included: [token(NEWT, 'NEWT'), token(SOL, 'SOL')],
          })
        : undefined,
    )
    const res = await app.request('/v1/radar', {}, makeEnv())
    expect(res.status).toBe(200)
    const { tokens } = (await res.json()) as any
    expect(tokens).toHaveLength(1)
    expect(tokens[0]).toEqual({
      address: NEWT,
      symbol: 'NEWT',
      name: 'NEWT coin',
      imageUrl: null,
      poolAddress: POOL,
      createdAt: created,
      priceUsd: 0.0001,
      liquidityUsd: 4200,
      fdvUsd: 9000,
      change1hPct: 35,
      buys1h: 40,
      sells1h: 12,
      susReports: 2,
    })
  })
})

describe('GET /v1/trending', () => {
  it('most searched Solana tokens first, topped up with the pools trading hardest on Solana', async () => {
    mockFetch((u) => {
      if (u === `${CG}/onchain/pools/trending_search?pools=10&include=base_token`)
        return Response.json({
          data: [pool('p1', BONK, { reserve_in_usd: '500' }), pool('p2', '0xdef', {}, 'eth')],
          included: [token(BONK, 'Bonk')],
        })
      if (u === `${CG}/onchain/networks/solana/trending_pools?include=base_token`)
        return Response.json({
          data: [
            pool('p3', BONK, { reserve_in_usd: '9' }),
            pool('p4', NEWT, { base_token_price_usd: '0.5', pool_created_at: '2026-12-07T01:00:00Z' }),
          ],
          included: [token(BONK, 'Bonk'), token(NEWT, 'NEWT')],
        })
      return undefined
    })
    const res = await app.request('/v1/trending', {}, makeEnv())
    const { tokens } = (await res.json()) as any
    expect(tokens.map((t: { address: string }) => t.address)).toEqual([BONK, NEWT])
    expect(tokens[1].priceUsd).toBe(0.5)
    // the 24h change of a pool younger than a day is measured from its launch, so the app needs its age
    expect(tokens[1].createdAt).toBe('2026-12-07T01:00:00Z')
  })
})

describe('GET /v1/gainers', () => {
  it('the five biggest 24h risers among the busiest Solana pools, skipping thin pools, SOL, stablecoins and fallers', async () => {
    const USDC = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v'
    const mints = ['Aaa', 'Bbb', 'Ccc', 'Ddd', 'Eee', 'Fff', 'Thin', 'Down'].map((m) => m.padEnd(44, '1'))
    const [a, b, c, d, e, f, thin, down] = mints
    const deep = (pct: string) => ({
      reserve_in_usd: '2000000',
      base_token_price_usd: '1.5',
      price_change_percentage: { h24: pct },
    })
    mockFetch((u) => {
      if (u === `${CG}/onchain/networks/solana/pools?sort=h24_volume_usd_desc&include=base_token&page=1`)
        return Response.json({
          data: [
            pool('s', SOL, deep('90')),
            pool('u', USDC, deep('80')),
            pool('a', a, deep('5')),
            pool('b', b, deep('40')),
            pool('thin', thin, { ...deep('500'), reserve_in_usd: '20000' }),
            pool('down', down, deep('-12')),
          ],
          included: [
            token(SOL, 'SOL'),
            token(USDC, 'USDC'),
            token(a, 'A'),
            token(b, 'B'),
            token(thin, 'THIN'),
            token(down, 'DOWN'),
          ],
        })
      if (u === `${CG}/onchain/networks/solana/pools?sort=h24_volume_usd_desc&include=base_token&page=2`)
        return Response.json({
          data: [
            pool('c', c, deep('30')),
            pool('d', d, deep('20')),
            pool('e', e, deep('10')),
            pool('f', f, deep('1')),
            pool('b2', b, { ...deep('7'), reserve_in_usd: '10' }),
          ],
          included: [token(c, 'C'), token(d, 'D'), token(e, 'E'), token(f, 'F'), token(b, 'B')],
        })
      return undefined
    })
    const res = await app.request('/v1/gainers', {}, makeEnv())
    const { tokens } = (await res.json()) as any
    expect(tokens.map((t: { symbol: string }) => t.symbol)).toEqual(['B', 'C', 'D', 'E', 'A'])
    expect(tokens[0]).toMatchObject({ address: b, priceUsd: 1.5, change24hPct: 40, liquidityUsd: 2000000 })
  })
})

describe('GET /v1/chart/:address', () => {
  it("charts the token's deepest pool, oldest point first", async () => {
    mockFetch((u) => {
      if (u === `${CG}/onchain/networks/solana/tokens/${BONK}/pools`)
        return Response.json({
          data: [
            pool('small', BONK, { reserve_in_usd: '10' }),
            pool(POOL, BONK, { reserve_in_usd: '5000000', pool_created_at: '2024-01-01T00:00:00Z' }),
          ],
        })
      if (u === `${CG}/onchain/networks/solana/pools/${POOL}/ohlcv/hour?aggregate=4&limit=42`)
        return Response.json({
          data: {
            attributes: {
              ohlcv_list: [
                [2000, 1, 1, 1, 2.5, 9],
                [1000, 1, 1, 1, 2, 9],
              ],
            },
          },
        })
      return undefined
    })
    const res = await app.request(`/v1/chart/${BONK}?range=7d`, {}, makeEnv())
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({
      points: [
        { t: 1000, usd: 2 },
        { t: 2000, usd: 2.5 },
      ],
      createdAt: '2024-01-01T00:00:00Z',
    })
  })

  it('rejects an unknown range', async () => {
    expect((await app.request(`/v1/chart/${BONK}?range=5y`, {}, makeEnv())).status).toBe(400)
  })
})
