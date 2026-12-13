import { clsx } from 'cn/lite'
import { levelsOf, type HazardLevel } from '@/lib/hazard-levels'
import { toneOf, type ZonedLayerId } from '@/lib/layers'

type LevelMeterProps = {
  layer: ZonedLayerId
  level: HazardLevel
  animated?: boolean
  className?: string
}

const WIDTH = 19
const HEIGHT = 14
const GAP = 1
const SHORTEST = 5

export const LevelMeter = ({ layer, level, animated = false, className }: LevelMeterProps) => (
  <svg
    aria-hidden="true"
    data-tone={toneOf(layer)}
    viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
    className={clsx(animated && 'meter-grow', className)}
  >
    {levelsOf(layer).map((bar, index, { length }) => {
      const step = (WIDTH + GAP) / length
      const height = SHORTEST + (index * (HEIGHT - SHORTEST)) / (length - 1)
      return (
        <rect
          key={bar}
          x={index * step}
          y={HEIGHT - height}
          width={step - GAP}
          height={height}
          rx="1.2"
          fill={bar <= level ? `var(--level-${level})` : 'var(--meter-off)'}
        />
      )
    })}
  </svg>
)
