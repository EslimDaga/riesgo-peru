export type GreatEarthquake = {
  position: [number, number]
  magnitude: number
  depth: number
  year: number
  date: string | null
}

const MIN_MAGNITUDE = 7
const MAX_DEPTH = 150
const CORRECTED_MAGNITUDES: ReadonlyMap<string | null, number> = new Map([['1604-11-24', 8.4]])

export const parseCatalogDate = (text: string) => {
  const parts = text.split(/[/-](?=.)/).filter(Boolean)
  const [first = '', month = '', last = ''] = parts
  const [year, day] = first.length === 4 ? [first, last] : [parts.at(-1) ?? '', first]
  const known = [year, month, day].every((part) => /^\d+$/.test(part))
  return {
    year: Number(year),
    date: known ? [year, month.padStart(2, '0'), day.padStart(2, '0')].join('-') : null,
  }
}

const isGreat = ({ magnitude, depth }: GreatEarthquake) =>
  magnitude >= MIN_MAGNITUDE && depth > 0 && depth <= MAX_DEPTH

const correctMagnitude = (record: GreatEarthquake): GreatEarthquake => ({
  ...record,
  magnitude: CORRECTED_MAGNITUDES.get(record.date) ?? record.magnitude,
})

const dayOf = ({ date, year, position }: GreatEarthquake) => date ?? `${year}/${position.join()}`

export const selectGreatEarthquakes = (records: readonly GreatEarthquake[]): GreatEarthquake[] =>
  [...Map.groupBy(records.map(correctMagnitude).filter(isGreat), dayOf).values()]
    .flatMap((sameDay) => sameDay.toSorted((a, b) => b.magnitude - a.magnitude).slice(0, 1))
    .toSorted((a, b) => a.year - b.year)
