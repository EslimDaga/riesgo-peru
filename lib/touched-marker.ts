import type { MapGeoJSONFeature, Map as MapLibreMap } from 'maplibre-gl'
import type { MarkedLayerId } from './layers'
import type { Details, DrawnMarker } from './point-query'
import type { LngLat } from './url-state'

export type TouchedMarker = DrawnMarker & { details: Details }

type Pixel = { x: number; y: number }

const SUFFIX = '_markers'

const markerLayerIds = (map: MapLibreMap) =>
  map.getLayersOrder().filter((id) => map.getLayer(id)?.sourceLayer?.endsWith(SUFFIX))

const positionOf = ({ geometry }: MapGeoJSONFeature, touched: LngLat): LngLat => {
  if (geometry.type !== 'Point') return touched
  const [lng = 0, lat = 0] = geometry.coordinates
  return { lng, lat }
}

const toMarker = (feature: MapGeoJSONFeature, touched: LngLat): TouchedMarker => {
  const { sourceLayer = '', properties } = feature
  const ref: unknown = properties.ref
  return {
    layer: sourceLayer.slice(0, -SUFFIX.length) as MarkedLayerId,
    position: positionOf(feature, touched),
    ref: typeof ref === 'number' ? ref : null,
    details: properties as Details,
  }
}

export const findTouchedMarker = (map: MapLibreMap, { x, y }: Pixel, radius: number) => {
  const { lng, lat } = map.unproject([x, y])
  const distanceTo = ({ position }: TouchedMarker) => {
    const pixel = map.project([position.lng, position.lat])
    return Math.hypot(pixel.x - x, pixel.y - y)
  }
  const [closest] = map
    .queryRenderedFeatures(
      [
        [x - radius, y - radius],
        [x + radius, y + radius],
      ],
      { layers: markerLayerIds(map) },
    )
    .map((feature) => toMarker(feature, { lng, lat }))
    .toSorted((a, b) => distanceTo(a) - distanceTo(b))
  return closest ?? null
}
