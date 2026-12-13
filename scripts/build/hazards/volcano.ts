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
  { id: 'ingemmet-ticsani-mudflow-low', level: 1 },
  { id: 'ingemmet-ticsani-mudflow-moderate', level: 2 },
  { id: 'ingemmet-ticsani-mudflow-high', level: 3 },
]

const VOLCANO_CATEGORIES = ['Activo', 'Potencial Activo']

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

const readVolcanoes = (id: string) =>
  async function* (): AsyncGenerator<Marker> {
    for await (const { geometry, properties } of readLayer(id, volcanoSchema))
      if (VOLCANO_CATEGORIES.includes(properties.CATEGORIA))
        yield {
          geometry,
          properties: withoutBlanks({
            name: formatPlaceName(properties.NOMBRE.replace('(*)', '')),
            altitude: properties.ALTITUD,
          }),
        }
  }

export const volcanoSource: HazardSource = {
  id: 'volcano',
  inputs: [
    { id: ACTIVE, title: 'Volcanes activos', layers: ['active-volcanoes'] },
    {
      id: OTHERS,
      title: 'Otros volcanes del Perú',
      layers: ['potential-volcanoes'],
      shown: readVolcanoes(OTHERS),
    },
    { id: UBINAS, title: 'Mapa de peligro del Ubinas', layers: ['volcano'] },
    {
      id: 'ingemmet-sabancaya-hazard',
      title: 'Mapa de peligro del Sabancaya',
      layers: ['volcano'],
    },
    { id: 'ingemmet-misti-hazard', title: 'Mapa de peligro del Misti', layers: ['volcano'] },
    { id: 'ingemmet-ticsani-low', title: 'Mapa de peligro bajo del Ticsani', layers: ['volcano'] },
    {
      id: 'ingemmet-ticsani-moderate',
      title: 'Mapa de peligro moderado del Ticsani',
      layers: ['volcano'],
    },
    { id: 'ingemmet-ticsani-high', title: 'Mapa de peligro alto del Ticsani', layers: ['volcano'] },
    {
      id: 'ingemmet-ticsani-mudflow-low',
      title: 'Peligro bajo por flujos de lodo del Ticsani',
      layers: ['volcano'],
    },
    {
      id: 'ingemmet-ticsani-mudflow-moderate',
      title: 'Peligro moderado por flujos de lodo del Ticsani',
      layers: ['volcano'],
    },
    {
      id: 'ingemmet-ticsani-mudflow-high',
      title: 'Peligro alto por flujos de lodo del Ticsani',
      layers: ['volcano'],
    },
  ],
  marksGaps: false,
  readZones,
  markers: [
    { layer: 'active-volcanoes', read: readVolcanoes(ACTIVE) },
    { layer: 'potential-volcanoes', read: readVolcanoes(OTHERS) },
  ],
}
