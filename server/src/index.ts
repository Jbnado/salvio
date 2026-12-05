import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { cached, UpstreamError } from './cache';
import { fetchRisk, fetchTokens } from './coingecko';
import { BASE58_ADDRESS } from './address';
import { faucetAddress, handleFaucet, realFaucetDeps } from './faucet';
import type { Env } from './types';

const app = new Hono<{ Bindings: Env }>();
app.use('*', cors());

function upstreamFailure(e: unknown, notFoundError: string) {
  if (e instanceof UpstreamError && e.status === 404) return { status: 404 as const, body: { error: notFoundError } };
  return { status: 502 as const, body: { error: 'upstream_unavailable' } };
}

app.get('/v1/risk/:address', async (c) => {
  const address = c.req.param('address');
  if (!BASE58_ADDRESS.test(address)) return c.json({ error: 'invalid_address' }, 400);
  try {
    const { body, stale } = await cached(c.env.CACHE, `risk:${address}`, 600, () => fetchRisk(address, c.env.COINGECKO_API_KEY));
    return c.json(stale ? { ...body, stale: true } : body);
  } catch (e) {
    const f = upstreamFailure(e, 'token_not_found');
    return c.json(f.body, f.status);
  }
});

app.get('/v1/tokens', async (c) => {
  const addresses = (c.req.query('addresses') ?? '').split(',').filter(Boolean);
  if (addresses.length === 0 || addresses.length > 30 || !addresses.every((a) => BASE58_ADDRESS.test(a)))
    return c.json({ error: 'invalid_addresses' }, 400);
  const key = `tokens:${[...addresses].sort().join(',')}`;
  try {
    const { body, stale } = await cached(c.env.CACHE, key, 60, () => fetchTokens(addresses, c.env.COINGECKO_API_KEY));
    return c.json(stale ? { tokens: body, stale: true } : { tokens: body });
  } catch (e) {
    const f = upstreamFailure(e, 'token_not_found');
    return c.json(f.body, f.status);
  }
});

app.get('/v1/faucet/address', (c) => c.json({ address: faucetAddress(c.env) }));

app.post('/v1/faucet', async (c) => {
  const body = await c.req.json<{ address?: string }>().catch(() => ({}) as { address?: string });
  const r = await handleFaucet(c.env, body.address ?? '', realFaucetDeps(c.env));
  return c.json(r.body, r.status);
});

export default app;
