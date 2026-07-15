'use client'

import dynamic from 'next/dynamic'
import type { ReactNode } from 'react'

const Providers = dynamic(() => import('@/components/providers').then((mod) => mod.Providers), {
  ssr: false
})

export function ClientRoot({ children }: { children: ReactNode }) {
  return <Providers>{children}</Providers>
}
