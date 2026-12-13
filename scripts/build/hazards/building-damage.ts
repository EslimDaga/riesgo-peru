import { HAZARD_LEVELS } from '../../../lib/hazard-levels.ts'
import { damageLevel, keepLastPainted, readStudy } from '../../normalize/building-damage.ts'
import { boundingBox, outerPoints } from '../../normalize/geometry.ts'
import { damagedBlockSchema } from '../../normalize/schemas.ts'
import type { DistrictFinder } from '../district-finder.ts'
import { readLayer, type LevelShape } from './source.ts'

export const BLOCKS = 'cismid-lima-damage'

const STUDIED_AREAS = ['1501', '07']

const readVisibleBlocks = async () => {
  const blocks = []
  for await (const { geometry, properties } of readLayer(BLOCKS, damagedBlockSchema)) {
    const level = damageLevel(properties.zone)
    if (!level) throw new Error(`Unknown damage level "${properties.zone}"`)
    if (geometry.coordinates.length > 0)
      blocks.push({ geometry, level, study: readStudy(properties.group) })
  }
  return keepLastPainted(blocks)
}

export const readBlocks = async function* (): AsyncGenerator<LevelShape> {
  for (const { geometry, level, study } of await readVisibleBlocks())
    yield { geometry, properties: { level, study: study.code, year: study.year } }
}

export const countBlocks = async (findDistrict: DistrictFinder) => {
  const counts = new Map<string, number[]>()
  for (const { geometry, level } of await readVisibleBlocks()) {
    const [west, south, east, north] = boundingBox(outerPoints(geometry))
    const code = findDistrict((west + east) / 2, (south + north) / 2)
    if (!code || !STUDIED_AREAS.some((area) => code.startsWith(area))) continue
    const levels = counts.get(code) ?? [0, ...HAZARD_LEVELS.map(() => 0)]
    levels[level] = (levels[level] ?? 0) + 1
    counts.set(code, levels)
  }
  return [...counts]
}
