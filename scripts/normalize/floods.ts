const FLOOD_TYPES = new Map([
  ['3100', 'Erosión de ribera'],
  ['3200', 'Inundación de río'],
  ['3300', 'Inundación de laguna'],
  ['3400', 'Inundación por lluvia'],
])

export const floodType = (codes: string | null) =>
  FLOOD_TYPES.get(codes?.split('|')[1] ?? '') ?? null
