import { clusterApiUrl } from '@solana/web3.js';

export const DEVNET = { chain: 'solana:devnet', endpoint: clusterApiUrl('devnet'), explorerSuffix: '?cluster=devnet' } as const;
export const MAINNET = {
  chain: 'solana:mainnet',
  endpoint: process.env.EXPO_PUBLIC_MAINNET_RPC || clusterApiUrl('mainnet-beta'),
  explorerSuffix: '',
} as const;

export const explorerTx = (signature: string, net: { explorerSuffix: string }) =>
  `https://explorer.solana.com/tx/${signature}${net.explorerSuffix}`;
