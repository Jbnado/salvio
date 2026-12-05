import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { PropsWithChildren } from 'react'
import { AppTheme } from '@/components/app-theme'
import { ProgressProvider } from '@/src/state/ProgressProvider'

const queryClient = new QueryClient({ defaultOptions: { queries: { retry: 1, staleTime: 30_000 } } })

// Wallet providers are per tab (devnet for Learn, mainnet for Wallet): see src/wallet/WalletProviders.tsx.
export function AppProviders({ children }: PropsWithChildren) {
  return (
    <AppTheme>
      <QueryClientProvider client={queryClient}>
        <ProgressProvider>{children}</ProgressProvider>
      </QueryClientProvider>
    </AppTheme>
  )
}
