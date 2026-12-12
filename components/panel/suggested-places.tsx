'use client'

import { useManifest } from '@/components/app-providers'
import { HazardTile } from '@/components/hazard-tile'
import { ListRow } from '@/components/ui/list-row'
import { loadPlaceProfile } from '@/lib/load-places'
import { useMapStore } from '@/lib/map-store'

const VISIBLE_PLACES = 4

export const SuggestedPlaces = () => {
  const { suggestions } = useManifest()
  const hazard = useMapStore((state) => state.hazard)
  const selectPlace = useMapStore((state) => state.selectPlace)
  const open = (code: string) => loadPlaceProfile(code).then(selectPlace, () => undefined)
  return (
    <section aria-labelledby="suggested-places" className="mt-5">
      <h2 id="suggested-places" className="text-base font-semibold">
        Lugares para empezar
      </h2>
      <div key={hazard} className="-mx-3 mt-1 stagger">
        {suggestions[hazard].slice(0, VISIBLE_PLACES).map(({ code, name, reason }) => (
          <ListRow
            key={code}
            icon={<HazardTile id={hazard} />}
            title={name}
            detail={reason}
            onSelect={() => void open(code)}
          />
        ))}
      </div>
    </section>
  )
}
