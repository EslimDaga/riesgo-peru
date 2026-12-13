import type { BaseLevel, LevelColors } from './hazard-levels.ts'

export const SOIL_LEVELS = {
  rock: 1,
  firm: 1,
  medium: 2,
  soft: 3,
  unstable: 4,
  slope: 4,
  debris: 4,
  floodable: 4,
  amplified: 4,
  fill: 4,
} as const satisfies Record<string, BaseLevel>

export type SoilKind = keyof typeof SOIL_LEVELS

export const SOIL_LABELS: Record<BaseLevel, string> = {
  1: 'Firme',
  2: 'Intermedio',
  3: 'Blando',
  4: 'Muy delicado',
}

export const SOIL_COLORS: Record<'light' | 'dark', LevelColors> = {
  light: { 1: '#8FB98B', 2: '#F6E7A1', 3: '#F0A04B', 4: '#CE3A2E' },
  dark: { 1: '#4F7D59', 2: '#B8A455', 3: '#DC8A3E', 4: '#F0705C' },
}

export const SOIL_MIN_ZOOM = 8

export const isSoilKind = (value: unknown): value is SoilKind =>
  typeof value === 'string' && value in SOIL_LEVELS
