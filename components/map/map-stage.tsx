'use client'

import { Legend } from '@/components/legend'
import { Attribution } from './attribution'
import { MapCanvas } from './map-canvas'
import { MapControls } from './map-controls'

export const MapStage = () => (
  <>
    <div className="absolute inset-0">
      <MapCanvas />
    </div>
    <div className="pointer-events-none absolute right-4 bottom-[calc(50dvh+1rem)] animate-rise md:right-6 md:bottom-6">
      <MapControls />
    </div>
    <div className="pointer-events-none absolute right-44 bottom-6 left-114 flex animate-rise flex-col items-start gap-1.5 max-md:hidden">
      <Legend className="rounded-xl bg-card max-lg:hidden px-4 py-2.5 text-card-foreground shadow-float" />
      <Attribution />
    </div>
  </>
)
