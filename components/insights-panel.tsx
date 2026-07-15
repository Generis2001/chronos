'use client'

import type { ProfileSummary } from '@/lib/types'
import { formatNumber } from '@/lib/utils'

export function InsightsPanel({ profile }: { profile: ProfileSummary }) {
  return (
    <section className="insights-grid">
      <article className="stat-card accent-card">
        <span>Favorite protocol</span>
        <strong>{profile.favoriteProtocol}</strong>
        <p>Most frequent protocol across indexed activity.</p>
      </article>
      <article className="stat-card">
        <span>Favorite token</span>
        <strong>{profile.favoriteToken}</strong>
        <p>Most repeated asset across swaps, transfers, NFTs, and rewards.</p>
      </article>
      <article className="stat-card">
        <span>Monthly activity</span>
        <strong>{formatNumber(profile.monthlyActivity.at(-1)?.count ?? 0, 0)}</strong>
        <p>Latest month captured in the local index.</p>
      </article>
      <article className="stat-card">
        <span>Category mix</span>
        <strong>{profile.mostUsedCategory}</strong>
        <p>Top-level behavior trend for this wallet.</p>
      </article>
    </section>
  )
}
