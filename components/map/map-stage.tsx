'use client'

import { Legend } from '@/components/legend'
import { LegendButton } from './legend-button'
import { LegendCard } from './legend-card'
import { MapCanvas } from './map-canvas'
import { MapControls } from './map-controls'
import { MapCredits } from './map-credits'

const LEGEND_HEIGHT = '--legend-rest'

const trackLegendHeight = (legend: HTMLDivElement) => {
  const shell = legend.closest<HTMLElement>('[data-map-shell]')
  const observer = new ResizeObserver(() =>
    shell?.style.setProperty(LEGEND_HEIGHT, `${legend.offsetHeight}px`),
  )
  observer.observe(legend)
  return () => {
    observer.disconnect()
    shell?.style.removeProperty(LEGEND_HEIGHT)
  }
}

export const MapStage = () => (
  <>
    <div data-main-map className="absolute inset-0">
      <MapCanvas />
    </div>
    <MapCredits className="map-credits absolute right-3 max-w-[calc(100%-7rem)] max-md:bottom-(--credits-rest) max-md:in-data-[sheet=full]:hidden md:right-6 md:bottom-0.5 md:gap-x-2 md:px-1.5 md:text-[11px]" />
    <div className="pointer-events-none absolute right-3 animate-rise max-md:top-(--top-chrome) md:right-6 md:bottom-6 max-md:in-data-[sheet=full]:hidden">
      <MapControls />
    </div>
    <div className="pointer-events-none absolute top-(--top-chrome) left-3 animate-rise md:hidden in-data-[sheet=full]:hidden">
      <LegendCard className="pointer-events-auto" />
    </div>
    <div className="pointer-events-none absolute inset-x-20 bottom-6 flex animate-rise justify-center max-lg:hidden">
      <div
        ref={trackLegendHeight}
        className="pointer-events-auto flex items-center gap-3 rounded-2xl bg-card py-2 pr-2 pl-4 text-card-foreground shadow-float"
      >
        <Legend />
        <LegendButton className="size-11 bg-secondary hover:bg-border" />
      </div>
    </div>
  </>
)
