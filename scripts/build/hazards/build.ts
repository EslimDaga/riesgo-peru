import { resolve } from 'node:path'
import { z } from 'zod'
import { LEVEL_COLORS } from '../../../lib/hazard-levels.ts'
import { hasZones } from '../../../lib/hazards.ts'
import { writeLines } from '../../lib/ndjson.ts'
import { TILE_CACHE_DIR } from '../../lib/paths.ts'
import { createLevelGrid } from '../../lib/raster.ts'
import { buildTiles } from '../../lib/tippecanoe.ts'
import { hasEnoughData } from '../../normalize/level-summary.ts'
import { VERY_LOW } from '../../normalize/levels.ts'
import type { Area } from '../areas.ts'
import type { DistrictFinder } from '../district-finder.ts'
import { normalizedLayer, toFeature } from '../features.ts'
import { buildOverview, GRID_ZOOM } from '../overview.ts'
import type { HazardSource, Marker } from './source.ts'

export const areaCountsSchema = z.object({
  levels: z.array(z.tuple([z.string(), z.array(z.number())])),
  gaps: z.array(z.string()),
})

export const markerCountsSchema = z.array(z.tuple([z.string(), z.number()]))

export type AreaCounts = z.infer<typeof areaCountsSchema>
export type MarkerCounts = z.infer<typeof markerCountsSchema>

const MAX_ZOOM = 14
const ASSESSED_GRID_ZOOM = 9
const ASSESSED = 1
const OVERLAY_ZOOMS = [4, MAX_ZOOM] as const
const EXACT = ['--no-feature-limit', '--no-tile-size-limit', '--no-tiny-polygon-reduction']
const ZONE_OPTIONS = [
  ...EXACT,
  '--coalesce',
  '--reorder',
  '--simplification=2',
  '--no-simplification-of-shared-nodes',
  '--simplify-only-low-zooms',
]

const tileCache = (name: string) => resolve(TILE_CACHE_DIR, `${name}.pmtiles`)

const buildLayer = async (
  name: string,
  zooms: readonly [number, number],
  options: readonly string[],
) => {
  await buildTiles(tileCache(name), [normalizedLayer(name)], zooms, options)
}

const buildZones = async (source: HazardSource, districts: readonly Area[]) => {
  const { id, readZones } = source
  if (!readZones || !hasZones(id)) return null
  const grid = createLevelGrid(GRID_ZOOM)
  const assessed = createLevelGrid(ASSESSED_GRID_ZOOM)
  const paintZones = async function* () {
    for await (const { geometry, level } of readZones(districts)) {
      if (level === VERY_LOW) {
        assessed.paint(geometry, ASSESSED)
        continue
      }
      grid.paint(geometry, level)
      yield toFeature(geometry, { level })
    }
  }
  await writeLines(normalizedLayer(`${id}_zones`).path, paintZones())
  const levels = new Map(districts.map(({ code, geometry }) => [code, grid.countLevels(geometry)]))
  await buildOverview(id, grid.tiles, LEVEL_COLORS[id])
  await buildLayer(`${id}_zones`, [GRID_ZOOM, MAX_ZOOM], ZONE_OPTIONS)
  const gaps = districts.filter(
    ({ code, geometry }) =>
      !hasEnoughData(levels.get(code) ?? []) && !hasEnoughData(assessed.countLevels(geometry)),
  )
  return { levels, gaps }
}

const buildGaps = async (id: string, gaps: readonly Area[]) => {
  await writeLines(
    normalizedLayer(`${id}_gaps`).path,
    gaps.map(({ geometry, code }) => toFeature(geometry, { code })),
  )
  await buildLayer(`${id}_gaps`, OVERLAY_ZOOMS, [...EXACT, '--simplification=4'])
}

const verticesOf = ({ geometry }: Marker) => {
  if (geometry.type === 'Point') return [geometry.coordinates]
  return geometry.type === 'LineString' ? geometry.coordinates : geometry.coordinates.flat()
}

export const buildMarkers = async (
  source: HazardSource,
  findDistrict: DistrictFinder,
): Promise<MarkerCounts> => {
  const { id, readMarkers, markerZooms } = source
  const counts = new Map<string, number>()
  if (!readMarkers) return []
  const countMarkers = async function* () {
    for await (const marker of readMarkers()) {
      const codes = new Set(verticesOf(marker).map(([lng = 0, lat = 0]) => findDistrict(lng, lat)))
      for (const code of codes) if (code) counts.set(code, (counts.get(code) ?? 0) + 1)
      yield {
        ...toFeature(marker.geometry, marker.properties),
        ...(marker.firstZoom && { tippecanoe: { minzoom: marker.firstZoom } }),
      }
    }
  }
  await writeLines(normalizedLayer(`${id}_markers`).path, countMarkers())
  await buildLayer(`${id}_markers`, markerZooms, [...EXACT, '--drop-rate=1'])
  return [...counts]
}

const buildOverlay = async ({ id, readOverlay }: HazardSource, districts: readonly Area[]) => {
  if (!readOverlay) return
  const features = async function* () {
    for await (const { geometry, properties } of readOverlay(districts))
      yield toFeature(geometry, properties)
  }
  await writeLines(normalizedLayer(`${id}_overlay`).path, features())
  await buildLayer(`${id}_overlay`, OVERLAY_ZOOMS, [...EXACT, '--simplification=4'])
}

export const tileLayersOf = ({ id, marksGaps, ...source }: HazardSource) =>
  [
    source.readZones && `${id}_zones`,
    marksGaps && `${id}_gaps`,
    source.readMarkers && `${id}_markers`,
    source.readOverlay && `${id}_overlay`,
  ]
    .filter((name) => typeof name === 'string')
    .map(tileCache)

export const buildAreas = async (
  source: HazardSource,
  districts: readonly Area[],
): Promise<AreaCounts> => {
  const zones = await buildZones(source, districts)
  const gaps = (source.marksGaps && zones?.gaps) || []
  if (source.marksGaps) await buildGaps(source.id, gaps)
  await buildOverlay(source, districts)
  return { levels: [...(zones?.levels ?? [])], gaps: gaps.map(({ code }) => code) }
}
