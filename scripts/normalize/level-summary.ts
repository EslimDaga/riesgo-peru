import type { LevelSummary } from '../../lib/level-summary.ts'

const MIN_COVERED_SHARE = 0.005

const toPercent = (count: number, total: number) => Math.round((count / total) * 1000) / 10

const coveredShare = (counts: readonly number[]) => {
  const total = counts.reduce((sum, count) => sum + count, 0)
  return total === 0 ? 0 : 1 - (counts[0] ?? 0) / total
}

export const hasEnoughData = (counts: readonly number[]) =>
  coveredShare(counts) >= MIN_COVERED_SHARE

export const summarizeLevels = (counts: readonly number[]): LevelSummary => {
  const [empty = 0, low = 0, medium = 0, high = 0, veryHigh = 0] = counts
  const total = empty + low + medium + high + veryHigh || 1
  return [
    toPercent(low, total),
    toPercent(medium, total),
    toPercent(high, total),
    toPercent(veryHigh, total),
  ]
}

const valuesUnder = <T>(values: ReadonlyMap<string, T>, codePrefix: string) =>
  [...values].filter(([code]) => code.startsWith(codePrefix)).map(([, value]) => value)

export const sumLevelCounts = (
  counts: ReadonlyMap<string, readonly number[]>,
  codePrefix: string,
): number[] =>
  valuesUnder(counts, codePrefix).reduce<number[]>(
    (sum, levels) => levels.map((value, level) => value + (sum[level] ?? 0)),
    [],
  )

export const isMissingUnder = (
  districts: Iterable<string>,
  gaps: ReadonlySet<string>,
  codePrefix: string,
) => {
  const inside = [...districts].filter((code) => code.startsWith(codePrefix))
  return inside.length > 0 && inside.every((code) => gaps.has(code))
}

export const sumUnder = (values: ReadonlyMap<string, number>, codePrefix: string) =>
  valuesUnder(values, codePrefix).reduce((sum, value) => sum + value, 0)
