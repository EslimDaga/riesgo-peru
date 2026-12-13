import { resolve } from 'node:path'
import type { DistrictLayerId } from '../../../lib/layers.ts'
import { SOIL_MIN_ZOOM } from '../../../lib/soils.ts'
import { readDbf } from '../../lib/dbf.ts'
import { MANUAL_DIR } from '../../lib/paths.ts'
import { readZipEntry } from '../../lib/zip.ts'
import { firstVisibleZoom } from '../../normalize/earthquakes.ts'
import { seismicLevel } from '../../normalize/levels.ts'
import { seismicDistrictSchema } from '../../normalize/schemas.ts'
import { SEISMIC_DISTRICTS } from '../../sources.ts'
import type { Areas } from '../areas.ts'
import { toFeature } from '../features.ts'
import { BLOCKS, readBlocks } from './building-damage.ts'
import {
  dayOfReport,
  INSTRUMENTAL_EARTHQUAKES,
  OLD_EARTHQUAKES,
  readCatalog,
  readInstrumentalEarthquakes,
  readReportedEarthquakes,
  REPORTED_EARTHQUAKES,
} from './earthquake-catalog.ts'
import {
  CITY_SOILS,
  COUPLING,
  LIMA_SOILS,
  readAsperities,
  readCoupling,
  readGreatEarthquakes,
  readShaking,
  readSoils,
  readSurroundings,
  SHAKING,
} from './seismic-map.ts'
import { withoutBlanks, type DistrictLevels, type HazardSource, type Marker } from './source.ts'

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

const roundMagnitude = (magnitude: number) => Math.round(magnitude * 10) / 10

const toMarker = (
  position: [number, number],
  magnitude: number,
  details: Record<string, string | number | null>,
): Marker => ({
  geometry: { type: 'Point', coordinates: position },
  properties: withoutBlanks({ ...details, magnitude: roundMagnitude(magnitude) }),
})

const readRecentMarkers = async function* (): AsyncGenerator<Marker> {
  for await (const report of readReportedEarthquakes()) {
    const { position, magnitude, depth, place } = report
    yield toMarker(position, magnitude, { depth, place, occurredAt: dayOfReport(report).date })
  }
}

const readPastMarkers = async function* (): AsyncGenerator<Marker> {
  for await (const { position, magnitude, depth, year, date } of readCatalog())
    yield {
      ...toMarker(position, magnitude, { depth, occurredAt: date ?? String(year) }),
      firstZoom: firstVisibleZoom(magnitude),
    }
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
      layers: ['past-earthquakes', 'plate-coupling'],
      markers: ['past-earthquakes', 'plate-coupling'],
    },
    {
      id: INSTRUMENTAL_EARTHQUAKES,
      title: 'Catálogo sísmico desde 1960',
      layers: ['past-earthquakes', 'plate-coupling'],
      markers: ['past-earthquakes', 'plate-coupling'],
      shown: readInstrumentalEarthquakes,
    },
    {
      id: SEISMIC_DISTRICTS.id,
      title: 'Susceptibilidad a sismos y tsunami por distrito',
      layers: ['earthquake-districts', 'tsunami'],
    },
    {
      id: REPORTED_EARTHQUAKES,
      title: 'Sismos reportados este año',
      layers: ['recent-earthquakes', 'plate-coupling'],
      markers: ['recent-earthquakes', 'past-earthquakes', 'plate-coupling'],
      shown: readReportedEarthquakes,
    },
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
