import { SOIL_LEVELS } from '../../../lib/soils.ts'
import type { BoundingBox } from '../../normalize/geometry.ts'
import {
  keepInside,
  keepOutside,
  mergeAreas,
  snap,
  toBands,
  toShape,
  keepLarge,
  withoutIslets,
} from '../../normalize/bands.ts'
import { couplingStep } from '../../normalize/coupling.ts'
import {
  parseCatalogDate,
  selectGreatEarthquakes,
  type GreatEarthquake,
} from '../../normalize/great-earthquakes.ts'
import {
  citySoilSchema,
  contourSchema,
  coupledCellSchema,
  greatEarthquakeSchema,
  limaSoilSchema,
  oldEarthquakeSchema,
} from '../../normalize/schemas.ts'
import { igpSoil, limaSoil, separateSoils, type SoilArea } from '../../normalize/soils.ts'
import {
  cellIndex,
  createSurface,
  interpolateContours,
  smoothSurface,
} from '../../normalize/surface.ts'
import { createTerritory, keepAtSea } from '../../normalize/territory.ts'
import type { Areas } from '../areas.ts'
import { toFeature } from '../features.ts'
import { readLayer, withoutBlanks, type Marker, type Zone } from './source.ts'

export const SHAKING = 'igp-shaking-contours'
export const COUPLING = 'igp-plate-coupling'
export const CITY_SOILS = 'igp-city-soils'
export const LIMA_SOILS = 'cismid-lima-soils'
export const OLD_EARTHQUAKES = 'igp-historic-earthquakes'
export const GREAT_EARTHQUAKES = 'igp-great-earthquakes'

const LAND_BOX: BoundingBox = [-82, -19, -68, 0.6]
const SEA_BOX: BoundingBox = [-82.6, -19.6, -69.6, -1.9]
const CELL = 0.02
const SMOOTHING_PASSES = 14

const SHAKING_MINIMUMS = { 1: -1, 2: 90, 3: 180, 4: 330 }
const COUPLING_MINIMUMS = { 1: 0.5, 2: 3.5, 3: 5.5, 4: 7.5 }
const SMALLEST_LAND = 20_000
const SMALLEST_SEA = 10_000_000_000
const LIMA_STUDY = { producer: 'CISMID-UNI', year: 2025 }

const ASPERITIES = [
  { name: 'A1', position: [-71.9, -18.15] },
  { name: 'A2', position: [-75.05, -15.75] },
  { name: 'A3', position: [-77.85, -13.45] },
  { name: 'A4', position: [-78.75, -11.5] },
  { name: 'A5', position: [-81.15, -7.2] },
]

const landOf = ({ departments }: Areas) => mergeAreas(departments.map(({ geometry }) => geometry))

const readShakingBands = async (areas: Areas) => {
  const contours = []
  for await (const { geometry, properties } of readLayer(SHAKING, contourSchema))
    contours.push({
      value: properties.contour,
      lines: geometry.type === 'LineString' ? [geometry.coordinates] : geometry.coordinates,
    })
  const surface = interpolateContours(LAND_BOX, CELL, contours)
  return toBands(surface, SHAKING_MINIMUMS, keepInside(landOf(areas)))
}

export const readShaking = async function* (areas: Areas): AsyncGenerator<Zone> {
  yield* await readShakingBands(areas)
}

const readSoilZones = async () => {
  const areas: SoilArea[] = []
  for await (const { geometry, properties } of readLayer(LIMA_SOILS, limaSoilSchema)) {
    const kind = limaSoil(properties.zone)
    if (kind) areas.push({ ...LIMA_STUDY, kind, geometry })
  }
  for await (const { geometry, properties } of readLayer(CITY_SOILS, citySoilSchema)) {
    const kind = igpSoil(properties.zona)
    if (!kind) throw new Error(`Unknown soil "${properties.zona}"`)
    areas.push({ producer: 'IGP', year: properties.fecha, kind, geometry })
  }
  return separateSoils(areas)
}

export const readSoils = async function* () {
  for (const { shape, kind, producer, year } of await readSoilZones())
    yield toFeature(
      { type: 'MultiPolygon', coordinates: shape },
      { level: SOIL_LEVELS[kind], kind, producer, year },
    )
}

export const readSurroundings = async function* (areas: Areas) {
  const cities = snap(
    mergeAreas(
      (await readSoilZones()).map(({ shape }) => ({ type: 'MultiPolygon', coordinates: shape })),
    ),
  )
  for (const { geometry, level } of await readShakingBands(areas)) {
    const coordinates = keepLarge(keepOutside(cities)(toShape(geometry)), SMALLEST_LAND)
    yield toFeature({ type: 'MultiPolygon', coordinates }, { level })
  }
}

export const readCoupling = async function* (areas: Areas) {
  const surface = createSurface(SEA_BOX, CELL)
  for await (const { geometry, properties } of readLayer(COUPLING, coupledCellSchema)) {
    const cell = cellIndex(surface, geometry.coordinates)
    if (cell !== null) surface.values[cell] = couplingStep(properties.color)
  }
  const bands = toBands(
    smoothSurface(surface, SMOOTHING_PASSES),
    COUPLING_MINIMUMS,
    keepAtSea(landOf(areas)),
  )
  for (const { geometry, level } of withoutIslets(bands, SMALLEST_SEA))
    yield toFeature(geometry, { level })
}

export const readAsperities = async function* () {
  for (const { name, position } of ASPERITIES)
    yield toFeature({ type: 'Point', coordinates: position }, { name })
}

const readRecords = async () => {
  const records: GreatEarthquake[] = []
  for await (const { geometry, properties } of readLayer(OLD_EARTHQUAKES, oldEarthquakeSchema)) {
    const { fecha_utc, profundidad, magnitudmb, magnitudms, magnitudmw } = properties
    records.push({
      position: geometry.coordinates,
      magnitude: magnitudmw || magnitudms || magnitudmb,
      depth: profundidad,
      ...parseCatalogDate(fecha_utc),
    })
  }
  for await (const { geometry, properties } of readLayer(GREAT_EARTHQUAKES, greatEarthquakeSchema))
    records.push({
      position: geometry.coordinates,
      magnitude: properties.magnitud,
      depth: properties.profundidad,
      ...parseCatalogDate(properties.fecha_utc),
    })
  return records
}

export const readGreatEarthquakes = async function* (areas: Areas): AsyncGenerator<Marker> {
  const isPeruvian = createTerritory(landOf(areas))
  const records = (await readRecords()).filter(({ position }) => isPeruvian(position))
  for (const { position, magnitude, year, date } of selectGreatEarthquakes(records))
    yield {
      geometry: { type: 'Point', coordinates: position },
      properties: withoutBlanks({ magnitude, year, occurredAt: date }),
    }
}
