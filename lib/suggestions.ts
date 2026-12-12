import { countMarkers, placeStatus } from './hazard-copy.ts'
import type { HazardId } from './hazards.ts'
import { mainLevel } from './level-summary.ts'
import type { PlaceHazard } from './places.ts'

const MIN_SHARE = 10

export const SUGGESTED_DISTRICTS: Record<HazardId, readonly string[]> = {
  flood: ['160101', '240101', '200101', '021801', '110101', '200601', '220901', '200401'],
  landslide: ['150118', '150132', '080101', '090101', '150107', '020101', '050101', '030101'],
  earthquake: ['070101', '150108', '110501', '150122', '230101', '130101', '021801', '020101'],
  fault: ['210504', '040503', '022001', '020101', '180101', '130901', '021201', '080101'],
  volcano: ['040101', '040102', '040106', '040103', '040110', '040109', '040112', '040104'],
  cold: ['040505', '210301', '211101', '210101', '190101', '090101', '120101', '080101'],
  rain: ['160101', '220101', '081304', '220901', '250101', '170101', '100601', '080101'],
}

const highShare = ({ levels }: PlaceHazard) => Math.round((levels?.[2] ?? 0) + (levels?.[3] ?? 0))

const earthquakeReason = ({ levels, tsunami }: PlaceHazard) => {
  const text = levels && mainLevel(levels) === 4 ? 'Muy propenso a sismos' : 'Propenso a sismos'
  return tsunami ? `${text} y con peligro de tsunami` : text
}

export const suggestionReason = (hazard: HazardId, summary: PlaceHazard) => {
  if (hazard === 'earthquake') return earthquakeReason(summary)
  if (hazard === 'cold' || hazard === 'rain' || hazard === 'fault')
    return placeStatus(hazard, summary).text
  const share = highShare(summary)
  return share >= MIN_SHARE
    ? `${share} % de su área en nivel alto o muy alto`
    : (countMarkers(hazard, summary.markers ?? 0) ?? placeStatus(hazard, summary).text)
}
