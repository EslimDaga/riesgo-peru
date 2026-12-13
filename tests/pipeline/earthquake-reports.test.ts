import { describe, expect, it } from 'vitest'
import {
  splitReports,
  type ReportedEarthquake,
} from '../../scripts/build/hazards/earthquake-catalog.ts'

const report = (occurredAt: string): ReportedEarthquake => ({
  position: [-77, -12],
  magnitude: 5,
  depth: 30,
  occurredAt,
  place: null,
})

describe('splitReports', () => {
  it('keeps the reports of the latest year as current', () => {
    const { currentYear, current, past } = splitReports([
      report('2026-03-01T10:00:00.000Z'),
      report('2026-08-20T10:00:00.000Z'),
    ])
    expect(currentYear).toBe(2026)
    expect(current).toHaveLength(2)
    expect(past).toEqual([])
  })

  it('moves the reports of a finished year to the past', () => {
    const { current, past } = splitReports([
      report('2026-08-20T10:00:00.000Z'),
      report('2027-01-02T10:00:00.000Z'),
    ])
    expect(current.map(({ occurredAt }) => occurredAt)).toEqual(['2027-01-02T10:00:00.000Z'])
    expect(past).toMatchObject([{ year: 2026, date: '2026-08-20' }])
  })

  it('uses the year of Peru and leaves out years that the catalog already covers', () => {
    const { current, past } = splitReports([
      report('2026-01-01T03:00:00.000Z'),
      report('2026-01-01T06:00:00.000Z'),
    ])
    expect(current).toHaveLength(1)
    expect(past).toEqual([])
  })

  it('accepts an empty list', () => {
    expect(splitReports([])).toEqual({ currentYear: 0, current: [], past: [] })
  })
})
