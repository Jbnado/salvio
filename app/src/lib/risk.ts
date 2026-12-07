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
  | 'not_enough_data'
  | 'reported'
  | 'dumping';

export const RED_LIQUIDITY_USD = 10_000;
export const YELLOW_LIQUIDITY_USD = 100_000;
export const RED_TOP10_PCT = 80;
export const YELLOW_TOP10_PCT = 50;
export const NEW_POOL_DAYS = 7;
export const LOW_GT_SCORE = 50;
/** A market this deep and old is an established token: its top wallets are mostly exchanges and protocol vaults. */
export const ESTABLISHED_LIQUIDITY_USD = 1_000_000;
export const ESTABLISHED_POOL_DAYS = 180;

/**
 * Issued tokens whose mint/freeze authority is held by the issuer by design (stablecoins, the Seeker token,
 * liquid staking pools). For these a live authority is expected, not a rug signal.
 */
export const TRUSTED_ISSUED_MINTS = new Set([
  'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v', // USDC
  'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB', // USDT
  '2b1kV6DkPAnxd5ixfnxCpjxmKwqjjaYmCZfHsFu24GXo', // PYUSD
  'SKRbvo6Gf7GondiT3BbTfuRDPqLWei4j2Qy2NPGZhW3', // SKR (Seeker)
  'J1toso1uCk3RLmjorhTtrVwY9HJ7X8V9yYac6Y7kGCPn', // jitoSOL
  'mSoLzYCxHdYgdzU16g5QSh3i5K3z3KZK7ytfqcJm7So', // mSOL
  'jupSoLaHXQiZZTSfEWMTRRgpnyFm8f6sZdosWBjx93v', // JupSOL
  'bSo13r4TkiE4KumL71LsHTPpL2euBYLFx6h9HP3piy1', // bSOL
]);

export function scoreRisk(input: TokenRiskInput | null): { level: RiskLevel; reasons: RiskReason[] } {
  if (!input) return { level: 'yellow', reasons: ['not_enough_data'] };
  const fields = [input.mintAuthority, input.freezeAuthority, input.top10Pct, input.liquidityUsd, input.poolAgeDays, input.gtScore];
  if (fields.filter((f) => f === null).length >= 3) return { level: 'yellow', reasons: ['not_enough_data'] };

  const trusted = TRUSTED_ISSUED_MINTS.has(input.address);
  const deepMarket = input.liquidityUsd !== null && input.liquidityUsd >= YELLOW_LIQUIDITY_USD;
  const mintLive = input.mintAuthority === true && !trusted;
  const established =
    input.liquidityUsd !== null &&
    input.liquidityUsd >= ESTABLISHED_LIQUIDITY_USD &&
    input.poolAgeDays !== null &&
    input.poolAgeDays >= ESTABLISHED_POOL_DAYS;
  const top10 = input.top10Pct;

  const red: RiskReason[] = [];
  // A live mint authority is a rug signal on a thin market; on a deep one it is usually an issuer or a pool.
  if (mintLive && !deepMarket) red.push('mint_authority');
  if (input.isHoneypot === true) red.push('honeypot');
  if (input.liquidityUsd !== null && input.liquidityUsd < RED_LIQUIDITY_USD) red.push('very_low_liquidity');
  if (top10 !== null && top10 >= RED_TOP10_PCT && !established) red.push('very_concentrated');

  const yellow: RiskReason[] = [];
  if (mintLive && deepMarket) yellow.push('mint_authority');
  if (input.freezeAuthority === true && !trusted) yellow.push('freeze_authority');
  if (top10 !== null && top10 >= YELLOW_TOP10_PCT && (top10 < RED_TOP10_PCT || established)) yellow.push('concentrated');
  if (input.liquidityUsd !== null && input.liquidityUsd >= RED_LIQUIDITY_USD && input.liquidityUsd < YELLOW_LIQUIDITY_USD)
    yellow.push('low_liquidity');
  if (input.poolAgeDays !== null && input.poolAgeDays < NEW_POOL_DAYS) yellow.push('new_pool');
  if (input.gtScore !== null && input.gtScore < LOW_GT_SCORE) yellow.push('low_trust_score');

  const level: RiskLevel = red.length ? 'red' : yellow.length ? 'yellow' : 'green';
  return { level, reasons: [...red, ...yellow] };
}
