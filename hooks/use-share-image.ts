import { useQuery } from '@tanstack/react-query'
import { useManifest } from '@/components/app-providers'
import { formatDate, joinNames } from '@/lib/format'
import type { Manifest } from '@/lib/manifest'
import { producersOf, sourcesOf } from '@/lib/manifest-sources'
import type { LayerId } from '@/lib/layers'
import { useMapStore } from '@/lib/map-store'
import { queryClient } from '@/lib/query-client'
import { placeSubject, pointSubject } from '@/lib/share-content'
import { useDistrict, useLayerAnswer } from './use-point-answer'
import { useTheme } from './use-theme'

export type ShareImage = { file: File; url: string; title: string }

const toFileName = (slug: string) =>
  `riesgo-peru-${slug}.png`
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/\s+/g, '-')

const describeSource = (manifest: Manifest, layer: LayerId) => {
  const latest = sourcesOf(manifest, layer)
    .map(({ retrievedAt }) => retrievedAt)
    .toSorted()
    .at(-1)
  const producers = joinNames(producersOf(manifest, layer))
  return `Fuente: ${producers}, ${formatDate(latest ?? '')}. Mapa: © OpenStreetMap`
}

export const useShareImage = () => {
  const manifest = useManifest()
  const theme = useTheme()
  const { layer, place, point, address, opacity } = useMapStore()
  const { data: district } = useDistrict(point)
  const { data: answer } = useLayerAnswer(layer, point)

  const subject =
    point && answer && district !== undefined
      ? pointSubject(layer, { point, address, district, answer })
      : place && !point
        ? placeSubject(layer, place)
        : null

  return useQuery(
    {
      queryKey: ['image', subject?.slug, theme, opacity],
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
            layer,
            opacity,
            outline: point ? null : (place?.outline ?? null),
            revealed: true,
          },
          width: MAP_FRAME.width,
          height: MAP_FRAME.height,
        })
        const source = describeSource(manifest, layer)
        const blob = await composeShareImage(theme, map, { ...subject.content, source })
        map.close()
        const file = new File([blob], toFileName(subject.slug), { type: blob.type })
        return { file, url: URL.createObjectURL(file), title: subject.content.title }
      },
    },
    queryClient,
  )
}
