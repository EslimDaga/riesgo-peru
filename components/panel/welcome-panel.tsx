'use client'

import dynamic from 'next/dynamic'
import { useManifest } from '@/components/app-providers'
import { Legend } from '@/components/legend'
import { joinNames } from '@/lib/format'
import { HAZARD_QUESTIONS } from '@/lib/hazard-intro'
import { producersOf } from '@/lib/manifest-layers'
import { useMapStore } from '@/lib/map-store'
import { SuggestedPlaces } from './suggested-places'

const LatestEarthquakeCard = dynamic(() =>
  import('./latest-earthquake-card').then((module) => module.LatestEarthquakeCard),
)

export const WelcomePanel = () => {
  const manifest = useManifest()
  const hazard = useMapStore((state) => state.hazard)
  return (
    <div className="pb-5">
      <h1 className="text-[23px] leading-7.5 md:text-[28px] md:leading-8.5 font-bold tracking-[-0.025em] text-balance">
        {HAZARD_QUESTIONS[hazard]}
      </h1>
      <p className="mt-1 text-base md:mt-2 text-pretty text-muted-foreground">
        Escribe tu dirección o toca el mapa.
      </p>
      <Legend className="mt-3 lg:hidden" />
      {hazard === 'earthquake' && <LatestEarthquakeCard />}
      <SuggestedPlaces />
      <p className="mt-3 border-t pt-4 text-[13px] text-pretty text-muted-foreground">
        Datos de {joinNames(producersOf(manifest, hazard))}. Mapa: © OpenStreetMap. Sitio no
        oficial: no reemplaza una evaluación de riesgo.
      </p>
    </div>
  )
}
