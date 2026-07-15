import { openDB } from 'idb'

import { CHRONOS_DB } from '@/lib/constants'
import type { ActivityCard, ProfileSummary, WalletSnapshot } from '@/lib/types'

interface ChronosSchema {
  activities: {
    key: string
    value: ActivityCard
    indexes: { 'by-wallet': string; 'by-wallet-timestamp': [string, number] }
  }
  snapshots: {
    key: string
    value: WalletSnapshot
  }
  profiles: {
    key: string
    value: ProfileSummary
  }
}

async function getDb() {
  return openDB<ChronosSchema>(CHRONOS_DB, 1, {
    upgrade(db) {
      const activities = db.createObjectStore('activities', { keyPath: 'id' })
      activities.createIndex('by-wallet', 'wallet')
      activities.createIndex('by-wallet-timestamp', ['wallet', 'timestamp'])
      db.createObjectStore('snapshots', { keyPath: 'key' })
      db.createObjectStore('profiles', { keyPath: 'wallet' })
    }
  })
}

export async function readActivities(wallet: `0x${string}`) {
  const db = await getDb()
  return db.getAllFromIndex('activities', 'by-wallet', wallet)
}

export async function writeActivities(activities: ActivityCard[]) {
  const db = await getDb()
  const tx = db.transaction('activities', 'readwrite')
  for (const activity of activities) {
    await tx.store.put(activity)
  }
  await tx.done
}

export async function readSnapshot(wallet: `0x${string}`) {
  const db = await getDb()
  return db.get('snapshots', wallet.toLowerCase())
}

export async function writeSnapshot(snapshot: WalletSnapshot) {
  const db = await getDb()
  await db.put('snapshots', snapshot)
}

export async function readProfile(wallet: `0x${string}`) {
  const db = await getDb()
  return db.get('profiles', wallet)
}

export async function writeProfile(profile: ProfileSummary) {
  const db = await getDb()
  await db.put('profiles', profile)
}
