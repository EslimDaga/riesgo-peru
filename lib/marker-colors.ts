import type { MarkedLayerId } from './layers.ts'
import type { Theme } from './theme.ts'

export type ThemedColor = Readonly<Record<Theme, string>>

export const MARKER_COLORS: Record<Exclude<MarkedLayerId, 'plate-coupling'>, ThemedColor> = {
  flood: { light: '#1C73AD', dark: '#7CC4EE' },
  landslide: { light: '#7A3E14', dark: '#E3A56F' },
  'river-points': { light: '#1C73AD', dark: '#7CC4EE' },
  'landslide-records': { light: '#7A3E14', dark: '#E3A56F' },
  'recent-earthquakes': { light: '#C2352B', dark: '#FF8A75' },
  'past-earthquakes': { light: '#8A1C14', dark: '#F5B59C' },
  fault: { light: '#B3261E', dark: '#FF8A75' },
  'active-volcanoes': { light: '#B3261E', dark: '#FF8A75' },
  'potential-volcanoes': { light: '#7A6A4C', dark: '#C9B891' },
  'rain-stations': { light: '#1F7F86', dark: '#74C4C4' },
}

export const FAULT_COLORS = {
  active: { light: '#B3261E', dark: '#FF8A75' },
  possible: { light: '#D9731A', dark: '#F0A84E' },
  quaternary: { light: '#6B6455', dark: '#9BA3A7' },
} as const satisfies Record<string, ThemedColor>

export const CRITICAL_COLOR: ThemedColor = { light: '#1B2322', dark: '#F2F1EE' }

export const ALERT_COLOR: ThemedColor = { light: '#C2352B', dark: '#F0705C' }

export const themed = ({ light, dark }: ThemedColor) => `light-dark(${light}, ${dark})`
