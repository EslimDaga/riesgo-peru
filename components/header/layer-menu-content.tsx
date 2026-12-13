'use client'

import { File01Icon } from '@hugeicons/core-free-icons'
import { clsx } from 'cn/lite'
import Link from 'next/link'
import { LayerIcon } from '@/components/layer-icon'
import { Icon } from '@/components/ui/icon'
import { Slider } from '@/components/ui/slider'
import { isZoned, LAYER_IDS, LAYERS, type LayerId } from '@/lib/layers'
import { useMapStore } from '@/lib/map-store'
import { ThemeToggle } from './theme-toggle'

const MIN_OPACITY = 20

type LayerOptionProps = { id: LayerId; active: boolean; onSelect: () => void }

const LayerOption = ({ id, active, onSelect }: LayerOptionProps) => (
  <button
    type="button"
    aria-pressed={active}
    onClick={onSelect}
    className="group flex flex-col items-center gap-2 rounded-2xl py-2 text-center lg:px-1"
  >
    <span
      className={clsx(
        'grid size-14 place-items-center rounded-full border transition-[scale,background-color,border-color] duration-250 ease-spring group-hover:scale-108 group-hover:bg-brand-soft group-active:scale-94',
        active ? 'border-2 border-brand-ink bg-brand-soft' : 'bg-secondary',
      )}
    >
      <LayerIcon id={id} size={29} filled />
    </span>
    <span
      className={clsx(
        'text-[13px] leading-4.5 text-balance max-lg:tracking-tight lg:text-sm',
        active && 'font-semibold',
      )}
    >
      {LAYERS[id].label}
    </span>
  </button>
)

const OpacityControl = () => {
  const opacity = useMapStore((state) => state.opacity)
  const setOpacity = useMapStore((state) => state.setOpacity)
  return (
    <div className="mt-3 flex items-center gap-5 border-t pt-3 max-lg:mx-3">
      <span className="shrink-0 text-sm text-muted-foreground">Intensidad del color</span>
      <Slider
        label="Intensidad del color"
        min={MIN_OPACITY}
        max={100}
        step={5}
        value={[opacity]}
        onValueChange={([next]) => next !== undefined && setOpacity(next)}
      />
      <span className="w-11 shrink-0 text-right text-sm font-semibold tabular-nums">
        {opacity} %
      </span>
    </div>
  )
}

export const LayerMenuContent = ({ onClose }: { onClose: () => void }) => {
  const layer = useMapStore((state) => state.layer)
  const selectLayer = useMapStore((state) => state.selectLayer)
  const choose = (id: LayerId) => {
    selectLayer(id)
    onClose()
  }
  return (
    <div className="py-5 max-lg:pb-[max(1.25rem,env(safe-area-inset-bottom))]">
      <h2 className="px-2 text-sm text-muted-foreground max-lg:px-3">Todos los mapas</h2>
      <div className="mt-2 grid grid-cols-4 gap-x-1 gap-y-2 stagger">
        {LAYER_IDS.map((id) => (
          <LayerOption key={id} id={id} active={id === layer} onSelect={() => choose(id)} />
        ))}
      </div>
      {isZoned(layer) && <OpacityControl />}
      <div className="mt-3 flex items-center justify-between border-t pt-3 max-lg:mx-3 lg:hidden">
        <Link
          href="/sources"
          prefetch={false}
          className="flex h-12 items-center gap-3 px-2 text-[15px] font-semibold"
        >
          <Icon icon={File01Icon} size={21} />
          Fuentes
        </Link>
        <ThemeToggle />
      </div>
    </div>
  )
}
