'use client'

import { InformationCircleIcon } from '@hugeicons/core-free-icons'
import { clsx } from 'cn/lite'
import { Icon } from '@/components/ui/icon'
import { useMapStore } from '@/lib/map-store'

export const LegendButton = ({ className }: { className?: string }) => {
  const setLegendOpen = useMapStore((state) => state.setLegendOpen)
  return (
    <button
      type="button"
      aria-label="Cómo leer este mapa"
      aria-haspopup="dialog"
      onClick={() => setLegendOpen(true)}
      className={clsx(
        'grid shrink-0 place-items-center rounded-full text-card-foreground transition-[scale,background-color,box-shadow] duration-200 ease-spring active:scale-90',
        className,
      )}
    >
      <Icon icon={InformationCircleIcon} size={21} />
    </button>
  )
}
