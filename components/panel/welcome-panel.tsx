'use client'

import dynamic from 'next/dynamic'
import { useManifest } from '@/components/app-providers'
import { LayerTile } from '@/components/layer-tile'
import { Legend } from '@/components/legend'
import { joinNames } from '@/lib/format'
import { LAYERS, type LayerId } from '@/lib/layers'
import { producersOf } from '@/lib/manifest-sources'
import { useMapStore } from '@/lib/map-store'
import { PanelBody } from './panel-body'
import { SuggestedPlaces } from './suggested-places'

const LatestEarthquakeCard = dynamic(() =>
  import('./latest-earthquake-card').then((module) => module.LatestEarthquakeCard),
)

const LAYERS_WITH_LATEST: readonly LayerId[] = ['earthquake', 'recent-earthquakes']

export const WelcomePanel = () => {
  const manifest = useManifest()
  const layer = useMapStore((state) => state.layer)
  return (
    <PanelBody className="[--scroll-track:1.25rem]">
      <div className="pb-3 md:pt-5 md:pb-4">
        <div className="flex items-center gap-3">
          <LayerTile id={layer} className="md:hidden" />
          <div className="min-w-0">
            <h1 className="text-[19px] leading-6 font-bold tracking-[-0.025em] text-balance md:text-[28px] md:leading-8.5">
              {LAYERS[layer].question}
            </h1>
            <p className="mt-0.5 text-sm text-pretty text-muted-foreground md:mt-2 md:text-base">
              Escribe tu dirección o toca el mapa.
            </p>
          </div>
        </div>
        <div className="max-md:group-data-[size=peek]/sheet:hidden">
          <Legend className="mt-4 max-md:hidden lg:hidden" />
          {LAYERS_WITH_LATEST.includes(layer) && <LatestEarthquakeCard />}
          <SuggestedPlaces />
          <p className="mt-3 border-t pt-4 text-[13px] text-pretty text-muted-foreground">
            Datos de {joinNames(producersOf(manifest, layer))}. Mapa: © Mapbox © OpenStreetMap.
            Sitio no oficial: no reemplaza una evaluación de riesgo.
          </p>
        </div>
      </div>
    </PanelBody>
  )
}
