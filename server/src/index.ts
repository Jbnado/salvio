import { Hono, type Context } from 'hono'
import { cors } from 'hono/cors'
import { cached, UpstreamError } from './cache'
import { fetchRisk, fetchTokens } from './coingecko'
import { BASE58_ADDRESS } from './address'
import { faucetAddress, handleFaucet, realFaucetDeps } from './faucet'
import { handleSeeker, handleSkrName, realSeekerDeps, realSkrDeps } from './seeker'
import { buildSwapTx, compareDexes, fetchQuote, JupiterError, MAX_SLIPPAGE_BPS } from './jupiter'
import {
  fetchChart,
  fetchFx,
  fetchRadar,
  fetchGainers,
  fetchSolanaMints,
  fetchTrending,
  isChartRange,
  searchTokens,
} from './discover'
import { buildQuiz, fetchHistory, fetchSignals, HISTORY_COINS } from './live'
import { handleRpc } from './rpc'
import type { Env } from './types'

const app = new Hono<{ Bindings: Env }>()
app.use('*', cors())

/** Client IP for rate limits: Cloudflare's header on Workers, Traefik's X-Real-Ip on the VPS (Traefik overwrites it). */
export function clientIp(header: (name: string) => string | undefined): string | undefined {
  return header('cf-connecting-ip') ?? header('x-real-ip') ?? undefined
}

app.get('/health', (c) => c.json({ ok: true }))

/** SHA-256 of Salvio's release signing key; the APK's identity for wallets checking the app against its domain. */
const RELEASE_CERT_SHA256 =
  '8F:0B:44:95:AF:50:88:CC:55:59:56:F6:46:54:85:EB:B4:24:99:4A:D0:5F:7D:50:CA:94:85:32:EB:58:4F:17'

/** Digital Asset Links: proves com.salvio.app belongs to this domain, the identity URI the app gives wallets. */
app.get('/.well-known/assetlinks.json', (c) =>
  c.json([
    {
      relation: ['delegate_permission/common.handle_all_urls', 'delegate_permission/common.get_login_creds'],
      target: {
        namespace: 'android_app',
        package_name: 'com.salvio.app',
        sha256_cert_fingerprints: [RELEASE_CERT_SHA256],
      },
    },
  ]),
)

app.post('/v1/rpc', async (c) => {
  const body = await c.req.json().catch(() => null)
  const r = await handleRpc(
    c.env,
    body,
    clientIp((h) => c.req.header(h)),
    { fetch: (u, i) => fetch(u, i), now: () => new Date() },
  )
  return c.json(r.body as object, r.status)
})

function upstreamFailure(e: unknown, notFoundError: string) {
  if (e instanceof UpstreamError && e.status === 404) return { status: 404 as const, body: { error: notFoundError } }
  return { status: 502 as const, body: { error: 'upstream_unavailable' } }
}

app.get('/v1/risk/:address', async (c) => {
  const address = c.req.param('address')
  if (!BASE58_ADDRESS.test(address)) return c.json({ error: 'invalid_address' }, 400)
  try {
    const { body, stale } = await cached(c.env.CACHE, `risk:${address}`, 600, () =>
      fetchRisk(address, c.env.COINGECKO_API_KEY),
    )
    return c.json(stale ? { ...body, stale: true } : body)
  } catch (e) {
    const f = upstreamFailure(e, 'token_not_found')
    return c.json(f.body, f.status)
  }
})

app.get('/v1/tokens', async (c) => {
  const addresses = (c.req.query('addresses') ?? '').split(',').filter(Boolean)
  if (addresses.length === 0 || addresses.length > 30 || !addresses.every((a) => BASE58_ADDRESS.test(a)))
    return c.json({ error: 'invalid_addresses' }, 400)
  const key = `tokens:${[...addresses].sort().join(',')}`
  try {
    const { body, stale } = await cached(c.env.CACHE, key, 60, () => fetchTokens(addresses, c.env.COINGECKO_API_KEY))
    return c.json(stale ? { tokens: body, stale: true } : { tokens: body })
  } catch (e) {
    const f = upstreamFailure(e, 'token_not_found')
    return c.json(f.body, f.status)
  }
})

