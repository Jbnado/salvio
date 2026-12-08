import { Connection, LAMPORTS_PER_SOL, PublicKey, VersionedTransaction } from '@solana/web3.js'
import { getFaucetAddress, getTokens, requestFaucet } from '../../lib/api'
import { SOL_MINT } from '../../lib/balances'
import type { ActionId } from '../../lib/lessonEngine'
import {
  buildMemoTx,
  buildTransferTx,
  confirmOrThrow,
  simulateSwap,
  stableSimMemo,
  swapSimMemo,
  Unconfirmed,
  type BuiltTx,
} from '../../lib/tx'
import { classifyTxError, type ActionErrorKind } from '../../lib/txErrors'

export type { ActionErrorKind }

export class ActionError extends Error {
  constructor(
    readonly kind: ActionErrorKind,
    readonly retryAfterSec?: number,
  ) {
    super(kind)
  }
}

/** The slice of useMobileWallet() the lesson actions need (kept small so it can be faked in tests). */
export type LessonWallet = {
  account?: { address: PublicKey }
  connect(): Promise<{ address: PublicKey }>
  signAndSendTransaction(tx: VersionedTransaction, minContextSlot: number): Promise<string>
  /** Authorizes and signs in one trip to the wallet. Optional so tests and older shapes still work. */
  signMessages?(message: Uint8Array): Promise<Uint8Array>
  connection: Connection
}

export type ActionContext = { wallet: LessonWallet; target?: string; pollMs?: number; timeoutMs?: number }
export type ActionResult = {
  signature?: string
  simulated?: { amountSol: number; outUsdc: number }
  /** Done in the practice wallet inside Salvio: nothing on any blockchain, no explorer link. */
  practice?: boolean
  /** The wallet signed the lesson's ownership message (no transaction, no fee). */
  signedMessage?: boolean
}

export const LESSON_SEND_SOL = 0.01
export const LESSON_SIM_SOL = 0.01
const ENOUGH_PRACTICE_LAMPORTS = 0.02 * LAMPORTS_PER_SOL
const FEE_LAMPORTS = 10_000
export const SIM_SLIPPAGE_BPS = 50

/** Signed in lesson 1: proves you hold the key without showing it. Not a transaction: no fee, no network needed. */
export const OWNERSHIP_MESSAGE =
  'Salvio lesson 1: I own this wallet. Signing this message moves no money and costs no fee.'

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

async function owner(w: LessonWallet): Promise<PublicKey> {
  return w.account?.address ?? (await w.connect()).address
}

async function signSendConfirm(ctx: ActionContext, built: BuiltTx): Promise<string> {
  const w = ctx.wallet
  const signature = await w.signAndSendTransaction(built.transaction, built.minContextSlot)
  try {
    await confirmOrThrow(
      w.connection,
      { signature, ...built.latestBlockhash },
      { pollMs: ctx.pollMs, maxMs: ctx.timeoutMs },
    )
  } catch (e) {
    // Sent, just not seen confirmed yet (slow or flaky RPC): the lesson's step happened, like the faucet's.
    if (!(e instanceof Unconfirmed)) throw e
  }
  return signature
}

async function requireSol(w: LessonWallet, who: PublicKey, lamports: number) {
  if ((await w.connection.getBalance(who)) < lamports + FEE_LAMPORTS) throw new ActionError('insufficient_funds')
}

export async function solPrice(): Promise<number> {
  const [sol] = await getTokens([SOL_MINT])
  if (!sol?.priceUsd) throw new ActionError('network')
  return sol.priceUsd
}

async function receiveFaucet(ctx: ActionContext): Promise<ActionResult> {
  const w = ctx.wallet
  const me = await owner(w)
  const before = await w.connection.getBalance(me)
  const r = await requestFaucet(me.toBase58())
  if (!r.ok) {
    if (r.reason === 'rate_limited' && before >= ENOUGH_PRACTICE_LAMPORTS) return {}
    if (r.reason === 'rate_limited') throw new ActionError('faucet_rate_limited', r.retryAfterSec)
    throw new ActionError(r.reason === 'empty' ? 'faucet_empty' : 'network')
  }
  const deadline = Date.now() + (ctx.timeoutMs ?? 30_000)
  while (Date.now() < deadline) {
    if ((await w.connection.getBalance(me)) > before) return { signature: r.signature }
    await sleep(ctx.pollMs ?? 1500)
  }
  // The faucet tx was sent; the RPC is just slow to show it. Don't fail the lesson over that.
  return { signature: r.signature }
}

async function memoSim(ctx: ActionContext, memo: (sol: number, usdc: number) => string): Promise<ActionResult> {
  const w = ctx.wallet
  const me = await owner(w)
  await requireSol(w, me, 0)
  const { outUsdc } = simulateSwap(LESSON_SIM_SOL, await solPrice(), SIM_SLIPPAGE_BPS)
  const signature = await signSendConfirm(ctx, await buildMemoTx(w.connection, me, memo(LESSON_SIM_SOL, outUsdc)))
  return { signature, simulated: { amountSol: LESSON_SIM_SOL, outUsdc } }
}

async function run(action: ActionId, ctx: ActionContext): Promise<ActionResult> {
  const w = ctx.wallet
  switch (action) {
    case 'connect_wallet':
      if (w.signMessages) {
        await w.signMessages(new TextEncoder().encode(OWNERSHIP_MESSAGE))
        return { signedMessage: true }
      }
      await w.connect()
      return {}
    case 'receive_faucet':
      return receiveFaucet(ctx)
    case 'scan_token':
      return {} // the card itself opens the scanner and completes on "Got it"
    case 'send_sol': {
      const me = await owner(w)
      const lamports = Math.round(LESSON_SEND_SOL * LAMPORTS_PER_SOL)
      await requireSol(w, me, lamports)
      const to = new PublicKey(ctx.target ?? (await getFaucetAddress()))
      return { signature: await signSendConfirm(ctx, await buildTransferTx(w.connection, me, to, lamports)) }
    }
    case 'swap_sim_memo':
      return memoSim(ctx, swapSimMemo)
    case 'stable_sim_memo':
      return memoSim(ctx, stableSimMemo)
  }
}

export async function runAction(action: ActionId, ctx: ActionContext): Promise<ActionResult> {
  try {
    return await run(action, ctx)
  } catch (e) {
    throw e instanceof ActionError ? e : new ActionError(classifyTxError(e))
  }
}
