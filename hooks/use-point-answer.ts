import { skipToken, useQuery } from '@tanstack/react-query'
import { useManifest } from '@/components/app-providers'
import type { HazardId } from '@/lib/hazards'
import { queryClient } from '@/lib/query-client'
import type { LngLat } from '@/lib/url-state'

const loadArchives = () => import('@/lib/archives')

export const useZoneAnswer = (hazard: HazardId, point: LngLat) => {
  const { files } = useManifest()
  return useQuery(
    {
      queryKey: ['zone', hazard, point.lng, point.lat],
      queryFn: async () => (await loadArchives()).readZone(files, hazard, point),
    },
    queryClient,
  )
}

export const useHazardAnswer = (hazard: HazardId, point: LngLat | null) => {
  const { files } = useManifest()
  return useQuery(
    {
      queryKey: ['hazard', hazard, point?.lng, point?.lat],
      queryFn: point
        ? async () => (await loadArchives()).readHazard(files, hazard, point)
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
