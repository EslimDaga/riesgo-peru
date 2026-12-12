export const HAZARD_IDS = [
  'flood',
  'landslide',
  'earthquake',
  'fault',
  'volcano',
  'cold',
  'rain',
] as const

export type HazardId = (typeof HAZARD_IDS)[number]
export type ZonedHazardId = Exclude<HazardId, 'fault'>
export type ArchiveId = 'flood' | 'landslide' | 'hazards'

export const ZONED_HAZARD_IDS = [
  'flood',
  'landslide',
  'earthquake',
  'volcano',
  'cold',
  'rain',
] as const satisfies readonly ZonedHazardId[]

export const HAZARD_LABELS: Record<HazardId, string> = {
  flood: 'Inundación',
  landslide: 'Deslizamientos',
  earthquake: 'Sismo y tsunami',
  fault: 'Fallas',
  volcano: 'Volcanes',
  cold: 'Frío',
  rain: 'Lluvias',
}

export const ARCHIVE_OF: Record<HazardId, ArchiveId> = {
  flood: 'flood',
  landslide: 'landslide',
  earthquake: 'hazards',
  fault: 'hazards',
  volcano: 'hazards',
  cold: 'hazards',
  rain: 'hazards',
}

export const hasZones = (id: HazardId): id is ZonedHazardId => id !== 'fault'

export const isHazardId = (value: unknown): value is HazardId =>
  HAZARD_IDS.some((id) => id === value)
