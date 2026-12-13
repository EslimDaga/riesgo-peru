import type { CatalogDate } from './earthquakes.ts'

export type CatalogEarthquake = CatalogDate & {
  position: [number, number]
  magnitude: number
  depth: number
}

const MIN_MAGNITUDE = 7
const MAX_DEPTH = 150

const isGreat = ({ magnitude, depth }: CatalogEarthquake) =>
  magnitude >= MIN_MAGNITUDE && depth > 0 && depth <= MAX_DEPTH

const dayOf = ({ date, year, position }: CatalogEarthquake) => date ?? `${year}/${position.join()}`

export const selectGreatEarthquakes = (
  records: readonly CatalogEarthquake[],
): CatalogEarthquake[] =>
  [...Map.groupBy(records.filter(isGreat), dayOf).values()]
    .flatMap((sameDay) => sameDay.toSorted((a, b) => b.magnitude - a.magnitude).slice(0, 1))
    .toSorted((a, b) => a.year - b.year)
