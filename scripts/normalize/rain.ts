const ALERT = 1
const VERY_LATE = 4

export const isOnAlert = (control: number) => control === ALERT

export const isTooLate = (control: number) => control === VERY_LATE

export const toIsoDate = (date: string) => {
  const [day, month, year] = date.split('/')
  if (!day || !month || !year) throw new Error(`Unknown date "${date}"`)
  return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`
}
