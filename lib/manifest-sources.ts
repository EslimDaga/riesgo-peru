import type { LayerId } from './layers.ts'
import type { Manifest } from './manifest.ts'

export const sourcesOf = ({ sources }: Manifest, layer: LayerId) =>
  sources.filter(({ layers }) => layers.includes(layer))

export const producersOf = (manifest: Manifest, layer: LayerId) => [
  ...new Set(sourcesOf(manifest, layer).map(({ producer }) => producer)),
]

export const oldestDownload = (manifest: Manifest, layer: LayerId) =>
  sourcesOf(manifest, layer)
    .map(({ retrievedAt }) => retrievedAt)
    .toSorted()[0] ?? manifest.updatedAt
