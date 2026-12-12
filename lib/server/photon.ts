import { z } from 'zod'
import type { LngLat } from '../url-state.ts'

const SEARCH_URL = 'https://photon.komoot.io/api/'
const PERU_BOX = '-81.5,-18.5,-68.5,0.1'
const CACHE_SECONDS = 86_400
const TIMEOUT_MS = 6000
const BIAS_ZOOM = '12'
const BIAS_SCALE = '0.4'

const textField = z.string().optional()

const responseSchema = z.object({
  features: z.array(
    z.object({
      geometry: z.object({ coordinates: z.tuple([z.number(), z.number()]) }),
      properties: z.object({
        countrycode: textField,
        name: textField,
        street: textField,
        housenumber: textField,
        district: textField,
        locality: textField,
        city: textField,
        county: textField,
        state: textField,
      }),
    }),
  ),
})

export type PhotonPlace = z.infer<typeof responseSchema>['features'][number]['properties'] & LngLat

type PhotonSearch = { text: string; near: LngLat; limit: number; layer?: 'street' | 'house' }

export const parsePhoton = (payload: unknown): PhotonPlace[] =>
  responseSchema
    .parse(payload)
    .features.map(({ geometry, properties }) => ({
      ...properties,
      lng: geometry.coordinates[0],
      lat: geometry.coordinates[1],
    }))
    .filter(({ countrycode }) => countrycode === 'PE')

export const searchPhoton = async ({ text, near, limit, layer }: PhotonSearch) => {
  const params = new URLSearchParams({
    q: text,
    bbox: PERU_BOX,
    limit: String(limit),
    lat: String(near.lat),
    lon: String(near.lng),
    zoom: BIAS_ZOOM,
    location_bias_scale: BIAS_SCALE,
    ...(layer && { layer }),
  })
  const response = await fetch(`${SEARCH_URL}?${params}`, {
    headers: { 'User-Agent': 'hazard-map/0.1' },
    signal: AbortSignal.timeout(TIMEOUT_MS),
    next: { revalidate: CACHE_SECONDS },
  })
  if (!response.ok) throw new Error(`Address search failed with ${response.status}`)
  return parsePhoton(await response.json())
}
