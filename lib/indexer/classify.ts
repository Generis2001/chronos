import { formatUnits, zeroAddress, type Hex, type Log } from 'viem'

import { decodeKnownEvent } from '@/lib/indexer/abi'
import { getProtocolByAddress, getProtocolLogo, getTokenMeta, scoreProtocolRecognition } from '@/lib/metadata'
import type { ActivityCard, ActivityCategory, ActivityType, AssetMovement, DecodedEvent } from '@/lib/types'
import { formatAddress } from '@/lib/utils'
import type { HydratedTransaction } from './runtime-types'

function addMovement(list: AssetMovement[], movement: AssetMovement) {
  if (movement.amount === '0') return
  list.push(movement)
}

function logToEvent(log: Log): DecodedEvent | null {
  const decoded = decodeKnownEvent(log)
  if (!decoded) return null
  const protocol = getProtocolByAddress(log.address)
  return {
    name: decoded.name,
    contract: log.address,
    protocolId: protocol?.id,
    protocolName: protocol?.name,
    args: decoded.args
  }
}

function transferMovementFromLog(log: Log, wallet: `0x${string}`): AssetMovement[] {
  const decoded = decodeKnownEvent(log)
  if (!decoded) return []

  const token = getTokenMeta(log.address)
  const symbol = token?.symbol ?? 'UNKNOWN'
  const name = token?.name ?? log.address
  const logoURI = token?.logoURI
  const walletLower = wallet.toLowerCase()

  if (decoded.name === 'Transfer') {
    const args = decoded.args as { from?: string; to?: string; value?: bigint }
    const from = (args.from ?? '').toLowerCase()
    const to = (args.to ?? '').toLowerCase()

    if (log.topics.length >= 4 && log.data === '0x') {
      const tokenId = BigInt(log.topics[3] as Hex).toString()
      if (from === walletLower || to === walletLower) {
        return [
          {
            kind: 'erc721',
            direction: to === walletLower ? 'in' : 'out',
            symbol,
            name,
            amount: '1',
            amountFormatted: '1',
            tokenAddress: log.address,
            tokenId,
            counterparty: (to === walletLower ? args.from : args.to) as `0x${string}` | undefined,
            logoURI
          }
        ]
      }
      return []
    }

    const amount = args.value ?? 0n
    if (from === walletLower || to === walletLower) {
      return [
        {
          kind: 'erc20',
          direction: to === walletLower ? 'in' : 'out',
          symbol,
          name,
          amount: amount.toString(),
          amountFormatted: formatUnits(amount, token?.decimals ?? 18),
          tokenAddress: log.address,
          counterparty: (to === walletLower ? args.from : args.to) as `0x${string}` | undefined,
          logoURI
        }
      ]
    }
  }

  if (decoded.name === 'TransferSingle') {
    const args = decoded.args as { from?: string; to?: string; id?: bigint; value?: bigint }
    const from = (args.from ?? '').toLowerCase()
    const to = (args.to ?? '').toLowerCase()
    if (from === walletLower || to === walletLower) {
      return [
        {
          kind: 'erc1155',
          direction: to === walletLower ? 'in' : 'out',
          symbol,
          name,
          amount: (args.value ?? 0n).toString(),
          amountFormatted: (args.value ?? 0n).toString(),
          tokenAddress: log.address,
          tokenId: (args.id ?? 0n).toString(),
          counterparty: (to === walletLower ? args.from : args.to) as `0x${string}` | undefined,
          logoURI
        }
      ]
    }
  }

  if (decoded.name === 'TransferBatch') {
    const args = decoded.args as { from?: string; to?: string; ids?: bigint[]; values?: bigint[] }
    const from = (args.from ?? '').toLowerCase()
    const to = (args.to ?? '').toLowerCase()
    if (from === walletLower || to === walletLower) {
      return (args.ids ?? []).map((id, index) => ({
        kind: 'erc1155' as const,
        direction: to === walletLower ? 'in' : 'out',
        symbol,
        name,
        amount: (args.values?.[index] ?? 0n).toString(),
        amountFormatted: (args.values?.[index] ?? 0n).toString(),
        tokenAddress: log.address,
        tokenId: id.toString(),
        counterparty: (to === walletLower ? args.from : args.to) as `0x${string}` | undefined,
        logoURI
      }))
    }
  }

  return []
}

