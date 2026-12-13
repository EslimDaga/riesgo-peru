import { resolve } from 'node:path'
import type { DistrictLayerId } from '../../../lib/layers.ts'
import { SOIL_MIN_ZOOM } from '../../../lib/soils.ts'
import { readDbf } from '../../lib/dbf.ts'
import { MANUAL_DIR } from '../../lib/paths.ts'
import { readZipEntry } from '../../lib/zip.ts'
import { firstVisibleZoom, toIsoTime } from '../../normalize/earthquakes.ts'
import { seismicLevel } from '../../normalize/levels.ts'
import {
  historicEarthquakeSchema,
  reportedEarthquakeSchema,
  seismicDistrictSchema,
} from '../../normalize/schemas.ts'
import { SEISMIC_DISTRICTS } from '../../sources.ts'
import type { Areas } from '../areas.ts'
import { toFeature } from '../features.ts'
import { BLOCKS, readBlocks } from './building-damage.ts'
import {
  CITY_SOILS,
  COUPLING,
  GREAT_EARTHQUAKES,
  LIMA_SOILS,
  OLD_EARTHQUAKES,
  readAsperities,
  readCoupling,
  readGreatEarthquakes,
  readShaking,
  readSoils,
  readSurroundings,
  SHAKING,
} from './seismic-map.ts'
import {
  readLayer,
  withoutBlanks,
  type DistrictLevels,
  type HazardSource,
  type Marker,
} from './source.ts'

const HISTORIC = 'ingemmet-earthquakes'
const REPORTED = 'igp-reported-earthquakes'

export type Earthquake = {
  position: [number, number]
  magnitude: number
  depth: number | null
  occurredAt: string
  place: string | null
}

export const readDistrictLevels = async (): Promise<DistrictLevels> => {
  const { archive, entry } = SEISMIC_DISTRICTS
  const rows = readDbf(await readZipEntry(resolve(MANUAL_DIR, archive), entry)).map((row) =>
    seismicDistrictSchema.parse(row),
  )
  const levelsFrom = (field: 's_sismo' | 's_tsunami') =>
    new Map(
      rows.flatMap((row) => {
        const level = seismicLevel(row[field])
        return level ? [[row.ubigeo, level] as const] : []
      }),
    )
  return new Map([
    ['tsunami', levelsFrom('s_tsunami')],
    ['earthquake-districts', levelsFrom('s_sismo')],
  ])
}

const readDistrictZones = (layer: DistrictLayerId) =>
  async function* ({ districts }: Areas) {
    const levels = (await readDistrictLevels()).get(layer)
    for (const { code, geometry } of districts) {
      const level = levels?.get(code)
      if (level) yield toFeature(geometry, { level })
    }
  }

export const readReportedEarthquakes = async function* (): AsyncGenerator<Earthquake> {
  for await (const { geometry, properties } of readLayer(REPORTED, reportedEarthquakeSchema))
    if (properties.magnitud && properties.fechaevento)
      yield {
        position: geometry.coordinates,
        magnitude: properties.magnitud,
        depth: properties.prof,
        occurredAt: new Date(properties.fechaevento).toISOString(),
        place: properties.ref,
      }
}

const readHistoricEarthquakes = async function* (): AsyncGenerator<Earthquake> {
  for await (const { geometry, properties } of readLayer(HISTORIC, historicEarthquakeSchema)) {
    const magnitude = properties.MAGNITUD__ || properties.MAGNITUD_1
    if (magnitude)
      yield {
        position: geometry.coordinates,
        magnitude,
        depth: properties.PROFUNDIDA,
        occurredAt: toIsoTime(properties.FECHA_UTC, properties.HORA_UTC),
        place: null,
      }
  }
}

const toMarker = ({ position, magnitude, ...details }: Earthquake): Marker => ({
  geometry: { type: 'Point', coordinates: position },
  properties: withoutBlanks({ ...details, magnitude: Math.round(magnitude * 10) / 10 }),
})

const readRecentMarkers = async function* (): AsyncGenerator<Marker> {
  for await (const earthquake of readReportedEarthquakes()) yield toMarker(earthquake)
}

const readPastMarkers = async function* (): AsyncGenerator<Marker> {
  for await (const earthquake of readHistoricEarthquakes())
    yield { ...toMarker(earthquake), firstZoom: firstVisibleZoom(earthquake.magnitude) }
}

export const earthquakeSource: HazardSource = {
  id: 'earthquake',
  inputs: [
    { id: SHAKING, title: 'Sacudida esperada en 500 años', layers: ['earthquake'] },
    { id: COUPLING, title: 'Energía acumulada frente a la costa', layers: ['plate-coupling'] },
    { id: LIMA_SOILS, title: 'Tipo de suelo en Lima y Callao', layers: ['earthquake'] },
    { id: CITY_SOILS, title: 'Tipo de suelo en 58 ciudades', layers: ['earthquake'] },
    { id: BLOCKS, title: 'Riesgo sísmico de Lima y Callao', layers: ['building-damage'] },
    {
      id: OLD_EARTHQUAKES,
      title: 'Catálogo sísmico de 1471 a 1959',
      layers: ['plate-coupling'],
      markers: ['plate-coupling'],
    },
    {
      id: GREAT_EARTHQUAKES,
      title: 'Sismos grandes desde 1960',
      layers: ['plate-coupling'],
      markers: ['plate-coupling'],
    },
    {
      id: SEISMIC_DISTRICTS.id,
      title: 'Susceptibilidad a sismos y tsunami por distrito',
      layers: ['earthquake-districts', 'tsunami'],
    },
    { id: HISTORIC, title: 'Sismos históricos hasta 2023', layers: ['past-earthquakes'] },
    { id: REPORTED, title: 'Sismos reportados este año', layers: ['recent-earthquakes'] },
  ],
  marksGaps: false,
  readZones: readShaking,
  shapes: [
    { name: 'earthquake_surroundings', firstZoom: SOIL_MIN_ZOOM, read: readSurroundings },
    { name: 'earthquake_soils', firstZoom: SOIL_MIN_ZOOM, read: readSoils },
    { name: 'plate-coupling_zones', read: readCoupling },
    { name: 'plate-coupling_names', read: readAsperities },
    { name: 'tsunami_zones', read: readDistrictZones('tsunami') },
    { name: 'earthquake-districts_zones', read: readDistrictZones('earthquake-districts') },
  ],
  detailed: [{ layer: 'building-damage', read: readBlocks }],
  markers: [
    { layer: 'plate-coupling', read: readGreatEarthquakes },
    { layer: 'recent-earthquakes', read: readRecentMarkers },
    { layer: 'past-earthquakes', read: readPastMarkers },
  ],
}
