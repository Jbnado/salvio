/** VPS entry: same Hono app as the Worker, with Postgres standing in for Cloudflare KV. */
import { serve } from '@hono/node-server'
import pg from 'pg'
import app from './index'
import { migrate, PgKV } from './pgkv'
import { withSite } from './site'
import type { Env } from './types'

const REQUIRED = ['DATABASE_URL', 'COINGECKO_API_KEY', 'JUPITER_API_KEY', 'FAUCET_SECRET_KEY'] as const
const missing = REQUIRED.filter((k) => !process.env[k])
if (missing.length) console.warn(`missing env: ${missing.join(', ')} (the routes that need them will fail)`)

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 5 })
await migrate(pool)

const cache = new PgKV(pool, 'cache')
const faucet = new PgKV(pool, 'faucet')
const env: Env = {
  CACHE: cache,
  FAUCET: faucet,
  COINGECKO_API_KEY: process.env.COINGECKO_API_KEY ?? '',
  JUPITER_API_KEY: process.env.JUPITER_API_KEY ?? '',
  FAUCET_SECRET_KEY: process.env.FAUCET_SECRET_KEY ?? '[]',
  DEVNET_RPC_URL: process.env.DEVNET_RPC_URL ?? 'https://api.devnet.solana.com',
  MAINNET_RPC_URL: process.env.MAINNET_RPC_URL ?? 'https://api.mainnet-beta.solana.com',
}

setInterval(() => void Promise.all([cache.sweep(), faucet.sweep()]).catch(() => {}), 3_600_000).unref()

const port = Number(process.env.PORT ?? 8787)
const web = withSite(app, process.env.SITE_ROOT ?? './site')
serve({ fetch: (req) => web.fetch(req, env), port }, () => console.log(`salvio-server on :${port}`))
