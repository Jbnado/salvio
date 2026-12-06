import { Keypair, PublicKey, SystemProgram } from '@solana/web3.js';
import { ASSOCIATED_TOKEN_PROGRAM_ID, TOKEN_PROGRAM_ID } from '@solana/spl-token';
import { classifyTxError } from './txErrors';
import { buildMemoTx, buildSplTransferTx, buildTransferTx, confirmOrThrow, MEMO_PROGRAM_ID, OnchainFailure, swapSimMemo, simulateSwap, stableSimMemo, toRawAmount } from './tx';

const from = Keypair.generate().publicKey;
const to = Keypair.generate().publicKey;
const connection = {
  getLatestBlockhashAndContext: jest.fn(async () => ({
    context: { slot: 42 },
    value: { blockhash: '9xQeWvG816bUx9EPjHmaT23yvVM2ZWbrrpZb9PusVFin', lastValidBlockHeight: 100 },
  })),
} as never;

describe('buildTransferTx', () => {
  it('transfers exact lamports with min context slot', async () => {
    const { transaction, minContextSlot, latestBlockhash } = await buildTransferTx(connection, from, to, 10_000_000);
    expect(minContextSlot).toBe(42);
    expect(latestBlockhash.lastValidBlockHeight).toBe(100);
    const msg = transaction.message;
    const ix = msg.compiledInstructions[0];
    expect(msg.staticAccountKeys[ix.programIdIndex].equals(SystemProgram.programId)).toBe(true);
    // system transfer layout: u32 index (2) + u64 lamports
    const data = Buffer.from(ix.data);
    expect(data.readUInt32LE(0)).toBe(2);
    expect(Number(data.readBigUInt64LE(4))).toBe(10_000_000);
  });
});

describe('buildMemoTx', () => {
  it('writes the memo text with the memo program', async () => {
    const { transaction } = await buildMemoTx(connection, from, 'salvio:swap-sim:SOL->USDC:0.01');
    const msg = transaction.message;
    const ix = msg.compiledInstructions[0];
    expect(msg.staticAccountKeys[ix.programIdIndex].equals(new PublicKey(MEMO_PROGRAM_ID))).toBe(true);
    expect(Buffer.from(ix.data).toString('utf8')).toBe('salvio:swap-sim:SOL->USDC:0.01');
  });
});

describe('swap simulation', () => {
  it('computes USDC out from the real SOL price, minus slippage for the minimum', () => {
    expect(simulateSwap(0.01, 135, 50)).toEqual({ outUsdc: 1.35, minOutUsdc: 1.34325 });
  });
  it('builds memo texts', () => {
    expect(swapSimMemo(0.01, 1.35)).toBe('salvio:swap-sim:SOL->USDC:0.01:1.35');
    expect(stableSimMemo(0.01, 1.35)).toBe('salvio:stable-sim:0.01:1.35');
  });
});

describe('toRawAmount', () => {
  it('converts UI amounts to base units without float error', () => {
    expect(toRawAmount('0.1', 6)).toBe(100_000n);
    expect(toRawAmount('1.000001', 6)).toBe(1_000_001n);
    expect(toRawAmount('0.3', 9)).toBe(300_000_000n);
    expect(toRawAmount('12', 0)).toBe(12n);
  });
  it('rejects too many decimals and junk', () => {
    expect(toRawAmount('0.0000001', 6)).toBeNull();
    expect(toRawAmount('abc', 6)).toBeNull();
    expect(toRawAmount('0', 6)).toBeNull();
    expect(toRawAmount('1,5', 6)).toBe(1_500_000n);
  });
});

describe('buildSplTransferTx', () => {
  it('creates the destination token account idempotently, then transferChecked', async () => {
    const mint = Keypair.generate().publicKey;
    const { transaction } = await buildSplTransferTx(connection, from, to, mint, 5_000_000n, 6, TOKEN_PROGRAM_ID);
    const msg = transaction.message;
    const programs = msg.compiledInstructions.map((ix) => msg.staticAccountKeys[ix.programIdIndex].toBase58());
    expect(programs).toEqual([ASSOCIATED_TOKEN_PROGRAM_ID.toBase58(), TOKEN_PROGRAM_ID.toBase58()]);
    // transferChecked = instruction 12
    expect(msg.compiledInstructions[1].data[0]).toBe(12);
  });
});

describe('confirmOrThrow', () => {
  const strategy = { signature: 'SIG', blockhash: 'B', lastValidBlockHeight: 100 };
  const fast = { pollMs: 1 };
  const conn = (statuses: unknown[], height = 50) => {
    let i = 0;
    return {
      getSignatureStatuses: jest.fn(async () => ({ value: [statuses[Math.min(i++, statuses.length - 1)]] })),
      getBlockHeight: jest.fn(async () => height),
    } as never;
  };

  it('polls over HTTP until the transaction is confirmed (no WebSocket)', async () => {
    const c = conn([null, { confirmationStatus: 'processed', err: null }, { confirmationStatus: 'confirmed', err: null }]);
    await expect(confirmOrThrow(c, strategy, fast)).resolves.toBeUndefined();
    expect((c as any).getSignatureStatuses).toHaveBeenCalledTimes(3);
  });

  it('throws OnchainFailure carrying the signature when the transaction failed on-chain', async () => {
    const err = await confirmOrThrow(conn([{ confirmationStatus: 'confirmed', err: { InstructionError: [2, { Custom: 6001 }] } }]), strategy, fast).catch(
      (e) => e,
    );
    expect(err).toBeInstanceOf(OnchainFailure);
    expect(err.signature).toBe('SIG');
    expect(classifyTxError(err)).toBe('failed_onchain');
  });

  it('gives up once the blockhash has expired', async () => {
    await expect(confirmOrThrow(conn([null], 101), strategy, fast)).rejects.toThrow(/expired/);
  });
});
