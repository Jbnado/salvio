import { isValidSolanaAddress } from './address'
import type { RiskLevel } from './risk'

const WSOL_MINT = 'So11111111111111111111111111111111111111112'

/** Output token of a swap: a pasted mint wins; an invalid paste never silently falls back to the selected chip. */
export function resolveSwapOutput(customMint: string, chipMint: string): { mint: string | null; invalid: boolean } {
  const pasted = customMint.trim()
  if (!pasted) return { mint: chipMint, invalid: false }
  // The input is always SOL: SOL as the output is not a swap.
  return isValidSolanaAddress(pasted) && pasted !== WSOL_MINT
    ? { mint: pasted, invalid: false }
    : { mint: null, invalid: true }
}

export type RiskStatus = 'none' | 'loading' | 'error' | 'success'

/** The risk light must be seen before every real send/swap: wait for it, and require an explicit OK when it is red or unavailable. */
export function riskGate(
  status: RiskStatus,
  level: RiskLevel | null,
): { blocked: boolean; needsAck: boolean; unchecked: boolean } {
  if (status === 'loading') return { blocked: true, needsAck: false, unchecked: false }
  if (status === 'error') return { blocked: false, needsAck: true, unchecked: true }
  return { blocked: false, needsAck: status === 'success' && level === 'red', unchecked: false }
}

/** Quick buy straight from a checked token: never for a red token, and never for SOL (SOL is what pays). */
export function buyOffer(mint: string, level: RiskLevel): boolean {
  return mint !== WSOL_MINT && level !== 'red'
}

/** Where a token handed to the swap screen goes: its chip if it has one, otherwise the pasted-address field. */
export function swapPreset(
  mint: string | undefined,
  chipMints: string[],
  fallback: string,
): { outMint: string; customMint: string } {
  if (!mint) return { outMint: fallback, customMint: '' }
  return chipMints.includes(mint) ? { outMint: mint, customMint: '' } : { outMint: fallback, customMint: mint }
}
