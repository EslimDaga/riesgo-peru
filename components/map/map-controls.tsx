'use client'

import { Gps01Icon, Layers01Icon, MinusSignIcon, PlusSignIcon } from '@hugeicons/core-free-icons'
import { clsx } from 'cn/lite'
import { useEffect, type ComponentProps } from 'react'
import { toast } from 'sonner'
import { Icon } from '@/components/ui/icon'
import { LOCATION_MESSAGES, useLocate } from '@/hooks/use-locate'
import { useMapStore } from '@/lib/map-store'
import { LAYER_MENU_ID, preloadLayerMenu } from '@/components/header/layer-menu'
import { LegendButton } from './legend-button'

const NOTICE_MS = 8000
const LOCATION_TOAST = 'location'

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

  useEffect(() => {
    const message = status === 'locating' ? null : LOCATION_MESSAGES[status]
    if (message) toast.error(message, { id: LOCATION_TOAST, duration: NOTICE_MS })
  }, [status])

  return (
    <div className="pointer-events-auto flex flex-col items-end gap-3 max-md:gap-0 max-md:divide-y max-md:overflow-hidden max-md:rounded-2xl max-md:bg-card/95 max-md:shadow-float max-md:backdrop-blur-md">
      <button
        type="button"
        aria-label="Todos los mapas"
        popoverTarget={LAYER_MENU_ID}
        onPointerEnter={preloadLayerMenu}
        onFocus={preloadLayerMenu}
        className="grid size-12 place-items-center text-card-foreground transition-colors duration-200 active:bg-border md:hidden"
      >
        <Icon icon={Layers01Icon} size={22} />
      </button>
      <LegendButton className="size-12 bg-card shadow-float hover:shadow-lift max-md:hidden lg:hidden" />
      <button
        type="button"
        aria-label="Mi ubicación"
        aria-busy={status === 'locating'}
        disabled={status === 'locating'}
        onClick={() => void locate()}
        className="grid size-12 place-items-center text-card-foreground transition-[scale,box-shadow,background-color] duration-200 ease-spring max-md:active:bg-border md:rounded-full md:bg-card md:shadow-float md:hover:shadow-lift md:active:scale-90"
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
