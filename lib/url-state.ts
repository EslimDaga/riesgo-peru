import { isHazardId, type HazardId } from './hazards.ts'

export type LngLat = { lng: number; lat: number }
export type MapView = LngLat & { zoom: number }

export const LAYER_IDS = ['zones', 'markers', 'tsunami'] as const

export type LayerId = (typeof LAYER_IDS)[number]

export type UrlState = {
  view: MapView | null
  point: LngLat | null
  place: string | null
  hazard: HazardId
  layers: readonly LayerId[]
  opacity: number
}

const MAX_ZOOM = 22
const PLACE_CODE = /^(\d{2}){1,3}$/

export const DEFAULT_URL_STATE: UrlState = {
  view: null,
  point: null,
  place: null,
  hazard: 'flood',
  layers: LAYER_IDS,
  opacity: 66,
}

const parseNumbers = (value: string | null, length: number): number[] | null => {
  const parts = value?.split(',') ?? []
  const numbers = parts.map((part) => (part.trim() ? Number(part) : NaN))
  return numbers.length === length && numbers.every(Number.isFinite) ? numbers : null
}

const toLngLat = (lat: number, lng: number): LngLat | null =>
  Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? { lat, lng } : null

const parsePoint = (value: string | null): LngLat | null => {
  const [lat, lng] = parseNumbers(value, 2) ?? []
  return lat === undefined || lng === undefined ? null : toLngLat(lat, lng)
}

const parseView = (value: string | null): MapView | null => {
  const [lat, lng, zoom] = parseNumbers(value, 3) ?? []
  if (lat === undefined || lng === undefined || zoom === undefined) return null
  const center = toLngLat(lat, lng)
  return center && zoom >= 0 && zoom <= MAX_ZOOM ? { ...center, zoom } : null
}

const parsePlace = (value: string | null) => (value && PLACE_CODE.test(value) ? value : null)

const parseHazard = (value: string | null) => (isHazardId(value) ? value : DEFAULT_URL_STATE.hazard)

const parseLayers = (value: string | null): readonly LayerId[] => {
  if (value === null) return DEFAULT_URL_STATE.layers
  if (value === '') return []
  const requested = value.split(',')
  const layers = LAYER_IDS.filter((id) => requested.includes(id))
  return layers.length > 0 ? layers : DEFAULT_URL_STATE.layers
}

const parseOpacity = (value: string | null): number => {
  const [opacity] = parseNumbers(value, 1) ?? []
  return opacity !== undefined && opacity >= 0 && opacity <= 100
    ? opacity
    : DEFAULT_URL_STATE.opacity
}

export const parseUrlState = (params: URLSearchParams): UrlState => ({
  view: parseView(params.get('map')),
  point: parsePoint(params.get('point')),
  place: parsePlace(params.get('place')),
  hazard: parseHazard(params.get('hazard')),
  layers: parseLayers(params.get('layers')),
  opacity: parseOpacity(params.get('opacity')),
})

const round = (value: number, digits: number) => Number(value.toFixed(digits))

export const serializeUrlState = (state: UrlState): string => {
  const { view, point, place, hazard, layers, opacity } = state
  return [
    hazard !== DEFAULT_URL_STATE.hazard && `hazard=${hazard}`,
    view && `map=${round(view.lat, 5)},${round(view.lng, 5)},${round(view.zoom, 2)}`,
    point && `point=${round(point.lat, 5)},${round(point.lng, 5)}`,
    place && `place=${place}`,
    layers.length < LAYER_IDS.length && `layers=${layers.join()}`,
    opacity !== DEFAULT_URL_STATE.opacity && `opacity=${opacity}`,
  ]
    .filter(Boolean)
    .join('&')
}
