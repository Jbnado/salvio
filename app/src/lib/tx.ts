import { Buffer } from 'buffer';
import {
  Connection,
  PublicKey,
  SystemProgram,
  TransactionInstruction,
  TransactionMessage,
  VersionedTransaction,
} from '@solana/web3.js';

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
