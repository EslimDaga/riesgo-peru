'use client'

import { useMapStore } from '@/lib/map-store'
import type { LocationStatus } from '@/hooks/use-locate'

const LOCATION_DETAILS: Record<LocationStatus, string> = {
  idle: 'Usar mi ubicación',
  locating: 'Buscando…',
  failed: 'No disponible',
}

type SegmentProps = { title: string; detail: string; expanded?: boolean; onSelect: () => void }

const Segment = ({ title, detail, expanded, onSelect }: SegmentProps) => (
  <button
    type="button"
    aria-expanded={expanded}
    onClick={onSelect}
    className="flex h-full shrink-0 flex-col justify-center rounded-full px-6 text-left whitespace-nowrap transition-[background-color,scale] duration-200 ease-spring hover:bg-secondary active:scale-[0.97] group-data-open/search:hover:bg-foreground/8"
  >
    <span className="text-xs leading-4 font-semibold">{title}</span>
    <span className="text-sm leading-5 text-muted-foreground">{detail}</span>
  </button>
)

const Divider = () => (
  <span
    aria-hidden="true"
    className="h-8 w-px shrink-0 bg-border transition-opacity duration-200 group-data-open/search:opacity-0"
  />
)

type SearchSegmentsProps = { locationStatus: LocationStatus; onLocate: () => void }

export const SearchSegments = ({ locationStatus, onLocate }: SearchSegmentsProps) => {
  const layersOpen = useMapStore((state) => state.panel === 'layers')
  const setPanel = useMapStore((state) => state.setPanel)
  return (
    <div className="flex h-full items-center max-md:hidden">
      <Divider />
      <Segment title="Cerca de ti" detail={LOCATION_DETAILS[locationStatus]} onSelect={onLocate} />
      <Divider />
      <Segment
        title="Capas"
        detail="Qué ver en el mapa"
        expanded={layersOpen}
        onSelect={() => setPanel(layersOpen ? null : 'layers')}
      />
    </div>
  )
}
