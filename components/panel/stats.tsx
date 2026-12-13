import type { ReactNode } from 'react'
import { LayerIcon } from '@/components/layer-icon'
import type { Stat } from '@/lib/layer-copy'
import type { LayerId } from '@/lib/layers'
import { useMapStore } from '@/lib/map-store'

export const VerdictStats = ({ stats }: { stats: readonly Stat[] }) => (
  <dl className="mt-4 grid grid-cols-2 gap-4 border-t border-foreground/12 pt-4">
    {stats.map(({ value, label }) => (
      <div key={label} className="flex flex-col-reverse justify-end">
        <dt className="mt-0.5 text-[13px] leading-4.5 text-pretty text-foreground/75">{label}</dt>
        <dd className="text-xl leading-6 font-bold tabular-nums">{value}</dd>
      </div>
    ))}
  </dl>
)

export const StatTiles = ({ children }: { children: ReactNode }) => (
  <div className="grid grid-cols-2 gap-2.5 [&>:last-child:nth-child(odd)]:col-span-2">
    {children}
  </div>
)

type StatTileProps = { layer: LayerId; stat: Stat }

export const StatTile = ({ layer, stat }: StatTileProps) => {
  const selectLayer = useMapStore((state) => state.selectLayer)
  return (
    <button
      type="button"
      onClick={() => selectLayer(layer)}
      className="rounded-2xl border p-3.5 text-left transition-[scale,background-color] duration-200 ease-spring hover:bg-secondary active:scale-97"
    >
      <LayerIcon id={layer} size={22} filled />
      <span className="mt-2.5 block text-[17px] leading-5.5 font-bold tabular-nums">
        {stat.value}
      </span>
      <span className="mt-0.5 block text-[13px] leading-4.5 text-pretty text-muted-foreground">
        {stat.label}
      </span>
    </button>
  )
}
