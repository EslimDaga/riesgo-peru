'use client'

import { Cancel01Icon } from '@hugeicons/core-free-icons'
import type { ReactNode } from 'react'
import { LayerTile } from '@/components/layer-tile'
import { Icon } from '@/components/ui/icon'
import { useMapStore } from '@/lib/map-store'

export const PanelHeader = ({ children }: { children: ReactNode }) => {
  const layer = useMapStore((state) => state.layer)
  const clearSelection = useMapStore((state) => state.clearSelection)
  return (
    <div className="flex shrink-0 items-center gap-3 px-5 pb-3.5 md:px-6 md:pt-5">
      <LayerTile id={layer} />
      <div className="min-w-0 flex-1">{children}</div>
      <button
        type="button"
        aria-label="Cerrar"
        onClick={clearSelection}
        className="grid size-11 shrink-0 place-items-center self-start rounded-full bg-secondary transition-[scale,background-color] duration-200 ease-spring hover:bg-border active:scale-90"
      >
        <Icon icon={Cancel01Icon} size={19} />
      </button>
    </div>
  )
}
