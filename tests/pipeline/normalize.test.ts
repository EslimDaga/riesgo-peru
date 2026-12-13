import { describe, expect, it } from 'vitest'
import { groupCriticalPoints } from '../../scripts/normalize/critical-points.ts'
import {
  correctMagnitude,
  firstVisibleZoom,
  parseCatalogDate,
} from '../../scripts/normalize/earthquakes.ts'
import { faultActivity } from '../../scripts/normalize/faults.ts'
import { isPublished, landslideType } from '../../scripts/normalize/landslides.ts'
import {
  hasEnoughData,
  isMissingUnder,
  missingUnder,
  summarizeLevels,
  sumLevelCounts,
  sumUnder,
} from '../../scripts/normalize/level-summary.ts'
import {
  floodLevel,
  frostLevel,
  landslideLevel,
  rainLevel,
  seismicLevel,
  volcanoLevel,
} from '../../scripts/normalize/levels.ts'
import { formatPlaceName } from '../../scripts/normalize/places.ts'
import { isOnAlert, isTooLate, toIsoDate } from '../../scripts/normalize/rain.ts'
import { createThinner } from '../../scripts/normalize/thinning.ts'

describe('levels', () => {
  it.each([
    [2, 1],
    [3, 2],
    [4, 3],
    [1, null],
    [9, null],
  ])('maps the flood code %i to %s', (code, level) => {
    expect(floodLevel(code)).toBe(level)
  })

  it.each([
    [0, null],
    [1, 0],
    [2, 1],
    [5, 4],
  ])('maps the landslide code %i to %s', (code, level) => {
    expect(landslideLevel(code)).toBe(level)
  })

  it.each([
    ['Muy Alto', 4],
    ['Bajo', 1],
    ['', null],
  ])('maps the seismic level "%s" to %s', (text, level) => {
    expect(seismicLevel(text)).toBe(level)
  })

  it.each([
    ['Zona Roja', 3],
    ['Naranja', 2],
    ['MODERADO', 2],
    ['Lahar', null],
  ])('maps the volcano zone "%s" to %s', (text, level) => {
    expect(volcanoLevel(text)).toBe(level)
  })

  it.each([
    ['0 - 0', null],
    ['5 - 10', 1],
    ['60 - 90', 2],
    ['150 - 180', 3],
    ['270 - 365', 4],
  ])('maps %s frost days to %s', (range, level) => {
    expect(frostLevel(range)).toBe(level)
  })

  it.each([
    ['160 - 200', null],
    ['200 - 300', 1],
    ['1200 - 1500', 2],
    ['2100 - 3000', 3],
    ['> 6000', 4],
  ])('maps %s mm of rain to %s', (range, level) => {
    expect(rainLevel(range)).toBe(level)
  })

  it('rejects a range it does not know', () => {
    expect(() => rainLevel('mucho')).toThrow('Unknown range')
  })
})

describe('landslide events', () => {
  it('names the type from the second code', () => {
    expect(landslideType('1000|1300|1310')).toBe('Deslizamiento')
    expect(landslideType('1000|1500|1504')).toBe('Huaico')
    expect(landslideType('1000|1500|1505')).toBe('Flujo de lodo')
    expect(landslideType(null)).toBe('Movimiento en masa')
  })

  it('keeps only the records marked for publication', () => {
    expect(isPublished('Publicable')).toBe(true)
    expect(isPublished('No Publicable')).toBe(false)
    expect(isPublished(null)).toBe(false)
  })
})

describe('faultActivity', () => {
  it.each([
    ['003', 'active'],
    ['014', 'possible'],
    ['027', 'quaternary'],
    ['024', null],
    ['060', null],
  ])('reads the symbol %s as %s', (symbol, activity) => {
    expect(faultActivity(symbol)).toBe(activity)
  })
})

describe('earthquakes', () => {
  it.each([
    ['29/10/1746', '03:30:00', { year: 1746, date: '1746-10-28' }],
    ['24/11/1604', '18:30:00', { year: 1604, date: '1604-11-24' }],
    ['15/8/2007', '23:40:57.000', { year: 2007, date: '2007-08-15' }],
    ['2025-01-01', '02:10:00', { year: 2024, date: '2024-12-31' }],
    ['15/11/1555', '00:00:00', { year: 1555, date: '1555-11-15' }],
    ['-/-/1471', '00:00:00', { year: 1471, date: null }],
    ['-/01/1533', '00:00:00', { year: 1533, date: null }],
  ])('reads %s at %s as the day in Peru', (day, clock, expected) => {
    expect(parseCatalogDate(day, clock)).toEqual(expected)
  })

  it('uses the magnitude of the IGP report for 1604', () => {
    expect(correctMagnitude('1604-11-24', 9.4)).toBe(8.4)
    expect(correctMagnitude('1746-10-28', 8.8)).toBe(8.8)
    expect(correctMagnitude(null, 7)).toBe(7)
  })

  it('shows strong earthquakes from farther away', () => {
    expect([8, 6.2, 5.6, 5, 3.1].map(firstVisibleZoom)).toEqual([3, 3, 5, 6, 7])
  })
})

