'use client'

import dynamic from 'next/dynamic'

const ProfilePage = dynamic(() => import('@/components/profile-page').then((mod) => mod.ProfilePage), {
  ssr: false
})

export function ProfileScreen() {
  return <ProfilePage />
}
