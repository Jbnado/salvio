/**
 * Pure extraction over `getParsedTransaction` results (jsonParsed). Kept free of web3.js so it is
 * unit-testable; the RPC calls live in the real-mode screens.
 */
type ParsedInstruction = { program?: string; programId?: unknown; parsed?: { type?: string; info?: Record<string, unknown> } };
export type ParsedTxLike = { transaction: { message: { instructions: ParsedInstruction[] } } } | null;

const str = (v: unknown) => (typeof v === 'string' ? v : undefined);

function instructions(txs: ParsedTxLike[]): ParsedInstruction[] {
  return txs.flatMap((tx) => tx?.transaction?.message?.instructions ?? []);
}

/** Addresses the owner sent to (SOL destinations and SPL destination owners), most recent first, unique. */
export function counterparties(txs: ParsedTxLike[], owner: string): string[] {
  const out: string[] = [];
  for (const ix of instructions(txs)) {
    const info = ix.parsed?.info ?? {};
    const type = ix.parsed?.type;
    let to: string | undefined;
    if (ix.program === 'system' && type === 'transfer' && str(info.source) === owner) to = str(info.destination);
    if (ix.program === 'spl-token' && (type === 'transfer' || type === 'transferChecked') && str(info.authority) === owner)
      to = str(info.destinationOwner);
    if (to && to !== owner && !out.includes(to)) out.push(to);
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
