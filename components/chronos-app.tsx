'use client'

import { usePrivy, useWallets } from '@privy-io/react-auth'
import Link from 'next/link'
import { AnimatePresence, motion } from 'framer-motion'
import { RefreshCcw, Sparkles } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'

import { ActivityCard } from '@/components/activity-card'
import { ConnectPanel } from '@/components/connect-panel'
import { FilterBar } from '@/components/filter-bar'
import { Header } from '@/components/header'
import { InsightsPanel } from '@/components/insights-panel'
import { useWalletActivities } from '@/lib/hooks/use-wallet-activities'
import type { ActivityCard as ActivityCardType, IndexProgress } from '@/lib/types'
import { pluralize } from '@/lib/utils'
import { ensureMonadMainnet } from '@/lib/wallet-network'

function filterActivities(activities: ActivityCardType[], search: string, activeFilter: string) {
  const query = search.trim().toLowerCase()

  return activities.filter((activity) => {
    const filterMatch = activeFilter === 'All' ? true : activity.category === activeFilter
    if (!filterMatch) return false
    if (!query) return true

    const haystack = [
      activity.title,
      activity.protocolName,
      activity.hash,
      activity.from,
      activity.to,
      new Date(activity.timestamp).toLocaleDateString('en-US'),
      ...activity.tags
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()

    return haystack.includes(query)
  })
}

export function ChronosApp() {
  const { ready, authenticated, login, logout } = usePrivy()
  const { wallets } = useWallets()
  const connectedWallet = wallets.find((candidate) => candidate.type === 'ethereum')
  const wallet = connectedWallet?.address as `0x${string}` | undefined
  const switchedWalletRef = useRef<string | undefined>(undefined)
  const [activeFilter, setActiveFilter] = useState('All')
  const [search, setSearch] = useState('')
  const [progress, setProgress] = useState<IndexProgress>({
    phase: 'idle',
    message: 'Connect a wallet to build the journal.'
  })

  const query = useWalletActivities(wallet, setProgress)

  useEffect(() => {
    if (!authenticated || !connectedWallet || switchedWalletRef.current === connectedWallet.address) return

    switchedWalletRef.current = connectedWallet.address
    void ensureMonadMainnet(connectedWallet).catch(() => {
      setProgress({
        phase: 'idle',
        message: 'Approve the Monad Mainnet switch in your wallet to begin indexing.'
      })
    })
  }, [authenticated, connectedWallet])

  const activities = useMemo(
    () => filterActivities(query.data?.activities ?? [], search, activeFilter),
    [activeFilter, query.data?.activities, search]
  )

  return (
    <div className="page-shell">
      <Header wallet={wallet} authenticated={authenticated} loading={!ready} onConnect={login} onLogout={logout} />

      {!authenticated ? (
        <ConnectPanel onConnect={login} missingPrivy={!process.env.NEXT_PUBLIC_PRIVY_APP_ID} />
      ) : (
        <>
          <section className="overview-strip">
            <div>
              <p className="eyebrow">Live journal</p>
              <h1>{pluralize(query.data?.activities.length ?? 0, 'activity')}</h1>
              <p className="hero-subcopy compact">Grouped from on-chain intent instead of raw Monad receipt noise.</p>
            </div>
            <div className="overview-actions">
              <button className="ghost-button" onClick={() => query.refetch()}>
                <RefreshCcw size={16} />
                Refresh
              </button>
              <Link className="ghost-button" href="/profile">
                <Sparkles size={16} />
                Profile insights
              </Link>
            </div>
          </section>

          <FilterBar active={activeFilter} onChange={setActiveFilter} search={search} onSearch={setSearch} />

          <section className="progress-shell">
            <div>
              <span className="details-label">Indexer status</span>
              <p>{query.isLoading ? 'Indexing wallet history...' : progress.message}</p>
            </div>
            {progress.total ? <strong>{progress.current ?? 0}/{progress.total}</strong> : null}
          </section>

          {query.data?.profile ? <InsightsPanel profile={query.data.profile} /> : null}

          <section className="timeline-shell">
            <div className="timeline-header">
              <div>
                <h2>Activity timeline</h2>
                <p>Monad mainnet only. Raw chain data stays tucked into the details drawer.</p>
              </div>
            </div>

            <AnimatePresence initial={false} mode="popLayout">
              {activities.map((activity) => (
                <motion.div
                  key={activity.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.2 }}
                >
                  <ActivityCard activity={activity} />
                </motion.div>
              ))}
            </AnimatePresence>

            {!query.isLoading && activities.length === 0 ? (
              <div className="empty-shell">
                <h3>No activities matched</h3>
                <p>Try a wider filter or a different token, protocol, hash, wallet fragment, or date.</p>
              </div>
            ) : null}
          </section>
        </>
      )}
    </div>
  )
}
