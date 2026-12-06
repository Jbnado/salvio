import { getRisk, getSeeker, getSwapTx, getTokens, requestFaucet } from './api';

const BONK = 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263';

beforeEach(() => {
  process.env.EXPO_PUBLIC_API_URL = 'https://api.test';
});
afterEach(() => jest.restoreAllMocks());

function mockFetch(status: number, body: unknown) {
  return jest.spyOn(global, 'fetch').mockResolvedValue(new Response(JSON.stringify(body), { status }) as any);
}

describe('api client', () => {
  it('getRisk returns null on 404', async () => {
    mockFetch(404, { error: 'token_not_found' });
    expect(await getRisk(BONK)).toBeNull();
  });

  it('getRisk returns null on 400', async () => {
    mockFetch(400, { error: 'invalid_address' });
    expect(await getRisk('bad')).toBeNull();
  });

  it('getRisk calls the configured base url', async () => {
    const spy = mockFetch(200, { address: BONK, symbol: 'BONK' });
    expect(await getRisk(BONK)).toMatchObject({ symbol: 'BONK' });
    expect(spy.mock.calls[0][0]).toBe(`https://api.test/v1/risk/${BONK}`);
  });

  it('getSeeker returns genesis + skr', async () => {
    const spy = mockFetch(200, { genesis: true, skr: 12 });
    expect(await getSeeker(BONK)).toEqual({ genesis: true, skr: 12 });
    expect(spy.mock.calls[0][0]).toBe(`https://api.test/v1/seeker/${BONK}`);
  });

  it('getSeeker degrades to a normal wallet on failure', async () => {
    mockFetch(503, { error: 'rpc_unavailable' });
    expect(await getSeeker(BONK)).toEqual({ genesis: false, skr: null });
  });

  it('getTokens returns [] for empty input without calling the server', async () => {
    const spy = mockFetch(200, { tokens: [] });
    expect(await getTokens([])).toEqual([]);
    expect(spy).not.toHaveBeenCalled();
  });

  it('requestFaucet maps 429 to rate_limited with retryAfterSec', async () => {
    mockFetch(429, { error: 'faucet_rate_limited', retryAfterSec: 3600 });
    expect(await requestFaucet(BONK)).toEqual({ ok: false, reason: 'rate_limited', retryAfterSec: 3600 });
  });

  it('requestFaucet maps 503 to empty', async () => {
    mockFetch(503, { error: 'faucet_empty' });
    expect(await requestFaucet(BONK)).toEqual({ ok: false, reason: 'empty' });
  });

  it('requestFaucet returns signature on success', async () => {
    mockFetch(200, { signature: 'sig' });
    expect(await requestFaucet(BONK)).toEqual({ ok: true, signature: 'sig' });
  });

  it('requestFaucet maps network failure to error', async () => {
    jest.spyOn(global, 'fetch').mockRejectedValue(new TypeError('Network request failed'));
    expect(await requestFaucet(BONK)).toEqual({ ok: false, reason: 'error' });
  });
});

describe('getSwapTx', () => {
  it('returns the transaction and the block height Jupiter built it for', async () => {
    mockFetch(200, { txBase64: 'AQID', lastValidBlockHeight: 123 });
    expect(await getSwapTx({}, BONK)).toEqual({ txBase64: 'AQID', lastValidBlockHeight: 123 });
  });
});
