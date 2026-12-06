import { coachForSend, coachForSwap, isLookalike } from './coach';
import { SOL_MINT } from './balances';
import type { SwapQuote } from './types';

const KNOWN = 'GNP8LCKqJevCZMXaGYMqEC9FfzaNUgtToJv2yu9Vqsnp';
const FAKE = 'GNP8zzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzVqsnp';
const OTHER = 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263';
const USDC = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v';

const quote = (slippageBps: number, priceImpactPct: number): SwapQuote => ({
  inAmount: '1', outAmount: '1', priceImpactPct, slippageBps, routeLabel: 'X', raw: {},
});
const send = (over: Partial<Parameters<typeof coachForSend>[0]> = {}) =>
  coachForSend({ target: OTHER, known: [KNOWN], mint: SOL_MINT, amount: 0.1, solBalance: 1, destHasTokenAccount: true, ...over });

describe('isLookalike', () => {
  it('detects same 4+4 with different middle', () => {
    expect(isLookalike(FAKE, [OTHER, KNOWN])).toBe(KNOWN);
  });
  it('ignores the exact same address', () => {
    expect(isLookalike(KNOWN, [KNOWN])).toBeNull();
  });
});

describe('coachForSend', () => {
  it('is quiet for a normal send', () => {
    expect(send()).toEqual([]);
  });
  it('flags lookalike_address', () => {
    expect(send({ target: FAKE })).toContain('lookalike_address');
  });
  it('flags rent_deposit for a new SPL account', () => {
    expect(send({ mint: USDC, amount: 5, destHasTokenAccount: false })).toContain('rent_deposit');
  });
  it('no rent_deposit for SOL sends', () => {
    expect(send({ destHasTokenAccount: false })).not.toContain('rent_deposit');
  });
  it('insufficient_fee blocks when SOL cannot cover amount + fee', () => {
    expect(send({ amount: 1, solBalance: 1 })).toContain('insufficient_fee');
    expect(send({ mint: USDC, amount: 5, solBalance: 0.000005 })).toContain('insufficient_fee');
  });
  it('sending_all_sol when remaining < 0.002', () => {
    expect(send({ amount: 0.999, solBalance: 1 })).toContain('sending_all_sol');
    expect(send({ amount: 0.99, solBalance: 1 })).not.toContain('sending_all_sol');
  });
});

describe('coachForSwap', () => {
  it('high_slippage at 150 bps', () => {
    expect(coachForSwap({ quote: quote(150, 0.1), solBalance: 1, outputMintHeld: true })).toEqual(['high_slippage']);
  });
  it('high_slippage when price impact > 1%', () => {
    expect(coachForSwap({ quote: quote(50, 1.5), solBalance: 1, outputMintHeld: true })).toEqual(['high_slippage']);
  });
  it('rent_deposit when output token not held', () => {
    expect(coachForSwap({ quote: quote(50, 0.1), solBalance: 1, outputMintHeld: false })).toEqual(['rent_deposit']);
  });
  it('insufficient_fee when swapping the whole balance (no room for fees and the temporary wSOL account)', () => {
    const all: SwapQuote = { ...quote(50, 0.1), inAmount: '100000000' }; // 0.1 SOL
    expect(coachForSwap({ quote: all, solBalance: 0.1, outputMintHeld: true })).toContain('insufficient_fee');
    expect(coachForSwap({ quote: all, solBalance: 0.11, outputMintHeld: true })).not.toContain('insufficient_fee');
    // a new output token account needs its own deposit
    expect(coachForSwap({ quote: all, solBalance: 0.103, outputMintHeld: false })).toContain('insufficient_fee');
  });
  it('insufficient_fee with no SOL', () => {
    expect(coachForSwap({ quote: quote(50, 0.1), solBalance: 0, outputMintHeld: true })).toContain('insufficient_fee');
  });
});
