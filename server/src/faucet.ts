import {
  address,
  appendTransactionMessageInstruction,
  createKeyPairSignerFromBytes,
  createSolanaRpc,
  createTransactionMessage,
  getAddressDecoder,
  getBase64EncodedWireTransaction,
  getSignatureFromTransaction,
  lamports,
  pipe,
  setTransactionMessageFeePayerSigner,
  setTransactionMessageLifetimeUsingBlockhash,
  signTransactionMessageWithSigners,
} from '@solana/kit';
import { getTransferSolInstruction } from '@solana-program/system';
import { BASE58_ADDRESS } from './address';
import type { Env } from './types';

export const FAUCET_LAMPORTS = 50_000_000;
export const PER_ADDRESS_WINDOW_SEC = 86_400;
export const DAILY_GLOBAL_CAP = 200;
/** Fresh addresses are free to make: also cap per client IP so one script can't drain the faucet before the judges try it. */
export const PER_IP_DAILY = 3;
const FEE_BUFFER_LAMPORTS = 5_000;

export type FaucetDeps = {
  sendSol: (to: string, lamportsAmount: number) => Promise<string>;
  getBalance: () => Promise<number>;
  now: () => Date;
};

type Result = { status: 200 | 400 | 429 | 502 | 503; body: Record<string, unknown> };

export async function handleFaucet(env: Env, to: string, deps: FaucetDeps, ip?: string): Promise<Result> {
  if (!BASE58_ADDRESS.test(to)) return { status: 400, body: { error: 'invalid_address' } };
  const now = deps.now();
  const nowMs = now.getTime();
  const addrKey = `addr:${to}`;
  const dayKey = `day:${now.toISOString().slice(0, 10)}`;

  const last = Number((await env.FAUCET.get(addrKey)) ?? 0);
  if (last && nowMs - last < PER_ADDRESS_WINDOW_SEC * 1000) {
    const retryAfterSec = Math.ceil((last + PER_ADDRESS_WINDOW_SEC * 1000 - nowMs) / 1000);
    return { status: 429, body: { error: 'faucet_rate_limited', retryAfterSec } };
  }
  const ipKey = ip ? `ip:${now.toISOString().slice(0, 10)}:${ip}` : null;
  const ipCount = ipKey ? Number((await env.FAUCET.get(ipKey)) ?? 0) : 0;
  if (ipCount >= PER_IP_DAILY) return { status: 429, body: { error: 'faucet_rate_limited', retryAfterSec: PER_ADDRESS_WINDOW_SEC } };
  const dayCount = Number((await env.FAUCET.get(dayKey)) ?? 0);
  if (dayCount >= DAILY_GLOBAL_CAP) {
    const tomorrow = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1);
    return { status: 429, body: { error: 'faucet_rate_limited', retryAfterSec: Math.ceil((tomorrow - nowMs) / 1000) } };
  }
  let balance: number;
  try {
    balance = await deps.getBalance();
  } catch {
    return { status: 502, body: { error: 'upstream_unavailable' } };
  }
  if (balance < FAUCET_LAMPORTS + FEE_BUFFER_LAMPORTS) return { status: 503, body: { error: 'faucet_empty' } };

  let signature: string;
  try {
    signature = await deps.sendSol(to, FAUCET_LAMPORTS);
  } catch {
    return { status: 502, body: { error: 'upstream_unavailable' } };
  }
  await env.FAUCET.put(addrKey, String(nowMs), { expirationTtl: PER_ADDRESS_WINDOW_SEC });
  await env.FAUCET.put(dayKey, String(dayCount + 1), { expirationTtl: 2 * 86_400 });
  if (ipKey) await env.FAUCET.put(ipKey, String(ipCount + 1), { expirationTtl: 2 * 86_400 });
  return { status: 200, body: { signature } };
}

function secretBytes(env: Env): Uint8Array {
  return Uint8Array.from(JSON.parse(env.FAUCET_SECRET_KEY) as number[]);
}

export function faucetAddress(env: Env): string {
  return getAddressDecoder().decode(secretBytes(env).slice(32, 64));
}

export function realFaucetDeps(env: Env): FaucetDeps {
  const rpc = createSolanaRpc(env.DEVNET_RPC_URL);
  return {
    now: () => new Date(),
    getBalance: async () => Number((await rpc.getBalance(address(faucetAddress(env))).send()).value),
    sendSol: async (to, amount) => {
      const signer = await createKeyPairSignerFromBytes(secretBytes(env));
      const { value: latestBlockhash } = await rpc.getLatestBlockhash().send();
      const message = pipe(
        createTransactionMessage({ version: 0 }),
        (m) => setTransactionMessageFeePayerSigner(signer, m),
        (m) => setTransactionMessageLifetimeUsingBlockhash(latestBlockhash, m),
        (m) =>
          appendTransactionMessageInstruction(
            getTransferSolInstruction({ source: signer, destination: address(to), amount: lamports(BigInt(amount)) }),
            m,
          ),
      );
      const signed = await signTransactionMessageWithSigners(message);
      await rpc.sendTransaction(getBase64EncodedWireTransaction(signed), { encoding: 'base64' }).send();
      return getSignatureFromTransaction(signed);
    },
  };
}
