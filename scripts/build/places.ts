import { mkdir, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { BASE_LEVELS, type HazardLevel } from '../../lib/hazard-levels.ts'
import type { HazardId } from '../../lib/hazards.ts'
import {
  isDistrictLayer,
  isMarkerLayer,
  LAYER_IDS,
  type DistrictLayerId,
  type LayerId,
  type MarkedLayerId,
} from '../../lib/layers.ts'
import type { Place, PlaceLayer, PlaceProfile } from '../../lib/places.ts'
import { PLACES_PATH, PROFILES_DIR } from '../lib/paths.ts'
import { boundingBox, outerPoints, type AreaGeometry } from '../normalize/geometry.ts'
import {
  isMissingUnder,
  missingUnder,
  sumLevelCounts,
  summarizeLevels,
  sumUnder,
} from '../normalize/level-summary.ts'
import type { Area, Areas } from './areas.ts'
import type { DistrictLevels } from './hazards/source.ts'
import { buildOutline } from './outline.ts'

export type AreaCounts = {
  levels: ReadonlyMap<string, readonly number[]>
  gaps: ReadonlySet<string>
}

export type LayerMarkers = {
  counts: ReadonlyMap<string, number>
  latest: { year: number; counts: ReadonlyMap<string, number> } | null
}

export type AllCounts = {
  areas: ReadonlyMap<HazardId, AreaCounts>
  markers: ReadonlyMap<MarkedLayerId, LayerMarkers>
  districts: DistrictLevels
  blocks: ReadonlyMap<string, readonly number[]>
}

const COORDINATE_FACTOR = 10_000
const DISTRICT_CODE_LENGTH = 6

const round = (value: number) => Math.round(value * COORDINATE_FACTOR) / COORDINATE_FACTOR

const roundedBox = (geometry: AreaGeometry): Place['box'] => {
  const [west, south, east, north] = boundingBox(outerPoints(geometry))
  return [round(west), round(south), round(east), round(north)]
}

const summarizeZones = (code: string, { levels, gaps }: AreaCounts): PlaceLayer => {
  if (isMissingUnder(levels.keys(), gaps, code)) return { levels: null }
  const missing = missingUnder(levels, gaps, code)
  return { levels: summarizeLevels(sumLevelCounts(levels, code)), ...(missing && { missing }) }
}

const summarizeMarkers = (code: string, markers: LayerMarkers | undefined): PlaceLayer => {
  if (!markers) return { count: 0 }
  const { counts, latest } = markers
  const count = sumUnder(counts, code)
  if (!latest || count === 0) return { count }
  return { count, latest: { year: latest.year, count: sumUnder(latest.counts, code) } }
}

const summarizeRegion = (
  layer: DistrictLayerId,
  code: string,
  levels: ReadonlyMap<string, HazardLevel>,
): PlaceLayer => {
  const inside = [...levels].filter(([district]) => district.startsWith(code))
  if (layer === 'tsunami') return { count: inside.length }
  const counts = [0, ...BASE_LEVELS].map(
    (level) => inside.filter(([, found]) => found === level).length,
  )
  return { levels: summarizeLevels(counts) }
}

const summarizeDistrictLayer = (
  layer: DistrictLayerId,
  code: string,
  districts: DistrictLevels,
): PlaceLayer => {
  const levels = districts.get(layer) ?? new Map<string, HazardLevel>()
  if (code.length < DISTRICT_CODE_LENGTH) return summarizeRegion(layer, code, levels)
  const level = levels.get(code)
  return level ? { level } : {}
}

const summarizeBlocks = (code: string, blocks: AllCounts['blocks']): PlaceLayer => {
  const levels = sumLevelCounts(blocks, code)
  const total = levels.reduce((sum, count) => sum + count, 0)
  return total > 0 ? { levels: summarizeLevels(levels), blocks: total } : {}
}

const summarizeLayer = (layer: LayerId, code: string, counts: AllCounts): PlaceLayer => {
  if (layer === 'building-damage') return summarizeBlocks(code, counts.blocks)
  if (isDistrictLayer(layer)) return summarizeDistrictLayer(layer, code, counts.districts)
  if (isMarkerLayer(layer) || layer === 'plate-coupling')
    return summarizeMarkers(code, counts.markers.get(layer))
  const areas = counts.areas.get(layer)
  if (!areas) throw new Error(`Layer ${layer} was not built`)
  return summarizeZones(code, areas)
}

export const writePlaces = async (
  { departments, provinces, districts }: Areas,
  counts: AllCounts,
) => {
  const toPlace = ({ code, name, detail, geometry }: Area): Place => ({
    code,
    name,
    detail,
    box: roundedBox(geometry),
  })

  const layersOf = (code: string) =>
    Object.fromEntries(
      LAYER_IDS.map((layer) => [layer, summarizeLayer(layer, code, counts)]),
    ) as PlaceProfile['layers']

  const areas = [...departments, ...provinces, ...districts]
  await mkdir(PROFILES_DIR, { recursive: true })
  for (const area of areas) {
    const place = toPlace(area)
    const profile: PlaceProfile = {
      ...place,
      layers: layersOf(area.code),
      outline: buildOutline(area.geometry, place.box),
    }
    await writeFile(resolve(PROFILES_DIR, `${area.code}.json`), JSON.stringify(profile))
  }
  const lines = areas.map((area) => JSON.stringify(toPlace(area)))
  await writeFile(PLACES_PATH, `[\n${lines.join(',\n')}\n]\n`)
  return areas.length
}
