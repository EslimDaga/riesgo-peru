import { describe, expect, it } from 'vitest'
import { idWindows, rangeWindows, splitWindow } from '../../scripts/extract/windows.ts'
import { LAYERS } from '../../scripts/sources.ts'

describe('windows', () => {
  it('covers an id range with adjacent windows', () => {
    expect(rangeWindows(3853692, 3857691, 2000)).toEqual([
      { start: 3853692, end: 3855691 },
      { start: 3855692, end: 3857691 },
    ])
  })

  it('trims the last window to the maximum id', () => {
    expect(rangeWindows(1, 5, 2)).toEqual([
      { start: 1, end: 2 },
      { start: 3, end: 4 },
      { start: 5, end: 5 },
    ])
  })

  it('groups sparse ids without depending on their order', () => {
    expect(idWindows([5000, 2, 900, 1], 2)).toEqual([
      { start: 1, end: 2 },
      { start: 900, end: 5000 },
    ])
  })

  it('splits a window in two adjacent halves', () => {
    expect(splitWindow({ start: 1, end: 5 })).toEqual([
      { start: 1, end: 3 },
      { start: 4, end: 5 },
    ])
  })

  it('cannot split a single id', () => {
    expect(splitWindow({ start: 5, end: 5 })).toBeNull()
  })
})

describe('layer registry', () => {
  it('has unique ids', () => {
    expect(new Set(LAYERS.map((layer) => layer.id)).size).toBe(LAYERS.length)
  })

  it('never points to SIGRID', () => {
    expect(LAYERS.filter((layer) => layer.url.includes('cenepred'))).toEqual([])
  })
})
