import { describe, expect, it, vi } from 'vitest'
import { ALLOWED_METHODS, handleRpc, RPC_PER_IP_PER_MIN } from '../src/rpc'
import { makeEnv } from './helpers'

const NOW = new Date('2026-12-06T12:00:30Z')
const ok = (body: unknown) => vi.fn(async (_url: string, _init?: RequestInit) => Response.json(body))
const call = (method: string, id = 1) => ({ jsonrpc: '2.0', id, method, params: [] })

describe('handleRpc', () => {
  it('forwards an allowed call to the mainnet RPC with the key kept server-side', async () => {
    const env = makeEnv({ MAINNET_RPC_URL: 'https://rpc.example/?api-key=SECRET' })
    const f = ok({ jsonrpc: '2.0', id: 1, result: 5 })
    const r = await handleRpc(env, call('getBalance'), '1.1.1.1', { fetch: f, now: () => NOW })
    expect(r).toEqual({ status: 200, body: { jsonrpc: '2.0', id: 1, result: 5 } })
    expect(f.mock.calls[0][0]).toBe('https://rpc.example/?api-key=SECRET')
    expect(JSON.parse(String(f.mock.calls[0][1]?.body))).toEqual(call('getBalance'))
  })

  it('forwards a batch (getParsedTransactions) when every call is allowed', async () => {
    const f = ok([{ id: 1 }, { id: 2 }])
    const r = await handleRpc(makeEnv(), [call('getTransaction', 1), call('getTransaction', 2)], '1.1.1.1', {
      fetch: f,
      now: () => NOW,
    })
    expect(r.status).toBe(200)
  })

  it('refuses methods the app does not use, so the proxy is not a free general RPC', async () => {
    const f = ok({})
    for (const body of [
      call('getProgramAccounts'),
      call('sendTransaction'),
      [call('getBalance'), call('requestAirdrop')],
    ]) {
      const r = await handleRpc(makeEnv(), body, '1.1.1.1', { fetch: f, now: () => NOW })
      expect(r.status).toBe(403)
    }
    expect(f).not.toHaveBeenCalled()
  })

  it('rejects malformed bodies and oversized batches', async () => {
    const f = ok({})
    expect((await handleRpc(makeEnv(), 'nope', '1.1.1.1', { fetch: f, now: () => NOW })).status).toBe(400)
    const big = Array.from({ length: 26 }, (_, i) => call('getTransaction', i))
    expect((await handleRpc(makeEnv(), big, '1.1.1.1', { fetch: f, now: () => NOW })).status).toBe(400)
  })

  it('rate limits per IP per minute', async () => {
    const env = makeEnv()
    const f = ok({ result: 1 })
    for (let i = 0; i < RPC_PER_IP_PER_MIN; i++)
      await handleRpc(env, call('getSlot'), '9.9.9.9', { fetch: f, now: () => NOW })
    expect((await handleRpc(env, call('getSlot'), '9.9.9.9', { fetch: f, now: () => NOW })).status).toBe(429)
    expect((await handleRpc(env, call('getSlot'), '8.8.8.8', { fetch: f, now: () => NOW })).status).toBe(200)
  })

  it('returns 502 when the upstream RPC is unreachable', async () => {
    const f = vi.fn(async () => {
      throw new Error('down')
    })
    expect((await handleRpc(makeEnv(), call('getSlot'), '1.1.1.1', { fetch: f, now: () => NOW })).status).toBe(502)
  })
})

describe('simulateTransaction', () => {
  it('is allowed: the app dry-runs a swap before it opens the wallet', () => {
    expect(ALLOWED_METHODS.has('simulateTransaction')).toBe(true)
    expect(ALLOWED_METHODS.has('sendTransaction')).toBe(false)
  })
})
