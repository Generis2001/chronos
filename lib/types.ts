export type ActivityType =
  | 'swap'
  | 'transfer'
  | 'nft-mint'
  | 'nft-purchase'
  | 'nft-sale'
  | 'nft-transfer'
  | 'liquidity-added'
  | 'liquidity-removed'
  | 'staking'
  | 'reward-claim'
  | 'governance-vote'
  | 'bridge'
  | 'approval'
  | 'contract-deployment'
  | 'contract-interaction'

export type ActivityCategory =
  | 'Swaps'
  | 'NFTs'
  | 'DeFi'
  | 'Transfers'
  | 'Bridges'
  | 'Rewards'
  | 'Staking'
  | 'Governance'
  | 'Approvals'
  | 'Contracts'

export interface TokenMeta {
  address: `0x${string}`
  symbol: string
  name: string
  decimals: number
  logoURI?: string
  coinGeckoId?: string
  bridgeProtocol?: string
}

export interface ProtocolRegistryEntry {
  id: string
  name: string
  description: string
  live: boolean
  categories: string[]
  addresses: Record<string, `0x${string}`>
  links: {
    project?: string
    twitter?: string
    github?: string
    docs?: string
  }
}

export interface AssetMovement {
  tokenAddress?: `0x${string}`
  symbol: string
  name: string
  amount: string
  amountFormatted: string
  direction: 'in' | 'out'
  kind: 'native' | 'erc20' | 'erc721' | 'erc1155'
  tokenId?: string
  counterparty?: `0x${string}`
  logoURI?: string
}

export interface DecodedEvent {
  name: string
  contract: `0x${string}`
  protocolId?: string
  protocolName?: string
  args: Record<string, unknown>
}

export interface ActivityCard {
  id: string
  wallet: `0x${string}`
  hash: `0x${string}`
  type: ActivityType
  category: ActivityCategory
  title: string
  protocolId?: string
  protocolName: string
  protocolLogo?: string
  network: 'Monad Mainnet'
  status: 'success' | 'reverted'
  timestamp: number
  blockNumber: bigint
  from: `0x${string}`
  to?: `0x${string}`
  nonce?: number
  gasUsed?: string
  gasPaid?: string
  movements: AssetMovement[]
  summary: string
  raw: {
    method?: `0x${string}`
    contractCreated?: `0x${string}`
    eventCount: number
    logAddresses: `0x${string}`[]
    events: DecodedEvent[]
  }
  tags: string[]
}

export interface WalletSnapshot {
  key: string
  wallet: `0x${string}`
  lastIndexedBlock: bigint
  firstActivityAt?: number
  firstActivityBlock?: bigint
  txCount: number
  updatedAt: number
}

export interface ProfileSummary {
  wallet: `0x${string}`
  walletAgeDays: number
  mainnetTransactionCount: number
  favoriteProtocol: string
  favoriteToken: string
  mostUsedCategory: string
  gasSpentMon: string
  totalSwaps: number
  nftCount: number
  rewardsClaimed: number
  bridgesCompleted: number
  liquidityPositions: number
  activityCalendar: Record<string, number>
  monthlyActivity: Array<{ month: string; count: number }>
  categoryBreakdown: Array<{ category: string; count: number }>
  topTokens: Array<{ symbol: string; count: number }>
}

export interface IndexProgress {
  phase:
    | 'idle'
    | 'discovering-outgoing'
    | 'scanning-events'
    | 'hydrating-transactions'
    | 'classifying'
    | 'saving'
    | 'done'
  message: string
  current?: number
  total?: number
}
