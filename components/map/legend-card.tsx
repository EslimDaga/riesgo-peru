'use client'

import { ArrowRight01Icon } from '@hugeicons/core-free-icons'
import { keysOf, SOIL_KEYS, Swatch, type Key } from '@/components/legend'
import { LevelMeter } from '@/components/level-meter'
import { Icon } from '@/components/ui/icon'
import { levelLabel, levelsOf } from '@/lib/hazard-levels'
import { isZoned, LAYERS } from '@/lib/layers'
import { useMapStore } from '@/lib/map-store'

const ROW = 'flex items-center gap-2 text-left text-xs leading-4 font-medium'
const MARK = 'grid w-4.5 shrink-0 place-items-center'

const KeyRows = ({ keys }: { keys: readonly Key[] }) =>
  keys.map(({ label, ...swatch }) => (
    <li key={label} className={ROW}>
      <span className={MARK}>
        <Swatch {...swatch} />
      </span>
      {label}
    </li>
  ))

export const LegendCard = ({ className }: { className?: string }) => {
  const layer = useMapStore((state) => state.layer)
  const showsSoils = useMapStore((state) => state.showsSoils && state.layer === 'earthquake')
  const setLegendOpen = useMapStore((state) => state.setLegendOpen)
  return (
    <button
      type="button"
      aria-label={`Leyenda de ${LAYERS[layer].label}. Cómo leer este mapa`}
      aria-haspopup="dialog"
      onClick={() => setLegendOpen(true)}
      className={`relative max-w-44 rounded-2xl bg-card/95 after:absolute after:-inset-x-1 after:-inset-y-1.5 text-card-foreground shadow-float backdrop-blur-md transition-[scale] duration-200 ease-spring active:scale-97 ${className ?? ''}`}
    >
      <span className="flex items-center justify-between gap-1 border-b py-2 pr-2 pl-3 max-[359px]:border-b-0 in-data-[sheet=full]:border-b-0 in-data-[sheet=half]:border-b-0 text-left text-[13px] leading-4 font-semibold">
        {LAYERS[layer].label}
        <Icon icon={ArrowRight01Icon} size={15} className="shrink-0 text-muted-foreground" />
      </span>
      <ul
        key={layer}
        className="flex flex-col gap-1.5 px-3 py-2.5 stagger max-[359px]:hidden in-data-[sheet=full]:hidden in-data-[sheet=half]:hidden"
      >
        {showsSoils && <KeyRows keys={SOIL_KEYS} />}
        {isZoned(layer) &&
          !showsSoils &&
          levelsOf(layer).map((level) => (
            <li key={level} className={ROW}>
              <span className={MARK}>
                <LevelMeter layer={layer} level={level} className="h-3 w-4" />
              </span>
              {levelLabel(layer, level)}
            </li>
          ))}
        <KeyRows keys={keysOf(layer)} />
      </ul>
    </button>
  )
}
