const DAY_MS = 86_400_000

const ZOOM_BY_MAGNITUDE = [
  { minimum: 6, zoom: 3 },
  { minimum: 5.5, zoom: 5 },
  { minimum: 5, zoom: 6 },
] as const

const DEFAULT_ZOOM = 7

const timeOfDay = (clock: string) => {
  const [hours = 0, minutes = 0, seconds = 0] = clock.split(':').map(Number)
  const time = ((hours * 60 + minutes) * 60 + seconds) * 1000
  return Number.isFinite(time) ? Math.round(time) : 0
}

export const toIsoTime = (date: number, clock: string) =>
  new Date(Math.floor(date / DAY_MS) * DAY_MS + timeOfDay(clock)).toISOString()

export const firstVisibleZoom = (magnitude: number) =>
  ZOOM_BY_MAGNITUDE.find(({ minimum }) => magnitude >= minimum)?.zoom ?? DEFAULT_ZOOM
