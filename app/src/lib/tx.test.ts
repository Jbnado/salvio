import { Keypair, PublicKey, SystemProgram } from '@solana/web3.js'
import { ASSOCIATED_TOKEN_PROGRAM_ID, TOKEN_PROGRAM_ID } from '@solana/spl-token'
import { classifyTxError } from './txErrors'
import {
  buildMemoTx,
  buildSplTransferTx,
  buildTransferTx,
  confirmOrThrow,
  MEMO_PROGRAM_ID,
  OnchainFailure,
  Unconfirmed,
  swapSimMemo,
  simulateSwap,
  stableSimMemo,
  toRawAmount,
} from './tx'

const from = Keypair.generate().publicKey
const to = Keypair.generate().publicKey
const connection = {
  getLatestBlockhashAndContext: jest.fn(async () => ({
    context: { slot: 42 },
    value: { blockhash: '9xQeWvG816bUx9EPjHmaT23yvVM2ZWbrrpZb9PusVFin', lastValidBlockHeight: 100 },
  })),
} as never
import { FEE_RESERVE_SOL } from './coach'

describe('buildTransferTx', () => {
  it('transfers exact lamports with min context slot', async () => {
    const { transaction, minContextSlot, latestBlockhash } = await buildTransferTx(connection, from, to, 10_000_000)
    expect(minContextSlot).toBe(42)
    expect(latestBlockhash.lastValidBlockHeight).toBe(100)
    const msg = transaction.message
    const ix = msg.compiledInstructions[0]
    expect(msg.staticAccountKeys[ix.programIdIndex].equals(SystemProgram.programId)).toBe(true)
    // system transfer layout: u32 index (2) + u64 lamports
    const data = Buffer.from(ix.data)
    expect(data.readUInt32LE(0)).toBe(2)
    expect(Number(data.readBigUInt64LE(4))).toBe(10_000_000)
  })
})

describe('buildMemoTx', () => {
  it('writes the memo text with the memo program', async () => {
    const { transaction } = await buildMemoTx(connection, from, 'salvio:swap-sim:SOL->USDC:0.01')
    const msg = transaction.message
    const ix = msg.compiledInstructions[0]
    expect(msg.staticAccountKeys[ix.programIdIndex].equals(new PublicKey(MEMO_PROGRAM_ID))).toBe(true)
    expect(Buffer.from(ix.data).toString('utf8')).toBe('salvio:swap-sim:SOL->USDC:0.01')
  })
})

describe('swap simulation', () => {
  it('computes USDC out from the real SOL price, minus slippage for the minimum', () => {
    expect(simulateSwap(0.01, 135, 50)).toEqual({ outUsdc: 1.35, minOutUsdc: 1.34325 })
  })
  it('builds memo texts', () => {
    expect(swapSimMemo(0.01, 1.35)).toBe('salvio:swap-sim:SOL->USDC:0.01:1.35')
    expect(stableSimMemo(0.01, 1.35)).toBe('salvio:stable-sim:0.01:1.35')
  })
})

describe('toRawAmount', () => {
  it('converts UI amounts to base units without float error', () => {
    expect(toRawAmount('0.1', 6)).toBe(100_000n)
    expect(toRawAmount('1.000001', 6)).toBe(1_000_001n)
    expect(toRawAmount('0.3', 9)).toBe(300_000_000n)
    expect(toRawAmount('12', 0)).toBe(12n)
  })
  it('rejects too many decimals and junk', () => {
    expect(toRawAmount('0.0000001', 6)).toBeNull()
    expect(toRawAmount('abc', 6)).toBeNull()
    expect(toRawAmount('0', 6)).toBeNull()
    expect(toRawAmount('1,5', 6)).toBe(1_500_000n)
  })
})

describe('buildSplTransferTx', () => {
  it('creates the destination token account idempotently, then transferChecked', async () => {
    const mint = Keypair.generate().publicKey
    const { transaction } = await buildSplTransferTx(connection, from, to, mint, 5_000_000n, 6, TOKEN_PROGRAM_ID)
    const msg = transaction.message
    const programs = msg.compiledInstructions.map((ix) => msg.staticAccountKeys[ix.programIdIndex].toBase58())
    expect(programs).toEqual([ASSOCIATED_TOKEN_PROGRAM_ID.toBase58(), TOKEN_PROGRAM_ID.toBase58()])
    // transferChecked = instruction 12
    expect(msg.compiledInstructions[1].data[0]).toBe(12)
  })
})

