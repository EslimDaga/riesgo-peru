'use client'

import dynamic from 'next/dynamic'
import { useManifest } from '@/components/app-providers'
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
      <div className="pb-4 md:pt-5">
        <h1 className="text-[23px] leading-7.5 md:text-[28px] md:leading-8.5 font-bold tracking-[-0.025em] text-balance">
          {LAYERS[layer].question}
        </h1>
        <p className="mt-1 text-base md:mt-2 text-pretty text-muted-foreground">
          Escribe tu dirección o toca el mapa.
        </p>
        <Legend className="mt-3 lg:hidden" />
        {LAYERS_WITH_LATEST.includes(layer) && <LatestEarthquakeCard />}
        <SuggestedPlaces />
        <p className="mt-3 border-t pt-4 text-[13px] text-pretty text-muted-foreground">
          Datos de {joinNames(producersOf(manifest, layer))}. Mapa: © OpenStreetMap. Sitio no
          oficial: no reemplaza una evaluación de riesgo.
        </p>
      </div>
    </PanelBody>
  )
}
