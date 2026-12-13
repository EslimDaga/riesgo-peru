import { isVisibleLayerId, type LayerId } from './layers.ts'

export type LngLat = { lng: number; lat: number }
export type MapView = LngLat & { zoom: number }

export type UrlState = {
  view: MapView | null
  point: LngLat | null
  place: string | null
  layer: LayerId
  opacity: number
}

const MAX_ZOOM = 22
const PLACE_CODE = /^(\d{2}){1,3}$/

export const DEFAULT_URL_STATE: UrlState = {
  view: null,
  point: null,
  place: null,
  layer: 'flood',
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

const parseLayer = (value: string | null) =>
  isVisibleLayerId(value) ? value : DEFAULT_URL_STATE.layer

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
  layer: parseLayer(params.get('layer') ?? params.get('hazard')),
  opacity: parseOpacity(params.get('opacity')),
})

const round = (value: number, digits: number) => Number(value.toFixed(digits))

export const serializeUrlState = (state: UrlState): string => {
  const { view, point, place, layer, opacity } = state
  return [
    layer !== DEFAULT_URL_STATE.layer && `layer=${layer}`,
    view && `map=${round(view.lat, 5)},${round(view.lng, 5)},${round(view.zoom, 2)}`,
    point && `point=${round(point.lat, 5)},${round(point.lng, 5)}`,
    place && `place=${place}`,
    opacity !== DEFAULT_URL_STATE.opacity && `opacity=${opacity}`,
  ]
    .filter(Boolean)
    .join('&')
}
