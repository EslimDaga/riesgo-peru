import { rainLevel } from '../../normalize/levels.ts'
import { formatPlaceName } from '../../normalize/places.ts'
import { isAboveLimit, toIsoDate } from '../../normalize/rain.ts'
import { rainStationSchema, rangeSchema } from '../../normalize/schemas.ts'
import { readLayer, type HazardSource, type Marker, type Zone } from './source.ts'

const ANNUAL = 'senamhi-annual-precipitation'
const STATIONS = 'senamhi-precipitation-thresholds'

const readZones = async function* (): AsyncGenerator<Zone> {
  for await (const { geometry, properties } of readLayer(ANNUAL, rangeSchema)) {
    const level = rainLevel(properties.rango)
    if (level) yield { geometry, level }
  }
}

const readMarkers = async function* (): AsyncGenerator<Marker> {
  for await (const { geometry, properties } of readLayer(STATIONS, rainStationSchema)) {
    const reading = {
      today: properties.pp ?? 0,
      todayLimit: properties.umbral ?? 0,
      recent: properties.pp_acum ?? 0,
      recentLimit: properties.umb_acum ?? 0,
    }
    yield {
      geometry,
      properties: {
        ...reading,
        name: formatPlaceName(properties.nombre),
        alert: isAboveLimit(reading),
        measuredAt: `${toIsoDate(properties.fecha)} ${properties.hora.slice(0, 5)}`,
      },
    }
  }
}

export const rainSource: HazardSource = {
  id: 'rain',
  inputs: [
    { id: ANNUAL, title: 'Lluvia total al año', layers: ['rain'] },
    { id: STATIONS, title: 'Estaciones de lluvia', layers: ['rain-stations'] },
  ],
  marksGaps: false,
  readZones,
  markers: [{ layer: 'rain-stations', read: readMarkers }],
}
