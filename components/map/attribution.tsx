'use client'

import { useManifest } from '@/components/app-providers'
import { producersOf } from '@/lib/manifest-layers'
import { useMapStore } from '@/lib/map-store'

export const Attribution = () => {
  const manifest = useManifest()
  const hazard = useMapStore((state) => state.hazard)
  return (
    <p className="pointer-events-auto rounded-md bg-card/85 px-2 text-xs leading-5 text-muted-foreground">
      <a href="https://www.openstreetmap.org/copyright" className="hover:underline">
        © OpenStreetMap
      </a>{' '}
      · {producersOf(manifest, hazard).join(' · ')}
    </p>
  )
}
