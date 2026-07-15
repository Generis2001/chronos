import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'

const targets = [
  {
    url: 'https://raw.githubusercontent.com/monad-crypto/protocols/main/protocols-mainnet.json',
    file: 'data/vendor/protocols-mainnet.json'
  },
  {
    url: 'https://raw.githubusercontent.com/monad-crypto/token-list/main/tokenlist-mainnet.json',
    file: 'data/vendor/tokenlist-mainnet.json'
  }
]

for (const target of targets) {
  const response = await fetch(target.url, {
    headers: {
      'user-agent': 'chronos-metadata-refresh'
    }
  })

  if (!response.ok) {
    throw new Error(`Failed to fetch ${target.url}: ${response.status} ${response.statusText}`)
  }

  const text = await response.text()
  const file = resolve(process.cwd(), target.file)
  await mkdir(dirname(file), { recursive: true })
  await writeFile(file, text)
  console.log(`Saved ${target.file}`)
}
