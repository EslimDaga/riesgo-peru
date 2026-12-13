import { rm, stat } from 'node:fs/promises'
import { resolve } from 'node:path'
import { z } from 'zod'
import { hasZones } from '../../../lib/hazards.ts'
import { hasOverview } from '../../../lib/layers.ts'
import { DETAILS_ZOOM } from '../../../lib/point-query.ts'
import { writeLines } from '../../lib/ndjson.ts'
import { TILE_CACHE_DIR } from '../../lib/paths.ts'
import { createLevelGrid } from '../../lib/raster.ts'
import { buildTiles } from '../../lib/tippecanoe.ts'
import { hasEnoughData } from '../../normalize/level-summary.ts'
import { VERY_LOW } from '../../normalize/levels.ts'
import type { Area, Areas } from '../areas.ts'
import type { DistrictFinder } from '../district-finder.ts'
import { normalizedLayer, toFeature } from '../features.ts'
import { buildOverview, GRID_ZOOM } from '../overview.ts'
import type { DetailedSource, HazardSource, Marker, MarkerSource, ShapeSource } from './source.ts'

export const areaCountsSchema = z.object({
  levels: z.array(z.tuple([z.string(), z.array(z.number())])),
  gaps: z.array(z.string()),
})

const codeCountsSchema = z.array(z.tuple([z.string(), z.number()]))

export const markerCountsSchema = z.object({
  counts: codeCountsSchema,
  latest: z.object({ year: z.number(), counts: codeCountsSchema }).nullable(),
})
export const blockCountsSchema = z.array(z.tuple([z.string(), z.array(z.number())]))

export type AreaCounts = z.infer<typeof areaCountsSchema>
export type MarkerCounts = z.infer<typeof markerCountsSchema>

const MAX_ZOOM = 14
const ASSESSED_GRID_ZOOM = 9
const ASSESSED = 1
const FIRST_ZOOM = 3
const ALL_ZOOMS = [FIRST_ZOOM, MAX_ZOOM] as const
const DETAILS_ZOOMS = [DETAILS_ZOOM, DETAILS_ZOOM] as const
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

const hasFeatures = async (name: string) => (await stat(normalizedLayer(name).path)).size > 0

const buildLayer = async (
  name: string,
  zooms: readonly [number, number],
  options: readonly string[],
) => {
  if (await hasFeatures(name))
    return buildTiles(tileCache(name), [normalizedLayer(name)], zooms, options)
  await rm(tileCache(name), { force: true })
}

const SHAPE_OPTIONS = [
  ...EXACT,
  '--drop-rate=1',
  '--simplification=2',
  '--no-simplification-of-shared-nodes',
]

const DETAILED_OPTIONS = [...EXACT, '--preserve-input-order', '--simplify-only-low-zooms']

