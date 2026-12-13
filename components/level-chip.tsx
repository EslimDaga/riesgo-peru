import type { HazardLevel } from '@/lib/hazard-levels'
import { toneOf, type ZonedLayerId } from '@/lib/layers'

type LevelChipProps = { layer: ZonedLayerId; level: HazardLevel; children: string }

export const LevelChip = ({ layer, level, children }: LevelChipProps) => (
  <span
    data-tone={toneOf(layer)}
    style={{ '--verdict': `var(--level-${level})` }}
    className="flex min-w-0 items-center gap-1.5 rounded-full bg-verdict py-1 pr-2.5 pl-2 text-[13px] leading-4.5 font-semibold"
  >
    <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-(--verdict)" />
    <span className="truncate">{children}</span>
  </span>
)
