const PUBLISHED = 'Publicable'

const EVENT_GROUPS = new Map([
  ['1100', 'Caída de rocas'],
  ['1200', 'Vuelco'],
  ['1300', 'Deslizamiento'],
  ['1500', 'Huaico o flujo'],
  ['1600', 'Movimiento complejo'],
  ['1700', 'Reptación de suelos'],
])

const EVENT_TYPES = new Map([
  ['1102', 'Caída de rocas'],
  ['1103', 'Derrumbe'],
  ['1502', 'Avalancha de detritos'],
  ['1503', 'Avalancha de rocas'],
  ['1504', 'Huaico'],
  ['1505', 'Flujo de lodo'],
])

export const isPublished = (status: string | null) => status === PUBLISHED

export const landslideType = (codes: string | null) => {
  const [, group = '', type = ''] = codes?.split('|') ?? []
  return EVENT_TYPES.get(type) ?? EVENT_GROUPS.get(group) ?? 'Movimiento en masa'
}
