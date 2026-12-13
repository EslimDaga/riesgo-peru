import { HAZARD_LEVELS, type HazardLevel } from './hazard-levels.ts'

export type LevelSummary = readonly number[]

const ROUNDING_NOISE = 0.25
const percentFormat = new Intl.NumberFormat('es-PE', { maximumFractionDigits: 1 })

export const formatPercent = (value: number) => `${percentFormat.format(value)} %`

const shareOf = (summary: LevelSummary, level: HazardLevel) => summary[level - 1] ?? 0

export const levelShares = (summary: LevelSummary) =>
  HAZARD_LEVELS.map((level) => ({ level, share: shareOf(summary, level) })).filter(
    ({ share }) => share > 0,
  )

export const unmarkedShare = (summary: LevelSummary) => {
  const share = 100 - summary.reduce((total, level) => total + level, 0)
  return share > ROUNDING_NOISE ? share : 0
}

export const unmarkedWithData = (summary: LevelSummary, missing: number) => {
  const share = unmarkedShare(summary) - missing
  return share > ROUNDING_NOISE ? share : 0
}

export const mainLevel = (summary: LevelSummary, missing = 0): HazardLevel | null => {
  const [largest] = levelShares(summary).toSorted((a, b) => b.share - a.share)
  const empty = Math.max(unmarkedWithData(summary, missing), missing)
  return largest && largest.share > empty ? largest.level : null
}

export const isMostlyMissing = (summary: LevelSummary, missing: number) =>
  mainLevel(summary, missing) === null && missing > unmarkedWithData(summary, missing)
