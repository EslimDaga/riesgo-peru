import { distanceInMeters } from './geometry.ts'
import type { HazardLevel } from './hazard-levels.ts'
import type { LayerId } from './layers.ts'
import type { LevelSummary } from './level-summary.ts'
import type { LngLat } from './url-state.ts'

export type PlaceBox = readonly [west: number, south: number, east: number, north: number]

export type Place = { code: string; name: string; detail: string; box: PlaceBox }

export type MissingData = { share: number; districts: number; total: number }

export type LatestCount = { year: number; count: number }

export type PlaceLayer = {
  levels?: LevelSummary | null
  missing?: MissingData
  level?: HazardLevel
  count?: number
  latest?: LatestCount
  blocks?: number
}

export type PlaceProfile = Place & {
  layers: Record<LayerId, PlaceLayer>
  outline: readonly (readonly (readonly [number, number])[])[]
}

export const LIMA: LngLat = { lng: -77.04, lat: -12.05 }

const MAX_RESULTS = 5
const COMMON_NAMES = new Map([
  ['cercado', 'lima'],
  ['chosica', 'lurigancho'],
  ['sjl', 'san juan de lurigancho'],
  ['sjm', 'san juan de miraflores'],
  ['smp', 'san martin de porres'],
  ['surco', 'santiago de surco'],
  ['ves', 'villa el salvador'],
  ['vmt', 'villa maria del triunfo'],
])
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

export const centerOf = ([west, south, east, north]: PlaceBox): LngLat => ({
  lng: (west + east) / 2,
  lat: (south + north) / 2,
})

const findByWords = (places: readonly Place[], query: string, near: LngLat) => {
  const words = query.split(/\s+/)
  return places
    .map((place) => ({
      place,
      name: normalizeText(place.name),
      detail: normalizeText(place.detail),
    }))
    .filter(({ name, detail }) => words.every((word) => `${name} ${detail}`.includes(word)))
    .map(({ place, name }) => ({
      place,
      rank: rankName(name, query),
      distance: distanceInMeters(centerOf(place.box), near),
    }))
    .toSorted(
      (a, b) =>
        a.rank - b.rank || b.place.code.length - a.place.code.length || a.distance - b.distance,
    )
    .map(({ place }) => place)
}

export const searchPlaces = (
  places: readonly Place[],
  text: string,
  near: LngLat = LIMA,
): Place[] => {
  const query = normalizeText(text)
  if (!query) return []
  const queries = [COMMON_NAMES.get(query), query].filter((name) => name !== undefined)
  const found = new Set(queries.flatMap((name) => findByWords(places, name, near)))
  return [...found].slice(0, MAX_RESULTS)
}
