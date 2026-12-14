import type { Connection, PublicKey, VersionedTransaction } from '@solana/web3.js'

import { SWAP_FEE_RESERVE_SOL, TOKEN_ACCOUNT_RENT_SOL } from './coach'

/** What a dry run of the swap showed for the paying wallet. solAfter is null when the RPC did not return the account. */
export type SwapDryRun = { err: unknown; solBefore: number; solAfter: number | null }
export type SwapSimVerdict = 'ok' | 'would_fail' | 'takes_too_much' | 'unknown'

/** On top of the amount being swapped: fees plus the rent of up to two token accounts (output and temporary wSOL). */
export const MAX_EXTRA_LAMPORTS = Math.round((SWAP_FEE_RESERVE_SOL + 2 * TOKEN_ACCOUNT_RENT_SOL) * 1e9)

/**
 * "Before you sign, check": compare what the transaction would really do with what the quote showed.
 * 'unknown' never blocks: the wallet runs its own simulation, this is an extra pair of eyes.
 */
export function judgeSwapSimulation(sim: SwapDryRun | null, inLamports: number): SwapSimVerdict {
  if (!sim) return 'unknown'
  if (sim.err) return 'would_fail'
  if (sim.solAfter === null) return 'unknown'
  return sim.solBefore - sim.solAfter > inLamports + MAX_EXTRA_LAMPORTS ? 'takes_too_much' : 'ok'
}

/** Simulates the unsigned swap against current chain state and reads the payer's SOL before and after. */
export async function dryRunSwap(
  connection: Pick<Connection, 'simulateTransaction' | 'getBalance'>,
  tx: VersionedTransaction,
  owner: PublicKey,
): Promise<SwapDryRun> {
  const [solBefore, sim] = await Promise.all([
    connection.getBalance(owner, 'confirmed'),
    connection.simulateTransaction(tx, {
      sigVerify: false,
      replaceRecentBlockhash: true,
      commitment: 'confirmed',
      accounts: { encoding: 'base64', addresses: [owner.toBase58()] },
    }),
  ])
  return { err: sim.value.err, solBefore, solAfter: sim.value.accounts?.[0]?.lamports ?? null }
}

/**
 * The least the swap can deliver, in the output token's smallest unit: the quoted amount less the slippage the user
 * accepted. Below this the transaction fails on chain instead of delivering less. Null when the quote is unreadable.
 */
export function minReceived(outAmount: string, slippageBps: number): number | null {
  if (!/^\d+$/.test(outAmount)) return null
  return Number((BigInt(outAmount) * BigInt(10_000 - slippageBps)) / 10_000n)
}
