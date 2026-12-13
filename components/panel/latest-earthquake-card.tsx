'use client'

import { ArrowRight01Icon } from '@hugeicons/core-free-icons'
import { useManifest } from '@/components/app-providers'
import { LayerTile } from '@/components/layer-tile'
import { Icon } from '@/components/ui/icon'
import { formatDecimal, formatLimaTime } from '@/lib/format'
import { useMapStore } from '@/lib/map-store'

const EPICENTER_ZOOM = 8

export const LatestEarthquakeCard = () => {
  const { latestEarthquake } = useManifest()
  const lookAt = useMapStore((state) => state.lookAt)
  const selectLayer = useMapStore((state) => state.selectLayer)
  if (!latestEarthquake) return null
  const { lng, lat, magnitude, place, occurredAt } = latestEarthquake
  const show = () => {
    selectLayer('recent-earthquakes')
    lookAt({ lng, lat }, EPICENTER_ZOOM)
  }
  return (
    <button
      type="button"
      onClick={show}
      className="mt-4 flex w-full items-center gap-4 rounded-3xl border p-3 pr-4 text-left transition-[scale,background-color] duration-200 ease-spring hover:bg-secondary active:scale-98"
    >
      <LayerTile id="recent-earthquakes" />
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] leading-5 font-semibold">
          Último sismo: magnitud {formatDecimal(magnitude)}
        </span>
        <span className="mt-0.5 block text-sm text-muted-foreground">
          {place}. {formatLimaTime(occurredAt)}
        </span>
      </span>
      <Icon icon={ArrowRight01Icon} size={18} className="shrink-0" />
    </button>
  )
}
