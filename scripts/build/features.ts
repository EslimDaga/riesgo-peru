import { resolve } from 'node:path'
import { NORMALIZED_DIR } from '../lib/paths.ts'
import type { LayerInput } from '../lib/tippecanoe.ts'

export const normalizedLayer = (name: string): LayerInput => ({
  name,
  path: resolve(NORMALIZED_DIR, `${name}.geojsonl`),
})

export const toFeature = (geometry: object, properties: object) => ({
  type: 'Feature',
  geometry,
  properties,
})
