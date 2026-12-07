/** One SPL / Token-2022 token account of the wallet, as the check-up needs it. */
export type TokenAccountInfo = {
  pubkey: string;
  program: string;
  mint: string;
  rawAmount: string;
  uiAmount: number;
  decimals: number;
  /** SOL held by the account itself: the rent deposit (plus the balance, for wrapped SOL). */
  lamports: number;
  delegate: string | null;
  delegatedAmount: string;
  frozen: boolean;
  isNative: boolean;
  closeAuthority: string | null;
  /** Token-2022 transfer fees still withheld in the account block closing it. */
  withheldFees: boolean;
};

export type CheckupItem = { account: TokenAccountInfo };

export type CheckupPlan = {
  /** Zero-balance accounts: close them and the rent comes back. */
  empty: CheckupItem[];
  /** Someone else may move these tokens: revoke the permission. */
  delegations: CheckupItem[];
  /** Spam tokens: burn them and close the account. */
  junk: CheckupItem[];
  /** Wrapped SOL left behind by swaps: closing turns it back into plain SOL. */
  wrapped: CheckupItem[];
  recoverLamports: number;
  issues: number;
};

/** Reads a `getParsedTokenAccountsByOwner` entry (jsonParsed). */
export function parseTokenAccount(keyed: any): TokenAccountInfo {
  const info = keyed.account.data.parsed.info;
  const fee = (info.extensions ?? []).find((e: any) => e?.extension === 'transferFeeAmount');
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
  };
}

export function planCheckup(accounts: TokenAccountInfo[], owner: string, spamMints: Set<string>): CheckupPlan {
  const plan: CheckupPlan = { empty: [], delegations: [], junk: [], wrapped: [], recoverLamports: 0, issues: 0 };
  for (const account of accounts) {
    if (account.frozen) continue; // the issuer froze it: nothing the owner can do
    const closable = !account.withheldFees && (account.closeAuthority === null || account.closeAuthority === owner);
    const empty = BigInt(account.rawAmount) === 0n;

    if (account.delegate && BigInt(account.delegatedAmount) > 0n && !empty) plan.delegations.push({ account });

    if (!closable) continue;
    if (account.isNative) {
      plan.wrapped.push({ account });
      plan.recoverLamports += account.lamports;
    } else if (empty) {
      plan.empty.push({ account });
      plan.recoverLamports += account.lamports;
    } else if (spamMints.has(account.mint)) {
      plan.junk.push({ account });
      plan.recoverLamports += account.lamports;
    }
  }
  plan.issues = plan.empty.length + plan.delegations.length + plan.junk.length + plan.wrapped.length;
  return plan;
}

export function chunk<T>(items: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}
