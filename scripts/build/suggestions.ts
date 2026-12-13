import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { LAYER_IDS, markersOf, type LayerId } from '../../lib/layers.ts'
import type { Manifest } from '../../lib/manifest.ts'
import type { PlaceProfile } from '../../lib/places.ts'
import { mostMarked, SUGGESTED_DISTRICTS, suggestionReason } from '../../lib/suggestions.ts'
import { PROFILES_DIR } from '../lib/paths.ts'
import type { AllCounts } from './places.ts'

const DEPARTMENT_CODE_LENGTH = 2

const readProfile = async (code: string): Promise<PlaceProfile> =>
  JSON.parse(await readFile(resolve(PROFILES_DIR, `${code}.json`), 'utf8'))

const describeDistrict = async (layer: LayerId, code: string) => {
  const [district, department] = await Promise.all([
    readProfile(code),
    readProfile(code.slice(0, DEPARTMENT_CODE_LENGTH)),
  ])
  return {
    code,
    name: [...new Set([district.name, department.name])].join(', '),
    reason: suggestionReason(layer, district.layers[layer]),
  }
}

const districtsFor = (layer: LayerId, markers: AllCounts['markers']) => {
  const [marked] = markersOf(layer)
  const found = marked && markers.get(marked)
  return (
    SUGGESTED_DISTRICTS[layer] ?? mostMarked(found?.latest?.counts ?? found?.counts ?? new Map())
  )
}

export const readSuggestions = async ({ markers }: AllCounts) => {
  const entries = await Promise.all(
    LAYER_IDS.map(async (layer) => {
      const codes = districtsFor(layer, markers)
      return [layer, await Promise.all(codes.map((code) => describeDistrict(layer, code)))]
    }),
  )
  return Object.fromEntries(entries) as Manifest['suggestions']
}
