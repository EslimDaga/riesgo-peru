'use client'

import { Cancel01Icon, File01Icon } from '@hugeicons/core-free-icons'
import { clsx } from 'cn/lite'
import Link from 'next/link'
import { AuthorCredit } from '@/components/author-credit'
import { LayerIcon } from '@/components/layer-icon'
import { NAV_FORWARD } from '@/components/page-transition'
import { Icon } from '@/components/ui/icon'
import { Slider } from '@/components/ui/slider'
import { isFeatured, isZoned, LAYERS, VISIBLE_LAYER_IDS, type LayerId } from '@/lib/layers'
import { useMapStore } from '@/lib/map-store'
import { ShareButton } from './share-button'
import { ThemeToggle } from './theme-toggle'

const MIN_OPACITY = 20

type LayerOptionProps = { id: LayerId; active: boolean; onSelect: () => void }

const LayerOption = ({ id, active, onSelect }: LayerOptionProps) => (
  <button
    type="button"
    aria-pressed={active}
    onClick={onSelect}
    className={clsx(
      'group flex min-w-0 flex-col items-center gap-1.5 rounded-2xl py-1.5 text-center lg:gap-2 lg:px-1 lg:py-2',
      isFeatured(id) && 'lg:hidden',
    )}
  >
    <span
      className={clsx(
        'grid size-13 place-items-center lg:size-14 rounded-full border transition-[scale,background-color,border-color] duration-250 ease-spring group-hover:scale-108 group-hover:bg-brand-soft group-active:scale-94',
        active ? 'border-2 border-brand-ink bg-brand-soft' : 'bg-secondary',
      )}
    >
      <LayerIcon id={id} size={29} filled />
    </span>
    <span
      className={clsx(
        'text-[13px] leading-4.5 wrap-anywhere text-balance max-lg:tracking-tight lg:text-sm',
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
    <div className="pt-3 pb-3 lg:pt-5 max-lg:pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:pb-5">
      <div className="flex items-center justify-between px-2 max-lg:px-3">
        <h2 className="text-sm text-muted-foreground">
          <span className="lg:hidden">Todos los mapas</span>
          <span className="max-lg:hidden">Más mapas</span>
        </h2>
        <button
          type="button"
          aria-label="Cerrar"
          onClick={onClose}
          className="grid size-11 place-items-center rounded-full bg-secondary transition-[scale] duration-200 ease-spring active:scale-90 lg:hidden"
        >
          <Icon icon={Cancel01Icon} size={19} />
        </button>
      </div>
      <div className="mt-1 grid grid-cols-3 lg:mt-2 gap-x-1 gap-y-1 stagger min-[23rem]:grid-cols-4 lg:gap-y-2">
        {VISIBLE_LAYER_IDS.map((id) => (
          <LayerOption key={id} id={id} active={id === layer} onSelect={() => choose(id)} />
        ))}
      </div>
      {isZoned(layer) && <OpacityControl />}
      <div className="mt-3 flex items-center gap-2 border-t pt-3 max-lg:mx-3 lg:hidden">
        <Link
          href="/sources"
          transitionTypes={NAV_FORWARD}
          className="flex h-11 items-center gap-2.5 rounded-full pr-3 pl-1 text-[15px] font-semibold"
        >
          <Icon icon={File01Icon} size={21} />
          Fuentes
        </Link>
        <AuthorCredit className="mr-auto" />
        <ShareButton onShare={onClose} />
        <ThemeToggle />
      </div>
    </div>
  )
}
