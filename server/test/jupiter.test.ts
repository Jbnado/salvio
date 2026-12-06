import { afterEach, describe, expect, it, vi } from 'vitest';
import app from '../src/index';
import { makeEnv } from './helpers';

const SOL = 'So11111111111111111111111111111111111111112';
const USDC = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v';
const USER = 'GNP8LCKqJevCZMXaGYMqEC9FfzaNUgtToJv2yu9Vqsnp';
const JUP = 'https://api.jup.ag/swap/v2';

const quoteFixture = {
  inputMint: SOL,
  outputMint: USDC,
  inAmount: '10000000',
  outAmount: '1350000',
  otherAmountThreshold: '1343250',
  swapMode: 'ExactIn',
  slippageBps: 50,
  priceImpactPct: '0.0123',
  routePlan: [{ swapInfo: { label: 'Raydium' } }, { swapInfo: { label: 'Orca' } }],
  transactionVersion: 0,
};

afterEach(() => vi.restoreAllMocks());

function spyFetch(handler: (url: string, init?: RequestInit) => Response) {
  return vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
    return handler(url, init);
  });
}

const quoteQuery = (slippage = 50) => `/v1/swap/quote?inputMint=${SOL}&outputMint=${USDC}&amount=10000000&slippageBps=${slippage}`;

describe('GET /v1/swap/quote', () => {
  it('normalizes quote (priceImpactPct as percent, joined route labels, raw preserved)', async () => {
    spyFetch(() => Response.json(quoteFixture));
    const res = await app.request(quoteQuery(), {}, makeEnv());
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      inAmount: '10000000',
      outAmount: '1350000',
      priceImpactPct: 1.23,
      slippageBps: 50,
      routeLabel: 'Raydium → Orca',
      raw: quoteFixture,
    });
  });

  it('forwards x-api-key and query params', async () => {
    const spy = spyFetch(() => Response.json(quoteFixture));
    await app.request(quoteQuery(), {}, makeEnv({ JUPITER_API_KEY: 'jup-secret' }));
    const [url, init] = spy.mock.calls[0];
    expect(String(url)).toBe(`${JUP}/quote?inputMint=${SOL}&outputMint=${USDC}&amount=10000000&slippageBps=50`);
    expect(new Headers(init?.headers).get('x-api-key')).toBe('jup-secret');
  });

  it('rejects slippageBps > 300 with 400', async () => {
    const spy = spyFetch(() => Response.json(quoteFixture));
    const res = await app.request(quoteQuery(301), {}, makeEnv());
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: 'slippage_too_high' });
    expect(spy).not.toHaveBeenCalled();
  });

  it('maps upstream 429 to 502 upstream_unavailable', async () => {
    spyFetch(() => new Response('rate limited', { status: 429 }));
    const res = await app.request(quoteQuery(), {}, makeEnv());
    expect(res.status).toBe(502);
    expect(await res.json()).toEqual({ error: 'upstream_unavailable' });
  });

  it('maps upstream 400 (no route / not tradable) to 422 no_route', async () => {
    spyFetch(() => new Response('{"error":"no route"}', { status: 400 }));
    const res = await app.request(quoteQuery(), {}, makeEnv());
    expect(res.status).toBe(422);
    expect(await res.json()).toEqual({ error: 'no_route' });
  });
});

describe('POST /v1/swap/tx', () => {
  it('posts quoteResponse + taker and returns txBase64', async () => {
    const spy = spyFetch(() => Response.json({ swapTransaction: 'AQID', lastValidBlockHeight: 1 }));
    const res = await app.request(
      '/v1/swap/tx',
      { method: 'POST', body: JSON.stringify({ quote: quoteFixture, userPublicKey: USER }), headers: { 'content-type': 'application/json' } },
      makeEnv(),
    );
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ txBase64: 'AQID', lastValidBlockHeight: 1 });
    const [url, init] = spy.mock.calls[0];
    expect(String(url)).toBe(`${JUP}/swap`);
    expect(JSON.parse(String(init?.body))).toEqual({ quoteResponse: quoteFixture, taker: USER });
  });

  it('returns 502 when Jupiter answers without a transaction', async () => {
    spyFetch(() => Response.json({ error: 'something' }));
    const res = await app.request(
      '/v1/swap/tx',
      { method: 'POST', body: JSON.stringify({ quote: quoteFixture, userPublicKey: USER }), headers: { 'content-type': 'application/json' } },
      makeEnv(),
    );
    expect(res.status).toBe(502);
  });

  it('rejects invalid userPublicKey', async () => {
    const res = await app.request(
      '/v1/swap/tx',
      { method: 'POST', body: JSON.stringify({ quote: quoteFixture, userPublicKey: 'nope' }), headers: { 'content-type': 'application/json' } },
      makeEnv(),
    );
    expect(res.status).toBe(400);
  });
});
