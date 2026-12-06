import { SOL_MINT } from './balances';
import type { SwapQuote } from './types';

export type CoachMoment = 'rent_deposit' | 'insufficient_fee' | 'high_slippage' | 'lookalike_address' | 'sending_all_sol';

export const FEE_RESERVE_SOL = 0.00001;
export const MIN_REMAINING_SOL = 0.002;
export const HIGH_SLIPPAGE_BPS = 100;
export const HIGH_PRICE_IMPACT_PCT = 1;
/** Rent-exempt deposit of one token account (165 bytes). */
export const TOKEN_ACCOUNT_RENT_SOL = 0.00204;
/** Network + priority fee headroom for a Jupiter swap transaction. */
export const SWAP_FEE_RESERVE_SOL = 0.0005;

/** Address-poisoning check: same first 4 + last 4 chars as a known counterparty, but a different address. */
export function isLookalike(target: string, known: string[]): string | null {
  if (known.includes(target)) return null;
  const head = target.slice(0, 4);
  const tail = target.slice(-4);
  return known.find((k) => k !== target && k.slice(0, 4) === head && k.slice(-4) === tail) ?? null;
}

export function coachForSend(p: {
  target: string;
  known: string[];
  mint: string;
  amount: number;
  solBalance: number;
  destHasTokenAccount: boolean;
}): CoachMoment[] {
  const out: CoachMoment[] = [];
  if (isLookalike(p.target, p.known)) out.push('lookalike_address');
  const isSol = p.mint === SOL_MINT;
  const solNeeded = (isSol ? p.amount : 0) + FEE_RESERVE_SOL;
  if (solNeeded > p.solBalance) out.push('insufficient_fee');
  else if (isSol && p.solBalance - solNeeded < MIN_REMAINING_SOL) out.push('sending_all_sol');
  if (!isSol && !p.destHasTokenAccount) out.push('rent_deposit');
  return out;
}

export function coachForSwap(p: { quote: SwapQuote; solBalance: number; outputMintHeld: boolean }): CoachMoment[] {
  const out: CoachMoment[] = [];
  // Swapping SOL wraps it in a temporary wSOL account (deposit refunded at the end) and may open the output account.
  const inSol = Number(p.quote.inAmount) / 1e9;
  const needed = inSol + SWAP_FEE_RESERVE_SOL + TOKEN_ACCOUNT_RENT_SOL + (p.outputMintHeld ? 0 : TOKEN_ACCOUNT_RENT_SOL);
  if (p.solBalance < FEE_RESERVE_SOL || needed > p.solBalance) out.push('insufficient_fee');
  if (p.quote.slippageBps > HIGH_SLIPPAGE_BPS || p.quote.priceImpactPct > HIGH_PRICE_IMPACT_PCT) out.push('high_slippage');
  if (!p.outputMintHeld) out.push('rent_deposit');
  return out;
}

/** Moments that must stop the flow before the wallet opens. */
export const BLOCKING: ReadonlySet<CoachMoment> = new Set(['insufficient_fee']);