const buildZones = async (source: HazardSource, areas: Areas) => {
  const { id, readZones } = source
  const { districts } = areas
  if (!readZones || !hasZones(id)) return null
  const grid = createLevelGrid(GRID_ZOOM)
  const assessed = createLevelGrid(ASSESSED_GRID_ZOOM)
  const paintZones = async function* () {
    for await (const { geometry, level } of readZones(areas)) {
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
  if (hasOverview(id)) {
    await buildOverview(id, grid.tiles)
    await buildLayer(`${id}_zones`, [GRID_ZOOM, MAX_ZOOM], ZONE_OPTIONS)
  } else await buildLayer(`${id}_zones`, ALL_ZOOMS, SHAPE_OPTIONS)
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
  await buildLayer(`${id}_gaps`, ALL_ZOOMS, [...EXACT, '--simplification=4'])
}

const verticesOf = ({ geometry }: Marker) => {
  if (geometry.type === 'Point') return [geometry.coordinates]
  return geometry.type === 'LineString' ? geometry.coordinates : geometry.coordinates.flat()
}

const addOne = (counts: Map<string, number>, code: string) =>
  counts.set(code, (counts.get(code) ?? 0) + 1)

const latestOf = (countsByYear: ReadonlyMap<number, ReadonlyMap<string, number>>) => {
  const [latest] = [...countsByYear].toSorted(([a], [b]) => b - a)
  return latest ? { year: latest[0], counts: [...latest[1]] } : null
}

export const buildMarkers = async (
  { layer, hasDetails, read }: MarkerSource,
  areas: Areas,
  findDistrict: DistrictFinder,
): Promise<MarkerCounts> => {
  const counts = new Map<string, number>()
  const countsByYear = new Map<number, Map<string, number>>()
  const places = new Map(areas.districts.map(({ code, name, region }) => [code, { name, region }]))
  const details: object[] = []
  const countMarkers = async function* () {
    for await (const marker of read(areas)) {
      const codes = new Set(verticesOf(marker).map(([lng = 0, lat = 0]) => findDistrict(lng, lat)))
      for (const code of codes) {
        if (!code) continue
        addOne(counts, code)
        if (!marker.year) continue
        const ofYear = countsByYear.get(marker.year) ?? new Map<string, number>()
        addOne(ofYear, code)
        countsByYear.set(marker.year, ofYear)
      }
      const ref = hasDetails ? { ref: details.length + 1 } : {}
      if (hasDetails) {
        const place = places.get([...codes][0] ?? '')
        details.push(
          toFeature(marker.geometry, {
            ...ref,
            ...marker.details,
            ...(place && { district: place.name, region: place.region }),
          }),
        )
      }
      yield {
        ...toFeature(marker.geometry, { ...marker.properties, ...ref }),
        ...(marker.firstZoom && { tippecanoe: { minzoom: marker.firstZoom } }),
      }
    }
  }
  await writeLines(normalizedLayer(`${layer}_markers`).path, countMarkers())
  await buildLayer(`${layer}_markers`, ALL_ZOOMS, [...EXACT, '--drop-rate=1'])
  if (hasDetails) {
    await writeLines(normalizedLayer(`${layer}_details`).path, details)
    await buildLayer(`${layer}_details`, DETAILS_ZOOMS, [...EXACT, '--drop-rate=1'])
  }
  return { counts: [...counts], latest: latestOf(countsByYear) }
}

const buildShapes = async ({ name, firstZoom = FIRST_ZOOM, read }: ShapeSource, areas: Areas) => {
  await writeLines(normalizedLayer(name).path, read(areas))
  await buildLayer(name, [firstZoom, MAX_ZOOM], SHAPE_OPTIONS)
}

const buildDetailed = async ({ layer, read }: DetailedSource) => {
  const name = `${layer}_zones`
  const grid = createLevelGrid(GRID_ZOOM)
  const paintShapes = async function* () {
    for await (const { geometry, properties } of read()) {
      grid.paint(geometry, properties.level)
      yield toFeature(geometry, properties)
    }
  }
  await writeLines(normalizedLayer(name).path, paintShapes())
  await buildOverview(layer, grid.tiles)
  await buildLayer(name, [GRID_ZOOM, MAX_ZOOM], DETAILED_OPTIONS)
}

const layerNamesOf = ({
  id,
  marksGaps,
  readZones,
  shapes = [],
  detailed = [],
  markers,
}: HazardSource) =>
  [
    readZones && `${id}_zones`,
    marksGaps && `${id}_gaps`,
    ...shapes.map(({ name }) => name),
    ...detailed.map(({ layer }) => `${layer}_zones`),
    ...markers.flatMap(({ layer, hasDetails }) => [
      `${layer}_markers`,
      hasDetails && `${layer}_details`,
    ]),
  ].filter((name) => typeof name === 'string')

export const tileLayersOf = async (source: HazardSource) => {
  const names = layerNamesOf(source)
  const filled = await Promise.all(names.map(hasFeatures))
  return names.filter((_, index) => filled[index]).map(tileCache)
}

export const buildAreas = async (source: HazardSource, areas: Areas): Promise<AreaCounts> => {
  const zones = await buildZones(source, areas)
  const gaps = (source.marksGaps && zones?.gaps) || []
  if (source.marksGaps) await buildGaps(source.id, gaps)
  for (const shape of source.shapes ?? []) await buildShapes(shape, areas)
  for (const detailed of source.detailed ?? []) await buildDetailed(detailed)
  return { levels: [...(zones?.levels ?? [])], gaps: gaps.map(({ code }) => code) }
}
