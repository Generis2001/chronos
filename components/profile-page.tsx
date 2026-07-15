'use client'

import { usePrivy, useWallets } from '@privy-io/react-auth'
import { useEffect, useRef } from 'react'

import { ConnectPanel } from '@/components/connect-panel'
import { Header } from '@/components/header'
import { ProfileDashboard } from '@/components/profile-dashboard'
import { useWalletActivities } from '@/lib/hooks/use-wallet-activities'
import { ensureMonadMainnet } from '@/lib/wallet-network'

export function ProfilePage() {
  const { ready, authenticated, login, logout } = usePrivy()
  const { wallets } = useWallets()
  const connectedWallet = wallets.find((candidate) => candidate.type === 'ethereum')
  const wallet = connectedWallet?.address as `0x${string}` | undefined
  const switchedWalletRef = useRef<string | undefined>(undefined)
  const query = useWalletActivities(wallet)

  useEffect(() => {
    if (!authenticated || !connectedWallet || switchedWalletRef.current === connectedWallet.address) return

    switchedWalletRef.current = connectedWallet.address
    void ensureMonadMainnet(connectedWallet).catch(() => undefined)
  }, [authenticated, connectedWallet])

  return (
    <div className="page-shell">
      <Header wallet={wallet} authenticated={authenticated} loading={!ready} onConnect={login} onLogout={logout} />
      {!authenticated ? (
        <ConnectPanel onConnect={login} missingPrivy={!process.env.NEXT_PUBLIC_PRIVY_APP_ID} />
      ) : query.data?.profile ? (
        <>
          <section className="overview-strip">
            <div>
              <p className="eyebrow">Wallet profile</p>
              <h1>Chronos Profile</h1>
              <p className="hero-subcopy compact">Auto-created from wallet history, without blocking the timeline experience.</p>
            </div>
          </section>
          <ProfileDashboard profile={query.data.profile} />
        </>
      ) : (
        <section className="progress-shell">
          <p>Indexing profile statistics...</p>
        </section>
      )}
    </div>
  )
}
