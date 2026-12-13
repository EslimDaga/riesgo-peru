import { groupCriticalPoints, type CriticalRecord } from '../../normalize/critical-points.ts'
import { floodType } from '../../normalize/floods.ts'
import { isPublished } from '../../normalize/landslides.ts'
import { floodLevel } from '../../normalize/levels.ts'
import { criticalPointSchema, gridcodeSchema, hazardEventSchema } from '../../normalize/schemas.ts'
import { toLabel, toSentence } from '../../normalize/texts.ts'
import { createThinner, thinOut } from '../../normalize/thinning.ts'
import { CRITICAL_ZONES, readCriticalZones } from './critical-zones.ts'
import { toEventMarker } from './hazard-events.ts'
import {
  LABEL_LENGTH,
  readLayer,
  TEXT_LENGTH,
  withoutBlanks,
  type HazardSource,
  type Marker,
  type Zone,
} from './source.ts'

const ZONES = 'ingemmet-flood-susceptibility'
const CRITICAL_POINTS = 'ana-critical-points'
const EVENTS = 'ingemmet-other-hazards'
const UNKNOWN_DANGER = 'Sin Especificar'

const readZones = async function* (): AsyncGenerator<Zone> {
  for await (const { geometry, properties } of readLayer(ZONES, gridcodeSchema)) {
    const level = floodLevel(properties.GRIDCODE)
    if (!level) throw new Error(`Unknown flood code ${properties.GRIDCODE}`)
    yield { geometry, level }
  }
}

const readRiverPoints = async function* (): AsyncGenerator<Marker> {
  const records: CriticalRecord[] = []
  for await (const { geometry, properties } of readLayer(CRITICAL_POINTS, criticalPointSchema))
    records.push({
      position: geometry.coordinates,
      year: properties.Periodo ?? null,
      sector: toLabel(properties.Sector, LABEL_LENGTH),
      river: properties.Rio_QDA,
      details: {
        measures: toSentence(properties.ACTIVIDAD, TEXT_LENGTH),
        homes: properties.Viviendas,
        families: properties.Familias,
        danger: properties.Peligro === UNKNOWN_DANGER ? null : properties.Peligro,
        link: properties.Enlace && encodeURI(properties.Enlace),
      },
    })
  const firstZoomAt = createThinner()
  for (const { position, details, ...properties } of groupCriticalPoints(records))
    yield {
      geometry: { type: 'Point', coordinates: position },
      firstZoom: firstZoomAt(position),
      properties: withoutBlanks(properties),
      details: withoutBlanks(details),
    }
}

const readEvents = async function* (): AsyncGenerator<Marker> {
  for await (const event of readLayer(EVENTS, hazardEventSchema)) {
    const type = floodType(event.properties.TIP_PELIGRO)
    if (type && isPublished(event.properties.REGISTRO)) yield toEventMarker(event, type)
  }
}

const readFloodMarkers = async function* (): AsyncGenerator<Marker> {
  yield* thinOut(readCriticalZones('flood'))
  yield* thinOut(readEvents())
}

export const floodSource: HazardSource = {
  id: 'flood',
  inputs: [
    { id: ZONES, title: 'Susceptibilidad a inundación de ríos', layers: ['flood'] },
    {
      id: EVENTS,
      title: 'Inventario de inundaciones y erosión de ríos',
      layers: ['flood'],
      markers: ['flood'],
    },
    {
      id: CRITICAL_ZONES,
      title: 'Zonas críticas por inundación',
      layers: ['flood'],
      markers: ['flood'],
    },
    {
      id: CRITICAL_POINTS,
      title: 'Puntos críticos de ríos',
      layers: ['river-points', 'flood'],
      markers: ['river-points'],
    },
  ],
  marksGaps: true,
  readZones,
  markers: [
    { layer: 'river-points', hasDetails: true, read: readRiverPoints },
    { layer: 'flood', hasDetails: true, read: readFloodMarkers },
  ],
}
