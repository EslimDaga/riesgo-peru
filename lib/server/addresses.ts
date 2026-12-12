import { z } from 'zod'
import type { Address } from '../address-query.ts'
import { normalizeText } from '../places.ts'

const SEARCH_URL = 'https://photon.komoot.io/api/'
const PERU_BOX = '-81.5,-18.5,-68.5,0.1'
const REQUESTED_RESULTS = 12
const MAX_RESULTS = 5
const CACHE_SECONDS = 86_400
const TIMEOUT_MS = 6000

const ABBREVIATIONS = new Map([
  ['av', 'avenida'],
  ['jr', 'jiron'],
  ['ca', 'calle'],
  ['cl', 'calle'],
  ['psje', 'pasaje'],
  ['pje', 'pasaje'],
  ['urb', 'urbanizacion'],
  ['carr', 'carretera'],
  ['mlc', 'malecon'],
])

const textField = z.string().optional()

const responseSchema = z.object({
  features: z.array(
    z.object({
      geometry: z.object({ coordinates: z.tuple([z.number(), z.number()]) }),
      properties: z.object({
        countrycode: textField,
        name: textField,
        street: textField,
        housenumber: textField,
        district: textField,
        locality: textField,
        city: textField,
        county: textField,
        state: textField,
      }),
    }),
  ),
})

type Feature = z.infer<typeof responseSchema>['features'][number]

export const expandAbbreviations = (text: string) =>
  text
    .trim()
    .split(/\s+/)
    .map((word) => ABBREVIATIONS.get(word.toLowerCase().replace(/\.$/, '')) ?? word)
    .join(' ')

const nameOf = ({ name, street, housenumber }: Feature['properties']) =>
  street && housenumber ? `${street} ${housenumber}` : (name ?? street ?? null)

const toAddress = ({ geometry, properties }: Feature): Address[] => {
  const name = nameOf(properties)
  if (properties.countrycode !== 'PE' || !name) return []
  const { street, district, locality, city, county, state } = properties
  const streetPart = name === street || name.startsWith(`${street} `) ? undefined : street
  const parts = [streetPart, district ?? locality, city ?? county, state]
  const detail = [...new Set(parts.filter((part) => part && part !== name))].join(', ')
  const [lng, lat] = geometry.coordinates
  return [{ id: `${lng},${lat}`, name, detail, lng, lat }]
}

const uniqueAddresses = (addresses: readonly Address[]) =>
  [
    ...new Map(
      addresses
        .toReversed()
        .map((address) => [normalizeText(`${address.name}|${address.detail}`), address]),
    ).values(),
  ].toReversed()

export const parseAddresses = (payload: unknown): Address[] =>
  uniqueAddresses(responseSchema.parse(payload).features.flatMap(toAddress)).slice(0, MAX_RESULTS)

export const findAddresses = async (text: string): Promise<Address[]> => {
  const params = new URLSearchParams({
    q: expandAbbreviations(text),
    bbox: PERU_BOX,
    limit: String(REQUESTED_RESULTS),
  })
  const response = await fetch(`${SEARCH_URL}?${params}`, {
    headers: { 'User-Agent': 'hazard-map/0.1' },
    signal: AbortSignal.timeout(TIMEOUT_MS),
    next: { revalidate: CACHE_SECONDS },
  })
  if (!response.ok) throw new Error(`Address search failed with ${response.status}`)
  return parseAddresses(await response.json())
}
