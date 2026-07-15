import { createPublicClient, fallback, http } from 'viem'

import { MONAD_MAINNET, RPC_ENDPOINTS } from '@/lib/constants'

export function createMonadClient() {
  return createPublicClient({
    chain: MONAD_MAINNET,
    transport: fallback([
      http(RPC_ENDPOINTS.wallet, { batch: true }),
      http(RPC_ENDPOINTS.primary, { batch: true }),
      http(RPC_ENDPOINTS.logs, { batch: true }),
      http(RPC_ENDPOINTS.historicalState, { batch: true })
    ])
  })
}

export const monadClient = createMonadClient()

export const monadLogsClient = createPublicClient({
  chain: MONAD_MAINNET,
  transport: http(RPC_ENDPOINTS.logs, { batch: true })
})

export const monadTraceClient = createPublicClient({
  chain: MONAD_MAINNET,
  transport: http(RPC_ENDPOINTS.trace, { batch: true })
})

export const monadHistoricalClient = createPublicClient({
  chain: MONAD_MAINNET,
  transport: http(RPC_ENDPOINTS.historicalState, { batch: true })
})
