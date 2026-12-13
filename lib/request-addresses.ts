import { withBasePath } from './base-path.ts'
import type { Address } from './address-query.ts'
import type { MapView } from './url-state.ts'

const MIN_LOCAL_ZOOM = 8

const nearbyParams = (view: MapView | null): Record<string, string> =>
  view && view.zoom >= MIN_LOCAL_ZOOM ? { lat: view.lat.toFixed(1), lng: view.lng.toFixed(1) } : {}

export const requestAddresses = async (
  query: string,
  view: MapView | null,
  signal?: AbortSignal,
): Promise<Address[]> => {
  const params = new URLSearchParams({ q: query, ...nearbyParams(view) })
  const response = await fetch(withBasePath(`/api/addresses?${params}`), { signal })
  if (!response.ok) throw new Error(`Address search failed with ${response.status}`)
  return response.json()
}
