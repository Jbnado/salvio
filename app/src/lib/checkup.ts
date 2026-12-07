/** One SPL / Token-2022 token account of the wallet, as the check-up needs it. */
export type TokenAccountInfo = {
  pubkey: string
  program: string
  mint: string
  rawAmount: string
  uiAmount: number
  decimals: number
  /** SOL held by the account itself: the rent deposit (plus the balance, for wrapped SOL). */
  lamports: number
  delegate: string | null
  delegatedAmount: string
  frozen: boolean
  isNative: boolean
  closeAuthority: string | null
  /** Token-2022 transfer fees still withheld in the account block closing it. */
  withheldFees: boolean
  /** Token-2022 extensions that make CloseAccount fail (confidential balances still pending, etc). */
  blockedByExtension: boolean
}

/** Account extensions that need extra steps before the account can be closed. */
const BLOCKING_EXTENSIONS = new Set(['confidentialTransferAccount', 'confidentialTransferFeeAmount'])

export type CheckupItem = { account: TokenAccountInfo }

export type CheckupPlan = {
  /** Zero-balance accounts: close them and the rent comes back. */
  empty: CheckupItem[]
  /** Someone else may move these tokens: revoke the permission. */
  delegations: CheckupItem[]
  /** Spam tokens: burn them and close the account. */
  junk: CheckupItem[]
  /** Wrapped SOL left behind by swaps: closing turns it back into plain SOL. */
  wrapped: CheckupItem[]
  recoverLamports: number
  issues: number
}

/** Reads a `getParsedTokenAccountsByOwner` entry (jsonParsed). */
export function parseTokenAccount(keyed: any): TokenAccountInfo {
  const info = keyed.account.data.parsed.info
  const fee = (info.extensions ?? []).find((e: any) => e?.extension === 'transferFeeAmount')
  return {
    pubkey: String(keyed.pubkey),
    program: String(keyed.account.owner),
    mint: info.mint,
    rawAmount: info.tokenAmount.amount,
    uiAmount: info.tokenAmount.uiAmount ?? 0,
    decimals: info.tokenAmount.decimals,
    lamports: keyed.account.lamports,
    delegate: info.delegate ?? null,
    delegatedAmount: info.delegatedAmount?.amount ?? '0',
    frozen: info.state === 'frozen',
    isNative: !!info.isNative,
    closeAuthority: info.closeAuthority ?? null,
    withheldFees: Number(fee?.state?.withheldAmount ?? 0) > 0,
    blockedByExtension: (info.extensions ?? []).some((e: any) => BLOCKING_EXTENSIONS.has(e?.extension)),
  }
}

export function planCheckup(accounts: TokenAccountInfo[], owner: string, spamMints: Set<string>): CheckupPlan {
  const plan: CheckupPlan = { empty: [], delegations: [], junk: [], wrapped: [], recoverLamports: 0, issues: 0 }
  for (const account of accounts) {
    if (account.frozen) continue // the issuer froze it: nothing the owner can do
    const closable =
      !account.withheldFees &&
      !account.blockedByExtension &&
      (account.closeAuthority === null || account.closeAuthority === owner)
    const empty = BigInt(account.rawAmount) === 0n

    if (account.delegate && BigInt(account.delegatedAmount) > 0n && !empty) plan.delegations.push({ account })

    if (!closable) continue
    if (account.isNative) {
      plan.wrapped.push({ account })
      plan.recoverLamports += account.lamports
    } else if (empty) {
      plan.empty.push({ account })
      plan.recoverLamports += account.lamports
    } else if (spamMints.has(account.mint)) {
      plan.junk.push({ account })
      plan.recoverLamports += account.lamports
    }
  }
  plan.issues = plan.empty.length + plan.delegations.length + plan.junk.length + plan.wrapped.length
  return plan
}

export type CheckupSection = 'empty' | 'wrapped' | 'junk' | 'delegations'

export type CheckupAction =
  | { kind: 'close'; account: string; program: string }
  | { kind: 'burn_close'; account: string; mint: string; amount: bigint; decimals: number; program: string }
  | { kind: 'revoke'; account: string; program: string }

/** A missing price alone is not enough to offer burning: CoinGecko simply may not list the token yet. */
export function burnable(reasons: string[]): boolean {
  return reasons.some((r) => r !== 'no_market_price')
}

/**
 * The chosen fixes as instructions. Revokes go first; a revoke on an account that is also being
 * closed is dropped, since closing ends the permission anyway (and the revoke would fail after it).
 */
export function checkupActions(chosen: { section: CheckupSection; account: TokenAccountInfo }[]): CheckupAction[] {
  const closing = new Set(chosen.filter((c) => c.section !== 'delegations').map((c) => c.account.pubkey))
  const revokes: CheckupAction[] = chosen
    .filter((c) => c.section === 'delegations' && !closing.has(c.account.pubkey))
    .map((c) => ({ kind: 'revoke', account: c.account.pubkey, program: c.account.program }))
  const closes: CheckupAction[] = chosen
    .filter((c) => c.section !== 'delegations')
    .map(({ section, account: a }) =>
      section === 'junk'
        ? {
            kind: 'burn_close',
            account: a.pubkey,
            mint: a.mint,
            amount: BigInt(a.rawAmount),
            decimals: a.decimals,
            program: a.program,
          }
        : { kind: 'close', account: a.pubkey, program: a.program },
    )
  return [...revokes, ...closes]
}

export function chunk<T>(items: T[], size: number): T[][] {
  const out: T[][] = []
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size))
  return out
}
