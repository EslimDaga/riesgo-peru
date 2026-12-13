export type CriticalDetails = {
  measures: string | null
  homes: number
  families: number
  danger: string | null
  link: string | null
}

export type CriticalRecord = {
  position: [number, number]
  year: number | null
  sector: string | null
  river: string | null
  details: CriticalDetails
}

export type CriticalPoint = Omit<CriticalRecord, 'year'> & { years: string | null }

const PRECISION = 5

const locationKey = ({ position }: CriticalRecord) =>
  position.map((value) => value.toFixed(PRECISION)).join()

const formatYears = (records: readonly CriticalRecord[]) => {
  const years = records.flatMap(({ year }) => year ?? []).toSorted((a, b) => a - b)
  const first = years.at(0)
  const last = years.at(-1)
  if (first === undefined || last === undefined) return null
  return first === last ? String(first) : `${first}-${last}`
}

const latestValue = (records: readonly CriticalRecord[], field: 'sector' | 'river') =>
  records.find((record) => record[field])?.[field] ?? null

const mergeRecords = (records: readonly CriticalRecord[]): CriticalPoint[] => {
  const newestFirst = records.toSorted((a, b) => (b.year ?? 0) - (a.year ?? 0))
  const [newest] = newestFirst
  if (!newest) return []
  return [
    {
      position: newest.position,
      sector: latestValue(newestFirst, 'sector'),
      river: latestValue(newestFirst, 'river'),
      years: formatYears(records),
      details: newest.details,
    },
  ]
}

export const groupCriticalPoints = (records: readonly CriticalRecord[]): CriticalPoint[] =>
  [...Map.groupBy(records, locationKey).values()].flatMap(mergeRecords)
