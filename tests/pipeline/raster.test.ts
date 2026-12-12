import { describe, expect, it } from 'vitest'
import { inflateSync } from 'node:zlib'
import { encodeIndexedPng } from '../../scripts/lib/png.ts'
import { createLevelGrid, shrinkGrid, TILE_SIZE } from '../../scripts/lib/raster.ts'
import { fromTilePosition } from '../../lib/tile-math.ts'

const ZOOM = 3
const TILE = { zoom: ZOOM, x: 2, y: 4 }

const at = (column: number, row: number) => {
  const { lng, lat } = fromTilePosition({ ...TILE, u: column / TILE_SIZE, v: row / TILE_SIZE })
  return [lng, lat]
}

const box = (left: number, top: number, right: number, bottom: number) => [
  at(left, top),
  at(right, top),
  at(right, bottom),
  at(left, bottom),
  at(left, top),
]

const polygon = (...coordinates: number[][][]) => ({ type: 'Polygon' as const, coordinates })
const countOf = (pixels: Uint8Array | undefined, value: number) =>
  (pixels ?? []).filter((pixel: number) => pixel === value).length

describe('createLevelGrid', () => {
  it('paints the pixels inside a polygon and leaves the hole empty', () => {
    const grid = createLevelGrid(ZOOM)
    grid.paint(polygon(box(10, 10, 30, 30), box(15, 15, 20, 20)), 2)
    expect(countOf(grid.tiles.get('2/4'), 2)).toBe(20 * 20 - 5 * 5)
    expect(grid.tiles.size).toBe(1)
  })

  it('paints across tile borders', () => {
    const grid = createLevelGrid(ZOOM)
    grid.paint(polygon(box(TILE_SIZE - 4, 0, TILE_SIZE + 6, 3)), 1)
    expect(countOf(grid.tiles.get('2/4'), 1)).toBe(12)
    expect(countOf(grid.tiles.get('3/4'), 1)).toBe(18)
  })

  it('keeps the highest level where zones overlap', () => {
    const grid = createLevelGrid(ZOOM)
    grid.paint(polygon(box(0, 0, 10, 10)), 3)
    grid.paint(polygon(box(0, 0, 20, 10)), 1)
    expect(countOf(grid.tiles.get('2/4'), 3)).toBe(100)
    expect(countOf(grid.tiles.get('2/4'), 1)).toBe(100)
  })

  it('counts the levels inside an area', () => {
    const grid = createLevelGrid(ZOOM)
    grid.paint(polygon(box(0, 0, 10, 10)), 3)
    expect(grid.countLevels(polygon(box(5, 0, 15, 10)))).toEqual([50, 0, 0, 50, 0])
  })
})

describe('shrinkGrid', () => {
  it('halves the grid and keeps the most common level', () => {
    const grid = createLevelGrid(ZOOM)
    grid.paint(polygon(box(0, 0, 40, 40)), 2)
    const smaller = shrinkGrid(grid.tiles)
    expect([...smaller.keys()]).toEqual(['1/2'])
    expect(countOf(smaller.get('1/2'), 2)).toBe(20 * 20)
  })

  it('drops a pixel that fills less than half of its block', () => {
    const grid = createLevelGrid(ZOOM)
    grid.paint(polygon(box(0, 0, 1, 1)), 3)
    expect(shrinkGrid(grid.tiles).size).toBe(0)
  })
})

describe('encodeIndexedPng', () => {
  it('writes a valid indexed image with a transparent background', () => {
    const pixels = Uint8Array.from([0, 1, 2, 3])
    const png = encodeIndexedPng(pixels, 2, ['#f4d06f', '#ec8b33', '#c2352b'])
    expect(png.subarray(1, 4).toString()).toBe('PNG')
    expect(png.readUInt32BE(16)).toBe(2)
    const start = png.indexOf('IDAT')
    const data = png.subarray(start + 4, start + 4 + png.readUInt32BE(start - 4))
    expect([...inflateSync(data)]).toEqual([0, 0x01, 0, 0x23])
    const transparency = png.indexOf('tRNS')
    expect([...png.subarray(transparency + 4, transparency + 8)]).toEqual([0, 255, 255, 255])
  })
})
