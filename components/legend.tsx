'use client'

import { levelLabel, levelsOf, SCALES } from '@/lib/hazard-levels'
import { hasZones, type HazardId } from '@/lib/hazards'
import { useMapStore } from '@/lib/map-store'
import { LevelMeter } from './level-meter'

type Key = { label: string; swatch: string }

const DOT = 'size-3 rounded-full border-[1.5px]'
const LINE = 'h-1 w-4 rounded-full'

const GAP_KEY: Key = {
  label: 'Sin datos',
  swatch: 'h-3 w-4 rounded-[3px] border border-muted-foreground bg-hatch',
}

const MARKER_KEYS: Record<HazardId, readonly Key[]> = {
  flood: [GAP_KEY, { label: 'Punto crítico', swatch: `${DOT} border-primary bg-card` }],
  landslide: [GAP_KEY, { label: 'Caso registrado', swatch: `${DOT} border-primary bg-card` }],
  earthquake: [
    { label: 'Sismo de este año', swatch: `${DOT} border-card bg-primary` },
    { label: 'Sismo hasta 2023', swatch: `${DOT} border-foreground/60 bg-card` },
    { label: 'Tsunami', swatch: 'h-3 w-4 rounded-[3px] border-[1.5px] border-primary' },
  ],
  fault: [
    { label: 'Activa', swatch: `${LINE} bg-(--fault-active)` },
    { label: 'Posible', swatch: `${LINE} bg-(--fault-possible)` },
    { label: 'Reciente, sin clasificar', swatch: `${LINE} bg-(--fault-quaternary)` },
  ],
  volcano: [
    { label: 'Volcán activo', swatch: `${DOT} border-card bg-(--fault-active)` },
    { label: 'Potencial', swatch: `${DOT} border-card bg-(--fault-quaternary)` },
  ],
  cold: [],
  rain: [
    { label: 'Estación', swatch: `${DOT} border-primary bg-card` },
    { label: 'Sobre el límite', swatch: `${DOT} border-card bg-(--fault-active)` },
  ],
}

const rowStyles = 'flex flex-wrap items-center gap-x-3.5 gap-y-1 text-[13px] font-medium stagger'
const itemStyles = 'flex items-center gap-1.5 whitespace-nowrap'

export const Legend = ({ className }: { className?: string }) => {
  const hazard = useMapStore((state) => state.hazard)
  const keys = MARKER_KEYS[hazard]
  return (
    <div className={className}>
      <p className="mb-1 text-xs text-muted-foreground">
        {hasZones(hazard) ? SCALES[hazard].caption : 'Fallas geológicas'}
      </p>
      {hasZones(hazard) && (
        <ul key={`${hazard}-levels`} aria-label="Niveles en el mapa" className={rowStyles}>
          {levelsOf(hazard).map((level) => (
            <li key={level} className={itemStyles}>
              <LevelMeter hazard={hazard} level={level} className="h-3 w-4" />
              {levelLabel(hazard, level)}
            </li>
          ))}
        </ul>
      )}
      {keys.length > 0 && (
        <ul key={`${hazard}-keys`} aria-label="Símbolos en el mapa" className={`${rowStyles} mt-1`}>
          {keys.map(({ label, swatch }) => (
            <li key={label} className={itemStyles}>
              <span className={swatch} />
              {label}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
