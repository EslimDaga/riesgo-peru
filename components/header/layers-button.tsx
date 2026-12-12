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
      aria-label="Capas"
      aria-expanded={open}
      onClick={() => setPanel(open ? null : 'layers')}
      className="pointer-events-auto grid size-14 shrink-0 place-items-center rounded-full bg-card shadow-float transition-[scale] duration-200 ease-spring active:scale-92 md:hidden"
    >
      <Icon icon={FilterHorizontalIcon} size={20} />
    </button>
  )
}
