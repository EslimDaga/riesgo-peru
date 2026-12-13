import type { z } from 'zod'
import type { hazardEventSchema } from '../../normalize/schemas.ts'
import { toLabel, toSentence } from '../../normalize/texts.ts'
import { LABEL_LENGTH, TEXT_LENGTH, withoutBlanks, type Marker } from './source.ts'

type HazardEvent = z.infer<typeof hazardEventSchema>

export const toEventMarker = ({ geometry, properties }: HazardEvent, type: string): Marker => {
  const { NM_SECTOR, OTRA_EVISUAL, RE_ME_E_NE, FECHA } = properties
  return {
    geometry,
    properties: withoutBlanks({ type, sector: toLabel(NM_SECTOR, LABEL_LENGTH) }),
    details: withoutBlanks({
      description: toSentence(OTRA_EVISUAL, TEXT_LENGTH),
      measures: toSentence(RE_ME_E_NE, TEXT_LENGTH),
      year: FECHA ? new Date(FECHA).getUTCFullYear() : null,
    }),
  }
}
