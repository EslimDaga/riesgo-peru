import { Marker } from 'react-map-gl/maplibre'
import { useManifest } from '@/components/app-providers'
import { useMapStore } from '@/lib/map-store'

export const LatestEarthquake = () => {
  const { latestEarthquake } = useManifest()
  const visible = useMapStore((state) => state.layers.includes('markers'))
  if (!latestEarthquake || !visible) return null
  return (
    <Marker longitude={latestEarthquake.lng} latitude={latestEarthquake.lat}>
      <span
        aria-hidden="true"
        className="pointer-events-none relative grid size-5 place-items-center"
      >
        <span className="absolute inset-0 animate-sonar rounded-full bg-primary/45" />
        <span className="absolute inset-0 animate-sonar rounded-full bg-primary/30 [animation-delay:1.1s]" />
        <span className="relative size-3 rounded-full border-2 border-card bg-primary" />
      </span>
    </Marker>
  )
}
