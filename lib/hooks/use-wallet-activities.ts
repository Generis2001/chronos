'use client'

import { useQuery } from '@tanstack/react-query'

import { indexWalletActivities } from '@/lib/indexer/service'
import type { IndexProgress } from '@/lib/types'

export function useWalletActivities(wallet?: `0x${string}`, onProgress?: (progress: IndexProgress) => void) {
  return useQuery({
    queryKey: ['wallet-activities', wallet],
    enabled: Boolean(wallet),
    queryFn: () => indexWalletActivities(wallet as `0x${string}`, onProgress),
    staleTime: 60_000,
    gcTime: 5 * 60_000
  })
}
