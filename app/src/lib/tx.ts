import { Buffer } from 'buffer';
import {
  createAssociatedTokenAccountIdempotentInstruction,
  createBurnCheckedInstruction,
  createCloseAccountInstruction,
  createRevokeInstruction,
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

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Wait for a sent transaction by polling getSignatureStatuses over HTTP. No WebSocket: works through the server's
 * RPC proxy and survives Android pausing sockets. Throws OnchainFailure (with the signature) if it failed on-chain,
 * and an "expired" error once the blockhash can no longer land.
 */
export async function confirmOrThrow(
  connection: Pick<Connection, 'getSignatureStatuses' | 'getBlockHeight'>,
  strategy: { signature: string; blockhash: string; lastValidBlockHeight: number },
  opts: { pollMs?: number; maxMs?: number } = {},
): Promise<void> {
  const pollMs = opts.pollMs ?? 1000;
  const deadline = Date.now() + (opts.maxMs ?? 120_000);
  for (let i = 0; ; i++) {
    const status = (await connection.getSignatureStatuses([strategy.signature])).value[0];
    if (status?.err) throw new OnchainFailure(strategy.signature, status.err);
    if (status && (status.confirmationStatus === 'confirmed' || status.confirmationStatus === 'finalized')) return;
    if (!status && i % 5 === 0 && (await connection.getBlockHeight('confirmed')) > strategy.lastValidBlockHeight)
      throw new Error('transaction expired before it was confirmed');
    if (Date.now() > deadline) throw new Error('transaction not confirmed in time (timed out)');
    await sleep(pollMs);
  }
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

export const swapSimMemo = (amountSol: number, outUsdc: number) => `salvio:swap-sim:SOL->USDC:${amountSol}:${round(outUsdc, 2)}`;
export const stableSimMemo = (amountSol: number, outUsdc: number) => `salvio:stable-sim:${amountSol}:${round(outUsdc, 2)}`;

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

/** A fix the wallet check-up proposes. Amounts are base units; program is the token program the account lives in. */
export type CheckupAction =
  | { kind: 'close'; account: string; program: string }
  | { kind: 'burn_close'; account: string; mint: string; amount: bigint; decimals: number; program: string }
  | { kind: 'revoke'; account: string; program: string };

/** Fixes per transaction: burn+close needs the account and the mint, so 8 stays well under the 1232-byte limit. */
export const CHECKUP_ACTIONS_PER_TX = 8;

export function checkupInstructions(owner: PublicKey, a: CheckupAction): TransactionInstruction[] {
  const account = new PublicKey(a.account);
  const program = new PublicKey(a.program);
  switch (a.kind) {
    case 'close':
      return [createCloseAccountInstruction(account, owner, owner, [], program)];
    case 'burn_close':
      return [
        createBurnCheckedInstruction(account, new PublicKey(a.mint), owner, a.amount, a.decimals, [], program),
        createCloseAccountInstruction(account, owner, owner, [], program),
      ];
    case 'revoke':
      return [createRevokeInstruction(account, owner, [], program)];
  }
}

/** All the check-up fixes as transactions sharing one blockhash, so the wallet signs them in a single approval. */
export async function buildCheckupTxs(
  connection: Pick<Connection, 'getLatestBlockhashAndContext'>,
  owner: PublicKey,
  actions: CheckupAction[],
): Promise<{ transactions: VersionedTransaction[]; latestBlockhash: { blockhash: string; lastValidBlockHeight: number }; minContextSlot: number }> {
  const {
    context: { slot: minContextSlot },
    value: latestBlockhash,
  } = await connection.getLatestBlockhashAndContext();
  const transactions: VersionedTransaction[] = [];
  for (let i = 0; i < actions.length; i += CHECKUP_ACTIONS_PER_TX) {
    const instructions = actions.slice(i, i + CHECKUP_ACTIONS_PER_TX).flatMap((a) => checkupInstructions(owner, a));
    const message = new TransactionMessage({ payerKey: owner, recentBlockhash: latestBlockhash.blockhash, instructions }).compileToV0Message();
    transactions.push(new VersionedTransaction(message));
  }
  return { transactions, latestBlockhash, minContextSlot };
}