describe('confirmOrThrow', () => {
  const strategy = { signature: 'SIG', blockhash: 'B', lastValidBlockHeight: 100 }
  const fast = { pollMs: 1 }
  const conn = (statuses: unknown[], height = 50) => {
    let i = 0
    return {
      getSignatureStatuses: jest.fn(async () => ({ value: [statuses[Math.min(i++, statuses.length - 1)]] })),
      getBlockHeight: jest.fn(async () => height),
    } as never
  }

  it('polls over HTTP until the transaction is confirmed (no WebSocket)', async () => {
    const c = conn([
      null,
      { confirmationStatus: 'processed', err: null },
      { confirmationStatus: 'confirmed', err: null },
    ])
    await expect(confirmOrThrow(c, strategy, fast)).resolves.toBeUndefined()
    expect((c as any).getSignatureStatuses).toHaveBeenCalledTimes(3)
  })

  it('throws OnchainFailure carrying the signature when the transaction failed on-chain', async () => {
    const err = await confirmOrThrow(
      conn([{ confirmationStatus: 'confirmed', err: { InstructionError: [2, { Custom: 6001 }] } }]),
      strategy,
      fast,
    ).catch((e) => e)
    expect(err).toBeInstanceOf(OnchainFailure)
    expect(err.signature).toBe('SIG')
    expect(classifyTxError(err)).toBe('failed_onchain')
  })

  it('keeps polling through a dropped request: the transaction is already sent, a network blip must not fail it', async () => {
    let calls = 0
    const c = {
      getSignatureStatuses: jest.fn(async () => {
        calls++
        if (calls <= 2) throw new TypeError('Network request failed')
        return { value: [{ confirmationStatus: 'confirmed', err: null }] }
      }),
      getBlockHeight: jest.fn(async () => {
        throw new TypeError('Network request failed')
      }),
    } as never
    await expect(confirmOrThrow(c, strategy, fast)).resolves.toBeUndefined()
    expect(calls).toBe(3)
  })

  it('reports a sent but unconfirmed transaction with its signature, never as nothing happened', async () => {
    const c = {
      getSignatureStatuses: jest.fn(async () => {
        throw new TypeError('Network request failed')
      }),
      getBlockHeight: jest.fn(async () => 50),
    } as never
    const err = await confirmOrThrow(c, strategy, { pollMs: 1, maxMs: 20 }).catch((e) => e)
    expect(err).toBeInstanceOf(Unconfirmed)
    expect(err.signature).toBe('SIG')
    expect(classifyTxError(err)).toBe('unconfirmed')
  })

  it('gives up once the blockhash has expired', async () => {
    await expect(confirmOrThrow(conn([null], 101), strategy, fast)).rejects.toThrow(/expired/)
  })
})

