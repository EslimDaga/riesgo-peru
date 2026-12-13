import type { LayerId } from '@/lib/layers'
import { LayerIcon } from './layer-icon'

export const TILE_STYLES = 'grid size-12 shrink-0 place-items-center rounded-full'

export const LayerTile = ({ id, className = '' }: { id: LayerId; className?: string }) => (
  <span className={`${TILE_STYLES} bg-brand-soft ${className}`}>
    <LayerIcon id={id} filled />
  </span>
)
