import type { ActivityCard, ProfileSummary } from '@/lib/types'
import { dayKey, monthKey } from '@/lib/utils'

function favorite(entries: Map<string, number>, fallback = 'None yet') {
  const top = [...entries.entries()].sort((a, b) => b[1] - a[1])[0]
  return top?.[0] ?? fallback
}

export function buildProfileSummary(wallet: `0x${string}`, activities: ActivityCard[]): ProfileSummary {
  const firstActivity = [...activities].sort((a, b) => a.timestamp - b.timestamp)[0]
  const now = Date.now()
  const dayMs = 86_400_000

  const protocolCounts = new Map<string, number>()
  const tokenCounts = new Map<string, number>()
  const categoryCounts = new Map<string, number>()
  const monthlyCounts = new Map<string, number>()
  const activityCalendar: Record<string, number> = {}

  let gasSpent = 0n
  let totalSwaps = 0
  let nftCount = 0
  let rewardsClaimed = 0
  let bridgesCompleted = 0
  let liquidityPositions = 0

  for (const activity of activities) {
    protocolCounts.set(activity.protocolName, (protocolCounts.get(activity.protocolName) ?? 0) + 1)
    categoryCounts.set(activity.category, (categoryCounts.get(activity.category) ?? 0) + 1)
    monthlyCounts.set(monthKey(activity.timestamp), (monthlyCounts.get(monthKey(activity.timestamp)) ?? 0) + 1)
    activityCalendar[dayKey(activity.timestamp)] = (activityCalendar[dayKey(activity.timestamp)] ?? 0) + 1

    if (activity.gasPaid) gasSpent += BigInt(activity.gasPaid)
    if (activity.type === 'swap') totalSwaps += 1
    if (activity.type.startsWith('nft-')) nftCount += activity.movements.filter((movement) => movement.kind === 'erc721' || movement.kind === 'erc1155').length
    if (activity.type === 'reward-claim') rewardsClaimed += 1
    if (activity.type === 'bridge') bridgesCompleted += 1
    if (activity.type === 'liquidity-added' || activity.type === 'liquidity-removed') liquidityPositions += 1

    for (const movement of activity.movements) {
      tokenCounts.set(movement.symbol, (tokenCounts.get(movement.symbol) ?? 0) + 1)
    }
  }

  return {
    wallet,
    walletAgeDays: firstActivity ? Math.max(1, Math.floor((now - firstActivity.timestamp) / dayMs)) : 0,
    mainnetTransactionCount: activities.length,
    favoriteProtocol: favorite(protocolCounts),
    favoriteToken: favorite(tokenCounts),
    mostUsedCategory: favorite(categoryCounts),
    gasSpentMon: (Number(gasSpent) / 1e18).toFixed(4),
    totalSwaps,
    nftCount,
    rewardsClaimed,
    bridgesCompleted,
    liquidityPositions,
    activityCalendar,
    monthlyActivity: [...monthlyCounts.entries()]
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([month, count]) => ({ month, count })),
    categoryBreakdown: [...categoryCounts.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([category, count]) => ({ category, count })),
    topTokens: [...tokenCounts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([symbol, count]) => ({ symbol, count }))
  }
}
