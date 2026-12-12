import { groupCriticalPoints, type CriticalRecord } from '../../normalize/critical-points.ts'
import { floodLevel } from '../../normalize/levels.ts'
import { criticalPointSchema, gridcodeSchema } from '../../normalize/schemas.ts'
import { readLayer, withoutBlanks, type HazardSource, type Marker, type Zone } from './source.ts'

const ZONES = 'ingemmet-flood-susceptibility'
const CRITICAL_POINTS = 'ana-critical-points'

const readZones = async function* (): AsyncGenerator<Zone> {
  for await (const { geometry, properties } of readLayer(ZONES, gridcodeSchema)) {
    const level = floodLevel(properties.GRIDCODE)
    if (!level) throw new Error(`Unknown flood code ${properties.GRIDCODE}`)
    yield { geometry, level }
  }
}

const readMarkers = async function* (): AsyncGenerator<Marker> {
  const records: CriticalRecord[] = []
  for await (const { geometry, properties } of readLayer(CRITICAL_POINTS, criticalPointSchema))
    records.push({
      position: geometry.coordinates,
      year: properties.Periodo ?? null,
      sector: properties.Sector,
      river: properties.Rio_QDA,
    })
  for (const { position, ...properties } of groupCriticalPoints(records))
    yield {
      geometry: { type: 'Point', coordinates: position },
      properties: withoutBlanks(properties),
    }
}

export const floodSource: HazardSource = {
  id: 'flood',
  inputs: [
    { id: ZONES, title: 'Susceptibilidad a inundación de ríos', stage: 'areas' },
    { id: CRITICAL_POINTS, title: 'Puntos críticos de ríos', stage: 'markers' },
  ],
  markerZooms: [8, 14],
  marksGaps: true,
  readZones,
  readMarkers,
}
