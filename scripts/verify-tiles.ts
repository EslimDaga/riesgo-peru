import { open } from 'node:fs/promises'
import { resolve } from 'node:path'
import { PMTiles, type Source } from 'pmtiles'
import { isInsideRings } from '../lib/geometry.ts'
import { hasZones, isHazardId, ZONED_HAZARD_IDS } from '../lib/hazards.ts'
import { queryZone } from '../lib/point-query.ts'
import { createTileReader } from '../lib/tile-reader.ts'
import { readAreas, type Area } from './build/areas.ts'
import { HAZARD_SOURCES } from './build/hazards/index.ts'
import type { Zone } from './build/hazards/source.ts'
import { TILES_DIR } from './lib/paths.ts'
import { boundingBox, outerPoints, polygonsOf } from './normalize/geometry.ts'

type Sample = { lng: number; lat: number; expected: number }

const COUNTRY_SAMPLES = 1500
const ZONE_SAMPLES = 1000
const CELL_DEGREES = 0.2
const PERU = { west: -81.3, south: -18.3, east: -68.7, north: 0 }
const MIN_AGREEMENT = 0.99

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

const verify = async (hazard: string, districts: readonly Area[]) => {
  if (!isHazardId(hazard) || !hasZones(hazard)) throw new Error(`${hazard} has no zones`)
  const readZones = HAZARD_SOURCES.find(({ id }) => id === hazard)?.readZones
  if (!readZones) throw new Error(`${hazard} has no source`)
  const samples = [
    ...Array.from({ length: COUNTRY_SAMPLES }, countrySample),
    ...(await pickZoneSamples(readZones(districts))),
  ]
  await fillExpected(samples, readZones(districts))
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

const requested = process.argv.slice(2)
const { districts } = await readAreas()
for (const hazard of requested.length > 0 ? requested : ZONED_HAZARD_IDS)
  if (!(await verify(hazard, districts))) process.exitCode = 1
