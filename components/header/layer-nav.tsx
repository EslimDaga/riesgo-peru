'use client'

import { ArrowDown01Icon } from '@hugeicons/core-free-icons'
import { clsx } from 'cn/lite'
import { useEffect, useRef, useState, type ComponentProps } from 'react'
import { LayerIcon } from '@/components/layer-icon'
import { Icon } from '@/components/ui/icon'
import { FEATURED_LAYER_IDS, isFeatured, LAYERS, type LayerId } from '@/lib/layers'
import { useMapStore } from '@/lib/map-store'
import { DotsIcon } from './dots-icon'
import { LAYER_MENU_ID, LayerMenu, preloadLayerMenu } from './layer-menu'

type NavPillProps = ComponentProps<'button'> & { active: boolean }

const NavPill = ({ active, className, ...props }: NavPillProps) => (
  <button
    type="button"
    className={clsx(
      'relative z-1 flex h-11 shrink-0 items-center gap-2.5 rounded-full px-4 text-[15px] whitespace-nowrap transition-[scale,color,background-color] duration-200 ease-spring active:scale-95 max-md:gap-2 max-md:px-3.5 max-md:text-sm max-md:shadow-float xl:px-5',
      active
        ? 'nav-active icon-wiggle font-semibold text-brand-ink max-md:bg-brand-soft!'
        : 'font-medium text-muted-foreground hover:bg-secondary hover:text-foreground max-md:bg-card max-md:text-foreground',
      className,
    )}
    {...props}
  />
)

type LayerPillProps = { id: LayerId; active: boolean }

const LayerPill = ({ id, active }: LayerPillProps) => {
  const selectLayer = useMapStore((state) => state.selectLayer)
  return (
    <NavPill
      active={active}
      aria-pressed={active}
      data-active={active ? '' : undefined}
      onClick={() => selectLayer(id)}
    >
      <LayerIcon
        id={id}
        size={21}
        filled={active}
        className={clsx(!active && 'lg:max-xl:hidden')}
      />
      {LAYERS[id].label}
    </NavPill>
  )
}

export const LayerNav = () => {
  const layer = useMapStore((state) => state.layer)
  const [menuOpen, setMenuOpen] = useState(false)
  const listRef = useRef<HTMLDivElement>(null)
  const featured = isFeatured(layer)

  useEffect(() => {
    listRef.current
      ?.querySelector('[data-active]')
      ?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' })
  }, [layer])

  const menuTrigger = {
    popoverTarget: LAYER_MENU_ID,
    onPointerEnter: preloadLayerMenu,
    onFocus: preloadLayerMenu,
  }

  return (
    <div className="pointer-events-auto flex min-w-0 items-center max-md:col-span-2 max-md:-mx-3 md:justify-end lg:justify-center">
      <div
        ref={listRef}
        role="group"
        aria-label="Mapas"
        className="relative flex min-w-0 items-center scrollbar-none overflow-x-auto max-md:flex-1 max-md:gap-2 max-md:px-3 max-md:py-2 md:scroll-fade-x lg:gap-1"
      >
        {FEATURED_LAYER_IDS.map((id) => (
          <LayerPill key={id} id={id} active={id === layer} />
        ))}
        <NavPill
          active={!featured}
          data-active={featured ? undefined : ''}
          className={clsx('menu-anchor', featured && 'max-lg:hidden')}
          {...menuTrigger}
        >
          {featured ? (
            <>
              <DotsIcon className="lg:max-xl:hidden" />
              Más
            </>
          ) : (
            <>
              <LayerIcon id={layer} size={23} filled />
              {LAYERS[layer].label}
            </>
          )}
          <Icon
            icon={ArrowDown01Icon}
            size={17}
            strokeWidth={2.2}
            className={clsx(
              'transition-transform duration-300 ease-spring',
              menuOpen && 'rotate-180',
            )}
          />
        </NavPill>
        <span aria-hidden="true" className="nav-indicator max-md:hidden!" />
      </div>
      <button
        type="button"
        aria-label="Todos los mapas"
        className="grid size-11 shrink-0 place-items-center rounded-full bg-secondary transition-[scale] duration-200 ease-spring active:scale-90 max-md:hidden md:ml-2 lg:hidden"
        {...menuTrigger}
      >
        <DotsIcon />
      </button>
      <LayerMenu onOpenChange={setMenuOpen} />
    </div>
  )
}
