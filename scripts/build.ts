import { access, mkdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { z } from 'zod'
import { ARCHIVE_OF, type ArchiveId, type HazardId } from '../lib/hazards.ts'
import { OVERVIEW_IDS, type MarkedLayerId } from '../lib/layers.ts'
import type { Manifest } from '../lib/manifest.ts'
import { readAreas } from './build/areas.ts'
import { BOUNDARIES_FILE, buildBoundaries } from './build/boundaries.ts'
import { inputFile, readEntry, signatureOf, writeEntry } from './build/cache.ts'
import { createDistrictFinder } from './build/district-finder.ts'
import {
  areaCountsSchema,
  blockCountsSchema,
  buildAreas,
  buildMarkers,
  markerCountsSchema,
  tileLayersOf,
} from './build/hazards/build.ts'
import { BLOCKS, countBlocks } from './build/hazards/building-damage.ts'
import { readDistrictLevels } from './build/hazards/earthquake.ts'
import { keepReportsOfYear } from './build/hazards/earthquake-catalog.ts'
import { HAZARD_SOURCES } from './build/hazards/index.ts'
import { areaInputs, markerInputs } from './build/hazards/source.ts'
import { describeSource, findLatestEarthquake, writeManifest } from './build/manifest.ts'
import { overviewFiles } from './build/overview.ts'
import { writePlaces, type AllCounts, type AreaCounts, type LayerMarkers } from './build/places.ts'
import { readSuggestions } from './build/suggestions.ts'
import { TILE_CACHE_DIR, TILES_DIR } from './lib/paths.ts'
import { joinTiles } from './lib/tippecanoe.ts'

const BASEMAP_FILE = 'peru-basemap.pmtiles'
const BOUNDARY_LAYERS = ['ingemmet-departments', 'ingemmet-provinces', 'ingemmet-districts']
const ARCHIVE_IDS = ['flood', 'landslide', 'hazards'] as const satisfies readonly ArchiveId[]

const doneSchema = z.literal(true)

const { values } = parseArgs({
  options: {
    force: { type: 'boolean', default: false },
    only: { type: 'string', multiple: true, default: [] },
  },
})

const archiveFile = (id: ArchiveId) => `${id}-detail.pmtiles`

const secondsSince = (startedAt: number) => Math.round((performance.now() - startedAt) / 1000)

const buildOnce = async <T>(task: {
  name: string
  signature: string
  schema: z.ZodType<T>
  forced: boolean
  build: () => Promise<T>
}) => {
  const { name, signature, schema, forced, build } = task
  const cached = forced ? null : await readEntry(name, signature, schema)
  if (cached) return cached
  const startedAt = performance.now()
  const value = await build()
  await writeEntry(name, signature, value)
  console.log(`${name} ready in ${secondsSince(startedAt)} s`)
  return value
}

await Promise.all([TILES_DIR, TILE_CACHE_DIR].map((path) => mkdir(path, { recursive: true })))
await access(resolve(TILES_DIR, BASEMAP_FILE))

await keepReportsOfYear()

const areas = await readAreas()
const boundaries = await signatureOf(BOUNDARY_LAYERS.map(inputFile))
await buildOnce({
  name: 'boundaries',
  signature: boundaries,
  schema: doneSchema,
  forced: values.force,
  build: () => buildBoundaries(areas).then(() => true as const),
})

const findDistrict = createDistrictFinder(areas.districts)
const areaCounts = new Map<HazardId, AreaCounts>()
const markerCounts = new Map<MarkedLayerId, LayerMarkers>()

const isRequested = (...names: string[]) =>
  values.force || names.some((name) => values.only.includes(name))

const signatureWithin = async (ids: readonly string[]) =>
  `${boundaries}-${await signatureOf(ids.map(inputFile))}`

for (const source of HAZARD_SOURCES) {
  const { id } = source
  const forced = isRequested(id)
  const { levels, gaps } = await buildOnce({
    name: `${id}-areas`,
    signature: await signatureWithin(areaInputs(source)),
    schema: areaCountsSchema,
    forced,
    build: () => buildAreas(source, areas),
  })
  areaCounts.set(id, { levels: new Map(levels), gaps: new Set(gaps) })
  for (const markers of source.markers) {
    const name = `${markers.layer}-markers`
    const { counts, latest } = await buildOnce({
      name,
      signature: await signatureWithin(markerInputs(source, markers.layer)),
      schema: markerCountsSchema,
      forced: forced || isRequested(markers.layer, name),
      build: () => buildMarkers(markers, areas, findDistrict),
    })
    markerCounts.set(markers.layer, {
      counts: new Map(counts),
      latest: latest && { year: latest.year, counts: new Map(latest.counts) },
    })
  }
}

const blocks = await buildOnce({
  name: 'building-damage-blocks',
  signature: await signatureWithin([BLOCKS]),
  schema: blockCountsSchema,
  forced: isRequested('earthquake'),
  build: () => countBlocks(findDistrict),
})

const counts: AllCounts = {
  areas: areaCounts,
  markers: markerCounts,
  districts: await readDistrictLevels(),
  blocks: new Map(blocks),
}

for (const archive of ARCHIVE_IDS) {
  const members = HAZARD_SOURCES.filter(({ id }) => ARCHIVE_OF[id] === archive)
  const layers = (await Promise.all(members.map(tileLayersOf))).flat()
  await buildOnce({
    name: `${archive}-archive`,
    signature: await signatureOf(layers),
    schema: doneSchema,
    forced: values.force,
    build: () =>
      joinTiles(resolve(TILES_DIR, archiveFile(archive)), layers).then(() => true as const),
  })
}

console.log(`${await writePlaces(areas, counts)} places ready`)

const sources = await Promise.all(
  HAZARD_SOURCES.flatMap(({ id, inputs }) => inputs.map((input) => describeSource(id, input))),
)
const overviews = Object.fromEntries(
  OVERVIEW_IDS.map((id) => [id, overviewFiles(id)]),
) as Manifest['overviews']
const archives = Object.fromEntries(ARCHIVE_IDS.map((id) => [id, archiveFile(id)])) as Record<
  ArchiveId,
  string
>

await writeManifest({
  updatedAt: new Date().toISOString(),
  files: { basemap: BASEMAP_FILE, boundaries: BOUNDARIES_FILE, ...archives },
  overviews,
  sources,
  latestEarthquake: await findLatestEarthquake(),
  suggestions: await readSuggestions(counts),
})
console.log('manifest ready')
