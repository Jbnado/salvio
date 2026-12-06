/**
 * Pure extraction over `getParsedTransaction` results (jsonParsed). Kept free of web3.js so it is
 * unit-testable; the RPC calls live in the real-mode screens.
 */
type ParsedInstruction = { program?: string; programId?: unknown; parsed?: { type?: string; info?: Record<string, unknown> } };
export type ParsedTxLike = {
  transaction: { message: { instructions: ParsedInstruction[]; accountKeys?: ({ pubkey?: unknown } | string)[] } };
  meta?: { postTokenBalances?: { accountIndex: number; owner?: string }[] | null } | null;
} | null;

const str = (v: unknown) => (typeof v === 'string' ? v : undefined);

function instructions(txs: ParsedTxLike[]): ParsedInstruction[] {
  return txs.flatMap((tx) => tx?.transaction?.message?.instructions ?? []);
}

/** Addresses the owner sent to (SOL destinations and SPL destination owners), most recent first, unique. */
/** Token account → owner, from the balances the RPC returns after the transaction. */
function tokenAccountOwners(tx: NonNullable<ParsedTxLike>): Map<string, string> {
  const keys = (tx.transaction.message.accountKeys ?? []).map((k) => (typeof k === 'string' ? k : str(k?.pubkey)));
  const out = new Map<string, string>();
  for (const b of tx.meta?.postTokenBalances ?? []) {
    const account = keys[b.accountIndex];
    if (account && b.owner) out.set(account, b.owner);
  }
  return out;
}

export function counterparties(txs: ParsedTxLike[], owner: string): string[] {
  const out: string[] = [];
  for (const tx of txs) {
    if (!tx?.transaction?.message?.instructions) continue;
    const owners = tokenAccountOwners(tx);
    for (const ix of tx.transaction.message.instructions) {
      const info = ix.parsed?.info ?? {};
      const type = ix.parsed?.type;
      let to: string | undefined;
      if (ix.program === 'system' && type === 'transfer' && str(info.source) === owner) to = str(info.destination);
      if (ix.program === 'spl-token' && (type === 'transfer' || type === 'transferChecked') && str(info.authority) === owner)
        to = str(info.destinationOwner) ?? owners.get(str(info.destination) ?? '');
      if (to && to !== owner && !out.includes(to)) out.push(to);
    }
  }
  return out;
}

/** SOL transfers received by the owner (used for dust / address-poisoning detection). */
export function incomingSolTransfers(txs: ParsedTxLike[], owner: string): { from: string; lamports: number }[] {
  return instructions(txs).flatMap((ix) => {
    const info = ix.parsed?.info ?? {};
    if (ix.program !== 'system' || ix.parsed?.type !== 'transfer' || str(info.destination) !== owner) return [];
    const from = str(info.source);
    return from && typeof info.lamports === 'number' ? [{ from, lamports: info.lamports }] : [];
  });
}
