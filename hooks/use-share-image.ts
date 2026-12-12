import { useQuery } from '@tanstack/react-query'
import { useManifest } from '@/components/app-providers'
import { formatDate, joinNames } from '@/lib/format'
import type { Manifest } from '@/lib/manifest'
import { layersOf, producersOf } from '@/lib/manifest-layers'
import type { HazardId } from '@/lib/hazards'
import { useMapStore } from '@/lib/map-store'
import { queryClient } from '@/lib/query-client'
import { placeSubject, pointSubject } from '@/lib/share-content'
import { useDistrict, useHazardAnswer } from './use-point-answer'
import { useTheme } from './use-theme'

export type ShareImage = { file: File; url: string; title: string }

const toFileName = (slug: string) =>
  `riesgo-peru-${slug}.png`
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/\s+/g, '-')

const describeSource = (manifest: Manifest, hazard: HazardId) => {
  const latest = layersOf(manifest, hazard)
    .map(({ retrievedAt }) => retrievedAt)
    .toSorted()
    .at(-1)
  const producers = joinNames(producersOf(manifest, hazard))
  return `Fuente: ${producers}, ${formatDate(latest ?? '')}. Mapa: © OpenStreetMap`
}

export const useShareImage = () => {
  const manifest = useManifest()
  const theme = useTheme()
  const { hazard, place, point, address, layers, opacity } = useMapStore()
  const { data: district } = useDistrict(point)
  const { data: answer } = useHazardAnswer(hazard, point)

  const subject =
    point && answer && district !== undefined
      ? pointSubject(hazard, { point, address, district, answer })
      : place && !point
        ? placeSubject(hazard, place)
        : null

  return useQuery(
    {
      queryKey: ['image', subject?.slug, theme, layers, opacity],
      enabled: subject !== null,
      gcTime: 0,
      queryFn: async (): Promise<ShareImage> => {
        if (!subject) throw new Error('Nothing is selected')
        const [{ takeMapSnapshot }, { composeShareImage, MAP_FRAME }] = await Promise.all([
          import('@/lib/map-snapshot'),
          import('@/lib/share-image'),
        ])
        const map = await takeMapSnapshot({
          manifest,
          frame: subject.frame,
          style: {
            theme,
            hazard,
            layers,
            opacity,
            outline: point ? null : (place?.outline ?? null),
            revealed: true,
          },
          width: MAP_FRAME.width,
          height: MAP_FRAME.height,
        })
        const source = describeSource(manifest, hazard)
        const blob = await composeShareImage(theme, map, { ...subject.content, source })
        map.close()
        const file = new File([blob], toFileName(subject.slug), { type: blob.type })
        return { file, url: URL.createObjectURL(file), title: subject.content.title }
      },
    },
    queryClient,
  )
}
