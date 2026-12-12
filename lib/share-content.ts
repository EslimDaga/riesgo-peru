import { describeDistrict, describeHazard, placeStatus } from './hazard-copy'
import { SCALES } from './hazard-levels'
import { HAZARD_LABELS, hasZones, type HazardId } from './hazards'
import type { SnapshotFrame } from './map-snapshot'
import type { PlaceProfile } from './places'
import type { District, HazardAnswer } from './point-query'
import type { ShareImageContent } from './share-image'
import type { LngLat } from './url-state'

export type ShareSubject = {
  slug: string
  frame: SnapshotFrame
  content: Omit<ShareImageContent, 'source'>
}

type SharedPoint = {
  point: LngLat
  address: string | null
  district: District | null
  answer: HazardAnswer
}

const POINT_IMAGE_ZOOM = 14
const NO_DATA_NOTE =
  'Sin datos: INGEMMET casi no marcó zonas aquí. Eso no significa que sea seguro.'

export const placeSubject = (hazard: HazardId, place: PlaceProfile): ShareSubject => {
  const summary = place.hazards[hazard].levels
  const isZoned = hasZones(hazard)
  return {
    slug: `${hazard}-${place.name}-${place.code}`,
    frame: { kind: 'box', box: place.box },
    content: {
      title: `${HAZARD_LABELS[hazard]}: ${place.name}`,
      detail: isZoned ? `${place.detail}. ${SCALES[hazard].caption}` : place.detail,
      meter: null,
      breakdown: isZoned && summary ? { hazard, summary } : null,
      note: summary
        ? null
        : isZoned
          ? NO_DATA_NOTE
          : `${placeStatus(hazard, place.hazards[hazard]).text}.`,
      hasPin: false,
    },
  }
}

export const pointSubject = (
  hazard: HazardId,
  { point, address, district, answer }: SharedPoint,
): ShareSubject => {
  const { title, body } = describeHazard(hazard, answer)
  const place = district ? describeDistrict(district) : 'Perú'
  const position = `${Math.abs(point.lat).toFixed(4)}-${Math.abs(point.lng).toFixed(4)}`
  return {
    slug: `${hazard}-${district?.name ?? 'punto'}-${position}`,
    frame: { kind: 'view', view: { ...point, zoom: POINT_IMAGE_ZOOM } },
    content: {
      title,
      detail: address ? `${address}. ${place}` : place,
      meter:
        hasZones(hazard) && answer.zone?.kind === 'level'
          ? { hazard, level: answer.zone.level }
          : null,
      breakdown: null,
      note: body,
      hasPin: true,
    },
  }
}
