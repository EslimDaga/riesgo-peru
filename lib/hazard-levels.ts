import type { ZonedHazardId } from './hazards.ts'

export const HAZARD_LEVELS = [1, 2, 3, 4] as const

export type HazardLevel = (typeof HAZARD_LEVELS)[number]
export type LevelColors = Record<HazardLevel, string>

type Scale = { caption: string; levels: Partial<Record<HazardLevel, string>>; unmarked: string }

const UNMARKED = 'Sin zona marcada'

export const SCALES: Record<ZonedHazardId, Scale> = {
  flood: {
    caption: 'Susceptibilidad a inundación de ríos',
    levels: { 1: 'Bajo', 2: 'Medio', 3: 'Alto' },
    unmarked: UNMARKED,
  },
  landslide: {
    caption: 'Susceptibilidad a deslizamientos',
    levels: { 1: 'Bajo', 2: 'Medio', 3: 'Alto', 4: 'Muy alto' },
    unmarked: 'Muy bajo o sin marcar',
  },
  earthquake: {
    caption: 'Susceptibilidad a sismos, por distrito',
    levels: { 1: 'Bajo', 2: 'Medio', 3: 'Alto', 4: 'Muy alto' },
    unmarked: UNMARKED,
  },
  volcano: {
    caption: 'Peligro por erupción',
    levels: { 1: 'Bajo', 2: 'Moderado', 3: 'Alto' },
    unmarked: 'Fuera de los mapas',
  },
  cold: {
    caption: 'Días con helada al año',
    levels: { 1: '5 a 30', 2: '30 a 90', 3: '90 a 180', 4: 'Más de 180' },
    unmarked: 'Menos de 5 días o sin dato',
  },
  rain: {
    caption: 'Lluvia al año, en milímetros',
    levels: { 1: '200 a 700', 2: '700 a 1500', 3: '1500 a 3000', 4: 'Más de 3000' },
    unmarked: 'Menos de 200 mm',
  },
}

const RISK = {
  light: { 1: '#F4D06F', 2: '#EC8B33', 3: '#C2352B', 4: '#5E1230' },
  dark: { 1: '#8C7636', 2: '#C4762E', 3: '#F0705C', 4: '#FFC2D4' },
} as const satisfies Record<'light' | 'dark', LevelColors>

const COLD = {
  light: { 1: '#C9D3EE', 2: '#8C9FDB', 3: '#5560B5', 4: '#2B2A6B' },
  dark: { 1: '#3D4A78', 2: '#6A7CC0', 3: '#A3B1EA', 4: '#E6EAFF' },
} as const satisfies Record<'light' | 'dark', LevelColors>

const RAIN = {
  light: { 1: '#BFE0D6', 2: '#6DB5B0', 3: '#2A7C93', 4: '#12405F' },
  dark: { 1: '#2E5650', 2: '#3F8C86', 3: '#74C4C4', 4: '#D3F5EE' },
} as const satisfies Record<'light' | 'dark', LevelColors>

export const LEVEL_COLORS: Record<ZonedHazardId, Record<'light' | 'dark', LevelColors>> = {
  flood: RISK,
  landslide: RISK,
  earthquake: RISK,
  volcano: RISK,
  cold: COLD,
  rain: RAIN,
}

export const isHazardLevel = (value: unknown): value is HazardLevel =>
  HAZARD_LEVELS.some((level) => level === value)

export const levelsOf = (hazard: ZonedHazardId): readonly HazardLevel[] =>
  HAZARD_LEVELS.filter((level) => SCALES[hazard].levels[level])

export const levelLabel = (hazard: ZonedHazardId, level: HazardLevel) =>
  SCALES[hazard].levels[level] ?? ''
