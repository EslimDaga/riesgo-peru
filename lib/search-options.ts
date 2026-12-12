import type { Address } from './address-query.ts'
import type { Suggestion } from './manifest.ts'
import { normalizeText, type Place } from './places.ts'
import type { LngLat } from './url-state.ts'

type OptionText = { id: string; name: string; detail: string }

export type PlaceOption = OptionText & { kind: 'place'; code: string }
export type AddressOption = OptionText & { kind: 'address'; label: string; point: LngLat }
export type NearOption = OptionText & { kind: 'near' }
export type SavedOption = PlaceOption | AddressOption
export type SearchOption = SavedOption | NearOption

export type OptionGroup = {
  id: 'recent' | 'suggested' | 'places' | 'addresses'
  title: string
  options: readonly SearchOption[]
}

export const NEAR_OPTION: NearOption = {
  kind: 'near',
  id: 'near',
  name: 'Cerca de ti',
  detail: 'Mira qué peligro hay donde estás',
}

const PRECISION_NOTES: Record<Address['precision'], string | null> = {
  exact: null,
  approximate: 'Ubicación aproximada',
  street: 'Sin el número exacto',
}

export const toPlaceOption = ({ code, name, detail }: Place): PlaceOption => ({
  kind: 'place',
  id: code,
  code,
  name,
  detail,
})

export const toSuggestedOption = ({ code, name, reason }: Suggestion): PlaceOption => ({
  kind: 'place',
  id: code,
  code,
  name,
  detail: reason,
})

export const toAddressOption = ({
  id,
  name,
  detail,
  lng,
  lat,
  precision,
}: Address): AddressOption => ({
  kind: 'address',
  id,
  name,
  detail: [PRECISION_NOTES[precision], detail].filter(Boolean).join(' · '),
  label: precision === 'approximate' ? `${name} (aproximado)` : name,
  point: { lng, lat },
})

export const withoutRepeatedPlaces = (addresses: readonly Address[], places: readonly Place[]) => {
  const names = new Set(places.map(({ name }) => normalizeText(name)))
  return addresses.filter(({ name }) => !names.has(normalizeText(name)))
}
