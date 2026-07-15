'use client'

import dynamic from 'next/dynamic'

const ChronosApp = dynamic(() => import('@/components/chronos-app').then((mod) => mod.ChronosApp), {
  ssr: false
})

export function ChronosScreen() {
  return <ChronosApp />
}
