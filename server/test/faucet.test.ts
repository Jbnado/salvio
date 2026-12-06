import { describe, expect, it, vi } from 'vitest';
import app from '../src/index';
import { DAILY_GLOBAL_CAP, FAUCET_LAMPORTS, handleFaucet, PER_IP_DAILY, type FaucetDeps } from '../src/faucet';
import { BONK, makeEnv } from './helpers';

const NOW = new Date('2026-12-06T12:00:00Z');

function deps(over: Partial<FaucetDeps> = {}): FaucetDeps {
  return {
    sendSol: vi.fn(async () => 'sig123'),
    getBalance: vi.fn(async () => 10_000_000_000),
    now: () => NOW,
    ...over,
  };
}

describe('handleFaucet', () => {
  it('sends 0.05 SOL and returns signature', async () => {
    const d = deps();
    const r = await handleFaucet(makeEnv(), BONK, d);
    expect(r).toEqual({ status: 200, body: { signature: 'sig123' } });
    expect(d.sendSol).toHaveBeenCalledWith(BONK, FAUCET_LAMPORTS);
    expect(FAUCET_LAMPORTS).toBe(50_000_000);
  });

  it('rate limits same address within 24h', async () => {
    const env = makeEnv();
    await handleFaucet(env, BONK, deps());
    const later = deps({ now: () => new Date(NOW.getTime() + 3_600_000) });
    const r = await handleFaucet(env, BONK, later);
    expect(r.status).toBe(429);
    expect(r.body).toMatchObject({ error: 'faucet_rate_limited' });
    expect((r.body as { retryAfterSec: number }).retryAfterSec).toBe(23 * 3600);
    expect(later.sendSol).not.toHaveBeenCalled();
  });

  it('allows same address again after 24h', async () => {
    const env = makeEnv();
    await handleFaucet(env, BONK, deps());
    const r = await handleFaucet(env, BONK, deps({ now: () => new Date(NOW.getTime() + 86_400_001) }));
    expect(r.status).toBe(200);
  });

  it('enforces daily global cap of 200', async () => {
    const env = makeEnv();
    await env.FAUCET.put('day:2026-12-06', String(DAILY_GLOBAL_CAP));
    const r = await handleFaucet(env, BONK, deps());
    expect(DAILY_GLOBAL_CAP).toBe(200);
    expect(r.status).toBe(429);
    expect(r.body).toMatchObject({ error: 'faucet_rate_limited' });
  });

  it('returns faucet_empty when balance < FAUCET_LAMPORTS + 5000', async () => {
    const r = await handleFaucet(makeEnv(), BONK, deps({ getBalance: async () => FAUCET_LAMPORTS + 4999 }));
    expect(r).toEqual({ status: 503, body: { error: 'faucet_empty' } });
  });

  it('limits fresh addresses from the same IP to PER_IP_DAILY per day', async () => {
    const env = makeEnv();
    const addrs = ['11111111111111111111111111111112', 'So11111111111111111111111111111111111111112', BONK, 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v'];
    expect(PER_IP_DAILY).toBe(3);
    for (const a of addrs.slice(0, 3)) expect((await handleFaucet(env, a, deps(), '1.2.3.4')).status).toBe(200);
    const d = deps();
    const r = await handleFaucet(env, addrs[3], d, '1.2.3.4');
    expect(r.status).toBe(429);
    expect(r.body).toMatchObject({ error: 'faucet_rate_limited' });
    expect(d.sendSol).not.toHaveBeenCalled();
    expect((await handleFaucet(env, addrs[3], deps(), '5.6.7.8')).status).toBe(200);
  });

  it('returns 502 instead of crashing when the devnet RPC is down', async () => {
    const r = await handleFaucet(makeEnv(), BONK, deps({ getBalance: async () => { throw new Error('rpc down'); } }));
    expect(r).toEqual({ status: 502, body: { error: 'upstream_unavailable' } });
  });

  it('rejects invalid address', async () => {
    const r = await handleFaucet(makeEnv(), 'not-an-address!', deps());
    expect(r).toEqual({ status: 400, body: { error: 'invalid_address' } });
  });

  it('does not record limit when send fails', async () => {
    const env = makeEnv();
    const failing = deps({ sendSol: async () => { throw new Error('rpc down'); } });
    const r = await handleFaucet(env, BONK, failing);
    expect(r.status).toBe(502);
    const again = await handleFaucet(env, BONK, deps());
    expect(again.status).toBe(200);
  });
});

describe('GET /v1/faucet/address', () => {
  it('returns the public key half of FAUCET_SECRET_KEY', async () => {
    const secret = JSON.stringify(Array(64).fill(0)); // public half = 32 zero bytes
    const res = await app.request('/v1/faucet/address', {}, makeEnv({ FAUCET_SECRET_KEY: secret }));
    expect(await res.json()).toEqual({ address: '11111111111111111111111111111111' });
  });
});
