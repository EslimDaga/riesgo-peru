'use client'

import type { ReactNode } from 'react'
import { HazardTile } from '@/components/hazard-tile'
import { LevelMeter } from '@/components/level-meter'
import { ListRow } from '@/components/ui/list-row'
import type { HazardStatus } from '@/lib/hazard-copy'
import { HAZARD_IDS, HAZARD_LABELS, type HazardId } from '@/lib/hazards'
import { useMapStore } from '@/lib/map-store'

export const HazardRow = ({ id, status }: { id: HazardId; status: HazardStatus }) => {
  const selectHazard = useMapStore((state) => state.selectHazard)
  return (
    <ListRow
      icon={<HazardTile id={id} />}
      title={HAZARD_LABELS[id]}
      detail={status.text}
      trailing={
        status.level && <LevelMeter hazard={id} level={status.level} className="h-4.5 w-6" />
      }
      onSelect={() => selectHazard(id)}
    />
  )
}

type OtherHazardsProps = { title: string; children: (hazard: HazardId) => ReactNode }

export const OtherHazards = ({ title, children }: OtherHazardsProps) => {
  const selected = useMapStore((state) => state.hazard)
  return (
    <section className="border-t pt-5">
      <h2 className="text-[22px] leading-6.5 font-semibold">{title}</h2>
      <div className="-mx-3 mt-2 mb-4">
        {HAZARD_IDS.filter((id) => id !== selected).map(children)}
      </div>
    </section>
  )
}
