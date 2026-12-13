import * as polyclip from 'polyclip-ts'
import { SOIL_LEVELS, type SoilKind } from '../../lib/soils.ts'
import { mergeAreas, snap, type Pieces, type Shape } from './bands.ts'
import { boundingBox, type AreaGeometry, type BoundingBox } from './geometry.ts'

export type SoilStudy = { producer: string; year: number }
export type SoilArea = SoilStudy & { kind: SoilKind; geometry: AreaGeometry }
export type SoilZone = SoilStudy & { kind: SoilKind; shape: Pieces }

const IGP_SOILS: readonly (readonly [pattern: RegExp, kind: SoilKind])[] = [
  [/^Roca/, 'rock'],
  [/Tipo S1/, 'firm'],
  [/Tipo S2/, 'medium'],
  [/Tipo S3/, 'soft'],
  [/Tipo S4 - 1/, 'slope'],
  [/Tipo S4 - 2/, 'debris'],
  [/Tipo S4 - 3/, 'floodable'],
  [/Tipo S4/, 'unstable'],
  [/amplificaciones/, 'amplified'],
]

const LIMA_SOILS = new Map<string, SoilKind>([
  ['I', 'firm'],
  ['II', 'medium'],
  ['III', 'soft'],
  ['IV', 'unstable'],
  ['V', 'fill'],
])

export const igpSoil = (zone: string) =>
  IGP_SOILS.find(([pattern]) => pattern.test(zone))?.[1] ?? null

export const limaSoil = (zone: string) => LIMA_SOILS.get(zone) ?? null

const boxOf = (shape: SoilZone['shape']) => boundingBox(shape.flatMap(([outer = []]) => outer))

const overlap = (a: BoundingBox, b: BoundingBox) =>
  a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3]

const groupKey = ({ producer, year, kind }: SoilArea) => [producer, year, kind].join('/')

const mergeKinds = (areas: readonly SoilArea[]): SoilZone[] =>
  [...Map.groupBy(areas, groupKey).values()].flatMap((same) => {
    const [first] = same
    if (!first) return []
    const { geometry: _geometry, ...study } = first
    return [{ ...study, shape: snap(mergeAreas(same.map(({ geometry }) => geometry))) }]
  })

const byDanger = (a: SoilZone, b: SoilZone) =>
  SOIL_LEVELS[b.kind] - SOIL_LEVELS[a.kind] || b.year - a.year

export const separateSoils = (areas: readonly SoilArea[]): SoilZone[] => {
  const placed: { box: BoundingBox; shape: Shape }[] = []
  return mergeKinds(areas)
    .toSorted(byDanger)
    .flatMap((zone) => {
      const box = boxOf(zone.shape)
      const above = placed.filter((other) => overlap(other.box, box)).map(({ shape }) => shape)
      placed.push({ box, shape: zone.shape })
      const shape = snap(polyclip.difference(zone.shape, ...above))
      return shape.length > 0 ? [{ ...zone, shape }] : []
    })
}
