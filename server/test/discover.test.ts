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
  it('lists the real coins CoinGecko ranks for the name first, then pools, so look-alikes never bury the real one', async () => {
    const USDC = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v'
    const FAKE = 'USDC2yom19PGXYCNYSbj7K5je9shQLQ7wfDkcdXyqeB'
    mockFetch((u) => {
      if (u === `${CG}/coins/list?include_platform=true`)
        return Response.json([
          { id: 'usd-coin', symbol: 'usdc', platforms: { solana: USDC } },
          { id: 'bridged-usdc-eth', symbol: 'usdc', platforms: { ethereum: '0x1' } },
        ])
      if (u === `${CG}/search?query=usdc`)
        return Response.json({
          coins: [
            { id: 'usd-coin', name: 'USDC', symbol: 'USDC', market_cap_rank: 7 },
            { id: 'bridged-usdc-eth', name: 'Bridged USDC', symbol: 'USDC', market_cap_rank: 900 },
          ],
        })
      if (u === `${CG}/coins/markets?vs_currency=usd&ids=usd-coin&price_change_percentage=24h`)
        return Response.json([
          {
            id: 'usd-coin',
            symbol: 'usdc',
            name: 'USDC',
            image: 'https://img/usdc.png',
            current_price: 1,
            price_change_percentage_24h: 0.01,
          },
        ])
      if (u === `${CG}/onchain/search/pools?query=usdc&include=base_token`)
        return Response.json({
          data: [
            pool('p1', FAKE, { reserve_in_usd: '207936106', base_token_price_usd: '1.002' }),
            pool('p2', USDC, { reserve_in_usd: '5000000', base_token_price_usd: '1' }),
          ],
          included: [token(FAKE, 'USDC-SOL'), token(USDC, 'USDC')],
        })
      return undefined
    })
    const res = await app.request('/v1/search?q=usdc', {}, makeEnv())
    const { tokens } = (await res.json()) as any
    expect(tokens.map((t: { address: string }) => t.address)).toEqual([USDC, FAKE])
    expect(tokens[0]).toMatchObject({
      symbol: 'USDC',
      name: 'USDC',
      imageUrl: 'https://img/usdc.png',
      priceUsd: 1,
      liquidityUsd: null,
      change24hPct: 0.01,
    })
  })

  it('finds Solana tokens by name, one entry per token (deepest pool), other chains dropped', async () => {
    mockFetch((u) =>
      u === `${CG}/coins/list?include_platform=true`
        ? Response.json([])
        : u === `${CG}/search?query=bonk`
          ? Response.json({ coins: [] })
          : u === `${CG}/onchain/search/pools?query=bonk&include=base_token`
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
  const MEGA = `${CG}/onchain/pools/megafilter?networks=solana&sort=h6_trending&reserve_in_usd_min=50000&pool_created_hour_min=24&include=base_token&page=1`
  const SOL = 'So11111111111111111111111111111111111111112'

  it("asks CoinGecko's megafilter for Solana pools trending now, with real liquidity and at least a day old", async () => {
    const seen: string[] = []
    mockFetch((u) => {
      seen.push(u)
      return u === MEGA
        ? Response.json({
            data: [pool('p1', BONK, { base_token_price_usd: '0.00002', reserve_in_usd: '90000' })],
            included: [token(BONK, 'Bonk')],
          })
        : undefined
    })
    const res = await app.request('/v1/trending', {}, makeEnv())
    const { tokens } = (await res.json()) as any
    expect(seen).toEqual([MEGA])
    expect(tokens).toHaveLength(1)
    expect(tokens[0]).toMatchObject({ address: BONK, priceUsd: 0.00002, liquidityUsd: 90000 })
  })

  it('keeps trending order, one entry per token from its deepest pool, and drops SOL and tokens with no price', async () => {
    mockFetch((u) =>
      u === MEGA
        ? Response.json({
            data: [
              pool('p1', NEWT, { base_token_price_usd: '0.5', reserve_in_usd: '60000' }),
              pool('p2', SOL, { base_token_price_usd: '150', reserve_in_usd: '9000000' }),
              pool('p3', BONK, { base_token_price_usd: '0.00002', reserve_in_usd: '70000' }),
              pool('p4', NEWT, { base_token_price_usd: '0.51', reserve_in_usd: '800000' }),
              pool('p5', 'NoPrice1111111111111111111111111111111111111', { reserve_in_usd: '75000' }),
            ],
            included: [token(NEWT, 'NEWT'), token(BONK, 'Bonk'), token(SOL, 'SOL')],
          })
        : undefined,
    )
    const { tokens } = (await (await app.request('/v1/trending', {}, makeEnv())).json()) as any
    expect(tokens.map((t: { address: string }) => t.address)).toEqual([NEWT, BONK])
    expect(tokens[0].liquidityUsd).toBe(800000)
  })
})

describe('GET /v1/gainers', () => {
  it('the five biggest 24h movers among established Solana coins, skipping small caps, stablecoins and coins with no Solana mint', async () => {
    const USDC = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v'
    const coin = (id: string, change: number, extra: Record<string, unknown> = {}) => ({
      id,
      symbol: id.slice(0, 3),
      name: `${id} coin`,
      image: `https://img/${id}.png`,
      current_price: 2,
      market_cap: 900_000_000,
      price_change_percentage_24h: change,
      ...extra,
    })
    const mint = (id: string) => `${id}`.padEnd(44, 'M')
    const ids = ['aaa', 'bbb', 'ccc', 'ddd', 'eee', 'fff', 'tiny', 'nomint', 'usdc', 'peg']
    mockFetch((u) => {
      if (u === `${CG}/coins/list?include_platform=true`)
        return Response.json(
          ids
            .filter((id) => id !== 'nomint')
            .map((id) => ({
              id,
              symbol: id,
              platforms: { solana: id === 'usdc' ? USDC : mint(id), ethereum: '0xabc' },
            }))
            .concat([{ id: 'eth-only', symbol: 'e', platforms: { ethereum: '0x1' } } as any]),
        )
      if (
        u ===
        `${CG}/coins/markets?vs_currency=usd&category=solana-ecosystem&order=volume_desc&per_page=100&page=1&price_change_percentage=24h`
      )
        return Response.json([
          coin('usdc', 0.1, { current_price: 1 }),
          coin('peg', 0.05, { current_price: 0.999 }),
          coin('aaa', -4),
          coin('bbb', 12),
          coin('tiny', 300, { market_cap: 3_000_000 }),
          coin('nomint', 90),
          coin('ccc', 8),
          coin('ddd', 3),
          coin('eee', -1),
          coin('fff', -9),
        ])
      return undefined
    })
    const res = await app.request('/v1/gainers', {}, makeEnv())
    const { tokens } = (await res.json()) as any
    // on a red day the list still shows the five best, falling ones in red: the widget never goes blank
    expect(tokens.map((t: { symbol: string }) => t.symbol)).toEqual(['BBB', 'CCC', 'DDD', 'EEE', 'AAA'])
    expect(tokens[0]).toMatchObject({
      address: mint('bbb'),
      priceUsd: 2,
      change24hPct: 12,
      imageUrl: 'https://img/bbb.png',
    })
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
