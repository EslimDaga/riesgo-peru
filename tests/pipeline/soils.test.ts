import { describe, expect, it } from 'vitest'
import { isInsideRings } from '../../lib/geometry.ts'
import type { AreaGeometry, BoundingBox } from '../../scripts/normalize/geometry.ts'
import { igpSoil, limaSoil, separateSoils, type SoilArea } from '../../scripts/normalize/soils.ts'

const box = ([west, south, east, north]: BoundingBox): AreaGeometry => ({
  type: 'Polygon',
  coordinates: [
    [
      [west, south],
      [east, south],
      [east, north],
      [west, north],
      [west, south],
    ],
  ],
})

describe('soil names', () => {
  it.each([
    ['Roca', 'rock'],
    ['Suelo Tipo S1 - 2 Rígido', 'firm'],
    ['Suelo Tipo S2 Medianamente rígido', 'medium'],
    ['Suelo Tipo S3 - 1 Blando', 'soft'],
    ['Suelo Tipo S4 Condiciones excepcionales', 'unstable'],
    ['Suelo Tipo S4 - 1 Efectos topográficos', 'slope'],
    ['Suelo Tipo S4 - 2 Flujos de detritos', 'debris'],
    ['Suelo Tipo S4 - 3 Zona inundable', 'floodable'],
    ['Zona con amplificaciones máximas relativas > 2.5 veces', 'amplified'],
    ['Otra', null],
  ])('reads "%s" from IGP', (zone, kind) => {
    expect(igpSoil(zone)).toBe(kind)
  })

  it('reads the five zones of Lima', () => {
    expect(['I', 'II', 'III', 'IV', 'V', 'VI'].map(limaSoil)).toEqual([
      'firm',
      'medium',
      'soft',
      'unstable',
      'fill',
      null,
    ])
  })
})

describe('separateSoils', () => {
  const lima = { producer: 'CISMID-UNI', year: 2025 }
  const igp = { producer: 'IGP', year: 2012 }
  const areas: SoilArea[] = [
    { ...lima, kind: 'firm', geometry: box([0, 0, 10, 10]) },
    { ...igp, kind: 'soft', geometry: box([6, 0, 14, 10]) },
    { ...lima, kind: 'soft', geometry: box([8, 0, 12, 10]) },
  ]

  const soilsAt = (lng: number) =>
    separateSoils(areas)
      .filter(({ shape }) => shape.some((rings) => isInsideRings(lng, 5, rings)))
      .map(({ producer, kind }) => `${producer} ${kind}`)

  it('keeps the most delicate soil where two studies overlap', () => {
    expect(soilsAt(3)).toEqual(['CISMID-UNI firm'])
    expect(soilsAt(7)).toEqual(['IGP soft'])
  })

  it('prefers the newest study when both agree', () => {
    expect(soilsAt(9)).toEqual(['CISMID-UNI soft'])
    expect(soilsAt(13)).toEqual(['IGP soft'])
  })
})
