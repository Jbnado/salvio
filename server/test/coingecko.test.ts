import { afterEach, describe, expect, it, vi } from 'vitest'
import app from '../src/index'
import { BONK, makeEnv } from './helpers'

const CG = 'https://pro-api.coingecko.com/api/v3'

const infoFixture = {
  data: {
    id: `solana_${BONK}`,
    type: 'token',
    attributes: {
      address: BONK,
      name: 'Bonk',
      symbol: 'BONK',
      gt_score: 72.7,
      holders: { count: 100, distribution_percentage: { top_10: '32.95', rest: '67.05' } },
      mint_authority: 'no',
      freeze_authority: 'yes',
      is_honeypot: 'unknown',
    },
  },
}

const tenDaysAgo = () => new Date(Date.now() - 10 * 86_400_000).toISOString()
const poolsFixture = () => ({
  data: [
    {
      id: 'p1',
      attributes: { reserve_in_usd: '5000', pool_created_at: new Date(Date.now() - 400 * 86_400_000).toISOString() },
    },
    { id: 'p2', attributes: { reserve_in_usd: '120000', pool_created_at: tenDaysAgo() } },
  ],
})

type Route = (url: string, init?: RequestInit) => Response | undefined

function mockFetch(route: Route) {
  return vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url
    const res = route(url, init)
    if (!res) throw new Error(`Unexpected request: ${url}`)
    return res
  })
}

function riskRoutes(status = 200): Route {
  return (url) => {
    if (url === `${CG}/onchain/networks/solana/tokens/${BONK}/info`)
      return status === 200 ? Response.json(infoFixture) : new Response('{}', { status })
    if (url.startsWith(`${CG}/onchain/networks/solana/tokens/${BONK}/pools`))
      return status === 200 ? Response.json(poolsFixture()) : new Response('{}', { status })
    return undefined
  }
}

afterEach(() => {
  vi.restoreAllMocks()
  vi.useRealTimers()
})

describe('GET /v1/risk/:address', () => {
  it('maps token info + pools to TokenRiskInput', async () => {
    mockFetch(riskRoutes())
    const res = await app.request(`/v1/risk/${BONK}`, {}, makeEnv())
    expect(res.status).toBe(200)
    expect(await res.json()).toMatchObject({
      address: BONK,
      symbol: 'BONK',
      name: 'Bonk',
      mintAuthority: false,
      freezeAuthority: true,
      top10Pct: 32.95,
      gtScore: 72.7,
      isHoneypot: null,
      liquidityUsd: 120000,
      poolAgeDays: 10,
    })
  })

  it('returns 400 for non-base58 address', async () => {
    const spy = mockFetch(() => undefined)
    const res = await app.request('/v1/risk/abc!', {}, makeEnv())
    expect(res.status).toBe(400)
    expect(await res.json()).toEqual({ error: 'invalid_address' })
    expect(spy).not.toHaveBeenCalled()
  })

  it('returns 404 token_not_found when upstream 404', async () => {
    mockFetch(riskRoutes(404))
    const res = await app.request(`/v1/risk/${BONK}`, {}, makeEnv())
    expect(res.status).toBe(404)
    expect(await res.json()).toEqual({ error: 'token_not_found' })
  })

  it('serves stale cache on upstream 429', async () => {
    const env = makeEnv()
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-12-06T10:00:00Z'))
    mockFetch(riskRoutes())
    const first = await app.request(`/v1/risk/${BONK}`, {}, env)
    expect(first.status).toBe(200)

    vi.restoreAllMocks()
    vi.setSystemTime(new Date('2026-12-06T11:00:00Z')) // past the 600s TTL
    mockFetch(riskRoutes(429))
    const second = await app.request(`/v1/risk/${BONK}`, {}, env)
    expect(second.status).toBe(200)
    expect(await second.json()).toMatchObject({ symbol: 'BONK', stale: true })
  })

  it('returns 502 upstream_unavailable on 5xx with empty cache', async () => {
    mockFetch(riskRoutes(503))
    const res = await app.request(`/v1/risk/${BONK}`, {}, makeEnv())
    expect(res.status).toBe(502)
    expect(await res.json()).toEqual({ error: 'upstream_unavailable' })
  })

  it('sends x-cg-pro-api-key from env', async () => {
    const spy = mockFetch(riskRoutes())
    await app.request(`/v1/risk/${BONK}`, {}, makeEnv({ COINGECKO_API_KEY: 'secret-123' }))
    const headers = new Headers(spy.mock.calls[0][1]?.headers)
    expect(headers.get('x-cg-pro-api-key')).toBe('secret-123')
  })
})

describe('GET /v1/tokens', () => {
  it('returns TokenSnapshot list from multi endpoint with top pool 24h change', async () => {
    mockFetch((url) => {
      if (url.startsWith(`${CG}/onchain/networks/solana/tokens/multi/${BONK}`))
        return Response.json({
          data: [
            {
              id: `solana_${BONK}`,
              attributes: {
                address: BONK,
                name: 'Bonk',
                symbol: 'BONK',
                image_url: 'https://img/bonk.png',
                price_usd: '0.00002',
              },
              relationships: { top_pools: { data: [{ id: 'solana_pool1' }] } },
            },
          ],
          included: [{ id: 'solana_pool1', attributes: { price_change_percentage: { h24: '-4.5' } } }],
        })
      return undefined
    })
    const res = await app.request(`/v1/tokens?addresses=${BONK}`, {}, makeEnv())
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({
      tokens: [
        {
          address: BONK,
          symbol: 'BONK',
          name: 'Bonk',
          imageUrl: 'https://img/bonk.png',
          priceUsd: 0.00002,
          change24hPct: -4.5,
        },
      ],
    })
  })

  it('rejects more than 30 addresses', async () => {
    const many = Array.from({ length: 31 }, () => BONK).join(',')
    const res = await app.request(`/v1/tokens?addresses=${many}`, {}, makeEnv())
    expect(res.status).toBe(400)
  })
})
