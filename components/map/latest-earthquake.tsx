import { Marker } from 'react-map-gl/maplibre'
import { useManifest } from '@/components/app-providers'
import { MARKER_COLORS, themed } from '@/lib/marker-colors'

const COLOR = themed(MARKER_COLORS['recent-earthquakes'])

export const LatestEarthquake = () => {
  const { latestEarthquake } = useManifest()
  if (!latestEarthquake) return null
  return (
    <Marker longitude={latestEarthquake.lng} latitude={latestEarthquake.lat}>
      <span
        aria-hidden="true"
        style={{ color: COLOR }}
        className="pointer-events-none relative grid size-5 place-items-center"
      >
        <span className="absolute inset-0 animate-sonar rounded-full bg-current/45" />
        <span className="absolute inset-0 animate-sonar rounded-full bg-current/30 [animation-delay:1.1s]" />
        <span className="relative size-3 rounded-full border-2 border-card bg-current" />
      </span>
    </Marker>
  )
}
