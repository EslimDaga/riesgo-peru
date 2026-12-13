import { describe, expect, it } from 'vitest'
import {
  keepLastPainted,
  readStudy,
  type PaintedBlock,
} from '../../scripts/normalize/building-damage.ts'

const square = (west: number): PaintedBlock['geometry'] => ({
  type: 'MultiPolygon',
  coordinates: [
    [
      [
        [west, 0],
        [west + 1, 0],
        [west + 1, 1],
        [west, 0],
      ],
    ],
  ],
})

const block = (west: number, level: 1 | 5, code: string): PaintedBlock => ({
  geometry: square(west),
  level,
  study: { code, year: 2018 },
})

describe('readStudy', () => {
  it('finds the district and the year of each study', () => {
    expect(readStudy('JESUS MARÍA - 2017')).toEqual({ code: '150113', year: 2017 })
    expect(readStudy('BREÑA - 2012')).toEqual({ code: '150105', year: 2012 })
    expect(readStudy('EL AGUSTINO 2 - 2014')).toEqual({ code: '150111', year: 2014 })
  })

  it('stops when the map brings a study we do not know', () => {
    expect(() => readStudy('CAJAMARCA - 2030')).toThrow('Unknown study')
  })
})

describe('keepLastPainted', () => {
  it('keeps the block that is seen when two studies draw the same one', () => {
    const hidden = block(0, 1, '150143')
    const visible = block(0, 5, '150123')
    const other = block(4, 1, '150143')
    expect(keepLastPainted([hidden, other, visible])).toEqual([other, visible])
  })
})
