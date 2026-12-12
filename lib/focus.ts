import type { Feature, FeatureCollection, LineString, Polygon } from 'geojson'
import type { ExpressionSpecification } from 'maplibre-gl'
import type { PlaceProfile } from './places'

export type Outline = PlaceProfile['outline']

const AROUND_PERU = [
  [-110, -40],
  [-40, -40],
  [-40, 20],
  [-110, 20],
  [-110, -40],
]

const toPositions = (ring: Outline[number]) => ring.map(([lng, lat]) => [lng, lat])

export const outlineLines = (outline: Outline): FeatureCollection<LineString> => ({
  type: 'FeatureCollection',
  features: outline.map((ring) => ({
    type: 'Feature',
    properties: {},
    geometry: { type: 'LineString', coordinates: toPositions(ring) },
  })),
})

export const outlineMask = (outline: Outline): Feature<Polygon> => ({
  type: 'Feature',
  properties: {},
  geometry: { type: 'Polygon', coordinates: [AROUND_PERU, ...outline.map(toPositions)] },
})

const CLEAR = 'rgba(0, 0, 0, 0)'
const START = 0.0001

export const traceGradient = (color: string, progress: number): ExpressionSpecification => {
  const hidden = progress <= START
  const complete = progress >= 1
  return [
    'step',
    ['line-progress'],
    hidden ? CLEAR : color,
    complete || hidden ? 1 : progress,
    complete ? color : CLEAR,
  ]
}
