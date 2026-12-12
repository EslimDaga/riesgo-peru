'use client'

import { FilterHorizontalIcon } from '@hugeicons/core-free-icons'
import { Icon } from '@/components/ui/icon'
import { useMapStore } from '@/lib/map-store'

export const LayersButton = () => {
  const open = useMapStore((state) => state.panel === 'layers')
  const setPanel = useMapStore((state) => state.setPanel)

  return (
    <button
      type="button"
      aria-expanded={open}
      onClick={() => setPanel(open ? null : 'layers')}
      className="flex h-11 shrink-0 items-center gap-2 rounded-lg bg-secondary px-3 text-sm font-semibold transition-[scale,background-color] duration-200 ease-spring hover:bg-border active:scale-95 md:h-12 md:border md:border-input md:bg-card md:px-4 md:hover:bg-secondary"
    >
      <Icon icon={FilterHorizontalIcon} size={18} />
      <span className="max-md:sr-only">Capas</span>
    </button>
  )
}
