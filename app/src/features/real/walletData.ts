import { TOKEN_2022_PROGRAM_ID, TOKEN_PROGRAM_ID } from '@solana/spl-token';
import { Connection, type ParsedAccountData, PublicKey } from '@solana/web3.js';
import { useQuery } from '@tanstack/react-query';
import { getRisk, getTokens } from '../../lib/api';
import { DEFAULT_WATCHLIST, type Holding, LAMPORTS_PER_SOL, mergeBalances, SOL_MINT } from '../../lib/balances';
import { counterparties, incomingSolTransfers, type ParsedTxLike } from '../../lib/history';
import { scoreRisk, type RiskLevel } from '../../lib/risk';
import { parseTokenAccount, type TokenAccountInfo } from '../../lib/checkup';
import { classifySpam, dustFromLookalikes, type SpamReason } from '../../lib/spam';
import type { TokenSnapshot } from '../../lib/types';

export type TokenMeta = { decimals: number; program: PublicKey };
export type HiddenHolding = { holding: Holding; reasons: SpamReason[] };
export type WalletData = {
  solBalance: number;
  holdings: Holding[];
  hidden: HiddenHolding[];
  totalUsd: number;
  meta: Record<string, TokenMeta>;
  risk: Record<string, RiskLevel>;
  known: string[];
  dust: { from: string; looksLike: string }[];
};

const MAX_RISK_CHECKS = 8;
const HISTORY_LIMIT = 20;

export async function getTokensChunked(mints: string[]): Promise<TokenSnapshot[]> {
  const out: TokenSnapshot[] = [];
  for (let i = 0; i < mints.length; i += 30) out.push(...(await getTokens(mints.slice(i, i + 30))));
  return out;
}

async function tokenAccounts(connection: Connection, owner: PublicKey) {
  const all = await Promise.all(
    [TOKEN_PROGRAM_ID, TOKEN_2022_PROGRAM_ID].map(async (program) => {
      const r = await connection.getParsedTokenAccountsByOwner(owner, { programId: program });
      return r.value.map((a) => {
        const info = (a.account.data as ParsedAccountData).parsed.info as {
          mint: string;
          tokenAmount: { uiAmount: number | null; decimals: number };
        };
        return { mint: info.mint, uiAmount: info.tokenAmount.uiAmount ?? 0, decimals: info.tokenAmount.decimals, program };
      });
    }),
  );
  return all.flat().filter((a) => a.uiAmount > 0);
}

/** Every token account of the wallet, empty ones included, for the check-up. */
export async function fetchAllTokenAccounts(connection: Connection, owner: PublicKey): Promise<TokenAccountInfo[]> {
  const all = await Promise.all(
    [TOKEN_PROGRAM_ID, TOKEN_2022_PROGRAM_ID].map(async (programId) => {
      const r = await connection.getParsedTokenAccountsByOwner(owner, { programId });
      return r.value.map((a) => parseTokenAccount({ pubkey: a.pubkey.toBase58(), account: { ...a.account, owner: a.account.owner.toBase58() } }));
    }),
  );
  return all.flat();
}

/** Last sends of this wallet: who it pays (for lookalike checks) and tiny incoming transfers (poisoning dust). */
export async function walletHistory(connection: Connection, owner: PublicKey) {
  try {
    const sigs = await connection.getSignaturesForAddress(owner, { limit: HISTORY_LIMIT });
    const txs = (await connection.getParsedTransactions(
      sigs.map((s) => s.signature),
      { maxSupportedTransactionVersion: 0 },
    )) as unknown as ParsedTxLike[];
    const me = owner.toBase58();
    const known = counterparties(txs, me);
    return { known, dust: dustFromLookalikes(incomingSolTransfers(txs, me), known) };
  } catch {
    return { known: [] as string[], dust: [] as { from: string; looksLike: string }[] }; // public RPCs often rate-limit this
  }
}

/** Balances priced with CoinGecko. Light enough for the background task. */
export async function fetchHoldings(connection: Connection, owner: PublicKey) {
  const [lamports, accounts] = await Promise.all([connection.getBalance(owner), tokenAccounts(connection, owner)]);
  const mints = [...new Set(accounts.map((a) => a.mint))];
  const snapshots = await getTokensChunked([SOL_MINT, ...mints]).catch(() => [] as TokenSnapshot[]);
  return { lamports, accounts, snapshots, holdings: mergeBalances(accounts, lamports, snapshots) };
}

export async function fetchWalletData(connection: Connection, owner: PublicKey): Promise<WalletData> {
  const [{ lamports, accounts, snapshots, holdings }, history] = await Promise.all([
    fetchHoldings(connection, owner),
    walletHistory(connection, owner),
  ]);
  const byMint = new Map(snapshots.map((s) => [s.address, s]));

  const risk: Record<string, RiskLevel> = {};
  const toCheck = holdings.filter((h) => h.mint !== SOL_MINT && !DEFAULT_WATCHLIST.includes(h.mint)).slice(0, MAX_RISK_CHECKS);
  await Promise.all(
    toCheck.map(async (h) => {
      try {
        risk[h.mint] = scoreRisk(await getRisk(h.mint)).level;
      } catch {
        /* unknown risk: leave it out, spam check falls back to price/name */
      }
    }),
  );

  const visible: Holding[] = [];
  const hidden: HiddenHolding[] = [];
  for (const h of holdings) {
    if (h.mint === SOL_MINT || DEFAULT_WATCHLIST.includes(h.mint)) {
      visible.push(h);
      continue;
    }
    const reasons = classifySpam({ symbol: h.symbol, name: byMint.get(h.mint)?.name ?? '', usd: h.usd }, risk[h.mint] ?? null, snapshots.length > 0);
    if (reasons.length) hidden.push({ holding: h, reasons });
    else visible.push(h);
  }

  const meta: Record<string, TokenMeta> = Object.fromEntries(accounts.map((a) => [a.mint, { decimals: a.decimals, program: a.program }]));
  return {
    solBalance: lamports / LAMPORTS_PER_SOL,
    holdings: visible,
    hidden,
    totalUsd: visible.reduce((s, h) => s + (h.usd ?? 0), 0),
    meta,
    risk,
    known: history.known,
    dust: history.dust,
  };
}

export function useWalletData(connection: Connection, owner: PublicKey | undefined) {
  return useQuery({
    queryKey: ['wallet', owner?.toBase58()],
    queryFn: () => fetchWalletData(connection, owner!),
    enabled: !!owner,
    staleTime: 20_000,
  });
}
