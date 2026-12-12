import type { HazardLevel } from '../../lib/hazard-levels.ts'

type Step = readonly [minimum: number, level: HazardLevel]

const FLOOD_LEVELS = new Map<number, HazardLevel>([
  [2, 1],
  [3, 2],
  [4, 3],
])

export const VERY_LOW = 0

export type AssessedLevel = HazardLevel | typeof VERY_LOW

const LANDSLIDE_LEVELS = new Map<number, AssessedLevel>([
  [1, VERY_LOW],
  [2, 1],
  [3, 2],
  [4, 3],
  [5, 4],
])

const SEISMIC_LEVELS = new Map<string, HazardLevel>([
  ['bajo', 1],
  ['medio', 2],
  ['alto', 3],
  ['muy alto', 4],
])

const VOLCANO_LEVELS = new Map<string, HazardLevel>([
  ['amarillo', 1],
  ['amarilla', 1],
  ['bajo', 1],
  ['naranja', 2],
  ['moderado', 2],
  ['rojo', 3],
  ['roja', 3],
  ['alto', 3],
])

const FROST_STEPS: readonly Step[] = [
  [180, 4],
  [90, 3],
  [30, 2],
  [5, 1],
]

const RAIN_STEPS: readonly Step[] = [
  [3000, 4],
  [1500, 3],
  [700, 2],
  [200, 1],
]

const lowerBoundOf = (range: string) => {
  const bound = /^\D*(\d+)/.exec(range)?.[1]
  if (bound === undefined) throw new Error(`Unknown range "${range}"`)
  return Number(bound)
}

const levelAbove = (steps: readonly Step[], value: number) =>
  steps.find(([minimum]) => value >= minimum)?.[1] ?? null

export const floodLevel = (code: number) => FLOOD_LEVELS.get(code) ?? null

export const landslideLevel = (code: number) => LANDSLIDE_LEVELS.get(code) ?? null

export const seismicLevel = (text: string) => SEISMIC_LEVELS.get(text.trim().toLowerCase()) ?? null

export const volcanoLevel = (text: string) =>
  VOLCANO_LEVELS.get(
    text
      .trim()
      .toLowerCase()
      .replace(/^zona /, ''),
  ) ?? null

export const frostLevel = (range: string) => levelAbove(FROST_STEPS, lowerBoundOf(range))

export const rainLevel = (range: string) => levelAbove(RAIN_STEPS, lowerBoundOf(range))
