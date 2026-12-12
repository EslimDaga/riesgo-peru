import { clsx } from 'cn/lite'
import type { HazardLevel } from '@/lib/hazard-levels'
import type { HazardId } from '@/lib/hazards'

type LevelMeterProps = {
  hazard: HazardId
  level: HazardLevel
  animated?: boolean
  className?: string
}

const BARS = [1, 2, 3, 4] as const

export const LevelMeter = ({ hazard, level, animated = false, className }: LevelMeterProps) => (
  <svg
    aria-hidden="true"
    data-hazard={hazard}
    viewBox="0 0 19 14"
    className={clsx(animated && 'meter-grow', className)}
  >
    {BARS.map((bar) => (
      <rect
        key={bar}
        x={(bar - 1) * 5}
        y={12 - bar * 3}
        width="4"
        height={2 + bar * 3}
        rx="1.2"
        fill={bar <= level ? `var(--level-${level})` : 'var(--meter-off)'}
      />
    ))}
  </svg>
)
