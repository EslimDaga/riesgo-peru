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
  const total = counts.reduce((sum, count) => sum + count, 0) || 1
  return counts.slice(1).map((count) => toPercent(count, total))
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

export const missingUnder = (
  levels: ReadonlyMap<string, readonly number[]>,
  gaps: ReadonlySet<string>,
  codePrefix: string,
) => {
  const inside = [...levels].filter(([code]) => code.startsWith(codePrefix))
  const missing = inside.filter(([code]) => gaps.has(code))
  if (missing.length === 0) return null
  const blank = missing.reduce((sum, [, [unmarked = 0]]) => sum + unmarked, 0)
  const total = inside.flatMap(([, counts]) => counts).reduce((sum, count) => sum + count, 0)
  return {
    share: toPercent(blank, total || 1),
    districts: missing.length,
    total: inside.length,
  }
}

export const sumUnder = (values: ReadonlyMap<string, number>, codePrefix: string) =>
  valuesUnder(values, codePrefix).reduce((sum, value) => sum + value, 0)
