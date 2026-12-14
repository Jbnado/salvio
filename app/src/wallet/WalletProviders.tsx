import { MobileWalletProvider } from '@wallet-ui/react-native-web3js'
import type { PropsWithChildren } from 'react'
import { authCache } from './authCache'
import { DEVNET, MAINNET } from './networks'

export { DEVNET, MAINNET, explorerTx } from './networks'

/** MWA identity shown in the wallet's approval sheet. The icon is a path relative to `uri`, as the protocol requires. */
export const IDENTITY = { name: 'Salvio', uri: 'https://salvio.jbnado.dev', icon: 'img/brand.png' }

// Separate authorization caches: a devnet authorization must never be reused for mainnet signing.
const devnetCache = authCache('salvio:mwa:devnet')
const mainnetCache = authCache('salvio:mwa:mainnet')

/** Wraps the Learn tab: every lesson action runs on devnet with practice SOL. */
export function DevnetWallet({ children }: PropsWithChildren) {
  return (
    <MobileWalletProvider chain={DEVNET.chain} endpoint={DEVNET.endpoint} identity={IDENTITY} cache={devnetCache}>
      {children}
    </MobileWalletProvider>
  )
}

/** Wraps the Wallet tab: real money on mainnet. */
export function MainnetWallet({ children }: PropsWithChildren) {
  return (
    <MobileWalletProvider chain={MAINNET.chain} endpoint={MAINNET.endpoint} identity={IDENTITY} cache={mainnetCache}>
      {children}
    </MobileWalletProvider>
  )
}
