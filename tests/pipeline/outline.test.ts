import type { Position } from 'geojson'
import { describe, expect, it } from 'vitest'
import { createDistrictFinder } from '../../scripts/build/district-finder.ts'
import { buildOutline, simplifyLine } from '../../scripts/build/outline.ts'

const square = (west: number, south: number, size: number): Position[] => [
  [west, south],
  [west + size, south],
  [west + size, south + size],
  [west, south + size],
  [west, south],
]

describe('simplifyLine', () => {
  it('drops the points that barely move the line', () => {
    const line = [
      [0, 0],
      [1, 0.001],
      [2, 0],
      [3, 2],
    ]
    expect(simplifyLine(line, 0.01)).toEqual([
      [0, 0],
      [2, 0],
      [3, 2],
    ])
  })

  it('keeps a closed ring closed', () => {
    const ring = square(0, 0, 1)
    expect(simplifyLine(ring, 0.01)).toEqual(ring)
  })
})

describe('buildOutline', () => {
  it('skips holes and tiny islands', () => {
    const outline = buildOutline(
      {
        type: 'MultiPolygon',
        coordinates: [[square(0, 0, 1), square(0.4, 0.4, 0.1)], [square(5, 5, 0.01)]],
      },
      [0, 0, 5.01, 5.01],
    )
    expect(outline).toEqual([square(0, 0, 1)])
  })
})

describe('createDistrictFinder', () => {
  const find = createDistrictFinder([
    {
      code: '010101',
      name: 'West',
      detail: '',
      region: '',
      geometry: { type: 'Polygon', coordinates: [square(-76, -14, 0.5)] },
    },
    {
      code: '010102',
      name: 'East',
      detail: '',
      region: '',
      geometry: { type: 'Polygon', coordinates: [square(-75.5, -14, 0.5)] },
    },
  ])

  it('finds the district of a point', () => {
    expect(find(-75.8, -13.8)).toBe('010101')
    expect(find(-75.2, -13.6)).toBe('010102')
  })

  it('returns nothing outside every district', () => {
    expect(find(-70, -10)).toBeNull()
  })
})
