'use client'

import { File01Icon } from '@hugeicons/core-free-icons'
import { useManifest } from '@/components/app-providers'
import { formatDate, joinNames } from '@/lib/format'
import { layersOf, producersOf } from '@/lib/manifest-layers'
import { useMapStore } from '@/lib/map-store'
import { Fact } from './fact'

export const SourceNote = () => {
  const manifest = useManifest()
  const hazard = useMapStore((state) => state.hazard)
  const dates = layersOf(manifest, hazard).map(({ retrievedAt }) => retrievedAt)
  return (
    <Fact icon={File01Icon} title="Fuente">
      {joinNames(producersOf(manifest, hazard))}. Descargado el{' '}
      {formatDate(dates.toSorted().at(-1) ?? '')}. Mapa: © OpenStreetMap. Sitio no oficial: no
      reemplaza una evaluación de riesgo.
    </Fact>
  )
}
