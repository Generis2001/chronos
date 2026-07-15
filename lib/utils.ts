import { clsx } from 'clsx'
import { formatDistanceToNowStrict } from 'date-fns'

export function cn(...inputs: Array<string | false | null | undefined>) {
  return clsx(inputs)
}

export function formatAddress(address?: string, size = 4) {
  if (!address) return 'Unknown'
  return `${address.slice(0, size + 2)}...${address.slice(-size)}`
}

export function shortHash(hash: string) {
  return `${hash.slice(0, 10)}...${hash.slice(-8)}`
}

export function formatTimestamp(timestamp: number) {
  return new Intl.DateTimeFormat('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short'
  }).format(timestamp)
}

export function timeAgo(timestamp: number) {
  return formatDistanceToNowStrict(timestamp, { addSuffix: true })
}

export function formatNumber(value: number, maximumFractionDigits = 2) {
  return new Intl.NumberFormat('en-US', {
    notation: value >= 10_000 ? 'compact' : 'standard',
    maximumFractionDigits
  }).format(value)
}

export function formatBigintAmount(value: bigint, decimals = 18, maximumFractionDigits = 4) {
  const base = 10n ** BigInt(decimals)
  const whole = value / base
  const fraction = value % base
  if (fraction === 0n) return formatNumber(Number(whole), 0)

  const padded = fraction.toString().padStart(decimals, '0').slice(0, maximumFractionDigits)
  return `${formatNumber(Number(whole), 0)}.${padded.replace(/0+$/, '')}`.replace(/\.$/, '')
}

export function pluralize(value: number, singular: string, plural = `${singular}s`) {
  return `${formatNumber(value, 0)} ${value === 1 ? singular : plural}`
}

export function monthKey(timestamp: number) {
  const date = new Date(timestamp)
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`
}

export function dayKey(timestamp: number) {
  const date = new Date(timestamp)
  return date.toISOString().slice(0, 10)
}
