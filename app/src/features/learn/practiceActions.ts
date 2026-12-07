import type { ActionId } from '../../lib/lessonEngine'
import {
  createPracticeWallet,
  loadPracticeWallet,
  PRACTICE_FEE_SOL,
  practiceFaucet,
  practiceSend,
  practiceSwap,
  savePracticeWallet,
  type PracticeWallet,
} from '../../lib/practiceWallet'
import { simulateSwap } from '../../lib/tx'
import { LESSON_SEND_SOL, LESSON_SIM_SOL, SIM_SLIPPAGE_BPS, solPrice, type ActionResult } from './actions'

/** What the practice approval sheet shows before "signing", the way a real wallet would. */
export type Approval =
  | { kind: 'connect' }
  | { kind: 'send'; amountSol: number; to: string | null; feeSol: number } // to: null = back to Salvio's faucet
  | { kind: 'swap' | 'stable'; amountSol: number; outUsdc: number; feeSol: number }

/** null when the step needs no signature (receiving, scanning). */
export async function practiceApproval(action: ActionId, target?: string): Promise<Approval | null> {
  switch (action) {
    case 'connect_wallet':
      return { kind: 'connect' }
    case 'send_sol':
      return { kind: 'send', amountSol: LESSON_SEND_SOL, to: target ?? null, feeSol: PRACTICE_FEE_SOL }
    case 'swap_sim_memo':
    case 'stable_sim_memo': {
      const { outUsdc } = simulateSwap(LESSON_SIM_SOL, await solPrice(), SIM_SLIPPAGE_BPS)
      return {
        kind: action === 'swap_sim_memo' ? 'swap' : 'stable',
        amountSol: LESSON_SIM_SOL,
        outUsdc,
        feeSol: PRACTICE_FEE_SOL,
      }
    }
    default:
      return null
  }
}

async function wallet(): Promise<PracticeWallet> {
  return (await loadPracticeWallet()) ?? createPracticeWallet()
}

/** Runs a lesson step in the practice wallet, after the person approved it (approval is null when none was needed). */
export async function runPracticeAction(action: ActionId, approval: Approval | null): Promise<ActionResult> {
  const w = await wallet()
  switch (action) {
    case 'connect_wallet':
      await savePracticeWallet(w)
      return { practice: true }
    case 'receive_faucet': {
      const r = practiceFaucet(w)
      await savePracticeWallet(r.wallet)
      return { practice: true, signature: r.signature }
    }
    case 'send_sol': {
      const r = practiceSend(w, LESSON_SEND_SOL)
      await savePracticeWallet(r.wallet)
      return { practice: true, signature: r.signature }
    }
    case 'swap_sim_memo':
    case 'stable_sim_memo': {
      const outUsdc = approval && 'outUsdc' in approval ? approval.outUsdc : 0
      const r = practiceSwap(w, LESSON_SIM_SOL, outUsdc)
      await savePracticeWallet(r.wallet)
      return { practice: true, signature: r.signature, simulated: { amountSol: LESSON_SIM_SOL, outUsdc } }
    }
    case 'scan_token':
      return { practice: true }
  }
}
