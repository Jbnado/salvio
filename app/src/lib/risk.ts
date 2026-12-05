import type { TokenRiskInput } from './types';

export type RiskLevel = 'green' | 'yellow' | 'red';
export type RiskReason =
  | 'mint_authority'
  | 'freeze_authority'
  | 'honeypot'
  | 'concentrated'
  | 'very_concentrated'
  | 'low_liquidity'
  | 'very_low_liquidity'
  | 'new_pool'
  | 'low_trust_score'
  | 'not_enough_data';

export const RED_LIQUIDITY_USD = 10_000;
export const YELLOW_LIQUIDITY_USD = 100_000;
export const RED_TOP10_PCT = 80;
export const YELLOW_TOP10_PCT = 50;
export const NEW_POOL_DAYS = 7;
export const LOW_GT_SCORE = 50;

export function scoreRisk(input: TokenRiskInput | null): { level: RiskLevel; reasons: RiskReason[] } {
  if (!input) return { level: 'yellow', reasons: ['not_enough_data'] };
  const fields = [input.mintAuthority, input.freezeAuthority, input.top10Pct, input.liquidityUsd, input.poolAgeDays, input.gtScore];
  if (fields.filter((f) => f === null).length >= 3) return { level: 'yellow', reasons: ['not_enough_data'] };

  const red: RiskReason[] = [];
  if (input.mintAuthority === true) red.push('mint_authority');
  if (input.isHoneypot === true) red.push('honeypot');
  if (input.liquidityUsd !== null && input.liquidityUsd < RED_LIQUIDITY_USD) red.push('very_low_liquidity');
  if (input.top10Pct !== null && input.top10Pct >= RED_TOP10_PCT) red.push('very_concentrated');

  const yellow: RiskReason[] = [];
  if (input.freezeAuthority === true) yellow.push('freeze_authority');
  if (input.top10Pct !== null && input.top10Pct >= YELLOW_TOP10_PCT && input.top10Pct < RED_TOP10_PCT) yellow.push('concentrated');
  if (input.liquidityUsd !== null && input.liquidityUsd >= RED_LIQUIDITY_USD && input.liquidityUsd < YELLOW_LIQUIDITY_USD)
    yellow.push('low_liquidity');
  if (input.poolAgeDays !== null && input.poolAgeDays < NEW_POOL_DAYS) yellow.push('new_pool');
  if (input.gtScore !== null && input.gtScore < LOW_GT_SCORE) yellow.push('low_trust_score');

  const level: RiskLevel = red.length ? 'red' : yellow.length ? 'yellow' : 'green';
  return { level, reasons: [...red, ...yellow] };
}
