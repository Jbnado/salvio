import { afterEach, describe, expect, it, vi } from 'vitest'
import app from '../src/index'
import { describeRoute } from '../src/jupiter'
import { makeEnv } from './helpers'

const SOL = 'So11111111111111111111111111111111111111112'
const USDC = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v'
const USER = 'GNP8LCKqJevCZMXaGYMqEC9FfzaNUgtToJv2yu9Vqsnp'
const JUP = 'https://api.jup.ag/swap/v2'

const quoteFixture = {
  inputMint: SOL,
  outputMint: USDC,
  inAmount: '10000000',
  outAmount: '1350000',
  otherAmountThreshold: '1343250',
  swapMode: 'ExactIn',
  slippageBps: 50,
  priceImpactPct: '0.0123',
  routePlan: [
    { bps: 3000, swapInfo: { label: 'Raydium', inputMint: SOL, outputMint: USDC } },
    { bps: 7000, swapInfo: { label: 'Orca', inputMint: SOL, outputMint: USDC } },
  ],
  transactionVersion: 0,
}

afterEach(() => vi.restoreAllMocks())

function spyFetch(handler: (url: string, init?: RequestInit) => Response) {
  return vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url
    return handler(url, init)
  })
}

const quoteQuery = (slippage = 50) =>
  `/v1/swap/quote?inputMint=${SOL}&outputMint=${USDC}&amount=10000000&slippageBps=${slippage}`

describe('GET /v1/swap/quote', () => {
  it('normalizes quote (priceImpactPct as percent, joined route labels, raw preserved)', async () => {
    spyFetch(() => Response.json(quoteFixture))
    const res = await app.request(quoteQuery(), {}, makeEnv())
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({
      inAmount: '10000000',
      outAmount: '1350000',
      priceImpactPct: 1.23,
      slippageBps: 50,
      routeLabel: 'Orca 70% · Raydium 30%',
      raw: quoteFixture,
    })
  })

  it('forwards x-api-key and query params', async () => {
    const spy = spyFetch(() => Response.json(quoteFixture))
    await app.request(quoteQuery(), {}, makeEnv({ JUPITER_API_KEY: 'jup-secret' }))
    const [url, init] = spy.mock.calls[0]
    expect(String(url)).toBe(`${JUP}/quote?inputMint=${SOL}&outputMint=${USDC}&amount=10000000&slippageBps=50`)
    expect(new Headers(init?.headers).get('x-api-key')).toBe('jup-secret')
  })

  it('rejects slippageBps > 300 with 400', async () => {
    const spy = spyFetch(() => Response.json(quoteFixture))
    const res = await app.request(quoteQuery(301), {}, makeEnv())
    expect(res.status).toBe(400)
    expect(await res.json()).toEqual({ error: 'slippage_too_high' })
    expect(spy).not.toHaveBeenCalled()
  })

  it('maps upstream 429 to 502 upstream_unavailable', async () => {
    spyFetch(() => new Response('rate limited', { status: 429 }))
    const res = await app.request(quoteQuery(), {}, makeEnv())
    expect(res.status).toBe(502)
    expect(await res.json()).toEqual({ error: 'upstream_unavailable' })
  })

  it('maps upstream 400 (no route / not tradable) to 422 no_route', async () => {
    spyFetch(() => new Response('{"error":"no route"}', { status: 400 }))
    const res = await app.request(quoteQuery(), {}, makeEnv())
    expect(res.status).toBe(422)
    expect(await res.json()).toEqual({ error: 'no_route' })
  })
})

describe('POST /v1/swap/tx', () => {
  it('posts quoteResponse + taker and returns txBase64', async () => {
    const spy = spyFetch(() => Response.json({ swapTransaction: 'AQID', lastValidBlockHeight: 1 }))
    const res = await app.request(
      '/v1/swap/tx',
      {
        method: 'POST',
        body: JSON.stringify({ quote: quoteFixture, userPublicKey: USER }),
        headers: { 'content-type': 'application/json' },
      },
      makeEnv(),
    )
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ txBase64: 'AQID', lastValidBlockHeight: 1 })
    const [url, init] = spy.mock.calls[0]
    expect(String(url)).toBe(`${JUP}/swap`)
    expect(JSON.parse(String(init?.body))).toEqual({ quoteResponse: quoteFixture, taker: USER })
  })

  it('returns 502 when Jupiter answers without a transaction', async () => {
    spyFetch(() => Response.json({ error: 'something' }))
    const res = await app.request(
      '/v1/swap/tx',
      {
        method: 'POST',
        body: JSON.stringify({ quote: quoteFixture, userPublicKey: USER }),
        headers: { 'content-type': 'application/json' },
      },
      makeEnv(),
    )
    expect(res.status).toBe(502)
  })

  it('rejects invalid userPublicKey', async () => {
    const res = await app.request(
      '/v1/swap/tx',
      {
        method: 'POST',
        body: JSON.stringify({ quote: quoteFixture, userPublicKey: 'nope' }),
        headers: { 'content-type': 'application/json' },
      },
      makeEnv(),
    )
    expect(res.status).toBe(400)
  })
})

