import { clusterApiUrl } from '@solana/web3.js';
import { MobileWalletProvider } from '@wallet-ui/react-native-web3js';
import type { PropsWithChildren } from 'react';
import { authCache } from './authCache';

/** MWA identity shown in the wallet's approval sheet. */
export const IDENTITY = { name: 'Lumo', uri: 'https://github.com/Jbnado/lumo' };

export const DEVNET = { chain: 'solana:devnet', endpoint: clusterApiUrl('devnet'), explorerSuffix: '?cluster=devnet' } as const;
export const MAINNET = {
  chain: 'solana:mainnet',
  endpoint: process.env.EXPO_PUBLIC_MAINNET_RPC || clusterApiUrl('mainnet-beta'),
  explorerSuffix: '',
} as const;

// Separate authorization caches: a devnet authorization must never be reused for mainnet signing.
const devnetCache = authCache('lumo:mwa:devnet');
const mainnetCache = authCache('lumo:mwa:mainnet');

/** Wraps the Learn tab: every lesson action runs on devnet with practice SOL. */
export function DevnetWallet({ children }: PropsWithChildren) {
  return (
    <MobileWalletProvider chain={DEVNET.chain} endpoint={DEVNET.endpoint} identity={IDENTITY} cache={devnetCache}>
      {children}
    </MobileWalletProvider>
  );
}

/** Wraps the Wallet tab: real money on mainnet. */
export function MainnetWallet({ children }: PropsWithChildren) {
  return (
    <MobileWalletProvider chain={MAINNET.chain} endpoint={MAINNET.endpoint} identity={IDENTITY} cache={mainnetCache}>
      {children}
    </MobileWalletProvider>
  );
}

export const explorerTx = (signature: string, net: { explorerSuffix: string }) =>
  `https://explorer.solana.com/tx/${signature}${net.explorerSuffix}`;
