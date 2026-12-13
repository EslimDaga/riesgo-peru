'use client'

import { ArrowRight01Icon } from '@hugeicons/core-free-icons'
import { LayerIcon } from '@/components/layer-icon'
import { LevelChip } from '@/components/level-chip'
import { Icon } from '@/components/ui/icon'
import type { LayerStatus } from '@/lib/layer-copy'
import { LAYERS, type ZonedLayerId } from '@/lib/layers'
import { useMapStore } from '@/lib/map-store'

type LayerRowProps = { id: ZonedLayerId; status: LayerStatus }

export const LayerRow = ({ id, status: { text, level } }: LayerRowProps) => {
  const selectLayer = useMapStore((state) => state.selectLayer)
  return (
    <li className="border-b last:border-b-0">
      <button
        type="button"
        onClick={() => selectLayer(id)}
        className="group -mx-2 flex min-h-13 w-[calc(100%+1rem)] items-center gap-3 rounded-xl px-2 text-left transition-colors duration-150 hover:bg-secondary"
      >
        <LayerIcon id={id} size={22} filled />
        <span className="shrink-0 text-[15px] font-medium">{LAYERS[id].label}</span>{' '}
        <span className="flex min-w-0 flex-1 justify-end">
          {level ? (
            <LevelChip layer={id} level={level}>
              {text}
            </LevelChip>
          ) : (
            <span className="truncate text-sm text-muted-foreground">{text}</span>
          )}
        </span>
        <Icon
          icon={ArrowRight01Icon}
          size={16}
          className="shrink-0 text-muted-foreground transition-transform duration-300 ease-spring group-hover:translate-x-0.5"
        />
      </button>
    </li>
  )
}
