'use client'

import dynamic from 'next/dynamic'
import { useManifest } from '@/components/app-providers'
import { Legend } from '@/components/legend'
import { joinNames } from '@/lib/format'
import { HAZARD_QUESTIONS } from '@/lib/hazard-intro'
import { producersOf } from '@/lib/manifest-layers'
import { useMapStore } from '@/lib/map-store'

const LatestEarthquakeCard = dynamic(() =>
  import('./latest-earthquake-card').then((module) => module.LatestEarthquakeCard),
)

export const WelcomePanel = () => {
  const manifest = useManifest()
  const hazard = useMapStore((state) => state.hazard)
  return (
    <div className="pb-5">
      <h1 className="text-[26px] leading-8 font-semibold tracking-tight text-balance">
        {HAZARD_QUESTIONS[hazard]}
      </h1>
      <p className="mt-2 text-base text-pretty text-muted-foreground">
        Busca tu distrito o dirección, o toca el mapa para ver ese punto.
      </p>
      <Legend className="mt-4 lg:hidden" />
      {hazard === 'earthquake' && <LatestEarthquakeCard />}
      <p className="mt-4 border-t pt-3 text-[13px] text-pretty text-muted-foreground">
        Datos de {joinNames(producersOf(manifest, hazard))}. Mapa: © OpenStreetMap. Sitio no
        oficial: no reemplaza una evaluación de riesgo.
      </p>
    </div>
  )
}
