import type { Position } from 'geojson'
import { toTilePosition } from '../../lib/tile-math.ts'
import { polygonsOf, type AreaGeometry } from '../normalize/geometry.ts'

export const TILE_SIZE = 512

export type LevelTiles = ReadonlyMap<string, Uint8Array>

type Span = (row: number, from: number, to: number) => void
type Pixel = readonly [number, number]

const LEVEL_COUNT = 5
const MIN_FILLED_PIXELS = 2
const TILE_PIXELS = TILE_SIZE * TILE_SIZE

const tileKey = (x: number, y: number) => `${x}/${y}`

const toPixel = ([lng = 0, lat = 0]: Position, zoom: number): Pixel => {
  const { x, y, u, v } = toTilePosition({ lng, lat }, zoom)
  return [(x + u) * TILE_SIZE, (y + v) * TILE_SIZE]
}

const edgesOf = (rings: readonly Position[][], zoom: number) =>
  rings.flatMap((ring) => {
    const pixels = ring.map((position) => toPixel(position, zoom))
    return pixels.slice(1).map((end, index) => [pixels[index] ?? end, end] as const)
  })

const scanPolygon = (rings: readonly Position[][], zoom: number, visit: Span) => {
  const crossings = new Map<number, number[]>()
  for (const [[ax, ay], [bx, by]] of edgesOf(rings, zoom)) {
    const first = Math.ceil(Math.min(ay, by) - 0.5)
    const last = Math.ceil(Math.max(ay, by) - 0.5) - 1
    for (let row = first; row <= last; row += 1) {
      const column = ax + ((row + 0.5 - ay) / (by - ay)) * (bx - ax)
      const columns = crossings.get(row)
      if (columns) columns.push(column)
      else crossings.set(row, [column])
    }
  }
  for (const [row, columns] of crossings) {
    columns.sort((a, b) => a - b)
    for (let index = 0; index + 1 < columns.length; index += 2) {
      const from = Math.ceil((columns[index] ?? 0) - 0.5)
      const to = Math.ceil((columns[index + 1] ?? 0) - 0.5)
      if (to > from) visit(row, from, to)
    }
  }
}

const splitByTile = (row: number, from: number, to: number, visit: (span: TileSpan) => void) => {
  const tileY = Math.floor(row / TILE_SIZE)
  const offset = (row - tileY * TILE_SIZE) * TILE_SIZE
  for (let start = from; start < to;) {
    const tileX = Math.floor(start / TILE_SIZE)
    const origin = tileX * TILE_SIZE
    const end = Math.min(to, origin + TILE_SIZE)
    visit({ key: tileKey(tileX, tileY), from: offset + start - origin, to: offset + end - origin })
    start = end
  }
}

type TileSpan = { key: string; from: number; to: number }

export const createLevelGrid = (zoom: number) => {
  const tiles = new Map<string, Uint8Array>()

  const tileAt = (key: string) => {
    const existing = tiles.get(key)
    if (existing) return existing
    const created = new Uint8Array(TILE_PIXELS)
    tiles.set(key, created)
    return created
  }

  const scan = (geometry: AreaGeometry, visit: (span: TileSpan) => void) =>
    polygonsOf(geometry).forEach((rings) =>
      scanPolygon(rings, zoom, (row, from, to) => splitByTile(row, from, to, visit)),
    )

  const paint = (geometry: AreaGeometry, level: number) =>
    scan(geometry, ({ key, from, to }) => {
      const pixels = tileAt(key)
      for (let index = from; index < to; index += 1)
        if ((pixels[index] ?? 0) < level) pixels[index] = level
    })

  const countLevels = (geometry: AreaGeometry): number[] => {
    const counts = new Array<number>(LEVEL_COUNT).fill(0)
    scan(geometry, ({ key, from, to }) => {
      const pixels = tiles.get(key)
      for (let index = from; index < to; index += 1) {
        const level = pixels?.[index] ?? 0
        counts[level] = (counts[level] ?? 0) + 1
      }
    })
    return counts
  }

  return { tiles, paint, countLevels }
}

const mostCommonLevel = (values: readonly number[]) => {
  const filled = values.filter(Boolean)
  if (filled.length < MIN_FILLED_PIXELS) return 0
  const score = (level: number) => filled.filter((value) => value === level).length * 10 + level
  return filled.reduce((best, level) => (score(level) > score(best) ? level : best))
}

const shrinkInto = (target: Uint8Array, source: Uint8Array, left: number, top: number) => {
  for (let row = 0; row < TILE_SIZE; row += 2)
    for (let column = 0; column < TILE_SIZE; column += 2) {
      const index = row * TILE_SIZE + column
      const level = mostCommonLevel([
        source[index] ?? 0,
        source[index + 1] ?? 0,
        source[index + TILE_SIZE] ?? 0,
        source[index + TILE_SIZE + 1] ?? 0,
      ])
      target[(top + row / 2) * TILE_SIZE + left + column / 2] = level
    }
}

export const shrinkGrid = (tiles: LevelTiles): Map<string, Uint8Array> => {
  const smaller = new Map<string, Uint8Array>()
  for (const [key, pixels] of tiles) {
    const [x = 0, y = 0] = key.split('/').map(Number)
    const parent = tileKey(x >> 1, y >> 1)
    const target = smaller.get(parent) ?? new Uint8Array(TILE_PIXELS)
    smaller.set(parent, target)
    shrinkInto(target, pixels, (x % 2) * (TILE_SIZE / 2), (y % 2) * (TILE_SIZE / 2))
  }
  return new Map([...smaller].filter(([, pixels]) => pixels.some(Boolean)))
}
