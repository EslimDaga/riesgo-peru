'use client'

import { Gps01Icon, MinusSignIcon, PlusSignIcon } from '@hugeicons/core-free-icons'
import { useState } from 'react'
import { Icon } from '@/components/ui/icon'
import { useMapStore } from '@/lib/map-store'

const LOCATION_TIMEOUT_MS = 10_000
const stepStyles = 'group grid size-11 place-items-center'
const stepCircle =
  'grid size-8 place-items-center rounded-full border border-input transition-[scale,border-color] duration-200 ease-spring group-hover:border-foreground group-active:scale-85'

const ZoomStepper = () => {
  const zoom = useMapStore((state) => state.zoom)
  const zoomBy = useMapStore((state) => state.zoomBy)
  return (
    <div className="flex items-center rounded-lg bg-card text-card-foreground shadow-float max-md:hidden">
      <button type="button" aria-label="Alejar" onClick={() => zoomBy(-1)} className={stepStyles}>
        <span className={stepCircle}>
          <Icon icon={MinusSignIcon} size={15} />
        </span>
      </button>
      <span className="w-6 text-center text-base tabular-nums">
        {zoom !== null && Math.round(zoom)}
      </span>
      <button type="button" aria-label="Acercar" onClick={() => zoomBy(1)} className={stepStyles}>
        <span className={stepCircle}>
          <Icon icon={PlusSignIcon} size={15} />
        </span>
      </button>
    </div>
  )
}

export const MapControls = () => {
  const visitPoint = useMapStore((state) => state.visitPoint)
  const [locationError, setLocationError] = useState(false)

  const locate = () => {
    setLocationError(false)
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => visitPoint({ lng: coords.longitude, lat: coords.latitude }),
      () => setLocationError(true),
      { enableHighAccuracy: true, timeout: LOCATION_TIMEOUT_MS },
    )
  }

  return (
    <div className="pointer-events-auto flex flex-col items-end gap-2">
      <p
        role="status"
        className="max-w-56 rounded-lg bg-card px-3 py-2 text-sm shadow-float empty:hidden"
      >
        {locationError ? 'No pudimos leer tu ubicación. Busca tu distrito arriba.' : null}
      </p>
      <button
        type="button"
        aria-label="Mi ubicación"
        onClick={locate}
        className="grid size-11 place-items-center rounded-lg bg-card text-card-foreground shadow-float transition-[scale] duration-200 ease-spring active:scale-90"
      >
        <Icon icon={Gps01Icon} size={19} />
      </button>
      <ZoomStepper />
    </div>
  )
}
