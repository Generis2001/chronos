import { padHex, type Hex } from 'viem'

import { CONCURRENCY, EARLY_FUNDING_WINDOW, LOG_SCAN_WINDOW } from '@/lib/constants'
import { EVENT_TOPICS } from '@/lib/indexer/abi'
import { monadClient, monadHistoricalClient, monadLogsClient, monadTraceClient } from '@/lib/monad'
import type { IndexProgress } from '@/lib/types'
import type { HydratedTransaction } from './runtime-types'

async function runConcurrent<T, R>(items: T[], limit: number, task: (item: T, index: number) => Promise<R>) {
  const results: R[] = []
  let cursor = 0

  async function worker() {
    while (cursor < items.length) {
      const current = cursor++
      results[current] = await task(items[current], current)
    }
  }

  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, () => worker()))
  return results
}

function topicAddress(address: `0x${string}`) {
  return padHex(address.toLowerCase() as Hex, { size: 32 })
}

export async function getLatestBlockNumber() {
  return monadClient.getBlockNumber()
}

export async function discoverOutgoingBlocks(
  wallet: `0x${string}`,
  latestBlock: bigint,
  startBlock = 0n,
  onProgress?: (progress: IndexProgress) => void
) {
  const walletLower = wallet.toLowerCase() as `0x${string}`
  const nonceCache = new Map<string, number>()
  let checks = 0

  async function nonceAt(blockNumber: bigint) {
    if (blockNumber < 0n) return 0
    const key = blockNumber.toString()
    if (nonceCache.has(key)) return nonceCache.get(key) as number
    const nonce = await monadHistoricalClient.getTransactionCount({
      address: walletLower,
      blockNumber
    })
    nonceCache.set(key, nonce)
    checks += 1
    onProgress?.({
      phase: 'discovering-outgoing',
      message: 'Locating outgoing Monad transactions via nonce history',
      current: checks
    })
    return nonce
  }

  async function scanRange(start: bigint, end: bigint, nonceStart: number, nonceEnd: number): Promise<bigint[]> {
    if (nonceEnd === nonceStart) return []
    if (end - start <= 1n) return [end]

    const mid = start + (end - start) / 2n
    const midNonce = await nonceAt(mid)
    const [left, right] = await Promise.all([
      scanRange(start, mid, nonceStart, midNonce),
      scanRange(mid, end, midNonce, nonceEnd)
    ])
    return [...left, ...right]
  }

  const startNonce = startBlock > 0n ? await nonceAt(startBlock - 1n) : 0
  const latestNonce = await nonceAt(latestBlock)
  const blocks = await scanRange(startBlock - 1n, latestBlock, startNonce, latestNonce)
  return [...new Set(blocks.filter((block) => block >= 0n).map((block) => block.toString()))].map((value) => BigInt(value))
}

export async function fetchOutgoingTransactionHashes(wallet: `0x${string}`, blocks: bigint[]) {
  const walletLower = wallet.toLowerCase()
  const blockHashes = await runConcurrent(blocks, CONCURRENCY, async (blockNumber) => {
    const block = await monadClient.getBlock({
      blockNumber,
      includeTransactions: true
    })

    return block.transactions
      .filter((tx) => typeof tx !== 'string' && tx.from.toLowerCase() === walletLower)
      .map((tx) => tx.hash)
  })

  return [...new Set(blockHashes.flat())]
}

async function getLogsRaw(filter: Record<string, unknown>) {
  return (await monadLogsClient.request({
    method: 'eth_getLogs',
    params: [filter]
  })) as Array<{ transactionHash: Hex | null }>
}

