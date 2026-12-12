import { rename } from 'node:fs/promises'
import { resolve } from 'node:path'
import { writeLines } from '../lib/ndjson.ts'
import { TILE_CACHE_DIR, TILES_DIR } from '../lib/paths.ts'
import { buildTiles } from '../lib/tippecanoe.ts'
import type { Areas } from './areas.ts'
import { normalizedLayer, toFeature } from './features.ts'

export const BOUNDARIES_FILE = 'boundaries.pmtiles'

const ZOOMS = [4, 12] as const

export const buildBoundaries = async ({ departments, provinces, districts }: Areas) => {
  const layers = [departments, provinces, districts]
  const inputs = ['departments', 'provinces', 'districts'].map(normalizedLayer)
  await Promise.all(
    inputs.map(({ path }, index) =>
      writeLines(
        path,
        (layers[index] ?? []).map(({ geometry, ...properties }) => toFeature(geometry, properties)),
      ),
    ),
  )
  const draft = resolve(TILE_CACHE_DIR, BOUNDARIES_FILE)
  await buildTiles(draft, inputs, ZOOMS, [
    '--no-simplification-of-shared-nodes',
    '--simplification=4',
    '--no-tiny-polygon-reduction',
  ])
  await rename(draft, resolve(TILES_DIR, BOUNDARIES_FILE))
}
