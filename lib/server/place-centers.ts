import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { z } from 'zod'
import { distanceInMeters } from '../geometry.ts'
import { normalizeText } from '../places.ts'
import type { LngLat } from '../url-state.ts'
import { keyWords } from './address-text.ts'

type PlaceCenter = LngLat & { name: string; code: string }

const placesSchema = z.array(
  z.object({
    code: z.string(),
    name: z.string(),
    box: z.tuple([z.number(), z.number(), z.number(), z.number()]),
  }),
)

let pending: Promise<PlaceCenter[]> | null = null

const readCenters = async (): Promise<PlaceCenter[]> => {
  const content = await readFile(resolve(process.cwd(), 'public/places.json'), 'utf8')
  return placesSchema.parse(JSON.parse(content)).map(({ code, name, box }) => ({
    code,
    name: normalizeText(name),
    lng: (box[0] + box[2]) / 2,
    lat: (box[1] + box[3]) / 2,
  }))
}

const loadCenters = () => {
  pending ??= readCenters().catch((error: unknown) => {
    pending = null
    throw error
  })
  return pending
}

export const pickCenter = (centers: readonly PlaceCenter[], text: string, near: LngLat) => {
  const normalized = normalizeText(text)
  const isMentioned = ({ name }: PlaceCenter) =>
    normalized.endsWith(` ${name}`) && keyWords(normalized.slice(0, -name.length)).length > 0
  const rank = (center: PlaceCenter) =>
    center.name.length * 1e9 + center.code.length * 1e8 - distanceInMeters(center, near)
  const [best] = centers.filter(isMentioned).toSorted((a, b) => rank(b) - rank(a))
  return best ?? null
}

export const findMentionedPlace = async (text: string, near: LngLat) =>
  pickCenter(await loadCenters(), text, near)
