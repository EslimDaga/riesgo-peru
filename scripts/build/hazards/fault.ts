import { faultActivity } from '../../normalize/faults.ts'
import { faultSchema } from '../../normalize/schemas.ts'
import { readLayer, withoutBlanks, type HazardSource, type Marker } from './source.ts'

const FAULTS = 'ingemmet-faults'
const FIRST_ZOOM = { active: 3, possible: 6, quaternary: 6 }

const readMarkers = async function* (): AsyncGenerator<Marker> {
  for await (const { geometry, properties } of readLayer(FAULTS, faultSchema)) {
    const activity = faultActivity(properties.SIMB_T_EST)
    if (geometry && activity)
      yield {
        geometry,
        firstZoom: FIRST_ZOOM[activity],
        properties: withoutBlanks({
          activity,
          name: properties.NOMBRE ?? properties.SISTEMA_FA,
        }),
      }
  }
}

export const faultSource: HazardSource = {
  id: 'fault',
  inputs: [{ id: FAULTS, title: 'Fallas geológicas', layers: ['fault'] }],
  marksGaps: false,
  markers: [{ layer: 'fault', read: readMarkers }],
}
