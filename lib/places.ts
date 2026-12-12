import type { HazardId } from './hazards.ts'
import type { LevelSummary } from './level-summary.ts'

export type PlaceBox = readonly [west: number, south: number, east: number, north: number]

export type Place = { code: string; name: string; detail: string; box: PlaceBox }

export type PlaceHazard = { levels?: LevelSummary | null; markers?: number; tsunami?: number }

export type PlaceProfile = Place & {
  hazards: Record<HazardId, PlaceHazard>
  outline: readonly (readonly (readonly [number, number])[])[]
}

const MAX_RESULTS = 5
const DIACRITICS = /\p{Diacritic}/gu

export const normalizeText = (text: string) =>
  text.normalize('NFD').replace(DIACRITICS, '').toLowerCase().trim()

const rankName = (name: string, query: string) => {
  if (name === query || query.startsWith(`${name} `)) return 0
  if (name.startsWith(query)) return 1
  const [firstWord = query] = query.split(' ')
  if (name.startsWith(firstWord)) return 2
  return name.includes(query) ? 3 : 4
}

export const searchPlaces = (places: readonly Place[], text: string): Place[] => {
  const query = normalizeText(text)
  if (!query) return []
  const words = query.split(/\s+/)
  return places
    .map((place) => ({
      place,
      name: normalizeText(place.name),
      detail: normalizeText(place.detail),
    }))
    .filter(({ name, detail }) => words.every((word) => `${name} ${detail}`.includes(word)))
    .toSorted((a, b) => rankName(a.name, query) - rankName(b.name, query))
    .slice(0, MAX_RESULTS)
    .map(({ place }) => place)
}
