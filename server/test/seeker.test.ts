import { afterEach, describe, expect, it, vi } from 'vitest'
import app from '../src/index'
import { getSkrBalance, handleSeeker, handleSkrName, SKR_MINT, type SeekerDeps } from '../src/seeker'
import { BONK, makeEnv } from './helpers'

afterEach(() => vi.restoreAllMocks())

const deps = (over: Partial<SeekerDeps> = {}): SeekerDeps => ({
  hasGenesis: vi.fn(async () => false),
  skrBalance: vi.fn(async () => null),
  ...over,
})

describe('handleSeeker', () => {
  it('detects a genesis token holder with SKR', async () => {
    const r = await handleSeeker(
      makeEnv(),
      BONK,
      deps({ hasGenesis: async () => true, skrBalance: async () => 1234.5 }),
    )
    expect(r).toEqual({ status: 200, body: { genesis: true, skr: 1234.5 } })
  })

  it('is false/null for a normal wallet', async () => {
    expect(await handleSeeker(makeEnv(), BONK, deps())).toEqual({ status: 200, body: { genesis: false, skr: null } })
  })

  it('rejects an invalid address', async () => {
    expect((await handleSeeker(makeEnv(), 'nope', deps())).status).toBe(400)
  })

  it('maps RPC failure to 503, never to "not a Seeker"', async () => {
    const r = await handleSeeker(
      makeEnv(),
      BONK,
      deps({
        hasGenesis: async () => {
          throw new Error('rpc down')
        },
      }),
    )
    expect(r).toEqual({ status: 503, body: { error: 'rpc_unavailable' } })
  })

  it('caches the answer for an hour', async () => {
    const env = makeEnv()
    const d = deps({ hasGenesis: vi.fn(async () => true) })
    await handleSeeker(env, BONK, d)
    await handleSeeker(env, BONK, d)
    expect(d.hasGenesis).toHaveBeenCalledTimes(1)
  })
})

describe('getSkrBalance', () => {
  const rpcReply = (accounts: number[]) =>
    Response.json({
      jsonrpc: '2.0',
      id: 1,
      result: {
        value: accounts.map((ui) => ({ account: { data: { parsed: { info: { tokenAmount: { uiAmount: ui } } } } } })),
      },
    })

  it('sums SKR across token accounts', async () => {
    const spy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(rpcReply([10, 2.5]))
    expect(await getSkrBalance('https://rpc.example', BONK)).toBe(12.5)
    const body = JSON.parse(String(spy.mock.calls[0][1]?.body))
    expect(body.method).toBe('getTokenAccountsByOwner')
    expect(body.params[1]).toEqual({ mint: SKR_MINT })
  })

  it('is null when there is no SKR account', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(rpcReply([]))
    expect(await getSkrBalance('https://rpc.example', BONK)).toBeNull()
  })

  it('throws on RPC error', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      Response.json({ jsonrpc: '2.0', id: 1, error: { code: -32005, message: 'x' } }),
    )
    await expect(getSkrBalance('https://rpc.example', BONK)).rejects.toThrow()
  })
})

describe('GET /v1/seeker/:address', () => {
  it('returns 400 for invalid address without calling RPC', async () => {
    const spy = vi.spyOn(globalThis, 'fetch')
    const res = await app.request('/v1/seeker/abc!', {}, makeEnv())
    expect(res.status).toBe(400)
    expect(spy).not.toHaveBeenCalled()
  })
})

describe('handleSkrName', () => {
  it('resolves a .skr name to its owner, lowercasing the name', async () => {
    const resolve = vi.fn(async () => BONK)
    expect(await handleSkrName('Alice.SKR', { resolve })).toEqual({
      status: 200,
      body: { name: 'alice.skr', owner: BONK },
    })
    expect(resolve).toHaveBeenCalledWith('alice.skr')
  })

  it('is 404 for a name nobody owns', async () => {
    expect(await handleSkrName('nobody.skr', { resolve: async () => null })).toEqual({
      status: 404,
      body: { error: 'not_found' },
    })
  })

  it('rejects anything that is not a .skr name without touching the RPC', async () => {
    const resolve = vi.fn(async () => BONK)
    for (const bad of ['alice.sol', 'alice', '.skr', 'a b.skr', `${'a'.repeat(64)}.skr`])
      expect((await handleSkrName(bad, { resolve })).status).toBe(400)
    expect(resolve).not.toHaveBeenCalled()
  })

  it('maps RPC failure to 503, never to "not found"', async () => {
    const r = await handleSkrName('alice.skr', {
      resolve: async () => {
        throw new Error('rpc down')
      },
    })
    expect(r).toEqual({ status: 503, body: { error: 'rpc_unavailable' } })
  })
})
