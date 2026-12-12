type Reading = { today: number; todayLimit: number; recent: number; recentLimit: number }

export const isAboveLimit = ({ today, todayLimit, recent, recentLimit }: Reading) =>
  (todayLimit > 0 && today >= todayLimit) || (recentLimit > 0 && recent >= recentLimit)

export const toIsoDate = (date: string) => {
  const [day, month, year] = date.split('/')
  if (!day || !month || !year) throw new Error(`Unknown date "${date}"`)
  return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`
}
