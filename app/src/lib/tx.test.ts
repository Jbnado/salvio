import { Keypair, PublicKey, SystemProgram } from '@solana/web3.js';
import { buildMemoTx, buildTransferTx, MEMO_PROGRAM_ID, swapSimMemo, simulateSwap, stableSimMemo } from './tx';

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
    const { transaction } = await buildMemoTx(connection, from, 'lumo:swap-sim:SOL->USDC:0.01');
    const msg = transaction.message;
    const ix = msg.compiledInstructions[0];
    expect(msg.staticAccountKeys[ix.programIdIndex].equals(new PublicKey(MEMO_PROGRAM_ID))).toBe(true);
    expect(Buffer.from(ix.data).toString('utf8')).toBe('lumo:swap-sim:SOL->USDC:0.01');
  });
});

describe('swap simulation', () => {
  it('computes USDC out from the real SOL price, minus slippage for the minimum', () => {
    expect(simulateSwap(0.01, 135, 50)).toEqual({ outUsdc: 1.35, minOutUsdc: 1.34325 });
  });
  it('builds memo texts', () => {
    expect(swapSimMemo(0.01, 1.35)).toBe('lumo:swap-sim:SOL->USDC:0.01:1.35');
    expect(stableSimMemo(0.01, 1.35)).toBe('lumo:stable-sim:0.01:1.35');
  });
});
