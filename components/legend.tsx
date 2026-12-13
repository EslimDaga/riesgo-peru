'use client'

import type { CSSProperties } from 'react'
import { BASE_LEVELS, levelLabel, levelsOf } from '@/lib/hazard-levels'
import { isZoned, LAYERS, type LayerId, type ZonedLayerId } from '@/lib/layers'
import { useMapStore } from '@/lib/map-store'
import {
  ALERT_COLOR,
  CRITICAL_COLOR,
  FAULT_COLORS,
  MARKER_COLORS,
  themed,
} from '@/lib/marker-colors'
import { SOIL_COLORS, SOIL_LABELS } from '@/lib/soils'
import { LevelMeter } from './level-meter'

export type Key = { label: string; shape: string; color?: string; text?: string; detail?: string }

const DOT = 'rounded-full bg-(--key)'
const LINE = 'h-1 w-5 rounded-full bg-(--key)'

const GAP_KEY: Key = {
  label: 'Sin datos',
  detail: 'Distritos donde la fuente casi no marcó zonas. No significa que sean seguros.',
  shape: 'h-3 w-4 rounded-[3px] border border-muted-foreground bg-hatch',
}

const CRITICAL_KEY: Key = {
  label: 'Zona crítica',
  detail: 'Lugar que INGEMMET identificó como zona crítica.',
  shape: 'h-3 w-3.5 bg-(--key) [clip-path:polygon(50%_0,100%_100%,0_100%)]',
  color: themed(CRITICAL_COLOR),
}

export const SOIL_KEYS: readonly Key[] = BASE_LEVELS.map((level) => ({
  label: SOIL_LABELS[level],
  shape: 'h-3 w-4 rounded-[3px] bg-(--key)',
  color: themed({ light: SOIL_COLORS.light[level], dark: SOIL_COLORS.dark[level] }),
}))

const magnitudeKeys = (color: string): readonly Key[] => [
  { label: 'Magnitud 4', shape: `size-1.5 ${DOT}`, color },
  { label: '6', shape: `size-3 ${DOT}`, color },
  { label: '8', shape: `size-5.5 ${DOT}`, color },
]

const KEYS: Partial<Record<LayerId, readonly Key[]>> = {
  'plate-coupling': [
    { label: 'Sismo grande y su año', shape: 'size-3 rounded-full border-2 border-foreground' },
    {
      label: 'Zona de más energía',
      detail: 'Donde IGP cree que se acumula más, según su estudio de 2014.',
      shape: 'text-sm font-bold',
      text: 'A1',
    },
  ],
  flood: [
    GAP_KEY,
    {
      label: 'Caso registrado',
      detail: 'Un caso que está en el inventario de INGEMMET.',
      shape: `size-3 ${DOT}`,
      color: themed(MARKER_COLORS.flood),
    },
    {
      label: 'Punto crítico de río',
      detail: 'Tramo de río que ANA identificó como crítico.',
      shape: 'size-3 rounded-full border-2 border-(--key)',
      color: themed(MARKER_COLORS['river-points']),
    },
    CRITICAL_KEY,
  ],
  landslide: [
    GAP_KEY,
    {
      label: 'Caso registrado',
      detail: 'Un caso que está en el inventario de INGEMMET.',
      shape: `size-3 ${DOT}`,
      color: themed(MARKER_COLORS['landslide-records']),
    },
    CRITICAL_KEY,
  ],
  'recent-earthquakes': magnitudeKeys(themed(MARKER_COLORS['recent-earthquakes'])),
  'past-earthquakes': magnitudeKeys(themed(MARKER_COLORS['past-earthquakes'])),
  fault: [
    { label: 'Activa', shape: LINE, color: themed(FAULT_COLORS.active) },
    { label: 'Posible', shape: LINE, color: themed(FAULT_COLORS.possible) },
    { label: 'Reciente, sin clasificar', shape: LINE, color: themed(FAULT_COLORS.quaternary) },
  ],
  'rain-stations': [
    {
      label: 'Sin alerta de SENAMHI',
      shape: `size-3 ${DOT}`,
      color: themed(MARKER_COLORS['rain-stations']),
    },
    { label: 'En alerta', shape: `size-3 ${DOT}`, color: themed(ALERT_COLOR) },
  ],
}

const SINGLE_COLORS: Partial<Record<LayerId, string>> = {
  'river-points': themed(MARKER_COLORS['river-points']),
  'landslide-records': themed(MARKER_COLORS['landslide-records']),
  'active-volcanoes': themed(MARKER_COLORS['active-volcanoes']),
  'potential-volcanoes': themed(MARKER_COLORS['potential-volcanoes']),
}

const itemStyles = 'flex items-center gap-1.5 whitespace-nowrap'

export const Swatch = ({ shape, color, text }: Omit<Key, 'label'>) => (
  <span className={shape} style={color ? ({ '--key': color } as CSSProperties) : undefined}>
    {text}
  </span>
)

const LevelKeys = ({ layer }: { layer: ZonedLayerId }) =>
  levelsOf(layer).map((level) => (
    <li key={level} className={itemStyles}>
      <LevelMeter layer={layer} level={level} className="h-3 w-4" />
      {levelLabel(layer, level)}
    </li>
  ))

const KEY_LIST = 'flex flex-wrap items-center gap-x-3.5 gap-y-1 text-[13px] font-medium stagger'

const KeyItems = ({ keys }: { keys: readonly Key[] }) =>
  keys.map(({ label, ...swatch }) => (
    <li key={label} className={itemStyles}>
      <Swatch {...swatch} />
      {label}
    </li>
  ))

const SoilKeys = () => (
  <div className="mb-2 border-b pb-2">
    <p className="mb-1 text-xs text-muted-foreground">
      En las ciudades estudiadas, qué tan firme es el suelo
    </p>
    <ul aria-label="Qué significa cada color del suelo" className={KEY_LIST}>
      <KeyItems keys={SOIL_KEYS} />
    </ul>
  </div>
)

export const keysOf = (layer: LayerId): readonly Key[] => {
  const singleColor = SINGLE_COLORS[layer]
  if (singleColor)
    return [{ label: LAYERS[layer].title, shape: `size-3 ${DOT}`, color: singleColor }]
  return KEYS[layer] ?? []
}

export const Legend = ({ className }: { className?: string }) => {
  const layer = useMapStore((state) => state.layer)
  const showsSoils = useMapStore((state) => state.showsSoils && state.layer === 'earthquake')
  const singleColor = SINGLE_COLORS[layer]
  if (singleColor)
    return (
      <div className={className}>
        <p className="flex items-center gap-2 text-[13px] font-medium">
          <Swatch shape={`size-3 ${DOT}`} color={singleColor} />
          {LAYERS[layer].title}
        </p>
      </div>
    )
  return (
    <div className={className}>
      {showsSoils && <SoilKeys />}
      <p className="mb-1 text-xs text-muted-foreground">{LAYERS[layer].title}</p>
      <ul key={layer} aria-label="Qué significa cada color" className={KEY_LIST}>
        {isZoned(layer) && <LevelKeys layer={layer} />}
        <KeyItems keys={KEYS[layer] ?? []} />
      </ul>
    </div>
  )
}
