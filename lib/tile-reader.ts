import { VectorTile, type VectorTileFeature } from '@mapbox/vector-tile'
import { PbfReader } from 'pbf'
import type { PMTiles } from 'pmtiles'
import type { ReadLayer, TileFeature } from './point-query.ts'
import type { TileAddress } from './tile-math.ts'

type Archives = Record<Parameters<ReadLayer>[0], PMTiles>

const KINDS = { 0: 'point', 1: 'point', 2: 'line', 3: 'area' } as const

const toTileFeature = (feature: VectorTileFeature): TileFeature => ({
  kind: KINDS[feature.type],
  properties: feature.properties,
  rings: feature
    .loadGeometry()
    .map((ring) => ring.map(({ x, y }) => [x / feature.extent, y / feature.extent])),
})

const readTile = async (archive: PMTiles, { zoom, x, y }: TileAddress) => {
  const response = await archive.getZxy(zoom, x, y)
  return response ? new VectorTile(new PbfReader(response.data)) : null
}

export const createTileReader = (archives: Archives): ReadLayer => {
  const pending = new Map<string, ReturnType<typeof readTile>>()

  const readOnce = (archive: keyof Archives, tile: TileAddress) => {
    const key = [archive, tile.zoom, tile.x, tile.y].join('/')
    const started = pending.get(key)
    if (started) return started
    const request = readTile(archives[archive], tile).finally(() => pending.delete(key))
    pending.set(key, request)
    return request
  }

  return async (archive, name, tile) => {
    const layer = (await readOnce(archive, tile))?.layers[name]
    if (!layer) return []
    return Array.from({ length: layer.length }, (_, index) => toTileFeature(layer.feature(index)))
  }
}
