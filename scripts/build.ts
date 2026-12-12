import { access, mkdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { z } from 'zod'
import { ARCHIVE_OF, ZONED_HAZARD_IDS, type ArchiveId, type HazardId } from '../lib/hazards.ts'
import type { Manifest } from '../lib/manifest.ts'
import { readAreas } from './build/areas.ts'
import { BOUNDARIES_FILE, buildBoundaries } from './build/boundaries.ts'
import { inputFile, readEntry, signatureOf, writeEntry } from './build/cache.ts'
import { createDistrictFinder } from './build/district-finder.ts'
import {
  areaCountsSchema,
  buildAreas,
  buildMarkers,
  markerCountsSchema,
  tileLayersOf,
} from './build/hazards/build.ts'
import { readTsunamiDistricts } from './build/hazards/earthquake.ts'
import { HAZARD_SOURCES } from './build/hazards/index.ts'
import type { HazardSource, Stage } from './build/hazards/source.ts'
import { describeLayer, findLatestEarthquake, writeManifest } from './build/manifest.ts'
import { overviewFiles } from './build/overview.ts'
import { writePlaces, type HazardCounts } from './build/places.ts'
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
const counts = new Map<HazardId, HazardCounts>()

const stageSignature = async ({ inputs }: HazardSource, stage: Stage) => {
  const ids = inputs.filter((input) => input.stage === stage).map(({ id }) => id)
  return `${boundaries}-${await signatureOf(ids.map(inputFile))}`
}

for (const source of HAZARD_SOURCES) {
  const { id } = source
  const forced = values.force || values.only.includes(id)
  const { levels, gaps } = await buildOnce({
    name: `${id}-areas`,
    signature: await stageSignature(source, 'areas'),
    schema: areaCountsSchema,
    forced,
    build: () => buildAreas(source, areas.districts),
  })
  const markers = await buildOnce({
    name: `${id}-markers`,
    signature: await stageSignature(source, 'markers'),
    schema: markerCountsSchema,
    forced,
    build: () => buildMarkers(source, findDistrict),
  })
  counts.set(id, { levels: new Map(levels), gaps: new Set(gaps), markers: new Map(markers) })
}

for (const archive of ARCHIVE_IDS) {
  const layers = HAZARD_SOURCES.filter(({ id }) => ARCHIVE_OF[id] === archive).flatMap(tileLayersOf)
  await buildOnce({
    name: `${archive}-archive`,
    signature: await signatureOf(layers),
    schema: doneSchema,
    forced: values.force,
    build: () =>
      joinTiles(resolve(TILES_DIR, archiveFile(archive)), layers).then(() => true as const),
  })
}

console.log(`${await writePlaces(areas, counts, await readTsunamiDistricts())} places ready`)

const layers = await Promise.all(
  HAZARD_SOURCES.flatMap(({ id, inputs }) => inputs.map((input) => describeLayer(id, input))),
)
const overviews = Object.fromEntries(
  ZONED_HAZARD_IDS.map((id) => [id, overviewFiles(id)]),
) as Manifest['overviews']
const archives = Object.fromEntries(ARCHIVE_IDS.map((id) => [id, archiveFile(id)])) as Record<
  ArchiveId,
  string
>

await writeManifest({
  updatedAt: new Date().toISOString(),
  files: { basemap: BASEMAP_FILE, boundaries: BOUNDARIES_FILE, ...archives },
  overviews,
  layers,
  latestEarthquake: await findLatestEarthquake(),
  suggestions: await readSuggestions(),
})
console.log('manifest ready')
