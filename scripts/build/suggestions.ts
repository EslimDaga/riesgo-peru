import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { HAZARD_IDS, type HazardId } from '../../lib/hazards.ts'
import type { Manifest } from '../../lib/manifest.ts'
import type { PlaceProfile } from '../../lib/places.ts'
import { SUGGESTED_DISTRICTS, suggestionReason } from '../../lib/suggestions.ts'
import { PROFILES_DIR } from '../lib/paths.ts'

const DEPARTMENT_CODE_LENGTH = 2

const readProfile = async (code: string): Promise<PlaceProfile> =>
  JSON.parse(await readFile(resolve(PROFILES_DIR, `${code}.json`), 'utf8'))

const describeDistrict = async (hazard: HazardId, code: string) => {
  const [district, department] = await Promise.all([
    readProfile(code),
    readProfile(code.slice(0, DEPARTMENT_CODE_LENGTH)),
  ])
  return {
    code,
    name: [...new Set([district.name, department.name])].join(', '),
    reason: suggestionReason(hazard, district.hazards[hazard]),
  }
}

export const readSuggestions = async () => {
  const entries = await Promise.all(
    HAZARD_IDS.map(async (hazard) => {
      const codes = SUGGESTED_DISTRICTS[hazard]
      return [hazard, await Promise.all(codes.map((code) => describeDistrict(hazard, code)))]
    }),
  )
  return Object.fromEntries(entries) as Manifest['suggestions']
}
