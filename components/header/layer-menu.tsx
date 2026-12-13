'use client'

import dynamic from 'next/dynamic'
import { useRef, useState, type ToggleEvent } from 'react'
import { ScrollArea } from '@/components/ui/scroll-area'

export const LAYER_MENU_ID = 'layer-menu'

const loadContent = () => import('./layer-menu-content')

const LayerMenuContent = dynamic(() => loadContent().then((module) => module.LayerMenuContent))

export const preloadLayerMenu = () => void loadContent().catch(() => undefined)

export const LayerMenu = ({ onOpenChange }: { onOpenChange: (open: boolean) => void }) => {
  const menuRef = useRef<HTMLDivElement>(null)
  const [used, setUsed] = useState(false)

  const handleToggle = ({ newState }: ToggleEvent<HTMLDivElement>) => {
    const open = newState === 'open'
    if (open) setUsed(true)
    onOpenChange(open)
  }

  return (
    <div
      ref={menuRef}
      id={LAYER_MENU_ID}
      popover="auto"
      role="dialog"
      aria-label="Todos los mapas"
      onBeforeToggle={handleToggle}
      className="layer-menu flex-col overflow-hidden bg-popover text-popover-foreground shadow-panel open:flex max-lg:mx-auto max-lg:max-w-xl max-lg:rounded-t-4xl lg:w-138 lg:rounded-4xl"
    >
      <ScrollArea className="[--scroll-inset:0.625rem] [--scroll-track:1.25rem] lg:[--scroll-inset:1.25rem]">
        {used && <LayerMenuContent onClose={() => menuRef.current?.hidePopover()} />}
      </ScrollArea>
    </div>
  )
}