describe('check-up transactions', () => {
  const { checkupInstructions, buildCheckupTxs, CHECKUP_ACTIONS_PER_TX } = require('./tx')
  const { Keypair, PublicKey } = require('@solana/web3.js')
  const { TOKEN_PROGRAM_ID, TOKEN_2022_PROGRAM_ID } = require('@solana/spl-token')
  const owner = Keypair.generate().publicKey
  const account = Keypair.generate().publicKey.toBase58()
  const mint = Keypair.generate().publicKey.toBase58()

  it('closes an empty account back to the owner', () => {
    const ixs = checkupInstructions(owner, { kind: 'close', account, program: TOKEN_PROGRAM_ID.toBase58() })
    expect(ixs).toHaveLength(1)
    expect(ixs[0].programId.equals(TOKEN_PROGRAM_ID)).toBe(true)
    expect(ixs[0].data[0]).toBe(9) // CloseAccount
    expect(ixs[0].keys.map((k: any) => k.pubkey.toBase58())).toEqual([account, owner.toBase58(), owner.toBase58()])
  })

  it('burns the whole spam balance before closing, on the token program it lives in', () => {
    const ixs = checkupInstructions(owner, {
      kind: 'burn_close',
      account,
      mint,
      amount: 1000n,
      decimals: 6,
      program: TOKEN_2022_PROGRAM_ID.toBase58(),
    })
    expect(ixs.map((i: any) => i.data[0])).toEqual([15, 9]) // BurnChecked, CloseAccount
    expect(ixs.every((i: any) => i.programId.equals(TOKEN_2022_PROGRAM_ID))).toBe(true)
  })

  it('revokes a delegation', () => {
    const ixs = checkupInstructions(owner, { kind: 'revoke', account, program: TOKEN_PROGRAM_ID.toBase58() })
    expect(ixs[0].data[0]).toBe(5) // Revoke
  })

  it('splits many fixes into several transactions under one blockhash', async () => {
    const connection = {
      getLatestBlockhashAndContext: jest.fn(async () => ({
        context: { slot: 7 },
        value: { blockhash: new PublicKey(mint).toBase58(), lastValidBlockHeight: 99 },
      })),
    }
    const actions = Array.from({ length: CHECKUP_ACTIONS_PER_TX + 1 }, () => ({
      kind: 'close',
      account: Keypair.generate().publicKey.toBase58(),
      program: TOKEN_PROGRAM_ID.toBase58(),
    }))
    const built = await buildCheckupTxs(connection, owner, actions)
    expect(built.transactions).toHaveLength(2)
    expect(built.minContextSlot).toBe(7)
    expect(built.latestBlockhash.lastValidBlockHeight).toBe(99)
    expect(connection.getLatestBlockhashAndContext).toHaveBeenCalledTimes(1)
    for (const tx of built.transactions) expect(tx.serialize().length).toBeLessThanOrEqual(1232)
  })
})

describe('priority fee (real money)', () => {
  const CB = 'ComputeBudget111111111111111111111111111111'
  const budget = (transaction: Awaited<ReturnType<typeof buildTransferTx>>['transaction']) => {
    const msg = transaction.message
    const cb = msg.compiledInstructions.filter((ix) => msg.staticAccountKeys[ix.programIdIndex].toBase58() === CB)
    const limit = cb.find((ix) => ix.data[0] === 2)
    const price = cb.find((ix) => ix.data[0] === 3)
    return {
      count: cb.length,
      firstTwoAreBudget: msg.compiledInstructions
        .slice(0, 2)
        .every((ix) => msg.staticAccountKeys[ix.programIdIndex].toBase58() === CB),
      units: limit ? Buffer.from(limit.data).readUInt32LE(1) : 0,
      microLamports: price ? Number(Buffer.from(price.data).readBigUInt64LE(1)) : 0,
    }
  }
  /** base signature fee + priority, in lamports */
  const worstFee = (b: { units: number; microLamports: number }) => 5000 + Math.ceil((b.units * b.microLamports) / 1e6)

  it('lesson transfers carry no compute budget instructions', async () => {
    expect(budget((await buildTransferTx(connection, from, to, 1)).transaction).count).toBe(0)
  })

  it('a real SOL transfer sets a limit and a price, and stays inside the fee reserve', async () => {
    const b = budget((await buildTransferTx(connection, from, to, 1, { priority: true })).transaction)
    expect(b.firstTwoAreBudget).toBe(true)
    expect(b.units).toBeGreaterThanOrEqual(1000)
    expect(b.microLamports).toBeGreaterThan(0)
    expect(worstFee(b)).toBeLessThanOrEqual(FEE_RESERVE_SOL * 1e9)
  })

  it('a real token transfer leaves room to create the receiver account, inside the fee reserve', async () => {
    const mint = Keypair.generate().publicKey
    const { transaction } = await buildSplTransferTx(connection, from, to, mint, 1n, 6, TOKEN_PROGRAM_ID, {
      priority: true,
    })
    const b = budget(transaction)
    expect(b.firstTwoAreBudget).toBe(true)
    expect(b.units).toBeGreaterThanOrEqual(100_000)
    expect(worstFee(b)).toBeLessThanOrEqual(FEE_RESERVE_SOL * 1e9)
  })
})
