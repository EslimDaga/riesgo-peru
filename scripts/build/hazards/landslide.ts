import { isPublished, landslideType } from '../../normalize/landslides.ts'
import { landslideLevel } from '../../normalize/levels.ts'
import { gridcodeSchema, hazardEventSchema } from '../../normalize/schemas.ts'
import { thinOut } from '../../normalize/thinning.ts'
import { CRITICAL_ZONES, readCriticalZones } from './critical-zones.ts'
import { toEventMarker } from './hazard-events.ts'
import { readLayer, type HazardSource, type Marker, type Zone } from './source.ts'

const ZONES = 'ingemmet-landslide-susceptibility'
const EVENTS = 'ingemmet-geological-hazards'

const readZones = async function* (): AsyncGenerator<Zone> {
  for await (const { geometry, properties } of readLayer(ZONES, gridcodeSchema)) {
    const level = landslideLevel(properties.GRIDCODE)
    if (level !== null) yield { geometry, level }
  }
}

const readEvents = async function* (): AsyncGenerator<Marker> {
  for await (const event of readLayer(EVENTS, hazardEventSchema)) {
    const { REGISTRO, NOM_PELIGRO, TIP_PELIGRO } = event.properties
    if (isPublished(REGISTRO)) yield toEventMarker(event, landslideType(NOM_PELIGRO ?? TIP_PELIGRO))
  }
}

export const landslideSource: HazardSource = {
  id: 'landslide',
  inputs: [
    { id: ZONES, title: 'Susceptibilidad a movimientos en masa', layers: ['landslide'] },
    {
      id: EVENTS,
      title: 'Deslizamientos, huaicos y caídas registrados',
      layers: ['landslide-records', 'landslide'],
      markers: ['landslide-records'],
      shown: readEvents,
    },
    {
      id: CRITICAL_ZONES,
      title: 'Zonas críticas de todos los peligros',
      layers: ['landslide'],
      markers: ['landslide'],
      shown: () => readCriticalZones('landslide'),
    },
  ],
  marksGaps: true,
  readZones,
  markers: [
    { layer: 'landslide-records', hasDetails: true, read: () => thinOut(readEvents()) },
    { layer: 'landslide', hasDetails: true, read: () => thinOut(readCriticalZones('landslide')) },
  ],
}
