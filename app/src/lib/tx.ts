import { Buffer } from 'buffer';
import {
  createAssociatedTokenAccountIdempotentInstruction,
  createTransferCheckedInstruction,
  getAssociatedTokenAddressSync,
} from '@solana/spl-token';
import {
  Connection,
  PublicKey,
  SystemProgram,
  TransactionInstruction,
  TransactionMessage,
  VersionedTransaction,
} from '@solana/web3.js';

import { OnchainFailure } from './txErrors';

export { OnchainFailure };

/** confirmTransaction resolves even when the transaction failed; this turns that into an error that keeps the signature. */
export async function confirmOrThrow(
  connection: Connection,
  strategy: { signature: string; blockhash: string; lastValidBlockHeight: number },
): Promise<void> {
  const r = await connection.confirmTransaction(strategy, 'confirmed');
  if (r.value.err) throw new OnchainFailure(strategy.signature, r.value.err);
}

export const MEMO_PROGRAM_ID = 'MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr';

export type BuiltTx = {
  transaction: VersionedTransaction;
  latestBlockhash: { blockhash: string; lastValidBlockHeight: number };
  minContextSlot: number;
};

async function build(connection: Connection, payer: PublicKey, instructions: TransactionInstruction[]): Promise<BuiltTx> {
  const {
    context: { slot: minContextSlot },
    value: latestBlockhash,
  } = await connection.getLatestBlockhashAndContext();
  const message = new TransactionMessage({ payerKey: payer, recentBlockhash: latestBlockhash.blockhash, instructions }).compileToV0Message();
  return { transaction: new VersionedTransaction(message), latestBlockhash, minContextSlot };
}

export function buildTransferTx(connection: Connection, from: PublicKey, to: PublicKey, lamports: number): Promise<BuiltTx> {
  return build(connection, from, [SystemProgram.transfer({ fromPubkey: from, toPubkey: to, lamports })]);
}

export function buildMemoTx(connection: Connection, signer: PublicKey, memo: string): Promise<BuiltTx> {
  const ix = new TransactionInstruction({
    programId: new PublicKey(MEMO_PROGRAM_ID),
    keys: [{ pubkey: signer, isSigner: true, isWritable: false }],
    data: Buffer.from(memo, 'utf8'),
  });
  return build(connection, signer, [ix]);
}

const round = (n: number, d: number) => Math.round(n * 10 ** d) / 10 ** d;

/** Devnet has no liquidity: price a SOL→USDC trade with the real SOL price and the chosen slippage. */
export function simulateSwap(amountSol: number, solPriceUsd: number, slippageBps: number): { outUsdc: number; minOutUsdc: number } {
  const out = amountSol * solPriceUsd;
  return { outUsdc: round(out, 6), minOutUsdc: round(out * (1 - slippageBps / 10_000), 6) };
}

export const swapSimMemo = (amountSol: number, outUsdc: number) => `lumo:swap-sim:SOL->USDC:${amountSol}:${round(outUsdc, 2)}`;
export const stableSimMemo = (amountSol: number, outUsdc: number) => `lumo:stable-sim:${amountSol}:${round(outUsdc, 2)}`;

/** "1.5" / "1,5" → base units as bigint. null for junk, zero, or more decimals than the mint supports. */
export function toRawAmount(ui: string, decimals: number): bigint | null {
  const m = /^(\d+)(?:[.,](\d+))?$/.exec(ui.trim());
  if (!m) return null;
  const frac = m[2] ?? '';
  if (frac.length > decimals) return null;
  const raw = BigInt(m[1] + frac.padEnd(decimals, '0'));
  return raw > 0n ? raw : null;
}

/** SPL / Token-2022 transfer. Creates the receiver's token account if missing (that is the ~0.002 SOL rent deposit). */
export function buildSplTransferTx(
  connection: Connection,
  owner: PublicKey,
  dest: PublicKey,
  mint: PublicKey,
  amount: bigint,
  decimals: number,
  tokenProgram: PublicKey,
): Promise<BuiltTx> {
  const fromAta = getAssociatedTokenAddressSync(mint, owner, false, tokenProgram);
  const toAta = getAssociatedTokenAddressSync(mint, dest, true, tokenProgram);
  return build(connection, owner, [
    createAssociatedTokenAccountIdempotentInstruction(owner, toAta, dest, mint, tokenProgram),
    createTransferCheckedInstruction(fromAta, mint, toAta, owner, amount, decimals, [], tokenProgram),
  ]);
}
