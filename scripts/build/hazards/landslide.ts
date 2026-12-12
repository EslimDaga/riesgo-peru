import { isPublished, landslideType } from '../../normalize/landslides.ts'
import { landslideLevel } from '../../normalize/levels.ts'
import { gridcodeSchema, landslideEventSchema } from '../../normalize/schemas.ts'
import { readLayer, withoutBlanks, type HazardSource, type Marker, type Zone } from './source.ts'

const ZONES = 'ingemmet-landslide-susceptibility'
const EVENTS = 'ingemmet-geological-hazards'

const readZones = async function* (): AsyncGenerator<Zone> {
  for await (const { geometry, properties } of readLayer(ZONES, gridcodeSchema)) {
    const level = landslideLevel(properties.GRIDCODE)
    if (level !== null) yield { geometry, level }
  }
}

const readMarkers = async function* (): AsyncGenerator<Marker> {
  for await (const { geometry, properties } of readLayer(EVENTS, landslideEventSchema))
    if (isPublished(properties.REGISTRO))
      yield {
        geometry,
        properties: withoutBlanks({
          type: landslideType(properties.TIP_PELIGRO),
          sector: properties.NM_SECTOR,
        }),
      }
}

export const landslideSource: HazardSource = {
  id: 'landslide',
  inputs: [
    { id: ZONES, title: 'Susceptibilidad a movimientos en masa', stage: 'areas' },
    { id: EVENTS, title: 'Deslizamientos, huaicos y caídas registrados', stage: 'markers' },
  ],
  markerZooms: [8, 14],
  marksGaps: true,
  readZones,
  readMarkers,
}
