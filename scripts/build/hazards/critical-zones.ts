import { belongsTo, type CriticalZoneMap } from '../../normalize/critical-zones.ts'
import { criticalZoneSchema } from '../../normalize/schemas.ts'
import { toLabel, toSentence } from '../../normalize/texts.ts'
import { LABEL_LENGTH, readLayer, TEXT_LENGTH, withoutBlanks, type Marker } from './source.ts'

export const CRITICAL_ZONES = 'ingemmet-critical-zones'

const firstLink = (text: string | null) => /https?:\/\/\S+/.exec(text ?? '')?.[0] ?? null

export const readCriticalZones = async function* (map: CriticalZoneMap): AsyncGenerator<Marker> {
  for await (const { geometry, properties } of readLayer(CRITICAL_ZONES, criticalZoneSchema)) {
    const { PELIGROS_G, PARAJE, ELEMENTO, RECOMEND, URL_BOLETIN } = properties
    if (!geometry || !belongsTo(map, PELIGROS_G)) continue
    yield {
      geometry,
      properties: withoutBlanks({
        critical: true,
        type: 'Zona crítica',
        sector: toLabel(PARAJE, LABEL_LENGTH),
      }),
      details: withoutBlanks({
        hazards: toSentence(PELIGROS_G, TEXT_LENGTH),
        affected: toSentence(ELEMENTO, TEXT_LENGTH),
        measures: toSentence(RECOMEND, TEXT_LENGTH),
        link: firstLink(URL_BOLETIN),
      }),
    }
  }
}
