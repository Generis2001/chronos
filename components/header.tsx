'use client'

import Link from 'next/link'
import { Wallet, UserRound } from 'lucide-react'

import { NETWORK_LABEL } from '@/lib/constants'
import { cn, formatAddress } from '@/lib/utils'

interface HeaderProps {
  wallet?: `0x${string}`
  onConnect?: () => void
  onLogout?: () => void
  authenticated?: boolean
  loading?: boolean
}

export function Header({ wallet, onConnect, onLogout, authenticated, loading }: HeaderProps) {
  return (
    <header className="app-header">
      <Link href="/" className="brand-mark" aria-label="Chronos Home">
        <div className="brand-core">C</div>
        <div>
          <p>Chronos</p>
          <span>Monad activity journal</span>
        </div>
      </Link>

      <div className="header-actions">
        <div className="network-pill">
          <span className="network-dot" />
          {NETWORK_LABEL}
        </div>

        {authenticated ? (
          <>
            <Link className="ghost-button" href="/profile">
              <UserRound size={16} />
              Profile
            </Link>
            <button className="primary-button" onClick={onLogout}>
              <Wallet size={16} />
              {wallet ? formatAddress(wallet) : 'Disconnect'}
            </button>
          </>
        ) : (
          <button className={cn('primary-button', loading && 'is-disabled')} onClick={onConnect} disabled={loading}>
            <Wallet size={16} />
            {loading ? 'Preparing...' : 'Connect Wallet'}
          </button>
        )}
      </div>
    </header>
  )
}