export async function scanWalletEventHashes(
  wallet: `0x${string}`,
  earliestOutgoingBlock: bigint | undefined,
  latestBlock: bigint,
  scanStartBlock?: bigint,
  onProgress?: (progress: IndexProgress) => void
) {
  const startBlock = scanStartBlock ?? (
    earliestOutgoingBlock && earliestOutgoingBlock > EARLY_FUNDING_WINDOW
      ? earliestOutgoingBlock - EARLY_FUNDING_WINDOW
      : 0n
  )

  const walletTopic = topicAddress(wallet)
  const ranges: Array<{ fromBlock: bigint; toBlock: bigint }> = []

  for (let from = startBlock; from <= latestBlock; from += LOG_SCAN_WINDOW) {
    const to = from + LOG_SCAN_WINDOW - 1n > latestBlock ? latestBlock : from + LOG_SCAN_WINDOW - 1n
    ranges.push({ fromBlock: from, toBlock: to })
  }

  const filters = [
    (range: { fromBlock: bigint; toBlock: bigint }) => ({ ...range, topics: [EVENT_TOPICS.transfer, walletTopic] }),
    (range: { fromBlock: bigint; toBlock: bigint }) => ({ ...range, topics: [EVENT_TOPICS.transfer, null, walletTopic] }),
    (range: { fromBlock: bigint; toBlock: bigint }) => ({ ...range, topics: [EVENT_TOPICS.approval, walletTopic] }),
    (range: { fromBlock: bigint; toBlock: bigint }) => ({ ...range, topics: [EVENT_TOPICS.approvalForAll, walletTopic] }),
    (range: { fromBlock: bigint; toBlock: bigint }) => ({ ...range, topics: [EVENT_TOPICS.transferSingle, null, walletTopic] }),
    (range: { fromBlock: bigint; toBlock: bigint }) => ({ ...range, topics: [EVENT_TOPICS.transferSingle, null, null, walletTopic] }),
    (range: { fromBlock: bigint; toBlock: bigint }) => ({ ...range, topics: [EVENT_TOPICS.transferBatch, null, walletTopic] }),
    (range: { fromBlock: bigint; toBlock: bigint }) => ({ ...range, topics: [EVENT_TOPICS.transferBatch, null, null, walletTopic] }),
    (range: { fromBlock: bigint; toBlock: bigint }) => ({ ...range, topics: [EVENT_TOPICS.voteCast, walletTopic] }),
    (range: { fromBlock: bigint; toBlock: bigint }) => ({ ...range, topics: [EVENT_TOPICS.voteCastLegacy, walletTopic] })
  ]

  const hashes = new Set<Hex>()

  await runConcurrent(ranges, CONCURRENCY, async (range, index) => {
    onProgress?.({
      phase: 'scanning-events',
      message: 'Scanning Monad event windows for wallet-linked activity',
      current: index + 1,
      total: ranges.length
    })

    const responses = await Promise.all(filters.map((makeFilter) => getLogsRaw(makeFilter(range))))
    for (const logs of responses) {
      for (const log of logs) {
        if (log.transactionHash) hashes.add(log.transactionHash)
      }
    }
  })

  return [...hashes]
}

export async function hydrateTransactions(
  hashes: Hex[],
  onProgress?: (progress: IndexProgress) => void
): Promise<HydratedTransaction[]> {
  const blockTimestampCache = new Map<string, number>()

  const hydrated = await runConcurrent(hashes, CONCURRENCY, async (hash, index) => {
    onProgress?.({
      phase: 'hydrating-transactions',
      message: 'Hydrating transactions, receipts, and traces',
      current: index + 1,
      total: hashes.length
    })

    const [tx, receipt] = await Promise.all([
      monadClient.getTransaction({ hash }),
      monadClient.getTransactionReceipt({ hash })
    ])

    let blockTimestamp = Date.now()
    if (receipt.blockNumber) {
      const key = receipt.blockNumber.toString()
      if (!blockTimestampCache.has(key)) {
        const block = await monadClient.getBlock({ blockNumber: receipt.blockNumber })
        blockTimestampCache.set(key, Number(block.timestamp) * 1000)
      }
      blockTimestamp = blockTimestampCache.get(key) as number
    }

    let trace: unknown
    try {
      trace = await monadTraceClient.request({
        method: 'debug_traceTransaction' as never,
        params: [hash, {}] as never
      } as never)
    } catch {
      trace = undefined
    }

    return {
      tx,
      receipt,
      blockTimestamp,
      trace
    }
  })

  return hydrated
}
