import type { Address, AddressPrecision } from '../address-query.ts'
import { distanceInMeters } from '../geometry.ts'
import { normalizeText } from '../places.ts'
import type { LngLat } from '../url-state.ts'
import {
  keyWords,
  readAddressText,
  streetTypeOf,
  withoutStreetType,
  type AddressText,
} from './address-text.ts'
import { searchPhoton, type PhotonPlace } from './photon.ts'
import { findMentionedPlace } from './place-centers.ts'

type NumberedHouse = LngLat & { number: number }

const LIMA: LngLat = { lng: -77.04, lat: -12.05 }
const MAX_RESULTS = 5
const REQUESTED_RESULTS = 15
const REQUESTED_HOUSES = 50
const MIN_MATCH = 0.6
const SURE_SCORE = 1.5
const MAX_STREET_METERS = 6000
const MAX_GAP_METERS = 1800
const MAX_NUMBER_OFFSET = 60

const streetKey = (text: string) => keyWords(text).join(' ')

const numberOf = ({ housenumber }: PhotonPlace) => parseInt(housenumber ?? '', 10) || null

const nameOf = ({ name, street, housenumber }: PhotonPlace) =>
  street && housenumber ? `${street} ${housenumber}` : (name ?? street ?? null)

const detailOf = (place: PhotonPlace, name: string) => {
  const { street, district, locality, city, county, state } = place
  const streetPart = name === street || name.startsWith(`${street} `) ? undefined : street
  const parts = [streetPart, district ?? locality, city ?? county, state]
  return [...new Set(parts.filter((part) => part && part !== name))].join(', ')
}

const toAddress = (place: PhotonPlace, precision: AddressPrecision): Address[] => {
  const name = nameOf(place)
  if (!name) return []
  const { lng, lat } = place
  return [{ id: `${lng},${lat}`, name, detail: detailOf(place, name), lng, lat, precision }]
}

const addressKey = ({ name, detail }: Address) => normalizeText(`${name}|${detail}`)

export const uniqueAddresses = (addresses: readonly Address[]) => {
  const keys = addresses.map(addressKey)
  return addresses.filter((_, index) => keys.indexOf(keys[index] ?? '') === index)
}

const wordsOf = (...texts: (string | undefined)[]) =>
  normalizeText(texts.join(' ')).split(/[\s.,-]+/)

const includesWord = (known: readonly string[], word: string) =>
  known.some((part) => part.startsWith(word))

const matchShare = (place: PhotonPlace, words: readonly string[]) => {
  const { name, street, district, locality, city, county, state } = place
  const known = wordsOf(name, street, district, locality, city, county, state)
  return words.length ? words.filter((word) => includesWord(known, word)).length / words.length : 1
}

const isOnStreet = ({ street, name }: PhotonPlace, streetWords: readonly string[]) => {
  const known = wordsOf(street ?? name)
  const found = streetWords.filter((word) => includesWord(known, word))
  return found[0] === streetWords[0] && found.length >= streetWords.length * MIN_MATCH
}

const isInMentionedCity = ({ city, district }: PhotonPlace, words: readonly string[]) =>
  words.some((word) => includesWord(wordsOf(city, district), word))

const scorePlace = (place: PhotonPlace, { street, streetWords }: AddressText) => {
  const words = keyWords(street)
  const name = place.street ?? place.name ?? ''
  const type = streetTypeOf(street)
  return (
    matchShare(place, words) +
    (streetKey(name) === streetWords.join(' ') ? 0.3 : 0) +
    (isInMentionedCity(place, words) ? 0.2 : 0) +
    (type && streetTypeOf(name) === type ? 0.1 : 0)
  )
}

export const rankPlaces = (places: readonly PhotonPlace[], query: AddressText) => {
  const words = keyWords(query.street)
  return places
    .filter((place) => matchShare(place, words) >= MIN_MATCH)
    .toSorted((a, b) => scorePlace(b, query) - scorePlace(a, query))
}

const interpolate = (number: number, below: NumberedHouse, above: NumberedHouse): LngLat => {
  const share =
    above.number === below.number ? 0 : (number - below.number) / (above.number - below.number)
  return {
    lng: below.lng + (above.lng - below.lng) * share,
    lat: below.lat + (above.lat - below.lat) * share,
  }
}

export const estimateHouse = (number: number, houses: readonly NumberedHouse[]): LngLat | null => {
  const sorted = houses.toSorted((a, b) => a.number - b.number)
  const below = sorted.findLast((house) => house.number <= number)
  const above = sorted.find((house) => house.number >= number)
  if (below && above && distanceInMeters(below, above) <= MAX_GAP_METERS)
    return interpolate(number, below, above)
  const [nearest] = sorted.toSorted(
    (a, b) => Math.abs(a.number - number) - Math.abs(b.number - number),
  )
  return nearest && Math.abs(nearest.number - number) <= MAX_NUMBER_OFFSET ? nearest : null
}

const housesOn = (street: PhotonPlace, houses: readonly PhotonPlace[]): NumberedHouse[] =>
  houses.flatMap((house) => {
    const number = numberOf(house)
    const sameStreet = streetKey(house.street ?? '') === streetKey(street.name ?? '')
    const isNear = distanceInMeters(house, street) <= MAX_STREET_METERS
    return number && sameStreet && isNear ? [{ number, lng: house.lng, lat: house.lat }] : []
  })

const estimateAddress = (
  number: number,
  street: PhotonPlace,
  houses: readonly PhotonPlace[],
): Address[] => {
  const spot = estimateHouse(number, housesOn(street, houses))
  if (!spot) return []
  return toAddress({ ...street, ...spot, name: `${street.name} ${number}` }, 'approximate')
}

const findStreets = async (query: AddressText, near: LngLat) => {
  const search = (text: string) =>
    searchPhoton({ text, near, limit: REQUESTED_RESULTS, layer: 'street' })
  const toStreets = (places: readonly PhotonPlace[]) =>
    rankPlaces(places, query).filter((place) => isOnStreet(place, query.streetWords))
  const found = await search(query.street)
  const [best] = toStreets(found)
  if (best && scorePlace(best, query) >= SURE_SCORE) return toStreets(found)
  return toStreets([...found, ...(await search(withoutStreetType(query.street)))])
}

const findHouses = (street: PhotonPlace) =>
  searchPhoton({
    text: [street.name, street.city ?? street.county].join(' '),
    near: street,
    limit: REQUESTED_HOUSES,
    layer: 'house',
  })

const findNearNumber = async (query: AddressText, number: number, near: LngLat) => {
  const streets = await findStreets(query, near)
  const [best] = streets
  if (!best) return []
  return [
    ...estimateAddress(number, best, await findHouses(best)),
    ...streets.flatMap((place) => toAddress(place, 'street')),
  ]
}

const firstResults = (addresses: readonly Address[]) =>
  uniqueAddresses(addresses).slice(0, MAX_RESULTS)

export const findAddresses = async (text: string, view: LngLat = LIMA): Promise<Address[]> => {
  const query = readAddressText(text)
  const { full, street, streetWords, number } = query
  const near = (await findMentionedPlace(street, view)) ?? view
  const found = await searchPhoton({ text: full, near, limit: REQUESTED_RESULTS })
  const ranked = rankPlaces(found, query)
  const toExact = (place: PhotonPlace) => toAddress(place, 'exact')
  if (number === null) return firstResults(ranked.flatMap(toExact))
  const exact = ranked.filter(
    (place) => numberOf(place) === number && isOnStreet(place, streetWords),
  )
  return firstResults(
    exact.length ? exact.flatMap(toExact) : await findNearNumber(query, number, near),
  )
}
