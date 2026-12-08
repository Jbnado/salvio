import { Keypair, LAMPORTS_PER_SOL } from '@solana/web3.js'
import * as api from '../../lib/api'
import { ActionError, runAction, type LessonWallet } from './actions'

jest.mock('../../lib/api')
const mockedApi = api as jest.Mocked<typeof api>

const owner = Keypair.generate().publicKey
const target = Keypair.generate().publicKey.toBase58()

function wallet(over: Partial<LessonWallet> = {}, balances: number[] = [0]): LessonWallet {
  let i = 0
  return {
    account: { address: owner },
    connect: jest.fn(async () => ({ address: owner })),
    signAndSendTransaction: jest.fn(async () => 'sig-wallet'),
    connection: {
      getLatestBlockhashAndContext: jest.fn(async () => ({
        context: { slot: 1 },
        value: { blockhash: '9xQeWvG816bUx9EPjHmaT23yvVM2ZWbrrpZb9PusVFin', lastValidBlockHeight: 10 },
      })),
      getSignatureStatuses: jest.fn(async () => ({ value: [{ confirmationStatus: 'confirmed', err: null }] })),
      getBlockHeight: jest.fn(async () => 1),
      getBalance: jest.fn(async () => balances[Math.min(i++, balances.length - 1)]),
    } as never,
    ...over,
  }
}
const fast = { pollMs: 1, timeoutMs: 50 }

afterEach(() => jest.resetAllMocks())

describe('runAction', () => {
  it('connect_wallet authorizes through MWA', async () => {
    const w = wallet({ account: undefined })
    await runAction('connect_wallet', { wallet: w })
    expect(w.connect).toHaveBeenCalled()
  })

  it('connect_wallet signs a message that moves no money when the wallet can', async () => {
    const signMessages = jest.fn(async (m: Uint8Array) => m)
    const w = wallet({ account: undefined, signMessages })
    expect(await runAction('connect_wallet', { wallet: w })).toEqual({ signedMessage: true })
    const text = new TextDecoder().decode(signMessages.mock.calls[0][0])
    expect(text).toMatch(/Salvio/)
    expect(text).toMatch(/moves no money/)
    expect(w.connect).not.toHaveBeenCalled() // one trip to the wallet: authorize + sign
  })

  it('receive_faucet waits for the balance to go up', async () => {
    mockedApi.requestFaucet.mockResolvedValue({ ok: true, signature: 'sig-faucet' })
    const w = wallet({}, [0, 0, 50_000_000])
    expect(await runAction('receive_faucet', { wallet: w, ...fast })).toEqual({ signature: 'sig-faucet' })
    expect(mockedApi.requestFaucet).toHaveBeenCalledWith(owner.toBase58())
  })

  it('receive_faucet passes when rate limited but the wallet already has practice SOL', async () => {
    mockedApi.requestFaucet.mockResolvedValue({ ok: false, reason: 'rate_limited', retryAfterSec: 600 })
    expect(await runAction('receive_faucet', { wallet: wallet({}, [0.03 * LAMPORTS_PER_SOL]), ...fast })).toEqual({})
  })

  it('receive_faucet fails with retry time when rate limited and empty', async () => {
    mockedApi.requestFaucet.mockResolvedValue({ ok: false, reason: 'rate_limited', retryAfterSec: 600 })
    await expect(runAction('receive_faucet', { wallet: wallet(), ...fast })).rejects.toMatchObject({
      kind: 'faucet_rate_limited',
      retryAfterSec: 600,
    })
  })

  it('send_sol sends 0.01 SOL to the target and confirms', async () => {
    const w = wallet({}, [LAMPORTS_PER_SOL])
    expect(await runAction('send_sol', { wallet: w, target })).toEqual({ signature: 'sig-wallet' })
    expect(w.signAndSendTransaction).toHaveBeenCalledTimes(1)
    expect((w.connection as any).getSignatureStatuses).toHaveBeenCalled()
  })

  it('send_sol fails as failed_onchain when the network rejects the transaction', async () => {
    const w = wallet({}, [LAMPORTS_PER_SOL])
    ;(w.connection as any).getSignatureStatuses = jest.fn(async () => ({
      value: [{ confirmationStatus: 'confirmed', err: { InstructionError: [0, 'Custom'] } }],
    }))
    await expect(runAction('send_sol', { wallet: w, target })).rejects.toMatchObject({ kind: 'failed_onchain' })
  })

  it('send_sol completes once the wallet sent it, even if the network cannot confirm it in time', async () => {
    const w = wallet({}, [LAMPORTS_PER_SOL])
    ;(w.connection as any).getSignatureStatuses = jest.fn(async () => {
      throw new TypeError('Network request failed')
    })
    expect(await runAction('send_sol', { wallet: w, target, ...fast })).toEqual({ signature: 'sig-wallet' })
  })

  it('send_sol defaults to the faucet address', async () => {
    mockedApi.getFaucetAddress.mockResolvedValue(target)
    await runAction('send_sol', { wallet: wallet({}, [LAMPORTS_PER_SOL]) })
    expect(mockedApi.getFaucetAddress).toHaveBeenCalled()
  })

  it('swap_sim_memo signs a memo priced with the real SOL price', async () => {
    mockedApi.getTokens.mockResolvedValue([
      {
        address: 'So11111111111111111111111111111111111111112',
        symbol: 'SOL',
        name: 'SOL',
        imageUrl: null,
        priceUsd: 135,
        change24hPct: 1,
      },
    ])
    const w = wallet({}, [LAMPORTS_PER_SOL])
    const r = await runAction('swap_sim_memo', { wallet: w })
    expect(r).toEqual({ signature: 'sig-wallet', simulated: { amountSol: 0.01, outUsdc: 1.35 } })
  })

  it('maps a wallet cancel to user_rejected', async () => {
    const w = wallet(
      {
        signAndSendTransaction: jest.fn(async () => {
          throw Object.assign(new Error('x'), { code: -3 })
        }),
      },
      [LAMPORTS_PER_SOL],
    )
    await expect(runAction('send_sol', { wallet: w, target })).rejects.toMatchObject({ kind: 'user_rejected' })
  })

  it('blocks sends without practice SOL before opening the wallet', async () => {
    const w = wallet({}, [0])
    await expect(runAction('send_sol', { wallet: w, target })).rejects.toBeInstanceOf(ActionError)
    expect(w.signAndSendTransaction).not.toHaveBeenCalled()
  })
})
