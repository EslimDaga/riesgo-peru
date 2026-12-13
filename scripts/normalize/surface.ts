import type { Position } from 'geojson'
import type { BoundingBox } from './geometry.ts'

export type Surface = {
  west: number
  north: number
  cell: number
  width: number
  height: number
  values: Float64Array
}

export type Contour = { value: number; lines: readonly Position[][] }

const SWEEPS = 400
const OVER_RELAXATION = 1.9

export const createSurface = ([west, south, east, north]: BoundingBox, cell: number): Surface => {
  const width = Math.round((east - west) / cell)
  const height = Math.round((north - south) / cell)
  return { west, north, cell, width, height, values: new Float64Array(width * height) }
}

export const cellIndex = (
  { west, north, cell, width, height }: Surface,
  [lng = 0, lat = 0]: Position,
) => {
  const x = Math.floor((lng - west) / cell)
  const y = Math.floor((north - lat) / cell)
  return x >= 0 && x < width && y >= 0 && y < height ? y * width + x : null
}

const walk = (start: Position, end: Position, step: number) => {
  const [ax = 0, ay = 0] = start
  const [bx = 0, by = 0] = end
  const steps = Math.ceil(Math.max(Math.abs(bx - ax), Math.abs(by - ay)) / step) || 1
  return Array.from({ length: steps + 1 }, (_, index) => [
    ax + ((bx - ax) * index) / steps,
    ay + ((by - ay) * index) / steps,
  ])
}

const drawContours = (surface: Surface, contours: readonly Contour[]) => {
  const known = new Uint8Array(surface.values.length)
  for (const { value, lines } of contours)
    for (const line of lines)
      for (const [index, start] of line.entries())
        for (const position of walk(start, line[index + 1] ?? start, surface.cell / 2)) {
          const cell = cellIndex(surface, position)
          if (cell === null) continue
          surface.values[cell] = value
          known[cell] = 1
        }
  return known
}

const neighborsOf = ({ width, height }: Surface, cell: number) => {
  const x = cell % width
  const neighbors: number[] = []
  if (x > 0) neighbors.push(cell - 1)
  if (x < width - 1) neighbors.push(cell + 1)
  if (cell >= width) neighbors.push(cell - width)
  if (cell < width * (height - 1)) neighbors.push(cell + width)
  return neighbors
}

const spreadNearest = (surface: Surface, known: Uint8Array) => {
  const reached = Uint8Array.from(known)
  const queue = [...known.keys()].filter((cell) => known[cell])
  for (const cell of queue)
    for (const neighbor of neighborsOf(surface, cell)) {
      if (reached[neighbor]) continue
      reached[neighbor] = 1
      surface.values[neighbor] = surface.values[cell] ?? 0
      queue.push(neighbor)
    }
}

const relax = ({ values, width, height }: Surface, known: Uint8Array) => {
  for (let y = 0; y < height; y += 1)
    for (let x = 0; x < width; x += 1) {
      const cell = y * width + x
      if (known[cell]) continue
      const value = values[cell] ?? 0
      const mean =
        ((x > 0 ? (values[cell - 1] ?? 0) : value) +
          (x < width - 1 ? (values[cell + 1] ?? 0) : value) +
          (y > 0 ? (values[cell - width] ?? 0) : value) +
          (y < height - 1 ? (values[cell + width] ?? 0) : value)) /
        4
      values[cell] = value + (mean - value) * OVER_RELAXATION
    }
}

export const interpolateContours = (
  box: BoundingBox,
  cell: number,
  contours: readonly Contour[],
): Surface => {
  const surface = createSurface(box, cell)
  const known = drawContours(surface, contours)
  if (!known.includes(1)) throw new Error('No contour crosses the area')
  spreadNearest(surface, known)
  for (let sweep = 0; sweep < SWEEPS; sweep += 1) relax(surface, known)
  return surface
}

export const smoothSurface = (surface: Surface, passes: number): Surface => {
  const { width, height } = surface
  let values = surface.values
  for (let pass = 0; pass < passes; pass += 1) {
    const source = values
    values = source.map((value, cell) => {
      const around = neighborsOf({ ...surface, width, height }, cell)
      const sum = around.reduce((total, neighbor) => total + (source[neighbor] ?? 0), value)
      return sum / (around.length + 1)
    })
  }
  return { ...surface, values }
}
