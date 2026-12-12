'use client'

import dynamic from 'next/dynamic'
import { useState } from 'react'
import { useUrlSync } from '@/hooks/use-url-sync'
import { useMapStore } from '@/lib/map-store'
import { InfoSheet } from './panel/info-sheet'
import { WelcomePanel } from './panel/welcome-panel'

const MapStage = dynamic(() => import('./map/map-stage').then((module) => module.MapStage), {
  ssr: false,
})
const PointPanel = dynamic(() => import('./panel/point-panel').then((module) => module.PointPanel))
const PlacePanel = dynamic(() => import('./panel/place-panel').then((module) => module.PlacePanel))
const LayersPanel = dynamic(() =>
  import('./layers/layers-panel').then((module) => module.LayersPanel),
)
const ImageDialog = dynamic(() =>
  import('./share/image-dialog').then((module) => module.ImageDialog),
)

const CurrentPanel = () => {
  const point = useMapStore((state) => state.point)
  const place = useMapStore((state) => state.place)
  if (point) return <PointPanel point={point} />
  return place ? <PlacePanel place={place} /> : <WelcomePanel />
}

export const MapShell = () => {
  useUrlSync()
  const showsMap = useMapStore((state) => state.ready && !state.mapWaits)
  const panel = useMapStore((state) => state.panel)
  const [layersUsed, setLayersUsed] = useState(false)
  if (panel === 'layers' && !layersUsed) setLayersUsed(true)

  return (
    <div className="relative min-h-0 flex-1 overflow-hidden max-md:h-full">
      {showsMap && <MapStage />}
      <InfoSheet>
        <CurrentPanel />
      </InfoSheet>
      {layersUsed && <LayersPanel open={panel === 'layers'} />}
      {panel === 'image' && <ImageDialog />}
    </div>
  )
}
