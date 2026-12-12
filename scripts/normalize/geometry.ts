import type { MultiPolygon, Polygon, Position } from 'geojson'

export type AreaGeometry = Polygon | MultiPolygon
export type BoundingBox = readonly [number, number, number, number]

export const polygonsOf = (geometry: AreaGeometry): Position[][][] =>
  geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates

export const outerPoints = (geometry: AreaGeometry): Position[] =>
  polygonsOf(geometry).flatMap(([outer = []]) => outer)

export const boundingBox = (points: readonly Position[]): BoundingBox =>
  points.reduce<[number, number, number, number]>(
    (box, [x = 0, y = 0]) => [
      Math.min(box[0], x),
      Math.min(box[1], y),
      Math.max(box[2], x),
      Math.max(box[3], y),
    ],
    [Infinity, Infinity, -Infinity, -Infinity],
  )
