import { levelLabel, SCALES, type HazardLevel } from './hazard-levels.ts'
import { describeDistrictLevel, describeLatest, placeStatus } from './layer-copy.ts'
import {
  isDistrictLayer,
  isMarkerLayer,
  isZoned,
  type LayerId,
  type ZonedLayerId,
} from './layers.ts'
import { mainLevel } from './level-summary.ts'
import type { PlaceLayer } from './places.ts'

const MIN_SHARE = 10
const MAX_DISTRICTS = 8
const MAX_PER_DEPARTMENT = 2

export const SUGGESTED_DISTRICTS: Partial<Record<LayerId, readonly string[]>> = {
  flood: ['160112', '240101', '110110', '200101', '160101', '240302', '080108', '200401'],
  landslide: ['150118', '150132', '080101', '090101', '150107', '020101', '050101', '030101'],
  earthquake: ['070101', '110501', '040101', '230101', '220101', '021801', '080101', '130101'],
  'building-damage': [
    '150142',
    '150133',
    '070101',
    '150132',
    '150117',
    '150115',
    '150128',
    '070106',
  ],
  'plate-coupling': [
    '150122',
    '040303',
    '230303',
    '200705',
    '040206',
    '110101',
    '040305',
    '110111',
  ],
  'earthquake-districts': [
    '150108',
    '070101',
    '110501',
    '150122',
    '230101',
    '130101',
    '021801',
    '020101',
  ],
  tsunami: ['070101', '150108', '110501', '130104', '021801', '180301', '040201', '150122'],
  fault: ['210504', '040503', '022001', '020101', '180101', '130901', '021201', '080101'],
  volcano: ['040101', '040102', '040106', '040103', '040110', '040109', '040112', '180103'],
  cold: ['040505', '210301', '211101', '210101', '190101', '090101', '120101', '080101'],
  rain: ['160101', '220101', '081304', '220901', '250101', '170101', '100601', '080101'],
}

const departmentOf = (code: string) => code.slice(0, 2)

export const mostMarked = (counts: ReadonlyMap<string, number>) =>
  [...counts]
    .toSorted((a, b) => b[1] - a[1])
    .reduce<string[]>((chosen, [code]) => {
      const neighbors = chosen.filter((other) => departmentOf(other) === departmentOf(code))
      return neighbors.length < MAX_PER_DEPARTMENT ? [...chosen, code] : chosen
    }, [])
    .slice(0, MAX_DISTRICTS)

const highShare = ({ levels }: PlaceLayer, from: HazardLevel) =>
  Math.round((levels ?? []).slice(from - 1).reduce((total, share) => total + share, 0))

const SHARE_NAMES: Partial<Record<LayerId, string>> = {
  flood: 'en nivel alto',
  landslide: 'en nivel alto',
  volcano: 'en peligro volcánico alto',
}

const highLevels = (layer: ZonedLayerId) => (SCALES[layer].levels[4] ? ' o muy alto' : '')

export const suggestionReason = (layer: LayerId, summary: PlaceLayer) => {
  const shaking = layer === 'earthquake' && summary.levels && mainLevel(summary.levels)
  if (shaking) return `Sacudida ${levelLabel('earthquake', shaking).toLowerCase()}`
  if (layer === 'building-damage' && summary.levels)
    return `${highShare(summary, 4)} % de sus manzanas en nivel IV o V`
  const share = highShare(summary, 3)
  const name = SHARE_NAMES[layer]
  if (name && isZoned(layer) && share >= MIN_SHARE)
    return `${share} % de su área ${name}${highLevels(layer)}`
  if (isMarkerLayer(layer) && summary.latest) return describeLatest(layer, summary.latest)
  const { text } = placeStatus(layer, summary)
  return isDistrictLayer(layer) && summary.level ? describeDistrictLevel(layer, text) : text
}
