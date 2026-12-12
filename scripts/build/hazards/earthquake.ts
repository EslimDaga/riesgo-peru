import { resolve } from 'node:path'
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
import type { Area } from '../areas.ts'
import {
  readLayer,
  withoutBlanks,
  type AreaOverlay,
  type HazardSource,
  type Marker,
  type Zone,
} from './source.ts'

const HISTORIC = 'ingemmet-earthquakes'
const REPORTED = 'igp-reported-earthquakes'

export type Earthquake = {
  position: [number, number]
  magnitude: number
  depth: number | null
  occurredAt: string
  place: string | null
  reported: boolean
}

const readDistrictLevels = async () => {
  const { archive, entry } = SEISMIC_DISTRICTS
  const rows = readDbf(await readZipEntry(resolve(MANUAL_DIR, archive), entry))
  return new Map(
    rows.map((row) => {
      const { ubigeo, s_sismo, s_tsunami } = seismicDistrictSchema.parse(row)
      return [ubigeo, { shaking: seismicLevel(s_sismo), tsunami: seismicLevel(s_tsunami) }]
    }),
  )
}

const readZones = async function* (districts: readonly Area[]): AsyncGenerator<Zone> {
  const levels = await readDistrictLevels()
  for (const { code, geometry } of districts) {
    const level = levels.get(code)?.shaking
    if (level) yield { geometry, level }
  }
}

const readOverlay = async function* (districts: readonly Area[]): AsyncGenerator<AreaOverlay> {
  const levels = await readDistrictLevels()
  for (const { code, geometry } of districts) {
    const level = levels.get(code)?.tsunami
    if (level) yield { geometry, properties: { code, level } }
  }
}

export const readTsunamiDistricts = async () =>
  new Map(
    [...(await readDistrictLevels())].flatMap(([code, { tsunami }]) =>
      tsunami ? [[code, tsunami] as const] : [],
    ),
  )

export const readReportedEarthquakes = async function* (): AsyncGenerator<Earthquake> {
  for await (const { geometry, properties } of readLayer(REPORTED, reportedEarthquakeSchema))
    if (properties.magnitud && properties.fechaevento)
      yield {
        position: geometry.coordinates,
        magnitude: properties.magnitud,
        depth: properties.prof,
        occurredAt: new Date(properties.fechaevento).toISOString(),
        place: properties.ref,
        reported: true,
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
        reported: false,
      }
  }
}

const toMarker = ({ position, magnitude, ...details }: Earthquake): Marker => ({
  geometry: { type: 'Point', coordinates: position },
  firstZoom: firstVisibleZoom(magnitude),
  properties: withoutBlanks({ ...details, magnitude: Math.round(magnitude * 10) / 10 }),
})

const readMarkers = async function* (): AsyncGenerator<Marker> {
  for await (const earthquake of readHistoricEarthquakes()) yield toMarker(earthquake)
  for await (const earthquake of readReportedEarthquakes()) yield toMarker(earthquake)
}

export const earthquakeSource: HazardSource = {
  id: 'earthquake',
  inputs: [
    {
      id: SEISMIC_DISTRICTS.id,
      title: 'Susceptibilidad a sismos y tsunami por distrito',
      stage: 'areas',
    },
    { id: HISTORIC, title: 'Sismos históricos hasta 2023', stage: 'markers' },
    { id: REPORTED, title: 'Sismos reportados este año', stage: 'markers' },
  ],
  markerZooms: [4, 14],
  marksGaps: false,
  readZones,
  readMarkers,
  readOverlay,
}
