import { Stack } from 'expo-router'
import { MainnetWallet } from '@/src/wallet/WalletProviders'

export default function WalletLayout() {
  return (
    <MainnetWallet>
      <Stack screenOptions={{ headerShown: false }} />
    </MainnetWallet>
  )
}
