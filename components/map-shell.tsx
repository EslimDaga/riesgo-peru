'use client'

import dynamic from 'next/dynamic'
import { useUrlSync } from '@/hooks/use-url-sync'
import { useMapStore } from '@/lib/map-store'
import { InfoSheet } from './panel/info-sheet'
import { WelcomePanel } from './panel/welcome-panel'

const MapStage = dynamic(() => import('./map/map-stage').then((module) => module.MapStage), {
  ssr: false,
})
const PointPanel = dynamic(() => import('./panel/point-panel').then((module) => module.PointPanel))
const PlacePanel = dynamic(() => import('./panel/place-panel').then((module) => module.PlacePanel))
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
  const sharingImage = useMapStore((state) => state.sharingImage)

  return (
    <div className="relative min-h-0 flex-1 overflow-hidden">
      {showsMap && <MapStage />}
      <InfoSheet>
        <CurrentPanel />
      </InfoSheet>
      {sharingImage && <ImageDialog />}
    </div>
  )
}
