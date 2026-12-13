'use client'

import dynamic from 'next/dynamic'
import { useUrlSync } from '@/hooks/use-url-sync'
import { useMapStore } from '@/lib/map-store'
import { InfoSheet, PEEK_REST, SHEET_HEIGHTS } from './panel/info-sheet'
import { WelcomePanel } from './panel/welcome-panel'
import { Preloader } from './preloader'

const MapStage = dynamic(() => import('./map/map-stage').then((module) => module.MapStage), {
  ssr: false,
})
const PointPanel = dynamic(() => import('./panel/point-panel').then((module) => module.PointPanel))
const PlacePanel = dynamic(() => import('./panel/place-panel').then((module) => module.PlacePanel))
const ImageDialog = dynamic(() =>
  import('./share/image-dialog').then((module) => module.ImageDialog),
)

const LegendDialog = dynamic(() => import('./legend-dialog').then((module) => module.LegendDialog))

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
  const legendOpen = useMapStore((state) => state.legendOpen)
  const sheet = useMapStore((state) => state.sheet)
  const mapLoaded = useMapStore((state) => state.mapLoaded)

  return (
    <div
      style={{ '--sheet-rest': sheet === 'peek' ? PEEK_REST : `${SHEET_HEIGHTS[sheet]}dvh` }}
      data-map-shell
      data-sheet={sheet}
      className="relative min-h-0 flex-1 overflow-hidden"
    >
      {showsMap && <MapStage />}
      <Preloader
        label="Cargando el mapa"
        done={mapLoaded}
        className="absolute inset-0 max-md:pb-(--sheet-rest) md:max-lg:pl-108"
      />
      <InfoSheet>
        <CurrentPanel />
      </InfoSheet>
      {sharingImage && <ImageDialog />}
      {legendOpen && <LegendDialog />}
    </div>
  )
}
