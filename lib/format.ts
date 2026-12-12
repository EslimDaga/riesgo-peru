const KILOMETER = 1000
const DISTANCE_STEP = 10

const decimalFormat = new Intl.NumberFormat('es-PE', { maximumFractionDigits: 1 })
const countFormat = new Intl.NumberFormat('es-PE')
const dateFormat = new Intl.DateTimeFormat('es-PE', { dateStyle: 'medium', timeZone: 'UTC' })
const listFormat = new Intl.ListFormat('es')
const limaTimeFormat = new Intl.DateTimeFormat('es-PE', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'America/Lima',
})

export const formatDecimal = (value: number) => decimalFormat.format(value)

export const formatCount = (value: number) => countFormat.format(value)

export const formatDate = (isoDate: string) => dateFormat.format(new Date(isoDate))

export const formatLimaTime = (isoTime: string) => limaTimeFormat.format(new Date(isoTime))

export const formatDistance = (meters: number) => {
  if (meters >= KILOMETER) return `${formatDecimal(meters / KILOMETER)} km`
  const rounded = Math.round(meters / DISTANCE_STEP) * DISTANCE_STEP
  return rounded < DISTANCE_STEP ? `menos de ${DISTANCE_STEP} m` : `${rounded} m`
}

export const joinNames = (names: readonly string[]) => listFormat.format(names)
