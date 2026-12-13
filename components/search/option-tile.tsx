'use client'

import {
  City03Icon,
  Clock04Icon,
  Location01Icon,
  Navigation03Icon,
} from '@hugeicons/core-free-icons'
import { LayerTile, TILE_STYLES } from '@/components/layer-tile'
import { Icon } from '@/components/ui/icon'
import { useMapStore } from '@/lib/map-store'
import type { OptionGroup, SearchOption } from '@/lib/search-options'

const TILES = {
  near: { icon: Navigation03Icon, styles: 'bg-brand-soft text-brand-ink' },
  recent: { icon: Clock04Icon, styles: 'bg-secondary text-foreground' },
  place: { icon: City03Icon, styles: 'bg-brand-soft text-brand-ink' },
  address: { icon: Location01Icon, styles: 'bg-brand-soft text-brand-ink' },
}

type OptionTileProps = { kind: SearchOption['kind']; group: OptionGroup['id'] }

export const OptionTile = ({ kind, group }: OptionTileProps) => {
  const layer = useMapStore((state) => state.layer)
  if (group === 'suggested' && kind === 'place') return <LayerTile id={layer} />
  const { icon, styles } = TILES[group === 'recent' ? 'recent' : kind]
  return (
    <span className={`${TILE_STYLES} ${styles}`}>
      <Icon icon={icon} size={23} />
    </span>
  )
}
