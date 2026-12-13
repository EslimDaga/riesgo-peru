import { withBasePath } from './base-path'
import { placeProfileUrl } from './data-url'
import type { Place, PlaceProfile } from './places'

const requestJson = async <T>(path: string): Promise<T> => {
  const response = await fetch(path)
  if (!response.ok) throw new Error(`${path} failed with ${response.status}`)
  return response.json()
}

let pending: Promise<Place[]> | null = null

export const loadPlaces = () => {
  pending ??= requestJson<Place[]>(withBasePath('/places.json')).catch((error: unknown) => {
    pending = null
    throw error
  })
  return pending
}

const profiles = new Map<string, Promise<PlaceProfile>>()

export const loadPlaceProfile = (code: string) => {
  const pendingProfile = profiles.get(code) ?? requestJson<PlaceProfile>(placeProfileUrl(code))
  profiles.set(code, pendingProfile)
  pendingProfile.catch(() => profiles.delete(code))
  return pendingProfile
}
