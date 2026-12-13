import { existsSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import type { LayerAnswer } from '@/lib/point-query'
import {
  answerReports,
  CITY_DAMAGE_REPORT,
  COUPLING_REPORT,
  coverUrl,
  DAMAGE_REPORTS,
  DISTRICT_LEVELS_REPORT,
  LIMA_SOIL_REPORT,
  placeReports,
  reportUrl,
  SHAKING_REPORT,
} from '@/lib/reports'

const answer: LayerAnswer = {
  zone: { kind: 'level', level: 4 },
  nearest: null,
  touched: [],
  soil: null,
  block: null,
}

const inStudy = (study: string): LayerAnswer => ({
  ...answer,
  block: { study, year: 2017, distance: 0 },
})

describe('reports', () => {
  it('gives the study of the block, or the one of the whole city', () => {
    expect(answerReports('building-damage', inStudy('150113'))).toEqual([DAMAGE_REPORTS['150113']])
    expect(answerReports('building-damage', inStudy('150143'))).toEqual([CITY_DAMAGE_REPORT])
  })

  it('adds the soil study only where it was used', () => {
    const soil = { kind: 'firm', producer: 'CISMID-UNI', year: 2025 } as const
    expect(answerReports('earthquake', answer)).toEqual([SHAKING_REPORT])
    expect(answerReports('earthquake', { ...answer, soil })).toContain(LIMA_SOIL_REPORT)
    expect(placeReports('earthquake', '080101')).toEqual([SHAKING_REPORT])
    expect(placeReports('earthquake', '150122')).toContain(LIMA_SOIL_REPORT)
  })

  it('does not claim a report for maps without one', () => {
    expect(answerReports('flood', answer)).toEqual([])
  })

  it('links to the public page and has every cover', () => {
    expect(reportUrl(SHAKING_REPORT)).toMatch(/\/documento\/2589$/)
    const reports = [
      ...Object.values(DAMAGE_REPORTS),
      CITY_DAMAGE_REPORT,
      LIMA_SOIL_REPORT,
      SHAKING_REPORT,
      COUPLING_REPORT,
      DISTRICT_LEVELS_REPORT,
    ]
    expect(reports.filter((report) => !existsSync(`public${coverUrl(report)}`))).toEqual([])
  })
})