function humanType(type: ActivityType) {
  switch (type) {
    case 'swap':
      return 'Swap'
    case 'transfer':
      return 'Transfer'
    case 'nft-mint':
      return 'NFT Mint'
    case 'nft-purchase':
      return 'NFT Purchase'
    case 'nft-sale':
      return 'NFT Sale'
    case 'nft-transfer':
      return 'NFT Transfer'
    case 'liquidity-added':
      return 'Liquidity Added'
    case 'liquidity-removed':
      return 'Liquidity Removed'
    case 'staking':
      return 'Staking'
    case 'reward-claim':
      return 'Reward Claim'
    case 'governance-vote':
      return 'Governance Vote'
    case 'bridge':
      return 'Bridge'
    case 'approval':
      return 'Approval'
    case 'contract-deployment':
      return 'Contract Deployment'
    case 'contract-interaction':
      return 'Contract Interaction'
  }
}

function categoryFor(type: ActivityType): ActivityCategory {
  switch (type) {
    case 'swap':
      return 'Swaps'
    case 'nft-mint':
    case 'nft-purchase':
    case 'nft-sale':
    case 'nft-transfer':
      return 'NFTs'
    case 'liquidity-added':
    case 'liquidity-removed':
      return 'DeFi'
    case 'transfer':
      return 'Transfers'
    case 'bridge':
      return 'Bridges'
    case 'reward-claim':
      return 'Rewards'
    case 'staking':
      return 'Staking'
    case 'governance-vote':
      return 'Governance'
    case 'approval':
      return 'Approvals'
    case 'contract-deployment':
    case 'contract-interaction':
      return 'Contracts'
  }
}

function pickActivityType(params: {
  isDeployment: boolean
  protocolCategories: string[]
  events: DecodedEvent[]
  movements: AssetMovement[]
  rawTo?: `0x${string}`
}) {
  const names = new Set(params.events.map((event) => event.name))
  const protocolCategoryText = params.protocolCategories.join(' | ')
  const nftMoves = params.movements.filter((movement) => movement.kind === 'erc721' || movement.kind === 'erc1155')
  const fungibleIn = params.movements.filter((movement) => movement.direction === 'in' && (movement.kind === 'erc20' || movement.kind === 'native'))
  const fungibleOut = params.movements.filter((movement) => movement.direction === 'out' && (movement.kind === 'erc20' || movement.kind === 'native'))

  if (params.isDeployment) return 'contract-deployment' as const
  if (names.has('VoteCast')) return 'governance-vote' as const
  if (protocolCategoryText.includes('Interoperability') || names.has('BridgeInitiated') || names.has('FundsDeposited') || names.has('RelayFilled') || names.has('MessageSent')) return 'bridge' as const
  if (names.has('Swap') || (protocolCategoryText.includes('DEX') && fungibleIn.length > 0 && fungibleOut.length > 0)) return 'swap' as const
  if (names.has('Mint') || names.has('IncreaseLiquidity')) return 'liquidity-added' as const
  if (names.has('Burn') || names.has('DecreaseLiquidity') || names.has('Collect')) return 'liquidity-removed' as const
  if (names.has('RewardPaid') || names.has('RewardsClaimed') || names.has('Claimed')) return 'reward-claim' as const
  if (names.has('Stake') || names.has('Staked') || names.has('Unstaked') || names.has('Withdrawn')) return 'staking' as const

  if (nftMoves.length > 0) {
    const minted = nftMoves.some((movement) => movement.direction === 'in' && movement.counterparty?.toLowerCase() === zeroAddress)
    if (minted) return 'nft-mint' as const
    if (fungibleOut.length > 0 && nftMoves.some((movement) => movement.direction === 'in')) return 'nft-purchase' as const
    if (fungibleIn.length > 0 && nftMoves.some((movement) => movement.direction === 'out')) return 'nft-sale' as const
    return 'nft-transfer' as const
  }

  if (names.has('Approval') || names.has('ApprovalForAll')) return 'approval' as const
  if (params.movements.length > 0) return 'transfer' as const
  return 'contract-interaction' as const
}

