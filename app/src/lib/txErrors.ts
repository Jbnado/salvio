export type TxErrorKind =
  | 'failed_onchain'
  | 'unconfirmed'
  | 'user_rejected'
  | 'no_wallet'
  | 'wrong_network'
  | 'insufficient_funds'
  | 'network'
  | 'unknown'
/** Everything a lesson action can fail with: wallet/RPC errors plus the practice faucet's limits. */
export type ActionErrorKind = TxErrorKind | 'faucet_rate_limited' | 'faucet_empty'

// MWA protocol error codes (spec): -1 ERROR_AUTHORIZATION_FAILED, -3 ERROR_NOT_SIGNED
const REJECT_CODES = new Set<string | number>([
  -1,
  -3,
  'ERROR_AUTHORIZATION_FAILED',
  'ERROR_NOT_SIGNED',
  'ERROR_SESSION_CLOSED',
])

/** The wallet sent the transaction, but the network could not be asked whether it landed before the deadline. */
export class Unconfirmed extends Error {
  constructor(public signature: string) {
    super('transaction sent, but its confirmation could not be checked in time')
  }
}

/** The wallet sent the transaction but the network executed it with an error (e.g. slippage exceeded). Fee was paid. */
export class OnchainFailure extends Error {
  constructor(
    public signature: string,
    public detail: unknown,
  ) {
    super(`transaction failed on-chain: ${JSON.stringify(detail)}`)
  }
}

export function classifyTxError(e: unknown): TxErrorKind {
  if (e instanceof OnchainFailure) return 'failed_onchain'
  if (e instanceof Unconfirmed) return 'unconfirmed'
  const code = (e as { code?: string | number } | null)?.code
  const msg = e instanceof Error ? e.message : typeof e === 'string' ? e : ''
  if (code === 'ERROR_WALLET_NOT_FOUND' || /no installed wallet|wallet not found/i.test(msg)) return 'no_wallet'
  if ((code !== undefined && REJECT_CODES.has(code)) || /reject|declin|cancel|not signed|session closed/i.test(msg))
    return 'user_rejected'
  if (/insufficient|custom program error: 0x1\b|no record of a prior credit/i.test(msg)) return 'insufficient_funds'
  if (/blockhash not found|genesis hash|cluster/i.test(msg)) return 'wrong_network'
  if (/network request failed|fetch failed|timed? ?out/i.test(msg)) return 'network'
  return 'unknown'
}

const REAL_COPY = new Set<TxErrorKind>(['insufficient_funds', 'wrong_network'])

/** i18n key for an error: the mainnet wallet gets its own copy where the lesson text would be wrong. */
export function txErrorKey(kind: TxErrorKind, network: 'devnet' | 'mainnet'): string {
  return network === 'mainnet' && REAL_COPY.has(kind) ? `tx.error.real.${kind}` : `tx.error.${kind}`
}

/**
 * Copy for a failed wallet connection. Wallets answer "declined" both when the person cancels and when the wallet is in
 * test mode and refuses mainnet, so that message names both.
 */
export function connectErrorKey(kind: TxErrorKind): string {
  return kind === 'user_rejected' ? 'connect.error.declined' : txErrorKey(kind, 'mainnet')
}
