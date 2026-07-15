import type { Hex } from 'viem'

import { readActivities, readProfile, readSnapshot, writeActivities, writeProfile, writeSnapshot } from '@/lib/indexer/cache'
import { classifyHydratedTransaction } from '@/lib/indexer/classify'
import { discoverOutgoingBlocks, fetchOutgoingTransactionHashes, getLatestBlockNumber, hydrateTransactions, scanWalletEventHashes } from '@/lib/indexer/discovery'
import { buildProfileSummary } from '@/lib/profile'
import type { ActivityCard, IndexProgress, ProfileSummary, WalletSnapshot } from '@/lib/types'

export async function indexWalletActivities(
  wallet: `0x${string}`,
  onProgress?: (progress: IndexProgress) => void
): Promise<{ activities: ActivityCard[]; profile: ProfileSummary }> {
  const [cachedActivities, cachedSnapshot, cachedProfile] = await Promise.all([
    readActivities(wallet),
    readSnapshot(wallet),
    readProfile(wallet)
  ])

  const latestBlock = await getLatestBlockNumber()
  const startBlock = cachedSnapshot ? cachedSnapshot.lastIndexedBlock + 1n : 0n

  if (cachedSnapshot && startBlock > latestBlock) {
    return {
      activities: cachedActivities.sort((a, b) => b.timestamp - a.timestamp),
      profile: cachedProfile ?? buildProfileSummary(wallet, cachedActivities)
    }
  }

  const outgoingBlocks = await discoverOutgoingBlocks(wallet, latestBlock, startBlock, onProgress)
  const earliestOutgoingBlock = cachedSnapshot?.firstActivityBlock ?? outgoingBlocks[0]
  const [outgoingHashes, eventHashes] = await Promise.all([
    fetchOutgoingTransactionHashes(wallet, outgoingBlocks),
    scanWalletEventHashes(wallet, earliestOutgoingBlock, latestBlock, startBlock === 0n ? undefined : startBlock, onProgress)
  ])

  const combinedHashes = [...new Set<Hex>([...outgoingHashes, ...eventHashes])]
  const existingHashes = new Set(cachedActivities.map((activity) => activity.hash))
  const newHashes = combinedHashes.filter((hash) => !existingHashes.has(hash))

  if (newHashes.length === 0) {
    const profile = cachedProfile ?? buildProfileSummary(wallet, cachedActivities)
    if (!cachedProfile) await writeProfile(profile)
    return {
      activities: cachedActivities.sort((a, b) => b.timestamp - a.timestamp),
      profile
    }
  }

  const hydrated = await hydrateTransactions(newHashes, onProgress)
  onProgress?.({ phase: 'classifying', message: 'Grouping low-level events into human activity cards' })
  const newActivities = hydrated.map((item) => classifyHydratedTransaction(wallet, item))
  const mergedActivities = [...cachedActivities, ...newActivities].sort((a, b) => b.timestamp - a.timestamp)

  onProgress?.({ phase: 'saving', message: 'Persisting local Chronos cache' })
  await writeActivities(newActivities)

  const oldest = mergedActivities[mergedActivities.length - 1]
  const snapshot: WalletSnapshot = {
    key: wallet.toLowerCase(),
    wallet,
    lastIndexedBlock: latestBlock,
    firstActivityAt: oldest?.timestamp,
    firstActivityBlock: oldest?.blockNumber,
    txCount: mergedActivities.length,
    updatedAt: Date.now()
  }
  await writeSnapshot(snapshot)

  const profile = buildProfileSummary(wallet, mergedActivities)
  await writeProfile(profile)
  onProgress?.({ phase: 'done', message: 'Chronos is up to date.' })

  return {
    activities: mergedActivities,
    profile
  }
}