app.get('/v1/signals/:address', async (c) => {
  const address = c.req.param('address')
  if (!BASE58_ADDRESS.test(address)) return c.json({ error: 'invalid_address' }, 400)
  try {
    const { body } = await cached(c.env.CACHE, `signals:${address}`, 600, () =>
      fetchSignals(address, c.env.COINGECKO_API_KEY),
    )
    return c.json(body)
  } catch (e) {
    const f = upstreamFailure(e, 'token_not_found')
    return c.json(f.body, f.status)
  }
})

app.get('/v1/history/:coin', async (c) => {
  const coin = c.req.param('coin')
  if (!HISTORY_COINS.includes(coin)) return c.json({ error: 'unknown_coin' }, 400)
  try {
    const { body } = await cached(c.env.CACHE, `history:${coin}`, 21_600, () =>
      fetchHistory(coin, c.env.COINGECKO_API_KEY),
    )
    return c.json(body)
  } catch (e) {
    const f = upstreamFailure(e, 'unknown_coin')
    return c.json(f.body, f.status)
  }
})

app.get('/v1/quiz', async (c) => {
  try {
    const { body } = await cached(c.env.CACHE, 'quiz:round', 600, () => buildQuiz(c.env.COINGECKO_API_KEY))
    return c.json(body)
  } catch (e) {
    const f = upstreamFailure(e, 'upstream_unavailable')
    return c.json(f.body, f.status)
  }
})

app.get('/v1/faucet/address', (c) => c.json({ address: faucetAddress(c.env) }))

app.post('/v1/faucet', async (c) => {
  const body = await c.req.json<{ address?: string }>().catch(() => ({}) as { address?: string })
  const r = await handleFaucet(
    c.env,
    body.address ?? '',
    realFaucetDeps(c.env),
    clientIp((h) => c.req.header(h)),
  )
  return c.json(r.body, r.status)
})

function jupiterFailure(e: unknown) {
  if (e instanceof JupiterError && e.status === 400) return { status: 422 as const, body: { error: 'no_route' } }
  return { status: 502 as const, body: { error: 'upstream_unavailable' } }
}

app.get('/v1/swap/quote', async (c) => {
  const inputMint = c.req.query('inputMint') ?? ''
  const outputMint = c.req.query('outputMint') ?? ''
  const amount = c.req.query('amount') ?? ''
  const slippageBps = Number(c.req.query('slippageBps') ?? 50)
  if (!BASE58_ADDRESS.test(inputMint) || !BASE58_ADDRESS.test(outputMint) || !/^[0-9]+$/.test(amount))
    return c.json({ error: 'invalid_params' }, 400)
  if (!Number.isInteger(slippageBps) || slippageBps < 0 || slippageBps > MAX_SLIPPAGE_BPS)
    return c.json({ error: 'slippage_too_high' }, 400)
  try {
    return c.json(await fetchQuote({ inputMint, outputMint, amount, slippageBps }, c.env.JUPITER_API_KEY))
  } catch (e) {
    const f = jupiterFailure(e)
    return c.json(f.body, f.status)
  }
})

app.get('/v1/swap/compare', async (c) => {
  const inputMint = c.req.query('inputMint') ?? ''
  const outputMint = c.req.query('outputMint') ?? ''
  const amount = c.req.query('amount') ?? ''
  if (!BASE58_ADDRESS.test(inputMint) || !BASE58_ADDRESS.test(outputMint) || !/^[0-9]+$/.test(amount))
    return c.json({ error: 'invalid_params' }, 400)
  try {
    const { body } = await cached(c.env.CACHE, `compare:${inputMint}:${outputMint}:${amount}`, 60, () =>
      compareDexes({ inputMint, outputMint, amount }, c.env.JUPITER_API_KEY),
    )
    return c.json(body)
  } catch (e) {
    const f = jupiterFailure(e)
    return c.json(f.body, f.status)
  }
})

