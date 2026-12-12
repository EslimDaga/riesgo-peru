import type { HazardId } from './hazards.ts'
import type { Manifest } from './manifest.ts'

export const layersOf = ({ layers }: Manifest, hazard: HazardId) =>
  layers.filter((layer) => layer.hazard === hazard)

export const producersOf = (manifest: Manifest, hazard: HazardId) => [
  ...new Set(layersOf(manifest, hazard).map(({ producer }) => producer)),
]
