import { contours } from 'd3-contour'
import type { MultiPolygon } from 'geojson'
import * as polyclip from 'polyclip-ts'
import { BASE_LEVELS, type BaseLevel } from '../../lib/hazard-levels.ts'
import { areaInSquareMeters, polygonsOf, type AreaGeometry } from './geometry.ts'
import type { Surface } from './surface.ts'

export type Shape = Parameters<typeof polyclip.union>[0]
export type Pieces = ReturnType<typeof polyclip.union>
type Minimums = Record<BaseLevel, number>

const SNAP_FACTOR = 1_000_000

export type Band = { geometry: MultiPolygon; level: BaseLevel }

export const toShape = (geometry: AreaGeometry) => polygonsOf(geometry) as Pieces

const snapValue = (value: number) => Math.round(value * SNAP_FACTOR) / SNAP_FACTOR

export const snap = (shape: Pieces): typeof shape =>
  shape.map((rings) => rings.map((ring) => ring.map(([x, y]) => [snapValue(x), snapValue(y)])))

export const mergeAreas = (areas: readonly AreaGeometry[]) =>
  polyclip.union([], ...areas.map(toShape))

const placeOnMap = ({ west, north, cell }: Surface, coordinates: number[][][][]) =>
  coordinates.map((rings) =>
    rings.map((ring) => ring.map(([x = 0, y = 0]) => [west + x * cell, north - y * cell])),
  ) as Shape

const areaAbove = (surface: Surface, minimum: number): Shape => {
  const { width, height, values } = surface
  const [contour] = contours().size([width, height]).thresholds([minimum])(Array.from(values))
  return contour ? placeOnMap(surface, contour.coordinates) : []
}

export const toBands = (
  surface: Surface,
  minimums: Minimums,
  clip: (shape: Shape) => Pieces,
): Band[] => {
  const areas = BASE_LEVELS.map((level) => areaAbove(surface, minimums[level]))
  return BASE_LEVELS.map((level, index) => ({
    level,
    geometry: {
      type: 'MultiPolygon',
      coordinates: clip(polyclip.difference(areas[index] ?? [], areas[index + 1] ?? [])),
    },
  }))
}

export const keepInside = (land: Shape) => (shape: Shape) => polyclip.intersection(shape, land)

export const keepOutside = (land: Shape) => (shape: Shape) => polyclip.difference(shape, land)

export const keepLarge = (shape: Pieces, squareMeters: number) =>
  shape.filter(([outer = []]) => areaInSquareMeters(outer) >= squareMeters)

export const withoutIslets = (bands: readonly Band[], squareMeters: number): Band[] => {
  const footprint = keepLarge(snap(mergeAreas(bands.map(({ geometry }) => geometry))), squareMeters)
  return bands.map(({ geometry, level }) => ({
    level,
    geometry: { type: 'MultiPolygon', coordinates: keepInside(footprint)(toShape(geometry)) },
  }))
}