describe('describeRoute', () => {
  const JUPM = 'JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN'
  const step = (label: string, inputMint: string, outputMint: string, bps?: number, percent?: number) => ({
    bps,
    percent,
    swapInfo: { label, inputMint, outputMint },
  })

  it('shows a split across venues with percentages, biggest first, merging the same venue', () => {
    expect(
      describeRoute(
        [step('Raydium CLMM', SOL, USDC, 1336), step('BisonFi', SOL, USDC, 8385), step('Whirlpool', SOL, USDC, 279)],
        SOL,
        USDC,
      ),
    ).toBe('BisonFi 84% · Raydium CLMM 13% · Whirlpool 3%')
    expect(describeRoute([step('Orca', SOL, USDC, 5000), step('Orca', SOL, USDC, 5000)], SOL, USDC)).toBe('Orca 100%')
  })

  it('describes each path from input to output with its share of the input', () => {
    const BONK = 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263'
    expect(
      describeRoute(
        [step('Raydium CLMM', SOL, BONK, 623), step('BisonFi', SOL, USDC, 9377), step('Scorch', USDC, BONK, 10000)],
        SOL,
        BONK,
      ),
    ).toBe('BisonFi → Scorch 94% · Raydium CLMM 6%')
    expect(
      describeRoute(
        [step('Orca', SOL, JUPM, 10000), step('Meteora', JUPM, USDC, 6000), step('Raydium', JUPM, USDC, 4000)],
        SOL,
        USDC,
      ),
    ).toBe('Orca → Meteora 60% · Orca → Raydium 40%')
  })

  it('falls back to percent, shows <1% for tiny legs, and plain labels without shares', () => {
    expect(
      describeRoute([step('Orca', SOL, USDC, undefined, 99.6), step('Lifinity', SOL, USDC, undefined, 0.4)], SOL, USDC),
    ).toBe('Orca 100% · Lifinity <1%')
    expect(describeRoute([{ swapInfo: { label: 'Orca' } }])).toBe('Orca')
    expect(describeRoute(undefined)).toBe('')
  })
})

describe('GET /v1/swap/compare', () => {
  const q = `/v1/swap/compare?inputMint=${SOL}&outputMint=${USDC}&amount=1000000000`
  const quote = (out: string, label: string) => ({
    ...quoteFixture,
    outAmount: out,
    routePlan: [{ bps: 10000, swapInfo: { label, inputMint: SOL, outputMint: USDC } }],
  })

  it('returns the combined Jupiter quote and one quote per DEX, restricted with dexes=', async () => {
    const spy = spyFetch((url) => {
      const dex = new URL(url).searchParams.get('dexes')
      if (dex === 'Whirlpool') return new Response('no route', { status: 400 })
      return Response.json(
        quote(
          dex === 'Raydium CLMM' ? '135000000' : dex === 'Meteora DLMM' ? '134000000' : '136000000',
          dex ?? 'Hadron',
        ),
      )
    })
    const res = await app.request(q, {}, makeEnv())
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({
      best: { outAmount: '136000000', routeLabel: 'Hadron 100%' },
      dexes: [
        { name: 'Raydium', outAmount: '135000000' },
        { name: 'Orca', outAmount: null },
        { name: 'Meteora', outAmount: '134000000' },
      ],
    })
    expect(spy).toHaveBeenCalledTimes(4)
  })

  it('caches the comparison for a minute', async () => {
    const spy = spyFetch(() => Response.json(quote('1', 'X')))
    const env = makeEnv()
    await app.request(q, {}, env)
    await app.request(q, {}, env)
    expect(spy).toHaveBeenCalledTimes(4)
  })

  it('rejects bad params and fails with 502 when the combined quote fails', async () => {
    expect((await app.request('/v1/swap/compare?inputMint=x&outputMint=y&amount=1', {}, makeEnv())).status).toBe(400)
    spyFetch(() => new Response('boom', { status: 500 }))
    expect((await app.request(q, {}, makeEnv())).status).toBe(502)
  })
})
