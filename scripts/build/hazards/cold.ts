import { frostLevel } from '../../normalize/levels.ts'
import { rangeSchema } from '../../normalize/schemas.ts'
import { readLayer, type HazardSource, type Zone } from './source.ts'

const FROST = 'senamhi-annual-frost'

const readZones = async function* (): AsyncGenerator<Zone> {
  for await (const { geometry, properties } of readLayer(FROST, rangeSchema)) {
    const level = frostLevel(properties.rango)
    if (level) yield { geometry, level }
  }
}

export const coldSource: HazardSource = {
  id: 'cold',
  inputs: [{ id: FROST, title: 'Días con helada al año', stage: 'areas' }],
  markerZooms: [4, 14],
  marksGaps: false,
  readZones,
}
