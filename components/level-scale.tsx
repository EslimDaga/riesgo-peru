import { clsx } from 'cn/lite'
import { levelLabel, levelsOf, type HazardLevel } from '@/lib/hazard-levels'
import type { ZonedLayerId } from '@/lib/layers'

export const LevelScale = ({ layer, level }: { layer: ZonedLayerId; level: HazardLevel }) => {
  const levels = levelsOf(layer)
  const ends = [levels[0] ?? level, levels.at(-1) ?? level]
  return (
    <div aria-hidden="true" className="mt-4">
      <div className="flex h-4 items-center gap-1">
        {levels.map((step) => (
          <span
            key={step}
            style={{ background: `var(--level-${step})` }}
            className={clsx(
              'flex-1 rounded-full',
              step === level ? 'h-4 animate-stretch ring-3 ring-card' : 'h-2 opacity-45',
            )}
          />
        ))}
      </div>
      <div className="mt-2 flex justify-between text-[13px] text-foreground/75">
        {ends.map((end) => (
          <span key={end}>{levelLabel(layer, end)}</span>
        ))}
      </div>
    </div>
  )
}
