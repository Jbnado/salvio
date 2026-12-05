export type TxErrorKind = 'user_rejected' | 'no_wallet' | 'wrong_network' | 'insufficient_funds' | 'network' | 'unknown';
/** Everything a lesson action can fail with: wallet/RPC errors plus the practice faucet's limits. */
export type ActionErrorKind = TxErrorKind | 'faucet_rate_limited' | 'faucet_empty';

// MWA protocol error codes (spec): -1 ERROR_AUTHORIZATION_FAILED, -3 ERROR_NOT_SIGNED
const REJECT_CODES = new Set<string | number>([-1, -3, 'ERROR_AUTHORIZATION_FAILED', 'ERROR_NOT_SIGNED', 'ERROR_SESSION_CLOSED']);

export function classifyTxError(e: unknown): TxErrorKind {
  const code = (e as { code?: string | number } | null)?.code;
  const msg = e instanceof Error ? e.message : typeof e === 'string' ? e : '';
  if (code === 'ERROR_WALLET_NOT_FOUND' || /no installed wallet|wallet not found/i.test(msg)) return 'no_wallet';
  if ((code !== undefined && REJECT_CODES.has(code)) || /reject|declin|cancel|not signed|session closed/i.test(msg)) return 'user_rejected';
  if (/insufficient|custom program error: 0x1\b|no record of a prior credit/i.test(msg)) return 'insufficient_funds';
  if (/blockhash not found|genesis hash|cluster/i.test(msg)) return 'wrong_network';
  if (/network request failed|fetch failed|timed? ?out/i.test(msg)) return 'network';
  return 'unknown';
}
