'use client'

import { clsx } from 'cn/lite'
import { useEffect, useRef } from 'react'
import { HazardIcon } from '@/components/hazard-icon'
import { HAZARD_IDS, HAZARD_LABELS } from '@/lib/hazards'
import { useMapStore } from '@/lib/map-store'

const chipStyles =
  'h-11 rounded-full px-4 text-sm font-semibold transition-[scale,background-color,color] duration-200 ease-spring active:scale-95 max-md:shadow-float'
const tabStyles =
  'md:h-18 md:rounded-none md:border-b-[3px] md:border-transparent md:bg-transparent md:px-0.5'

export const CategoryBar = () => {
  const selected = useMapStore((state) => state.hazard)
  const selectHazard = useMapStore((state) => state.selectHazard)

  const barRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    barRef.current
      ?.querySelector('[aria-pressed="true"]')
      ?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' })
  }, [selected])

  return (
    <div
      ref={barRef}
      role="group"
      aria-label="Peligros"
      className="pointer-events-auto relative flex min-w-0 items-center gap-2 overflow-x-auto scrollbar-none px-4 pb-4 md:mx-auto md:w-fit md:max-w-full md:gap-4 lg:gap-5 xl:gap-6 md:px-0 md:pb-0"
    >
      {HAZARD_IDS.map((id) => {
        const active = id === selected
        return (
          <button
            key={id}
            type="button"
            aria-pressed={active}
            onClick={() => selectHazard(id)}
            className={clsx(
              'flex shrink-0 items-center gap-2 whitespace-nowrap',
              chipStyles,
              tabStyles,
              active
                ? 'icon-wiggle bg-foreground text-card md:tab-underline md:text-foreground'
                : 'bg-card text-foreground md:font-medium md:text-muted-foreground md:hover:text-foreground',
            )}
          >
            <span className="md:max-xl:hidden">
              <HazardIcon id={id} size={22} />
            </span>
            {HAZARD_LABELS[id]}
          </button>
        )
      })}
      <span aria-hidden="true" className="max-md:hidden">
        <span className="tab-indicator" />
      </span>
    </div>
  )
}
