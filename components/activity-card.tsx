'use client'

import Image from 'next/image'
import { ChevronDown, CheckCircle2, ExternalLink, XCircle } from 'lucide-react'

import type { ActivityCard as ActivityCardType } from '@/lib/types'
import { formatAddress, formatTimestamp, shortHash } from '@/lib/utils'

export function ActivityCard({ activity }: { activity: ActivityCardType }) {
  return (
    <details className="activity-card">
      <summary>
        <div className="activity-main">
          <div className="protocol-badge">
            {activity.protocolLogo ? (
              <Image src={activity.protocolLogo} alt={activity.protocolName} width={28} height={28} unoptimized />
            ) : (
              <div className="protocol-fallback">{activity.protocolName.slice(0, 1)}</div>
            )}
          </div>

          <div className="activity-copy">
            <div className="activity-meta-row">
              <span className="activity-type">{activity.title}</span>
              <span className="bullet">•</span>
              <span className="protocol-name">{activity.protocolName}</span>
            </div>
            <p className="activity-summary">{activity.summary}</p>
            <div className="activity-meta-row muted">
              <span>{formatTimestamp(activity.timestamp)}</span>
              <span className="bullet">•</span>
              <span>{activity.network}</span>
              <span className="bullet">•</span>
              <span>{shortHash(activity.hash)}</span>
            </div>
          </div>
        </div>

        <div className="activity-side">
          <div className="status-pill">
            {activity.status === 'success' ? <CheckCircle2 size={14} /> : <XCircle size={14} />}
            {activity.status}
          </div>
          <ChevronDown className="chevron" size={16} />
        </div>
      </summary>

      <div className="movement-grid">
        {activity.movements.length > 0 ? (
          activity.movements.map((movement, index) => (
            <div key={`${activity.hash}-${index}`} className="movement-row">
              <div>
                <p>{movement.symbol}</p>
                <span>
                  {movement.kind.toUpperCase()}
                  {movement.tokenId ? ` #${movement.tokenId}` : ''}
                </span>
              </div>
              <strong className={movement.direction === 'in' ? 'incoming' : 'outgoing'}>
                {movement.direction === 'in' ? '+' : '-'} {movement.amountFormatted}
              </strong>
            </div>
          ))
        ) : (
          <div className="movement-row empty">
            <div>
              <p>No token transfers decoded</p>
              <span>Open raw details for method and emitted contracts.</span>
            </div>
          </div>
        )}
      </div>

      <div className="details-grid">
        <div>
          <span className="details-label">From</span>
          <p>{formatAddress(activity.from, 6)}</p>
        </div>
        <div>
          <span className="details-label">To</span>
          <p>{activity.to ? formatAddress(activity.to, 6) : 'Contract creation'}</p>
        </div>
        <div>
          <span className="details-label">Gas used</span>
          <p>{activity.gasUsed ?? 'n/a'}</p>
        </div>
        <div>
          <span className="details-label">Method</span>
          <p>{activity.raw.method ?? '0x'}</p>
        </div>
      </div>

      <div className="raw-shell">
        <div className="raw-header">
          <p>Raw details</p>
          <a href={`https://monadvision.com/tx/${activity.hash}`} target="_blank" rel="noreferrer">
            View on MonadVision
            <ExternalLink size={14} />
          </a>
        </div>
        <pre>{JSON.stringify(activity.raw, null, 2)}</pre>
      </div>
    </details>
  )
}
