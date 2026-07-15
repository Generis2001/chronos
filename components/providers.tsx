'use client'

import { PrivyProvider } from '@privy-io/react-auth'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useState, type ReactNode } from 'react'

import { MONAD_MAINNET } from '@/lib/constants'

const privyAppId = process.env.NEXT_PUBLIC_PRIVY_APP_ID ?? 'chronos-dev-placeholder'

export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            retry: 1,
            refetchOnWindowFocus: false
          }
        }
      })
  )

  return (
    <PrivyProvider
      appId={privyAppId}
      config={{
        loginMethods: ['wallet'],
        appearance: {
          theme: 'dark',
          accentColor: '#b6f36d',
          showWalletLoginFirst: true,
          walletChainType: 'ethereum-only'
        },
        supportedChains: [MONAD_MAINNET],
        defaultChain: MONAD_MAINNET,
        embeddedWallets: {
          ethereum: {
            createOnLogin: 'off'
          }
        }
      }}
    >
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </PrivyProvider>
  )
}