function makeSummary(type: ActivityType, movements: AssetMovement[], contractCreated?: `0x${string}`) {
  const incoming = movements.filter((movement) => movement.direction === 'in')
  const outgoing = movements.filter((movement) => movement.direction === 'out')

  switch (type) {
    case 'swap':
      return `Swapped ${outgoing[0]?.amountFormatted ?? '0'} ${outgoing[0]?.symbol ?? ''} for ${incoming[0]?.amountFormatted ?? '0'} ${incoming[0]?.symbol ?? ''}`.trim()
    case 'transfer':
      return `${incoming[0] ? 'Received' : 'Sent'} ${(incoming[0] ?? outgoing[0])?.amountFormatted ?? '0'} ${(incoming[0] ?? outgoing[0])?.symbol ?? ''}`.trim()
    case 'nft-mint':
      return `Minted ${incoming.length} NFT${incoming.length === 1 ? '' : 's'}`
    case 'nft-purchase':
      return `Purchased ${incoming.length} NFT${incoming.length === 1 ? '' : 's'}`
    case 'nft-sale':
      return `Sold ${outgoing.length} NFT${outgoing.length === 1 ? '' : 's'}`
    case 'nft-transfer':
      return `Transferred ${movements.length} NFT movement${movements.length === 1 ? '' : 's'}`
    case 'liquidity-added':
      return 'Added liquidity'
    case 'liquidity-removed':
      return 'Removed liquidity'
    case 'staking':
      return 'Updated staking position'
    case 'reward-claim':
      return 'Claimed rewards'
    case 'governance-vote':
      return 'Cast a governance vote'
    case 'bridge':
      return 'Moved assets across chains'
    case 'approval':
      return `Approved ${(outgoing[0] ?? incoming[0])?.symbol ?? 'token'} spending`
    case 'contract-deployment':
      return contractCreated ? `Deployed ${formatAddress(contractCreated)}` : 'Deployed a smart contract'
    case 'contract-interaction':
      return 'Interacted with a contract'
  }
}

export function classifyHydratedTransaction(
  wallet: `0x${string}`,
  hydrated: HydratedTransaction
): ActivityCard {
  const walletLower = wallet.toLowerCase()
  const decodedEvents = hydrated.receipt.logs
    .map((log) => logToEvent(log))
    .filter((event): event is DecodedEvent => Boolean(event))

  const movements: AssetMovement[] = []
  for (const log of hydrated.receipt.logs) {
    for (const movement of transferMovementFromLog(log, wallet)) {
      addMovement(movements, movement)
    }
  }

  if (hydrated.tx.value > 0n) {
    addMovement(movements, {
      kind: 'native',
      direction: hydrated.tx.from.toLowerCase() === walletLower ? 'out' : 'in',
      symbol: 'MON',
      name: 'Monad',
      amount: hydrated.tx.value.toString(),
      amountFormatted: formatUnits(hydrated.tx.value, 18),
      counterparty: (hydrated.tx.from.toLowerCase() === walletLower ? hydrated.tx.to : hydrated.tx.from) as `0x${string}` | undefined
    })
  }

  const protocol = scoreProtocolRecognition([
    hydrated.tx.to,
    hydrated.receipt.contractAddress,
    ...hydrated.receipt.logs.map((log) => log.address)
  ].filter((value): value is `0x${string}` => Boolean(value)))

  const type = pickActivityType({
    isDeployment: hydrated.tx.to == null,
    protocolCategories: protocol?.categories ?? [],
    events: decodedEvents,
    movements,
    rawTo: hydrated.tx.to ?? undefined
  })

  const gasPaid = hydrated.receipt.effectiveGasPrice != null
    ? (hydrated.receipt.gasUsed * hydrated.receipt.effectiveGasPrice).toString()
    : undefined

  const title = humanType(type)
  const status = hydrated.receipt.status === 'reverted' ? 'reverted' : 'success'

  return {
    id: `${wallet.toLowerCase()}:${hydrated.tx.hash}`,
    wallet,
    hash: hydrated.tx.hash,
    type,
    category: categoryFor(type),
    title,
    protocolId: protocol?.id,
    protocolName: protocol?.name ?? (hydrated.tx.to ? 'Direct Wallet Activity' : 'New Contract'),
    protocolLogo: getProtocolLogo(protocol),
    network: 'Monad Mainnet',
    status,
    timestamp: hydrated.blockTimestamp,
    blockNumber: hydrated.receipt.blockNumber ?? 0n,
    from: hydrated.tx.from,
    to: hydrated.tx.to ?? undefined,
    nonce: hydrated.tx.nonce,
    gasUsed: hydrated.receipt.gasUsed.toString(),
    gasPaid,
    movements,
    summary: makeSummary(type, movements, hydrated.receipt.contractAddress ?? undefined),
    raw: {
      method: hydrated.tx.input?.slice(0, 10) as `0x${string}` | undefined,
      contractCreated: hydrated.receipt.contractAddress ?? undefined,
      eventCount: hydrated.receipt.logs.length,
      logAddresses: [...new Set(hydrated.receipt.logs.map((log) => log.address))],
      events: decodedEvents
    },
    tags: [
      title,
      protocol?.name ?? 'Wallet',
      ...movements.flatMap((movement) => [movement.symbol, movement.name]),
      hydrated.tx.hash,
      hydrated.tx.to ?? undefined,
      hydrated.tx.from
    ].filter((value): value is string => Boolean(value))
  }
}
