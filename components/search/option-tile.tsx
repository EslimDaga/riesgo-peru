'use client'

import {
  City03Icon,
  Clock04Icon,
  Location01Icon,
  Navigation03Icon,
} from '@hugeicons/core-free-icons'
import { HazardTile, TILE_STYLES } from '@/components/hazard-tile'
import { Icon } from '@/components/ui/icon'
import { useMapStore } from '@/lib/map-store'
import type { OptionGroup, SearchOption } from '@/lib/search-options'

const TILES = {
  near: { icon: Navigation03Icon, styles: 'bg-tile-near text-tile-near-foreground' },
  recent: { icon: Clock04Icon, styles: 'bg-track text-foreground' },
  place: { icon: City03Icon, styles: 'bg-tile-place text-tile-place-foreground' },
  address: { icon: Location01Icon, styles: 'bg-tile-place text-tile-place-foreground' },
}

type OptionTileProps = { kind: SearchOption['kind']; group: OptionGroup['id'] }

export const OptionTile = ({ kind, group }: OptionTileProps) => {
  const hazard = useMapStore((state) => state.hazard)
  if (group === 'suggested' && kind === 'place') return <HazardTile id={hazard} />
  const { icon, styles } = TILES[group === 'recent' ? 'recent' : kind]
  return (
    <span className={`${TILE_STYLES} ${styles}`}>
      <Icon icon={icon} size={23} />
    </span>
  )
}
