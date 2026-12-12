import { HAZARD_LEVELS, type HazardLevel } from './hazard-levels.ts'

export type LevelSummary = readonly [low: number, medium: number, high: number, veryHigh: number]

const percentFormat = new Intl.NumberFormat('es-PE', { maximumFractionDigits: 1 })

export const formatPercent = (value: number) => `${percentFormat.format(value)} %`

const shareOf = (summary: LevelSummary, level: HazardLevel) => summary[level - 1] ?? 0

export const levelShares = (summary: LevelSummary) =>
  HAZARD_LEVELS.map((level) => ({ level, share: shareOf(summary, level) })).filter(
    ({ share }) => share > 0,
  )

export const unmarkedShare = (summary: LevelSummary) =>
  Math.max(0, 100 - summary.reduce((total, share) => total + share, 0))

export const mainLevel = (summary: LevelSummary): HazardLevel | null => {
  const [largest] = levelShares(summary).toSorted((a, b) => b.share - a.share)
  return largest && largest.share > unmarkedShare(summary) ? largest.level : null
}
