import { isValidSolanaAddress } from './address';
import type { RiskLevel } from './risk';

/** Output token of a swap: a pasted mint wins; an invalid paste never silently falls back to the selected chip. */
export function resolveSwapOutput(customMint: string, chipMint: string): { mint: string | null; invalid: boolean } {
  const pasted = customMint.trim();
  if (!pasted) return { mint: chipMint, invalid: false };
  return isValidSolanaAddress(pasted) ? { mint: pasted, invalid: false } : { mint: null, invalid: true };
}

export type RiskStatus = 'none' | 'loading' | 'error' | 'success';

/** The risk light must be seen before every real send/swap: wait for it, and require an explicit OK when it is red or unavailable. */
export function riskGate(status: RiskStatus, level: RiskLevel | null): { blocked: boolean; needsAck: boolean; unchecked: boolean } {
  if (status === 'loading') return { blocked: true, needsAck: false, unchecked: false };
  if (status === 'error') return { blocked: false, needsAck: true, unchecked: true };
  return { blocked: false, needsAck: status === 'success' && level === 'red', unchecked: false };
}
