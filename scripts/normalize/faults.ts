export type FaultActivity = 'active' | 'possible' | 'quaternary'

const ACTIVITY_LIMITS = [
  { first: 1, last: 9, activity: 'active' },
  { first: 10, last: 14, activity: 'possible' },
  { first: 15, last: 23, activity: 'quaternary' },
  { first: 27, last: 27, activity: 'quaternary' },
] as const

export const faultActivity = (symbol: string): FaultActivity | null => {
  const code = Number(symbol)
  return ACTIVITY_LIMITS.find(({ first, last }) => code >= first && code <= last)?.activity ?? null
}
