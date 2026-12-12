import { clsx } from 'cn/lite'
import { useId } from 'react'

const PIN =
  'M16 1.8c-6.700 0-12 5.200-12 11.800 0 7.300 7 12.800 10.300 16a2.450 2.450 0 0 0 3.400 0C21 26.400 28 20.900 28 13.600 28 7 22.700 1.800 16 1.800Z'

const BANDS = [
  {
    color: 'var(--brand-medium)',
    path: 'M0 13.500c4 0 5-5 9.500-5s6 5.500 10.500 5.500 5-3.500 12-3.500V32H0Z',
  },
  {
    color: 'var(--brand-high)',
    path: 'M0 19c4 0 5-4 9.500-4s6 4.500 10.500 4.500 5-3 12-3V32H0Z',
  },
  {
    color: 'var(--brand-very-high)',
    path: 'M0 24.500c4 0 5-3 9.500-3s6 3.500 10.500 3.500 5-2 12-2V32H0Z',
  },
]

const BrandMark = ({ className }: { className?: string }) => {
  const clipId = useId()
  return (
    <svg aria-hidden="true" viewBox="3 1 26 30" className={className}>
      <clipPath id={clipId}>
        <path d={PIN} />
      </clipPath>
      <g clipPath={`url(#${clipId})`}>
        <path fill="var(--primary)" d="M0 0h32v32H0Z" />
        {BANDS.map(({ color, path }) => (
          <path key={path} fill={color} d={path} />
        ))}
      </g>
    </svg>
  )
}

export const Brand = ({ compact = false }: { compact?: boolean }) => (
  <span className="flex items-center gap-2 text-primary">
    <BrandMark className="h-9 w-auto" />
    <span
      className={clsx(
        'text-[23px] leading-none font-extrabold tracking-[-0.045em]',
        compact && 'max-lg:hidden',
      )}
    >
      riesgo perú
    </span>
  </span>
)
