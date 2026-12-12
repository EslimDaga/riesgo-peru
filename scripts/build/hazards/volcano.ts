import type { HazardLevel } from '../../../lib/hazard-levels.ts'
import { volcanoLevel } from '../../normalize/levels.ts'
import { formatPlaceName } from '../../normalize/places.ts'
import {
  anyAreaSchema,
  ubinasSchema,
  volcanoSchema,
  volcanoZoneSchema,
} from '../../normalize/schemas.ts'
import { readLayer, withoutBlanks, type HazardSource, type Marker, type Zone } from './source.ts'

const ACTIVE = 'ingemmet-active-volcanoes'
const OTHERS = 'ingemmet-other-volcanoes'
const UBINAS = 'ingemmet-ubinas-hazard'
const LABELED_ZONES = ['ingemmet-sabancaya-hazard', 'ingemmet-misti-hazard']

const TICSANI: readonly { id: string; level: HazardLevel }[] = [
  { id: 'ingemmet-ticsani-low', level: 1 },
  { id: 'ingemmet-ticsani-moderate', level: 2 },
  { id: 'ingemmet-ticsani-high', level: 3 },
]

const ACTIVITY = new Map([
  ['Activo', 'active'],
  ['Potencial Activo', 'potential'],
])

const readZones = async function* (): AsyncGenerator<Zone> {
  for await (const { geometry, properties } of readLayer(UBINAS, ubinasSchema)) {
    const level = volcanoLevel(properties.zona)
    if (level) yield { geometry, level }
  }
  for (const id of LABELED_ZONES)
    for await (const { geometry, properties } of readLayer(id, volcanoZoneSchema)) {
      const level = volcanoLevel(properties.DESCRIP)
      if (level) yield { geometry, level }
    }
  for (const { id, level } of TICSANI)
    for await (const { geometry } of readLayer(id, anyAreaSchema)) yield { geometry, level }
}

const readMarkers = async function* (): AsyncGenerator<Marker> {
  for (const id of [ACTIVE, OTHERS])
    for await (const { geometry, properties } of readLayer(id, volcanoSchema)) {
      const activity = ACTIVITY.get(properties.CATEGORIA)
      if (activity)
        yield {
          geometry,
          properties: withoutBlanks({
            activity,
            name: formatPlaceName(properties.NOMBRE.replace('(*)', '')),
            altitude: properties.ALTITUD,
          }),
        }
    }
}

export const volcanoSource: HazardSource = {
  id: 'volcano',
  inputs: [
    { id: ACTIVE, title: 'Volcanes activos', stage: 'markers' },
    { id: OTHERS, title: 'Volcanes potencialmente activos', stage: 'markers' },
    { id: UBINAS, title: 'Mapa de peligro del Ubinas', stage: 'areas' },
    { id: 'ingemmet-sabancaya-hazard', title: 'Mapa de peligro del Sabancaya', stage: 'areas' },
    { id: 'ingemmet-misti-hazard', title: 'Mapa de peligro del Misti', stage: 'areas' },
    { id: 'ingemmet-ticsani-low', title: 'Mapa de peligro bajo del Ticsani', stage: 'areas' },
    {
      id: 'ingemmet-ticsani-moderate',
      title: 'Mapa de peligro moderado del Ticsani',
      stage: 'areas',
    },
    { id: 'ingemmet-ticsani-high', title: 'Mapa de peligro alto del Ticsani', stage: 'areas' },
  ],
  markerZooms: [4, 14],
  marksGaps: false,
  readZones,
  readMarkers,
}
