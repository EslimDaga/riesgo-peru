export const MIN_ADDRESS_LENGTH = 4
export const MAX_ADDRESS_LENGTH = 120

export type AddressPrecision = 'exact' | 'approximate' | 'street'

export type Address = {
  id: string
  name: string
  detail: string
  lng: number
  lat: number
  precision: AddressPrecision
}
