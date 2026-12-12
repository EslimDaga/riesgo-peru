const PUBLISHED = 'Publicable'

const EVENT_TYPES = new Map([
  ['1100', 'Caída de rocas'],
  ['1200', 'Vuelco'],
  ['1300', 'Deslizamiento'],
  ['1500', 'Huaico o flujo'],
  ['1600', 'Movimiento complejo'],
  ['1700', 'Reptación de suelos'],
])

export const isPublished = (status: string | null) => status === PUBLISHED

export const landslideType = (codes: string | null) =>
  EVENT_TYPES.get(codes?.split('|')[1] ?? '') ?? 'Movimiento en masa'
