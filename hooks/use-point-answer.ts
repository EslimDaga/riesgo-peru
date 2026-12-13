import { skipToken, useQuery } from '@tanstack/react-query'
import { useManifest } from '@/components/app-providers'
import type { LayerId } from '@/lib/layers'
import type { NearbyMarker } from '@/lib/point-query'
import { queryClient } from '@/lib/query-client'
import type { LngLat } from '@/lib/url-state'

const loadArchives = () => import('@/lib/archives')

export const useZoneAnswer = (layer: LayerId, point: LngLat) => {
  const { files } = useManifest()
  return useQuery(
    {
      queryKey: ['zone', layer, point.lng, point.lat],
      queryFn: async () => (await loadArchives()).readZone(files, layer, point),
    },
    queryClient,
  )
}

export const useLayerAnswer = (layer: LayerId, point: LngLat | null) => {
  const { files } = useManifest()
  return useQuery(
    {
      queryKey: ['layer', layer, point?.lng, point?.lat],
      queryFn: point
        ? async () => (await loadArchives()).readLayerAnswer(files, layer, point)
        : skipToken,
    },
    queryClient,
  )
}

export const useDistrict = (point: LngLat | null) => {
  const { files } = useManifest()
  return useQuery(
    {
      queryKey: ['district', point?.lng, point?.lat],
      queryFn: point ? async () => (await loadArchives()).readDistrict(files, point) : skipToken,
    },
    queryClient,
  )
}

export const useMarkerDetails = (marker: NearbyMarker | undefined) => {
  const { files } = useManifest()
  return useQuery(
    {
      queryKey: ['details', marker?.layer, marker?.position, marker?.details],
      queryFn: marker
        ? async () => (await loadArchives()).readMarkerDetails(files, marker)
        : skipToken,
    },
    queryClient,
  )
}
