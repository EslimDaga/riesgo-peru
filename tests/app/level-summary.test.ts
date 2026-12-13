import { describe, expect, it } from 'vitest'
import { formatPercent, levelShares, mainLevel, unmarkedShare } from '@/lib/level-summary'

const ICA = [39.5, 41.8, 4.2, 0] as const

describe('levelShares', () => {
  it('skips the levels that are not present', () => {
    expect(levelShares(ICA)).toEqual([
      { level: 1, share: 39.5 },
      { level: 2, share: 41.8 },
      { level: 3, share: 4.2 },
    ])
  })
})

describe('unmarkedShare', () => {
  it('returns what no zone covers', () => {
    expect(unmarkedShare(ICA)).toBeCloseTo(14.5)
  })

  it('never goes below zero because of rounding', () => {
    expect(unmarkedShare([60.1, 40, 0, 0])).toBe(0)
    expect(unmarkedShare([0.7, 9.5, 17.7, 28.9, 43.1])).toBe(0)
  })
})

describe('mainLevel', () => {
  it('returns the level that covers the most', () => {
    expect(mainLevel(ICA)).toBe(2)
  })

  it('returns nothing when most of the area is unmarked', () => {
    expect(mainLevel([10, 5, 20, 0])).toBeNull()
    expect(mainLevel([0, 0, 0, 0])).toBeNull()
  })
})

describe('formatPercent', () => {
  it('keeps one decimal', () => {
    expect(formatPercent(14.52)).toBe('14.5 %')
    expect(formatPercent(4)).toBe('4 %')
  })
})
