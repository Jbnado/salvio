import type { Env } from './types'

/**
 * Mainnet JSON-RPC proxy for the app, so the RPC provider key (e.g. Helius) stays in the server env.
 * Only the read methods the app uses pass: this must not become a free general-purpose RPC.
 * Transactions are never sent through here: the wallet submits them over MWA.
 */
export const ALLOWED_METHODS = new Set([
  'getAccountInfo',
  'getBalance',
  'getBlockHeight',
  'getLatestBlockhash',
  'getSignatureStatuses',
  'getSignaturesForAddress',
  'getSlot',
  'getTokenAccountsByOwner',
  'getTransaction',
  // Dry run only: nothing is sent. Lets the app check a swap before the wallet opens.
  'simulateTransaction',
])
export const MAX_BATCH = 25
export const RPC_PER_IP_PER_MIN = 120

export type RpcDeps = { fetch: (url: string, init?: RequestInit) => Promise<Response>; now: () => Date }
type Result = { status: 200 | 400 | 403 | 429 | 502; body: unknown }

const isCall = (x: unknown): x is { method: string } =>
  typeof x === 'object' && x !== null && typeof (x as { method?: unknown }).method === 'string'

export async function handleRpc(env: Env, body: unknown, ip: string | undefined, deps: RpcDeps): Promise<Result> {
  const calls = Array.isArray(body) ? body : [body]
  if (calls.length === 0 || calls.length > MAX_BATCH || !calls.every(isCall))
    return { status: 400, body: { error: 'invalid_request' } }
  if (!calls.every((c) => ALLOWED_METHODS.has(c.method))) return { status: 403, body: { error: 'method_not_allowed' } }

  if (ip) {
    const key = `rpc:${ip}:${deps.now().toISOString().slice(0, 16)}` // one bucket per minute
    const count = Number((await env.CACHE.get(key)) ?? 0)
    if (count >= RPC_PER_IP_PER_MIN) return { status: 429, body: { error: 'rate_limited' } }
    await env.CACHE.put(key, String(count + 1), { expirationTtl: 120 })
  }

  try {
    const res = await deps.fetch(env.MAINNET_RPC_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    })
    if (!res.ok) return { status: res.status === 429 ? 429 : 502, body: { error: 'upstream_unavailable' } }
    return { status: 200, body: await res.json() }
  } catch {
    return { status: 502, body: { error: 'upstream_unavailable' } }
  }
}
