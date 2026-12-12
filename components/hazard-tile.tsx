import type { HazardId } from '@/lib/hazards'
import { HazardIcon } from './hazard-icon'

export const TILE_STYLES = 'grid size-12 shrink-0 place-items-center rounded-xl'

export const HazardTile = ({ id }: { id: HazardId }) => (
  <span data-hazard={id} className={`${TILE_STYLES} bg-(--level-2)/18 text-(--level-3)`}>
    <HazardIcon id={id} size={24} />
  </span>
)
