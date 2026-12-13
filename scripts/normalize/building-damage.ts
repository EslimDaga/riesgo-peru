import type { HazardLevel } from '../../lib/hazard-levels.ts'
import type { AreaGeometry } from './geometry.ts'

export type Study = { code: string; year: number }
export type PaintedBlock = { geometry: AreaGeometry; level: HazardLevel; study: Study }

const DAMAGE_LEVELS = new Map<string, HazardLevel>([
  ['I', 1],
  ['II', 2],
  ['III', 3],
  ['IV', 4],
  ['V', 5],
])

const STUDIED_DISTRICTS = new Map([
  ['ANCON', '150102'],
  ['ATE VITARTE', '150103'],
  ['BARRANCO', '150104'],
  ['BELLAVISTA', '070102'],
  ['BREÑA', '150105'],
  ['CARABAYLLO', '150106'],
  ['CARMEN DE LA LEGUA', '070103'],
  ['CERCADO DE LIMA', '150101'],
  ['CERCADO DEL CALLAO', '070101'],
  ['CHACLACAYO', '150107'],
  ['CHORRILLOS', '150108'],
  ['CIENEGUILLA', '150109'],
  ['COMAS', '150110'],
  ['EL AGUSTINO', '150111'],
  ['INDEPENDENCIA', '150112'],
  ['JESUS MARIA', '150113'],
  ['LA MOLINA', '150114'],
  ['LA PERLA', '070104'],
  ['LA PUNTA', '070105'],
  ['LA VICTORIA', '150115'],
  ['LINCE', '150116'],
  ['LOS OLIVOS', '150117'],
  ['LURIGANCHO CHOSICA', '150118'],
  ['LURIN', '150119'],
  ['MAGDALENA', '150120'],
  ['MIRAFLORES', '150122'],
  ['PACHACAMAC', '150123'],
  ['PUCUSANA', '150124'],
  ['PUEBLO LIBRE', '150121'],
  ['PUENTE PIEDRA', '150125'],
  ['PUNTA HERMOSA', '150126'],
  ['PUNTA NEGRA', '150127'],
  ['RIMAC', '150128'],
  ['SAN BARTOLO', '150129'],
  ['SAN BORJA', '150130'],
  ['SAN ISIDRO', '150131'],
  ['SAN JUAN DE LURIGANCHO', '150132'],
  ['SAN JUAN DE MIRAFLORES', '150133'],
  ['SAN LUIS', '150134'],
  ['SAN MARTIN DE PORRES', '150135'],
  ['SAN MIGUEL', '150136'],
  ['SANTA ANITA', '150137'],
  ['SANTA MARIA DEL MAR', '150138'],
  ['SANTA ROSA', '150139'],
  ['SANTIAGO DE SURCO', '150140'],
  ['SURQUILLO', '150141'],
  ['VENTANILLA', '070106'],
  ['VILLA EL SALVADOR', '150142'],
  ['VILLA MARIA DEL TRIUNFO', '150143'],
])

const STUDY_TITLE = /^(.+?)(?: \d)? - (\d{4})$/
const ACUTE_ACCENT = /́/g

const withoutAccents = (text: string) =>
  text.normalize('NFD').replace(ACUTE_ACCENT, '').normalize('NFC')

export const damageLevel = (zone: string) => DAMAGE_LEVELS.get(zone) ?? null

export const readStudy = (title: string): Study => {
  const [, name = '', year = ''] = STUDY_TITLE.exec(withoutAccents(title.trim())) ?? []
  const code = STUDIED_DISTRICTS.get(name)
  if (!code) throw new Error(`Unknown study "${title}"`)
  return { code, year: Number(year) }
}

export const keepLastPainted = (blocks: readonly PaintedBlock[]): PaintedBlock[] => {
  const visible = new Map<string, PaintedBlock>()
  for (const block of blocks) {
    const shape = JSON.stringify(block.geometry.coordinates)
    visible.delete(shape)
    visible.set(shape, block)
  }
  return [...visible.values()]
}