describe('rain stations', () => {
  it('follows the state that SENAMHI gives to each station', () => {
    expect([1, 2, 3, 4].map(isOnAlert)).toEqual([true, false, false, false])
    expect([1, 2, 3, 4].map(isTooLate)).toEqual([false, false, false, true])
  })

  it('reads dates written day first', () => {
    expect(toIsoDate('9/12/2026')).toBe('2026-12-09')
    expect(() => toIsoDate('ayer')).toThrow('Unknown date')
  })
})

const DETAILS = {
  measures: null,
  hazards: null,
  families: 0,
  danger: null,
  link: null,
}

describe('groupCriticalPoints', () => {
  const record = (lng: number, year: number | null, sector: string) => ({
    position: [lng, -14] as [number, number],
    year,
    sector,
    river: 'Ica',
    details: { ...DETAILS, homes: year ?? 0 },
  })

  it('merges yearly records of one place', () => {
    const points = groupCriticalPoints([
      record(-75.7, 2018, 'Mollendo'),
      record(-75.7, 2017, 'Ica'),
      record(-75.7, 2020, 'Mollendo'),
    ])
    expect(points).toEqual([
      {
        position: [-75.7, -14],
        sector: 'Mollendo',
        river: 'Ica',
        years: [2017, 2018, 2020],
        details: { ...DETAILS, homes: 2020 },
      },
    ])
  })

  it('keeps different places apart', () => {
    expect(groupCriticalPoints([record(-75.7, 2018, 'A'), record(-75.6, 2018, 'B')])).toHaveLength(
      2,
    )
  })

  it('handles single and missing years', () => {
    expect(groupCriticalPoints([record(-75.7, 2018, 'A')])[0]?.years).toEqual([2018])
    expect(groupCriticalPoints([record(-75.7, null, 'A')])[0]?.years).toEqual([])
  })
})

describe('summarizeLevels', () => {
  it('turns pixel counts into rounded percentages', () => {
    expect(summarizeLevels([250, 500, 125, 125, 0])).toEqual([50, 12.5, 12.5, 0])
  })

  it('survives an area without pixels', () => {
    expect(summarizeLevels([0, 0, 0, 0, 0])).toEqual([0, 0, 0, 0])
  })
})

describe('hasEnoughData', () => {
  it('spots an area with almost no mapped zones', () => {
    expect(hasEnoughData([10_000, 1, 0, 0, 0])).toBe(false)
    expect(hasEnoughData([0, 0, 0, 0, 0])).toBe(false)
    expect(hasEnoughData([250, 500, 125, 125, 0])).toBe(true)
  })
})

describe('isMissingUnder', () => {
  const districts = ['110101', '110102', '120101']

  it('needs every district of the area to lack data', () => {
    expect(isMissingUnder(districts, new Set(['110101']), '110101')).toBe(true)
    expect(isMissingUnder(districts, new Set(['110101']), '1101')).toBe(false)
    expect(isMissingUnder(districts, new Set(['110101', '110102']), '11')).toBe(true)
  })

  it('does not call an unknown area missing', () => {
    expect(isMissingUnder(districts, new Set(), '15')).toBe(false)
  })
})

describe('missingUnder', () => {
  const levels = new Map([
    ['110101', [30, 0, 0, 0, 0]],
    ['110102', [20, 50, 0, 0, 0]],
    ['120101', [10, 0, 0, 0, 0]],
  ])

  it('tells which part of an area lacks data', () => {
    expect(missingUnder(levels, new Set(['110101']), '11')).toEqual({
      share: 30,
      districts: 1,
      total: 2,
    })
  })

  it('stays quiet when every district has data', () => {
    expect(missingUnder(levels, new Set(['120101']), '11')).toBeNull()
  })
})

describe('sumUnder', () => {
  it('adds the counts of the districts inside an area', () => {
    const counts = new Map([
      ['110101', 2],
      ['110205', 3],
      ['120101', 9],
    ])
    expect(sumUnder(counts, '11')).toBe(5)
    expect(sumUnder(counts, '15')).toBe(0)
  })
})

describe('sumLevelCounts', () => {
  it('adds the districts of an area by code prefix', () => {
    const counts = new Map([
      ['110101', [1, 2, 3, 4, 0]],
      ['110102', [1, 1, 1, 1, 0]],
      ['120101', [9, 9, 9, 9, 9]],
    ])
    expect(sumLevelCounts(counts, '1101')).toEqual([2, 3, 4, 5, 0])
  })
})

describe('formatPlaceName', () => {
  it.each([
    ['CARMEN DE LA LEGUA REYNOSO', 'Carmen de la Legua Reynoso'],
    ['LA TINGUIÑA', 'La Tinguiña'],
    ['HUANUCO', 'Huánuco'],
    ['SAN MARTIN', 'San Martín'],
  ])('formats %s', (raw, formatted) => {
    expect(formatPlaceName(raw)).toBe(formatted)
  })
})

describe('createThinner', () => {
  it('keeps one marker per cell from far away and every marker up close', () => {
    const firstZoomAt = createThinner()
    expect(firstZoomAt([-75.001, -14.001])).toBe(3)
    expect(firstZoomAt([-75.001, -14.001])).toBe(8)
    expect(firstZoomAt([-75.03, -14.03])).toBe(7)
    expect(firstZoomAt([-75.08, -14.08])).toBe(6)
    expect(firstZoomAt([-71.5, -16.4])).toBe(3)
  })
})
