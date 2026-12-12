'use client'

import { Cancel01Icon } from '@hugeicons/core-free-icons'
import { LevelMeter } from '@/components/level-meter'
import { Icon } from '@/components/ui/icon'
import type { HazardLevel } from '@/lib/hazard-levels'
import { useMapStore } from '@/lib/map-store'

type PanelHeaderProps = { title: string; detail: string; level?: HazardLevel | null }

export const PanelHeader = ({ title, detail, level = null }: PanelHeaderProps) => {
  const hazard = useMapStore((state) => state.hazard)
  const clearSelection = useMapStore((state) => state.clearSelection)
  return (
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        {level && <LevelMeter animated hazard={hazard} level={level} className="mb-2 h-7 w-9" />}
        <h1 className="text-[26px] leading-8 font-semibold tracking-tight text-balance">{title}</h1>
        <p className="mt-1 text-base text-muted-foreground">{detail}</p>
      </div>
      <button
        type="button"
        aria-label="Cerrar"
        onClick={clearSelection}
        className="grid size-11 shrink-0 place-items-center rounded-full bg-secondary transition-[scale,background-color] duration-200 ease-spring hover:bg-border active:scale-90"
      >
        <Icon icon={Cancel01Icon} size={19} />
      </button>
    </div>
  )
}
