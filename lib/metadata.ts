import protocolsData from '@/data/vendor/protocols-mainnet.json'
import tokenListData from '@/data/vendor/tokenlist-mainnet.json'
import type { ProtocolRegistryEntry, TokenMeta } from '@/lib/types'

const tokenEntries = (tokenListData.tokens ?? []) as Array<{
  address: string
  symbol: string
  name: string
  decimals: number
  logoURI?: string
  extensions?: {
    coinGeckoId?: string
    bridgeInfo?: {
      protocol?: string
    }
  }
}>

type RawProtocolEntry = {
  name?: string
  description?: string
  live?: boolean
  categories?: string[]
  addresses?: Record<string, string>
  links?: ProtocolRegistryEntry['links']
}

const protocolEntries = Object.entries(protocolsData as Record<string, RawProtocolEntry>).map(([id, value]) => ({
  id,
  name: value.name,
  description: value.description ?? '',
  live: Boolean(value.live),
  categories: Array.isArray(value.categories) ? value.categories : [],
  addresses: Object.fromEntries(
    Object.entries(value.addresses ?? {}).filter(([, address]) => typeof address === 'string')
  ) as Record<string, `0x${string}`>,
  links: value.links ?? {}
})) as ProtocolRegistryEntry[]

const tokenMap = new Map<string, TokenMeta>()
const protocolMap = new Map<string, ProtocolRegistryEntry>()
const protocolAddressMap = new Map<string, ProtocolRegistryEntry>()

for (const token of tokenEntries) {
  tokenMap.set(token.address.toLowerCase(), {
    address: token.address as `0x${string}`,
    symbol: token.symbol,
    name: token.name,
    decimals: token.decimals,
    logoURI: token.logoURI,
    coinGeckoId: token.extensions?.coinGeckoId,
    bridgeProtocol: token.extensions?.bridgeInfo?.protocol
  })
}

for (const protocol of protocolEntries) {
  protocolMap.set(protocol.id, protocol)
  for (const address of Object.values(protocol.addresses)) {
    protocolAddressMap.set(address.toLowerCase(), protocol)
  }
}

function domainToFavicon(projectUrl?: string) {
  if (!projectUrl) return undefined
  try {
    const { hostname } = new URL(projectUrl)
    return `https://www.google.com/s2/favicons?domain=${hostname}&sz=128`
  } catch {
    return undefined
  }
}

export function getTokenMeta(address?: string): TokenMeta | undefined {
  if (!address) return undefined
  return tokenMap.get(address.toLowerCase())
}

export function getProtocolById(id?: string) {
  if (!id) return undefined
  return protocolMap.get(id)
}

export function getProtocolByAddress(address?: string) {
  if (!address) return undefined
  return protocolAddressMap.get(address.toLowerCase())
}

export function scoreProtocolRecognition(addresses: Array<string | undefined>) {
  const scores = new Map<string, { protocol: ProtocolRegistryEntry; score: number }>()

  for (const address of addresses) {
    const protocol = getProtocolByAddress(address)
    if (!protocol) continue
    const current = scores.get(protocol.id)
    scores.set(protocol.id, {
      protocol,
      score: (current?.score ?? 0) + 1
    })
  }

  return [...scores.values()].sort((a, b) => b.score - a.score)[0]?.protocol
}

export function getProtocolLogo(protocol?: ProtocolRegistryEntry) {
  return domainToFavicon(protocol?.links.project)
}

export function listProtocols() {
  return protocolEntries
}

export function listTokens() {
  return tokenEntries
}
