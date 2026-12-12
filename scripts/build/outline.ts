import type { Position } from 'geojson'
import type { PlaceBox, PlaceProfile } from '../../lib/places.ts'
import { polygonsOf, type AreaGeometry } from '../normalize/geometry.ts'

const DETAIL_STEPS = 700
const MIN_RING_SHARE = 0.002
const MIN_RING_POINTS = 4
const PRECISION = 100_000

const ringArea = (ring: readonly Position[]) =>
  Math.abs(
    ring.reduce((sum, [x = 0, y = 0], index) => {
      const [nextX = 0, nextY = 0] = ring[(index + 1) % ring.length] ?? []
      return sum + x * nextY - nextX * y
    }, 0) / 2,
  )

const distanceToLine = (
  [x = 0, y = 0]: Position,
  [ax = 0, ay = 0]: Position,
  [bx = 0, by = 0]: Position,
) => {
  const length = Math.hypot(bx - ax, by - ay)
  if (length === 0) return Math.hypot(x - ax, y - ay)
  return Math.abs((bx - ax) * (ay - y) - (ax - x) * (by - ay)) / length
}

const farthestPoint = (points: readonly Position[], first: number, last: number) => {
  const start = points[first] ?? []
  const end = points[last] ?? []
  let best = { index: first, distance: 0 }
  for (let index = first + 1; index < last; index += 1) {
    const distance = distanceToLine(points[index] ?? [], start, end)
    if (distance > best.distance) best = { index, distance }
  }
  return best
}

export const simplifyLine = (points: readonly Position[], tolerance: number): Position[] => {
  const kept = new Set([0, points.length - 1])
  const pending: [number, number][] = [[0, points.length - 1]]
  for (let span = pending.pop(); span; span = pending.pop()) {
    const { index, distance } = farthestPoint(points, ...span)
    if (distance <= tolerance) continue
    kept.add(index)
    pending.push([span[0], index], [index, span[1]])
  }
  return points.filter((_, index) => kept.has(index))
}

const round = (value: number) => Math.round(value * PRECISION) / PRECISION

export const buildOutline = (
  geometry: AreaGeometry,
  [west, south, east, north]: PlaceBox,
): PlaceProfile['outline'] => {
  const tolerance = Math.max(east - west, north - south) / DETAIL_STEPS
  const rings = polygonsOf(geometry).flatMap(([outer = []]) => [outer])
  const largest = Math.max(...rings.map(ringArea))
  return rings
    .filter((ring) => ringArea(ring) >= largest * MIN_RING_SHARE)
    .map((ring) => simplifyLine(ring, tolerance))
    .filter((ring) => ring.length >= MIN_RING_POINTS)
    .map((ring) => ring.map(([x = 0, y = 0]) => [round(x), round(y)] as const))
}
