import { clsx } from 'cn/lite'
import { LAYER_ART } from '@/lib/layer-art'
import { toneOf, type LayerId } from '@/lib/layers'

type LayerIconProps = { id: LayerId; size?: number; filled?: boolean; className?: string }

export const LayerIcon = ({ id, size = 24, filled = false, className }: LayerIconProps) => {
  const { tones, lines } = LAYER_ART[id]
  return (
    <svg
      aria-hidden="true"
      data-tone={toneOf(id)}
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={clsx('shrink-0 overflow-visible', className)}
    >
      <g
        fill="var(--tone)"
        stroke="none"
        className={clsx(
          'origin-center transition-[opacity,scale] duration-300 ease-spring',
          filled ? 'scale-100 opacity-100' : 'scale-60 opacity-0',
        )}
      >
        {tones.map((path) => (
          <path key={path} d={path} />
        ))}
      </g>
      {lines.map((path) => (
        <path key={path} d={path} />
      ))}
    </svg>
  )
}
