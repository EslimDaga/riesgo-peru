const LIMA_OFFSET_MS = 5 * 3_600_000
const NO_CLOCK = '00:00:00'
const CORRECTED_MAGNITUDES: ReadonlyMap<string, number> = new Map([['1604-11-24', 8.4]])

const ZOOM_BY_MAGNITUDE = [
  { minimum: 6, zoom: 3 },
  { minimum: 5.5, zoom: 5 },
  { minimum: 5, zoom: 6 },
] as const

const DEFAULT_ZOOM = 7

export type CatalogDate = { year: number; date: string | null }

export const toLimaDay = (time: number) =>
  new Date(time - LIMA_OFFSET_MS).toISOString().slice(0, 'YYYY-MM-DD'.length)

const parseDay = (text: string): CatalogDate => {
  const parts = text.includes('/') ? text.split('/').toReversed() : text.split('-')
  const isKnown = parts.every((part) => /^\d+$/.test(part))
  return {
    year: Number(parts[0]),
    date: isKnown ? parts.map((part) => part.padStart(2, '0')).join('-') : null,
  }
}

export const parseCatalogDate = (text: string, clock: string): CatalogDate => {
  const { year, date } = parseDay(text)
  const time = clock.slice(0, NO_CLOCK.length)
  if (!date || time === NO_CLOCK) return { year, date }
  const day = toLimaDay(Date.parse(`${date}T${time}Z`))
  return { year: Number(day.slice(0, 4)), date: day }
}

export const correctMagnitude = (date: string | null, magnitude: number) =>
  CORRECTED_MAGNITUDES.get(date ?? '') ?? magnitude

export const firstVisibleZoom = (magnitude: number) =>
  ZOOM_BY_MAGNITUDE.find(({ minimum }) => magnitude >= minimum)?.zoom ?? DEFAULT_ZOOM
