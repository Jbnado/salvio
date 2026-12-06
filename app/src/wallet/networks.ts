import { clusterApiUrl } from '@solana/web3.js';

type PublicEnv = { EXPO_PUBLIC_API_URL?: string; EXPO_PUBLIC_MAINNET_RPC?: string };

/** Mainnet RPC: our server's /v1/rpc proxy (provider key stays server-side); an explicit override wins. */
export function mainnetEndpoint(env: PublicEnv): string {
  if (env.EXPO_PUBLIC_MAINNET_RPC) return env.EXPO_PUBLIC_MAINNET_RPC;
  if (env.EXPO_PUBLIC_API_URL) return `${env.EXPO_PUBLIC_API_URL.replace(/\/+$/, '')}/v1/rpc`;
  return clusterApiUrl('mainnet-beta');
}

export const DEVNET = { chain: 'solana:devnet', endpoint: clusterApiUrl('devnet'), explorerSuffix: '?cluster=devnet' } as const;
export const MAINNET = {
  chain: 'solana:mainnet',
  // Expo only inlines EXPO_PUBLIC_* when read as process.env.NAME, so pass them one by one.
  endpoint: mainnetEndpoint({
    EXPO_PUBLIC_API_URL: process.env.EXPO_PUBLIC_API_URL,
    EXPO_PUBLIC_MAINNET_RPC: process.env.EXPO_PUBLIC_MAINNET_RPC,
  }),
  explorerSuffix: '',
} as const;

export const explorerTx = (signature: string, net: { explorerSuffix: string }) =>
  `https://explorer.solana.com/tx/${signature}${net.explorerSuffix}`;
