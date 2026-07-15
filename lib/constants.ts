import { defineChain } from 'viem'

export const MONAD_MAINNET = defineChain({
  id: 143,
  name: 'Monad Mainnet',
  nativeCurrency: {
    name: 'Monad',
    symbol: 'MON',
    decimals: 18
  },
  rpcUrls: {
    default: {
      http: ['https://rpc.monad.xyz'],
      webSocket: ['wss://rpc.monad.xyz']
    },
    public: {
      http: ['https://rpc.monad.xyz', 'https://rpc2.monad.xyz', 'https://rpc-mainnet.monadinfra.com'],
      webSocket: ['wss://rpc.monad.xyz', 'wss://rpc2.monad.xyz', 'wss://rpc-mainnet.monadinfra.com']
    }
  },
  blockExplorers: {
    default: {
      name: 'MonadVision',
      url: 'https://monadvision.com'
    },
    monadscan: {
      name: 'Monadscan',
      url: 'https://monadscan.com'
    }
  }
})

export const RPC_ENDPOINTS = {
  wallet: 'https://monad-mainnet.api.onfinality.io/public',
  primary: 'https://rpc.monad.xyz',
  logs: 'https://rpc2.monad.xyz',
  trace: 'https://rpc.monad.xyz',
  historicalState: 'https://rpc-mainnet.monadinfra.com'
} as const

export const LOG_SCAN_WINDOW = 100n
export const EARLY_FUNDING_WINDOW = 20_000n
export const CONCURRENCY = 6
export const APP_NAME = 'Chronos'
export const NETWORK_LABEL = 'Monad Mainnet'
export const CHRONOS_DB = 'chronos-db-v1'

export const FILTERS = [
  'All',
  'Swaps',
  'NFTs',
  'DeFi',
  'Transfers',
  'Bridges',
  'Rewards',
  'Staking',
  'Governance',
  'Approvals',
  'Contracts'
] as const
