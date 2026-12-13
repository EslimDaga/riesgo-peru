import { answerLevel, describeLayer, describeLocation, describePlace } from './layer-copy'
import { isZoned, LAYERS, pointZoomOf, type LayerId } from './layers'
import type { SnapshotFrame } from './map-snapshot'
import type { PlaceLayer, PlaceProfile } from './places'
import type { District, LayerAnswer } from './point-query'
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
  answer: LayerAnswer
}

const POINT_IMAGE_ZOOM = 14
const NO_DATA_NOTE =
  'Sin datos: INGEMMET casi no marcó zonas aquí. Eso no significa que sea seguro.'

const placeNote = (layer: LayerId, summary: PlaceLayer) => {
  if (summary.levels === null) return NO_DATA_NOTE
  const description = describePlace(layer, summary)
  return description && [`${description.title}.`, description.body].filter(Boolean).join(' ')
}

export const placeSubject = (layer: LayerId, place: PlaceProfile): ShareSubject => {
  const { label, title } = LAYERS[layer]
  const summary = place.layers[layer]
  return {
    slug: `${layer}-${place.name}-${place.code}`,
    frame: { kind: 'box', box: place.box },
    content: {
      title: `${label}: ${place.name}`,
      detail: label === title ? place.detail : `${place.detail}. ${title}`,
      meter: isZoned(layer) && summary.level ? { layer, level: summary.level } : null,
      breakdown:
        isZoned(layer) && summary.levels
          ? { layer, summary: summary.levels, missing: summary.missing?.share ?? 0 }
          : null,
      note: placeNote(layer, summary),
    },
  }
}

export const pointSubject = (
  layer: LayerId,
  { point, address, district, answer }: SharedPoint,
): ShareSubject => {
  const { title, body } = describeLayer(layer, answer)
  const place = describeLocation(district)
  const level = answerLevel(answer)
  const position = `${Math.abs(point.lat).toFixed(4)}-${Math.abs(point.lng).toFixed(4)}`
  return {
    slug: `${layer}-${district?.name ?? 'punto'}-${position}`,
    frame: { kind: 'view', view: { ...point, zoom: pointZoomOf(layer, POINT_IMAGE_ZOOM) } },
    content: {
      title,
      detail: address ? `${address}. ${place}` : place,
      meter: isZoned(layer) && level ? { layer, level } : null,
      breakdown: null,
      note: body,
    },
  }
}
