import { open } from 'node:fs/promises'
import { resolve } from 'node:path'
import { PMTiles, type Source } from 'pmtiles'
import { isInsideRings } from '../lib/geometry.ts'
import { hasZones, isHazardId, ZONED_HAZARD_IDS } from '../lib/hazards.ts'
import type { LngLat } from '../lib/url-state.ts'
import { queryLayer, queryZone } from '../lib/point-query.ts'
import { createTileReader } from '../lib/tile-reader.ts'
import { readAreas, type Areas } from './build/areas.ts'
import { readBlocks } from './build/hazards/building-damage.ts'
import { HAZARD_SOURCES } from './build/hazards/index.ts'
import type { LevelShape, Zone } from './build/hazards/source.ts'
import { TILES_DIR } from './lib/paths.ts'
import { boundingBox, outerPoints, polygonsOf } from './normalize/geometry.ts'

type Sample = { lng: number; lat: number; expected: number }

const COUNTRY_SAMPLES = 1500
const ZONE_SAMPLES = 1000
const CELL_DEGREES = 0.2
const PERU = { west: -81.3, south: -18.3, east: -68.7, north: 0 }
const MIN_AGREEMENT = 0.99
const BLOCK_STEP = 10
const BLOCKS_CHECK = 'building-damage'

const fileSource = async (name: string): Promise<Source> => {
  const handle = await open(resolve(TILES_DIR, name))
  return {
    getKey: () => name,
    getBytes: async (offset, length) => {
      const buffer = new ArrayBuffer(length)
      await handle.read(new Uint8Array(buffer), 0, length, offset)
      return { data: buffer }
    },
  }
}

const openTiles = async (name: string) => new PMTiles(await fileSource(name))

const between = (from: number, to: number) => from + Math.random() * (to - from)

const countrySample = (): Sample => ({
  lng: between(PERU.west, PERU.east),
  lat: between(PERU.south, PERU.north),
  expected: 0,
})

const sampleInside = ({ geometry }: Zone): Sample => {
  const [west, south, east, north] = boundingBox(outerPoints(geometry))
  return { lng: between(west, east), lat: between(south, north), expected: 0 }
}

const pickZoneSamples = async (zones: AsyncIterable<Zone>) => {
  const samples: Sample[] = []
  let seen = 0
  for await (const zone of zones) {
    seen += 1
    const slot = seen <= ZONE_SAMPLES ? seen - 1 : Math.floor(Math.random() * seen)
    if (slot < ZONE_SAMPLES) samples[slot] = sampleInside(zone)
  }
  return samples
}

const cellOf = (value: number) => Math.floor(value / CELL_DEGREES)
const cellKey = ({ lng, lat }: Sample) => `${cellOf(lng)}/${cellOf(lat)}`

const fillExpected = async (samples: readonly Sample[], zones: AsyncIterable<Zone>) => {
  const cells = Map.groupBy(samples, cellKey)
  for await (const { geometry, level } of zones) {
    const [west, south, east, north] = boundingBox(outerPoints(geometry))
    for (let x = cellOf(west); x <= cellOf(east); x += 1)
      for (let y = cellOf(south); y <= cellOf(north); y += 1)
        for (const sample of cells.get(`${x}/${y}`) ?? []) {
          const { lng, lat, expected } = sample
          if (expected >= level || lng < west || lng > east || lat < south || lat > north) continue
          if (polygonsOf(geometry).some((rings) => isInsideRings(lng, lat, rings)))
            sample.expected = level
        }
  }
}

const readLayer = createTileReader({
  boundaries: await openTiles('boundaries.pmtiles'),
  flood: await openTiles('flood-detail.pmtiles'),
  landslide: await openTiles('landslide-detail.pmtiles'),
  hazards: await openTiles('hazards-detail.pmtiles'),
})

const verify = async (hazard: string, areas: Areas) => {
  if (!isHazardId(hazard) || !hasZones(hazard)) throw new Error(`${hazard} has no zones`)
  const readZones = HAZARD_SOURCES.find(({ id }) => id === hazard)?.readZones
  if (!readZones) throw new Error(`${hazard} has no source`)
  const samples = [
    ...Array.from({ length: COUNTRY_SAMPLES }, countrySample),
    ...(await pickZoneSamples(readZones(areas))),
  ]
  await fillExpected(samples, readZones(areas))
  const answers = await Promise.all(
    samples.map(async (sample) => {
      const zone = await queryZone(hazard, sample, readLayer)
      return { ...sample, actual: zone?.kind === 'level' ? zone.level : 0 }
    }),
  )
  const different = answers.filter(({ expected, actual }) => expected !== actual)
  const agreement = 1 - different.length / answers.length
  const inZones = answers.filter(({ expected }) => expected > 0).length
  console.log(
    `${hazard}: ${answers.length} points, ${inZones} in zones, ${(agreement * 100).toFixed(2)}% agreement`,
  )
  different.slice(0, 5).forEach((answer) => console.log(`  ${JSON.stringify(answer)}`))
  return agreement >= MIN_AGREEMENT
}

const holds = ({ geometry }: LevelShape, { lng, lat }: LngLat) =>
  polygonsOf(geometry).some((rings) => isInsideRings(lng, lat, rings))

const centerOf = ({ geometry }: LevelShape): LngLat => {
  const [west, south, east, north] = boundingBox(outerPoints(geometry))
  return { lng: (west + east) / 2, lat: (south + north) / 2 }
}

const verifyBlocks = async () => {
  const blocks = await Array.fromAsync(readBlocks())
  const samples = blocks
    .filter((_block, index) => index % BLOCK_STEP === 0)
    .map((block) => ({ block, center: centerOf(block) }))
    .filter(({ block, center }) => holds(block, center))
  let matches = 0
  for (const { center } of samples) {
    const visible = blocks.findLast((block) => holds(block, center))
    const { zone, block } = await queryLayer('building-damage', center, readLayer)
    const expected = visible?.properties
    if (
      zone?.kind === 'level' &&
      zone.level === expected?.level &&
      block?.study === expected.study &&
      block?.year === expected.year
    )
      matches += 1
  }
  const agreement = matches / samples.length
  console.log(
    `${BLOCKS_CHECK}: ${samples.length} blocks, ${(agreement * 100).toFixed(2)}% agreement`,
  )
  return agreement >= MIN_AGREEMENT
}

const requested = process.argv.slice(2)
const areas = await readAreas()
for (const id of requested.length > 0 ? requested : [...ZONED_HAZARD_IDS, BLOCKS_CHECK])
  if (!(await (id === BLOCKS_CHECK ? verifyBlocks() : verify(id, areas)))) process.exitCode = 1
