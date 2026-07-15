'use client'

import { ArrowRight, BadgeInfo, Layers3, Search, Sparkles } from 'lucide-react'

export function ConnectPanel({ onConnect, missingPrivy }: { onConnect?: () => void; missingPrivy?: boolean }) {
  return (
    <section className="hero-panel">
      <div className="hero-copy">
        <p className="eyebrow">Monad mainnet only</p>
        <h1>Your wallet history, cleaned up into intent.</h1>
        <p className="hero-subcopy">
          Chronos turns raw Monad transactions into a timeline of swaps, mints, bridges, approvals, staking, liquidity, and contract deployments.
        </p>

        <div className="hero-actions">
          <button className="primary-button hero-button" onClick={onConnect}>
            Connect with Privy
            <ArrowRight size={16} />
          </button>
          <div className="soft-note">
            <BadgeInfo size={16} />
            Deterministic decoding via Monad RPC, viem, event logs, and local cache.
          </div>
        </div>

        {missingPrivy ? (
          <div className="warning-banner">
            Add `NEXT_PUBLIC_PRIVY_APP_ID` in `.env.local` to enable real wallet sessions.
          </div>
        ) : null}
      </div>

      <div className="preview-grid">
        <article>
          <Sparkles size={18} />
          <h3>Intent-first cards</h3>
          <p>One card per user action instead of raw receipt noise.</p>
        </article>
        <article>
          <Search size={18} />
          <h3>Fast search</h3>
          <p>Find activity by token, protocol, hash, category, or date.</p>
        </article>
        <article>
          <Layers3 size={18} />
          <h3>Protocol recognition</h3>
          <p>Local Monad registry maps ecosystem contracts to actual protocol names.</p>
        </article>
      </div>
    </section>
  )
}
