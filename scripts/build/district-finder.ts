import { isInsideRings } from '../../lib/geometry.ts'
import { boundingBox, outerPoints, polygonsOf } from '../normalize/geometry.ts'
import type { Area } from './areas.ts'

export type DistrictFinder = (lng: number, lat: number) => string | null

const CELL_DEGREES = 0.25

const cellOf = (value: number) => Math.floor(value / CELL_DEGREES)

export const createDistrictFinder = (districts: readonly Area[]): DistrictFinder => {
  const cells = new Map<string, { code: string; polygons: ReturnType<typeof polygonsOf> }[]>()
  for (const { code, geometry } of districts) {
    const [west, south, east, north] = boundingBox(outerPoints(geometry))
    const entry = { code, polygons: polygonsOf(geometry) }
    for (let x = cellOf(west); x <= cellOf(east); x += 1)
      for (let y = cellOf(south); y <= cellOf(north); y += 1) {
        const key = `${x}/${y}`
        cells.set(key, [...(cells.get(key) ?? []), entry])
      }
  }
  return (lng, lat) =>
    cells
      .get(`${cellOf(lng)}/${cellOf(lat)}`)
      ?.find(({ polygons }) => polygons.some((rings) => isInsideRings(lng, lat, rings)))?.code ??
    null
}
