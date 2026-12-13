'use client'

import { Gps01Icon, MinusSignIcon, PlusSignIcon } from '@hugeicons/core-free-icons'
import { clsx } from 'cn/lite'
import type { ComponentProps } from 'react'
import { Icon } from '@/components/ui/icon'
import { useLocate } from '@/hooks/use-locate'
import { useMapStore } from '@/lib/map-store'

type ControlProps = {
  label: string
  icon: ComponentProps<typeof Icon>['icon']
  onPress: () => void
}

const ZoomButton = ({ label, icon, onPress }: ControlProps) => (
  <button
    type="button"
    aria-label={label}
    onClick={onPress}
    className="grid h-12 w-12 place-items-center transition-colors duration-200 hover:bg-secondary active:bg-border"
  >
    <Icon icon={icon} size={19} strokeWidth={2} />
  </button>
)

export const MapControls = () => {
  const zoomBy = useMapStore((state) => state.zoomBy)
  const { status, locate } = useLocate()
  return (
    <div className="pointer-events-auto flex flex-col items-end gap-3">
      <p
        role="status"
        className="max-w-60 rounded-2xl bg-card px-4 py-3 text-sm shadow-float empty:hidden"
      >
        {status === 'failed' && 'No pudimos leer tu ubicación. Busca tu distrito arriba.'}
      </p>
      <button
        type="button"
        aria-label="Mi ubicación"
        onClick={() => void locate()}
        className="grid size-12 place-items-center rounded-full bg-card text-card-foreground shadow-float transition-[scale,box-shadow] duration-200 ease-spring hover:shadow-lift active:scale-90"
      >
        <Icon
          icon={Gps01Icon}
          size={21}
          className={clsx(status === 'locating' && 'animate-pulse text-brand-ink')}
        />
      </button>
      <div className="flex flex-col divide-y overflow-hidden rounded-full bg-card text-card-foreground shadow-float max-md:hidden">
        <ZoomButton label="Acercar" icon={PlusSignIcon} onPress={() => zoomBy(1)} />
        <ZoomButton label="Alejar" icon={MinusSignIcon} onPress={() => zoomBy(-1)} />
      </div>
    </div>
  )
}
