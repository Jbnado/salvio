import { resolveSkrDomain } from '@solana-mobile/skr-domain'
import { hasSeekerGenesisToken } from '@solana-mobile/skr-genesis-token'
import { address, createSolanaRpc } from '@solana/kit'
import { BASE58_ADDRESS } from './address'
import type { Env } from './types'

/** Official SKR mint (solanamobile.com/skr), verified on mainnet: SPL Token, 6 decimals. */
export const SKR_MINT = 'SKRbvo6Gf7GondiT3BbTfuRDPqLWei4j2Qy2NPGZhW3'
const CACHE_TTL_SEC = 3600

export type SeekerInfo = { genesis: boolean; skr: number | null }
export type SeekerDeps = {
  hasGenesis(owner: string): Promise<boolean>
  skrBalance(owner: string): Promise<number | null>
}

/**
 * Cosmetic only (welcome banner + featured SKR lesson). Nothing is gated or paid on this,
 * so no SIWS proof is required; RPC failures still surface as 503, never as "not a Seeker".
 */
export async function handleSeeker(
  env: Env,
  owner: string,
  deps: SeekerDeps,
): Promise<{ status: 200 | 400 | 503; body: unknown }> {
  if (!BASE58_ADDRESS.test(owner)) return { status: 400, body: { error: 'invalid_address' } }
  const key = `seeker:${owner}`
  const hit = await env.CACHE.get(key)
  if (hit) return { status: 200, body: JSON.parse(hit) as SeekerInfo }
  try {
    const [genesis, skr] = await Promise.all([deps.hasGenesis(owner), deps.skrBalance(owner)])
    const body: SeekerInfo = { genesis, skr }
    await env.CACHE.put(key, JSON.stringify(body), { expirationTtl: CACHE_TTL_SEC })
    return { status: 200, body }
  } catch {
    return { status: 503, body: { error: 'rpc_unavailable' } }
  }
}

export async function getSkrBalance(rpcUrl: string, owner: string): Promise<number | null> {
  const res = await fetch(rpcUrl, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: 1,
      method: 'getTokenAccountsByOwner',
      params: [owner, { mint: SKR_MINT }, { encoding: 'jsonParsed' }],
    }),
  })
  if (!res.ok) throw new Error(`rpc ${res.status}`)
  const json = (await res.json()) as {
    error?: unknown
    result?: { value: { account: { data: { parsed: { info: { tokenAmount: { uiAmount: number | null } } } } } }[] }
  }
  if (json.error || !json.result) throw new Error('rpc error')
  const accounts = json.result.value
  if (accounts.length === 0) return null
  return accounts.reduce((sum, a) => sum + (a.account.data.parsed.info.tokenAmount.uiAmount ?? 0), 0)
}

export function realSeekerDeps(env: Env): SeekerDeps {
  const rpc = createSolanaRpc(env.MAINNET_RPC_URL)
  return {
    hasGenesis: (owner) => hasSeekerGenesisToken(rpc, address(owner)),
    skrBalance: (owner) => getSkrBalance(env.MAINNET_RPC_URL, owner),
  }
}

const SKR_NAME = /^[a-z0-9][a-z0-9_-]{0,62}\.skr$/

/**
 * "alice.skr" → the wallet that owns it now. Never cached: the answer decides where money goes,
 * and a name can change hands. RPC failure is 503, never "not found".
 */
export async function handleSkrName(
  input: string,
  deps: { resolve(name: string): Promise<string | null> },
): Promise<{ status: 200 | 400 | 404 | 503; body: unknown }> {
  const name = input.trim().toLowerCase()
  if (!SKR_NAME.test(name)) return { status: 400, body: { error: 'invalid_name' } }
  try {
    const owner = await deps.resolve(name)
    return owner ? { status: 200, body: { name, owner } } : { status: 404, body: { error: 'not_found' } }
  } catch {
    return { status: 503, body: { error: 'rpc_unavailable' } }
  }
}

export function realSkrDeps(env: Env): { resolve(name: string): Promise<string | null> } {
  const rpc = createSolanaRpc(env.MAINNET_RPC_URL)
  return { resolve: async (name) => (await resolveSkrDomain(rpc, name))?.owner ?? null }
}