app.post('/v1/swap/tx', async (c) => {
  const body = await c.req
    .json<{ quote?: unknown; userPublicKey?: string }>()
    .catch(() => ({}) as { quote?: unknown; userPublicKey?: string })
  if (!body.quote || !BASE58_ADDRESS.test(body.userPublicKey ?? '')) return c.json({ error: 'invalid_params' }, 400)
  try {
    return c.json(await buildSwapTx(body.quote, body.userPublicKey!, c.env.JUPITER_API_KEY))
  } catch (e) {
    const f = jupiterFailure(e)
    return c.json(f.body, f.status)
  }
})

app.get('/v1/seeker/:address', async (c) => {
  const r = await handleSeeker(c.env, c.req.param('address'), realSeekerDeps(c.env))
  return c.json(r.body, r.status)
})

app.get('/v1/skr/:name', async (c) => {
  const r = await handleSkrName(c.req.param('name'), realSkrDeps(c.env))
  return c.json(r.body, r.status)
})

/** Discovery: currency rates, name search, new launches, trending (megafilter) and price charts, all from CoinGecko. */
type Ctx = Context<{ Bindings: Env }>

function cachedRoute(
  key: (c: Ctx) => string,
  ttl: number,
  producer: (c: Ctx) => Promise<object>,
  notFound = 'token_not_found',
) {
  return async (c: Ctx) => {
    try {
      const { body, stale } = await cached(c.env.CACHE, key(c), ttl, () => producer(c))
      return c.json(stale ? { ...body, stale: true } : body)
    } catch (e) {
      const f = upstreamFailure(e, notFound)
      return c.json(f.body, f.status)
    }
  }
}

app.get(
  '/v1/fx',
  cachedRoute(
    () => 'fx',
    3600,
    (c) => fetchFx(c.env.COINGECKO_API_KEY),
  ),
)
app.get(
  '/v1/radar',
  cachedRoute(
    () => 'radar',
    120,
    (c) => fetchRadar(c.env.COINGECKO_API_KEY),
  ),
)
app.get(
  '/v1/trending',
  cachedRoute(
    () => 'trending',
    300,
    (c) => fetchTrending(c.env.COINGECKO_API_KEY),
  ),
)

app.get(
  '/v1/gainers',
  cachedRoute(
    () => 'gainers:v2',
    600,
    async (c) => {
      const { body } = await cached(c.env.CACHE, 'solana-mints', 86400, () => fetchSolanaMints(c.env.COINGECKO_API_KEY))
      return fetchGainers(c.env.COINGECKO_API_KEY, body.mints)
    },
  ),
)

app.get('/v1/search', async (c) => {
  const q = (c.req.query('q') ?? '').trim().toLowerCase()
  if (!q || q.length > 40) return c.json({ error: 'invalid_query' }, 400)
  return cachedRoute(
    () => `search:v2:${q}`,
    600,
    async (cc) => {
      const key = cc.env.COINGECKO_API_KEY
      const { body } = await cached(cc.env.CACHE, 'solana-mints', 86400, () => fetchSolanaMints(key))
      return searchTokens(q, key, body.mints)
    },
  )(c)
})

app.get('/v1/chart/:address', async (c) => {
  const address = c.req.param('address')
  const range = c.req.query('range') ?? '7d'
  if (!BASE58_ADDRESS.test(address)) return c.json({ error: 'invalid_address' }, 400)
  if (!isChartRange(range)) return c.json({ error: 'invalid_range' }, 400)
  return cachedRoute(
    () => `chart:${address}:${range}`,
    range === '1d' ? 300 : 1800,
    (cc) => fetchChart(address, range, cc.env.COINGECKO_API_KEY),
  )(c)
})

export default app
