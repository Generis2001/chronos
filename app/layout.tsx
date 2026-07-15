import type { Metadata } from 'next'

import { ClientRoot } from '@/components/client-root'

import './globals.css'

export const metadata: Metadata = {
  title: 'Chronos',
  description: 'A mobile-first Monad Mainnet activity journal that groups wallet history into human-readable activity cards.'
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <ClientRoot>{children}</ClientRoot>
      </body>
    </html>
  )
}
