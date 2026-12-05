import { Stack } from 'expo-router'
import { DevnetWallet } from '@/src/wallet/WalletProviders'

export default function LearnLayout() {
  return (
    <DevnetWallet>
      <Stack screenOptions={{ headerShown: false }} />
    </DevnetWallet>
  )
}
