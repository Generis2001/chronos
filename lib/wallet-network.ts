'use client'

import type { ConnectedWallet } from '@privy-io/react-auth'

import { MONAD_MAINNET, RPC_ENDPOINTS } from '@/lib/constants'

const MONAD_CHAIN_HEX = '0x8f'

export async function ensureMonadMainnet(wallet: ConnectedWallet) {
  if (wallet.chainId === 'eip155:143') return

  try {
    await wallet.switchChain(143)
    return
  } catch {
    const provider = await wallet.getEthereumProvider()
    try {
      await provider.request({
        method: 'wallet_addEthereumChain',
        params: [
          {
            chainId: MONAD_CHAIN_HEX,
            chainName: MONAD_MAINNET.name,
            nativeCurrency: MONAD_MAINNET.nativeCurrency,
            rpcUrls: [RPC_ENDPOINTS.wallet, RPC_ENDPOINTS.primary],
            blockExplorerUrls: [MONAD_MAINNET.blockExplorers.default.url]
          }
        ]
      })
    } catch {
      // Wallets may already know the chain but reject duplicate add requests.
    }

    await provider.request({
      method: 'wallet_switchEthereumChain',
      params: [{ chainId: MONAD_CHAIN_HEX }]
    })
  }
}
