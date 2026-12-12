'use client'

import { Cancel01Icon } from '@hugeicons/core-free-icons'
import Link from 'next/link'
import { useId } from 'react'
import { useManifest } from '@/components/app-providers'
import { ThemeToggle } from '@/components/header/theme-toggle'
import { HazardTile } from '@/components/hazard-tile'
import { Icon } from '@/components/ui/icon'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'
import { joinNames } from '@/lib/format'
import { SCALES } from '@/lib/hazard-levels'
import { HAZARD_LABELS, hasZones, type HazardId } from '@/lib/hazards'
import { producersOf } from '@/lib/manifest-layers'
import { useMapStore } from '@/lib/map-store'
import type { LayerId } from '@/lib/url-state'

const MARKER_TITLES: Partial<Record<HazardId, string>> = {
  flood: 'Puntos críticos de ríos',
  landslide: 'Deslizamientos y huaicos registrados',
  earthquake: 'Epicentros',
  fault: 'Fallas geológicas',
  volcano: 'Volcanes',
  rain: 'Estaciones de lluvia',
}

const titleOf = (hazard: HazardId, layer: LayerId) => {
  if (layer === 'zones') return hasZones(hazard) ? SCALES[hazard].caption : undefined
  if (layer === 'tsunami')
    return hazard === 'earthquake' ? 'Distritos con peligro de tsunami' : undefined
  return MARKER_TITLES[hazard]
}

const LayerRow = ({ id, title }: { id: LayerId; title: string }) => {
  const switchId = useId()
  const checked = useMapStore((state) => state.layers.includes(id))
  const toggleLayer = useMapStore((state) => state.toggleLayer)
  return (
    <div className="flex min-h-16 items-center gap-4 border-b">
      <label htmlFor={switchId} className="min-w-0 flex-1 cursor-pointer py-3 text-base leading-5">
        {title}
      </label>
      <Switch id={switchId} checked={checked} onCheckedChange={() => toggleLayer(id)} />
    </div>
  )
}

const OpacitySlider = () => {
  const opacity = useMapStore((state) => state.opacity)
  const setOpacity = useMapStore((state) => state.setOpacity)
  return (
    <div className="pt-4">
      <p className="flex justify-between text-base">
        Opacidad de las zonas
        <span className="text-muted-foreground tabular-nums">{opacity} %</span>
      </p>
      <Slider
        label="Opacidad de las zonas"
        value={[opacity]}
        min={10}
        max={100}
        step={2}
        onValueChange={([value]) => setOpacity(value ?? opacity)}
      />
    </div>
  )
}

export const LayersPanel = ({ open }: { open: boolean }) => {
  const manifest = useManifest()
  const hazard = useMapStore((state) => state.hazard)
  const setPanel = useMapStore((state) => state.setPanel)
  const layers = (['zones', 'markers', 'tsunami'] as const).flatMap((id) => {
    const title = titleOf(hazard, id)
    return title ? [{ id, title }] : []
  })
  return (
    <aside
      hidden={!open}
      aria-label="Capas"
      className="reveal pointer-events-auto absolute inset-x-0 bottom-0 z-20 max-h-[84dvh] overflow-y-auto rounded-t-3xl bg-card px-5 pt-4 pb-5 text-card-foreground shadow-panel md:inset-x-auto md:top-6 md:right-6 md:bottom-auto md:max-h-[calc(100%-3rem)] md:w-92 md:rounded-3xl md:px-6"
    >
      <div className="flex items-center justify-between">
        <h2 className="text-[22px] font-semibold">Capas</h2>
        <button
          type="button"
          aria-label="Cerrar capas"
          onClick={() => setPanel(null)}
          className="-mr-2 grid size-11 place-items-center rounded-full transition-[scale,background-color] duration-200 ease-spring hover:bg-secondary active:scale-90"
        >
          <Icon icon={Cancel01Icon} size={20} />
        </button>
      </div>
      <div key={hazard} className="stagger">
        <h3 className="flex items-center gap-4 pt-2 pb-3">
          <HazardTile id={hazard} />
          <span>
            <span className="block text-base leading-5 font-medium">{HAZARD_LABELS[hazard]}</span>
            <span className="block text-sm text-muted-foreground">
              {joinNames(producersOf(manifest, hazard))}
            </span>
          </span>
        </h3>
        {layers.map((layer) => (
          <LayerRow key={layer.id} {...layer} />
        ))}
        {hasZones(hazard) && <OpacitySlider />}
      </div>
      <div className="mt-2 flex items-center justify-between xl:hidden">
        <Link
          href="/sources"
          prefetch={false}
          className="flex h-11 items-center text-base font-semibold underline underline-offset-4"
        >
          De dónde salen los datos
        </Link>
        <div className="md:hidden">
          <ThemeToggle />
        </div>
      </div>
    </aside>
  )
}
