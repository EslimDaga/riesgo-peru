import type { ZonedLayerId } from './layers.ts'

export const BASE_LEVELS = [1, 2, 3, 4] as const
export const HAZARD_LEVELS = [...BASE_LEVELS, 5] as const

export type BaseLevel = (typeof BASE_LEVELS)[number]
export type HazardLevel = (typeof HAZARD_LEVELS)[number]
export type LevelColors = Record<BaseLevel, string> & { 5?: string }

type Scale = { levels: Partial<Record<HazardLevel, string>>; unmarked: string }

const UNMARKED = 'Sin zona marcada'

export const SCALES: Record<ZonedLayerId, Scale> = {
  flood: {
    levels: { 1: 'Bajo', 2: 'Medio', 3: 'Alto' },
    unmarked: UNMARKED,
  },
  landslide: {
    levels: { 1: 'Bajo', 2: 'Medio', 3: 'Alto', 4: 'Muy alto' },
    unmarked: 'Muy bajo o sin marcar',
  },
  earthquake: {
    levels: { 1: 'Moderada', 2: 'Fuerte', 3: 'Muy fuerte', 4: 'Severa' },
    unmarked: UNMARKED,
  },
  'building-damage': {
    levels: { 1: 'Superficial', 2: 'Leve', 3: 'Moderado', 4: 'Severo', 5: 'Colapso' },
    unmarked: 'Sin estudio',
  },
  'plate-coupling': {
    levels: { 1: 'Baja', 2: 'Media', 3: 'Alta', 4: 'Muy alta' },
    unmarked: 'Sin sismos grandes cerca',
  },
  'earthquake-districts': {
    levels: { 1: 'Bajo', 2: 'Medio', 3: 'Alto', 4: 'Muy alto' },
    unmarked: 'Sin nivel de sismos',
  },
  tsunami: {
    levels: { 1: 'Bajo', 2: 'Medio', 3: 'Alto', 4: 'Muy alto' },
    unmarked: 'Sin nivel de tsunami',
  },
  volcano: {
    levels: { 1: 'Bajo', 2: 'Moderado', 3: 'Alto' },
    unmarked: 'Fuera de los mapas',
  },
  cold: {
    levels: { 1: '5 a 30', 2: '30 a 90', 3: '90 a 180', 4: 'Más de 180' },
    unmarked: 'Menos de 5 días o sin dato',
  },
  rain: {
    levels: { 1: '200 a 700', 2: '700 a 1500', 3: '1500 a 3000', 4: 'Más de 3000' },
    unmarked: 'Menos de 200 mm',
  },
}

const RISK = {
  light: { 1: '#F4D06F', 2: '#EC8B33', 3: '#C2352B', 4: '#6E1410' },
  dark: { 1: '#8C7636', 2: '#C4762E', 3: '#F0705C', 4: '#FFDDB8' },
} as const satisfies Record<'light' | 'dark', LevelColors>

const DAMAGE = {
  light: { 1: '#4C9A5B', 2: '#A6D17C', 3: '#F5DA55', 4: '#F08C32', 5: '#D4281F' },
  dark: { 1: '#3F8550', 2: '#8DB964', 3: '#E0C244', 4: '#E5812F', 5: '#F04A3C' },
} as const satisfies Record<'light' | 'dark', LevelColors>

const COLD = {
  light: { 1: '#C7DFEF', 2: '#82B4DA', 3: '#3A78B0', 4: '#14375F' },
  dark: { 1: '#2F5270', 2: '#4A86B8', 3: '#8FC2EA', 4: '#E2F3FF' },
} as const satisfies Record<'light' | 'dark', LevelColors>

const RAIN = {
  light: { 1: '#BFE0D6', 2: '#6DB5B0', 3: '#2A7C93', 4: '#12405F' },
  dark: { 1: '#2E5650', 2: '#3F8C86', 3: '#74C4C4', 4: '#D3F5EE' },
} as const satisfies Record<'light' | 'dark', LevelColors>

export const LEVEL_COLORS: Record<ZonedLayerId, Record<'light' | 'dark', LevelColors>> = {
  flood: RISK,
  landslide: RISK,
  earthquake: RISK,
  'building-damage': DAMAGE,
  'plate-coupling': RISK,
  'earthquake-districts': RISK,
  tsunami: RISK,
  volcano: RISK,
  cold: COLD,
  rain: RAIN,
}

export const isHazardLevel = (value: unknown): value is HazardLevel =>
  HAZARD_LEVELS.some((level) => level === value)

export const levelsOf = (layer: ZonedLayerId): readonly HazardLevel[] =>
  HAZARD_LEVELS.filter((level) => SCALES[layer].levels[level])

export const levelColor = (layer: ZonedLayerId, theme: 'light' | 'dark', level: HazardLevel) => {
  const colors = LEVEL_COLORS[layer][theme]
  return colors[level] ?? colors[4]
}

export const levelLabel = (layer: ZonedLayerId, level: HazardLevel) =>
  SCALES[layer].levels[level] ?? ''
