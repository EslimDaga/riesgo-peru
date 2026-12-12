import { describe, expect, it } from 'vitest'
import { traceGradient } from '@/lib/focus'
import { toTilePosition } from '@/lib/tile-math'
import { visibleTiles } from '@/lib/visible-tiles'

const view = { lng: -75.7286, lat: -14.0639, zoom: 12 }
const padding = { top: 0, right: 0, bottom: 0, left: 0 }
const grid = { tilePixels: 512, maxZoom: 14, rounded: false }

describe('visibleTiles', () => {
  it('covers the screen around the center', () => {
    const tiles = visibleTiles(view, { width: 1024, height: 512, padding }, grid)
    const { x, y } = toTilePosition(view, 12)
    expect(tiles).toContainEqual({ zoom: 12, x, y })
    expect(tiles.length).toBeGreaterThanOrEqual(4)
    expect(tiles.length).toBeLessThanOrEqual(9)
  })

  it('moves the center when a panel covers the left side', () => {
    const size = { width: 1024, height: 512 }
    const columns = (left: number) =>
      visibleTiles(view, { ...size, padding: { ...padding, left } }, grid).map(({ x }) => x)
    expect(Math.min(...columns(1000))).toBeLessThan(Math.min(...columns(0)))
  })

  it('does not go past the last zoom of the archive', () => {
    const tiles = visibleTiles(
      { ...view, zoom: 17 },
      { width: 800, height: 600, padding },
      { ...grid, maxZoom: 11 },
    )
    expect(tiles.every(({ zoom }) => zoom === 11)).toBe(true)
  })
})

describe('traceGradient', () => {
  it('keeps its stops in order at every step', () => {
    for (const progress of [0, 0.00005, 0.3, 1]) {
      const [, , first, stop, last] = traceGradient('#000', progress)
      expect(stop).toBeGreaterThan(0)
      expect(stop).toBeLessThanOrEqual(1)
      expect(first === '#000').toBe(progress > 0.0001)
      expect(last === '#000').toBe(progress === 1)
    }
  })
})
