import { mkdir, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { HAZARD_IDS, type HazardId } from '../../lib/hazards.ts'
import type { Place, PlaceHazard, PlaceProfile } from '../../lib/places.ts'
import { PLACES_PATH, PROFILES_DIR } from '../lib/paths.ts'
import { boundingBox, outerPoints, type AreaGeometry } from '../normalize/geometry.ts'
import {
  isMissingUnder,
  sumLevelCounts,
  summarizeLevels,
  sumUnder,
} from '../normalize/level-summary.ts'
import type { Area, Areas } from './areas.ts'
import { buildOutline } from './outline.ts'

export type HazardCounts = {
  levels: ReadonlyMap<string, readonly number[]>
  gaps: ReadonlySet<string>
  markers: ReadonlyMap<string, number>
}

export type AllCounts = ReadonlyMap<HazardId, HazardCounts>

const COORDINATE_FACTOR = 10_000
const DISTRICT_CODE_LENGTH = 6

const round = (value: number) => Math.round(value * COORDINATE_FACTOR) / COORDINATE_FACTOR

const roundedBox = (geometry: AreaGeometry): Place['box'] => {
  const [west, south, east, north] = boundingBox(outerPoints(geometry))
  return [round(west), round(south), round(east), round(north)]
}

const summaryOf = (code: string, { levels, markers, gaps }: HazardCounts): PlaceHazard => ({
  ...(levels.size > 0 && {
    levels: isMissingUnder(levels.keys(), gaps, code)
      ? null
      : summarizeLevels(sumLevelCounts(levels, code)),
  }),
  ...(markers.size > 0 && { markers: sumUnder(markers, code) }),
})

const tsunamiLevelOf = (code: string, tsunami: ReadonlyMap<string, number>) =>
  code.length === DISTRICT_CODE_LENGTH ? tsunami.get(code) : undefined

export const writePlaces = async (
  { departments, provinces, districts }: Areas,
  counts: AllCounts,
  tsunami: ReadonlyMap<string, number>,
) => {
  const toPlace = ({ code, name, detail, geometry }: Area): Place => ({
    code,
    name,
    detail,
    box: roundedBox(geometry),
  })

  const hazardsOf = (code: string) => {
    const entries = HAZARD_IDS.map((id) => {
      const hazardCounts = counts.get(id)
      if (!hazardCounts) throw new Error(`Hazard ${id} was not built`)
      return [id, summaryOf(code, hazardCounts)] as const
    })
    const hazards = Object.fromEntries(entries) as PlaceProfile['hazards']
    const level = tsunamiLevelOf(code, tsunami)
    return level ? { ...hazards, earthquake: { ...hazards.earthquake, tsunami: level } } : hazards
  }

  const areas = [...departments, ...provinces, ...districts]
  await mkdir(PROFILES_DIR, { recursive: true })
  for (const area of areas) {
    const place = toPlace(area)
    const profile: PlaceProfile = {
      ...place,
      hazards: hazardsOf(area.code),
      outline: buildOutline(area.geometry, place.box),
    }
    await writeFile(resolve(PROFILES_DIR, `${area.code}.json`), JSON.stringify(profile))
  }
  const lines = areas.map((area) => JSON.stringify(toPlace(area)))
  await writeFile(PLACES_PATH, `[\n${lines.join(',\n')}\n]\n`)
  return areas.length
}
