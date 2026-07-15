'use client'

import type { ProfileSummary } from '@/lib/types'
import { formatNumber } from '@/lib/utils'

const metricOrder = [
  ['Wallet age', (profile: ProfileSummary) => `${profile.walletAgeDays}d`],
  ['Mainnet tx count', (profile: ProfileSummary) => formatNumber(profile.mainnetTransactionCount, 0)],
  ['Favorite protocol', (profile: ProfileSummary) => profile.favoriteProtocol],
  ['Favorite token', (profile: ProfileSummary) => profile.favoriteToken],
  ['Most used category', (profile: ProfileSummary) => profile.mostUsedCategory],
  ['Gas spent', (profile: ProfileSummary) => `${profile.gasSpentMon} MON`],
  ['Total swaps', (profile: ProfileSummary) => formatNumber(profile.totalSwaps, 0)],
  ['NFT count', (profile: ProfileSummary) => formatNumber(profile.nftCount, 0)],
  ['Rewards claimed', (profile: ProfileSummary) => formatNumber(profile.rewardsClaimed, 0)],
  ['Bridges completed', (profile: ProfileSummary) => formatNumber(profile.bridgesCompleted, 0)],
  ['Liquidity positions', (profile: ProfileSummary) => formatNumber(profile.liquidityPositions, 0)]
] as const

export function ProfileDashboard({ profile }: { profile: ProfileSummary }) {
  const calendarEntries = Object.entries(profile.activityCalendar)
    .sort((a, b) => a[0].localeCompare(b[0]))
    .slice(-70)

  return (
    <section className="profile-stack">
      <div className="profile-metrics">
        {metricOrder.map(([label, formatter]) => (
          <article key={label} className="profile-card">
            <span>{label}</span>
            <strong>{formatter(profile)}</strong>
          </article>
        ))}
      </div>

      <div className="profile-panels">
        <article className="profile-panel">
          <div className="panel-header">
            <h2>Activity calendar</h2>
            <p>Recent active days on Monad mainnet.</p>
          </div>
          <div className="calendar-grid">
            {calendarEntries.map(([date, count]) => (
              <div
                key={date}
                className="calendar-cell"
                title={`${date}: ${count} activities`}
                style={{ opacity: Math.min(1, 0.18 + count * 0.18) }}
              />
            ))}
          </div>
        </article>

        <article className="profile-panel">
          <div className="panel-header">
            <h2>Usage breakdown</h2>
            <p>Protocol and category patterns from indexed activity.</p>
          </div>
          <div className="stack-list">
            {profile.categoryBreakdown.map((entry) => (
              <div key={entry.category} className="stack-row">
                <span>{entry.category}</span>
                <strong>{entry.count}</strong>
              </div>
            ))}
          </div>
        </article>

        <article className="profile-panel">
          <div className="panel-header">
            <h2>Most traded tokens</h2>
            <p>Assets that appear most often across the journal.</p>
          </div>
          <div className="stack-list">
            {profile.topTokens.map((entry) => (
              <div key={entry.symbol} className="stack-row">
                <span>{entry.symbol}</span>
                <strong>{entry.count}</strong>
              </div>
            ))}
          </div>
        </article>
      </div>
    </section>
  )
}
