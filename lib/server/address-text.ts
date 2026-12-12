import { normalizeText } from '../places.ts'

export type AddressText = {
  full: string
  street: string
  streetWords: readonly string[]
  number: number | null
}

const ABBREVIATIONS = new Map([
  ['av', 'avenida'],
  ['avda', 'avenida'],
  ['jr', 'jiron'],
  ['ca', 'calle'],
  ['cl', 'calle'],
  ['psje', 'pasaje'],
  ['pje', 'pasaje'],
  ['urb', 'urbanizacion'],
  ['carr', 'carretera'],
  ['mlc', 'malecon'],
  ['prol', 'prolongacion'],
  ['cdra', 'cuadra'],
  ['sjl', 'san juan de lurigancho'],
  ['sjm', 'san juan de miraflores'],
  ['smp', 'san martin de porres'],
  ['vmt', 'villa maria del triunfo'],
  ['ves', 'villa el salvador'],
])

const STREET_TYPES = new Set([
  'avenida',
  'calle',
  'jiron',
  'pasaje',
  'malecon',
  'alameda',
  'prolongacion',
  'carretera',
  'urbanizacion',
])

const UNNUMBERED_AFTER = new Set([...STREET_TYPES, 'km', 'etapa', 'sector', 'grupo', 'zona'])
const LINKING_WORDS = new Set(['de', 'del', 'la', 'las', 'el', 'los', 'y'])
const GLUED_ABBREVIATION = /\b(av|avda|jr|ca|cl|psje|pje|urb|carr|prol|cdra)\.(?=\S)/gi
const NUMBER_SIGN = /(?:^|\s)(?:#|n[°º]|nro\.?|num\.?)\s*(?=\d)/gi
const LOT = /\b(?:mz|mza|manzana|lt|lte|lote|int|interior|dpto|piso)\b\.?\s*\w+/gi
const BLOCK = /\bcuadra\s+(\d{1,3})\b/gi
const HOUSE_NUMBER = /^\d{1,5}(?:-?[a-z])?$/i
const HOUSES_PER_BLOCK = 100

const expandWord = (word: string) =>
  ABBREVIATIONS.get(word.toLowerCase().replace(/\.$/, '')) ?? word

const splitWords = (text: string) => text.split(/\s+/).filter(Boolean)

const toHouseNumber = (_: string, block: string) => String(Number(block) * HOUSES_PER_BLOCK)

export const expandAbbreviations = (text: string) =>
  splitWords(
    text
      .replace(GLUED_ABBREVIATION, '$1. ')
      .replace(NUMBER_SIGN, ' ')
      .replace(LOT, ' ')
      .replaceAll(',', ' '),
  )
    .map(expandWord)
    .join(' ')
    .replace(BLOCK, toHouseNumber)

const isHouseNumber = (words: readonly string[], index: number) =>
  index > 0 &&
  HOUSE_NUMBER.test(words[index] ?? '') &&
  !UNNUMBERED_AFTER.has(normalizeText(words[index - 1] ?? '')) &&
  normalizeText(words[index + 1] ?? '') !== 'de'

const isMeaningful = (word: string) => !STREET_TYPES.has(word) && !LINKING_WORDS.has(word)

export const keyWords = (text: string) => splitWords(normalizeText(text)).filter(isMeaningful)

export const withoutStreetType = (text: string) =>
  splitWords(text)
    .filter((word) => !STREET_TYPES.has(normalizeText(word)))
    .join(' ')

export const streetTypeOf = (text: string) =>
  splitWords(normalizeText(text)).find((word) => STREET_TYPES.has(word)) ?? null

const readStreetWords = (words: readonly string[]) => {
  const normalized = words.map(normalizeText)
  const type = normalized.findIndex((word) => STREET_TYPES.has(word))
  return normalized.slice(type + 1).filter(isMeaningful)
}

export const readAddressText = (text: string): AddressText => {
  const words = splitWords(expandAbbreviations(text))
  const index = words.findLastIndex((_, position) => isHouseNumber(words, position))
  const street = words.filter((_, position) => position !== index)
  return {
    full: words.join(' '),
    street: street.join(' '),
    streetWords: readStreetWords(index < 0 ? words : words.slice(0, index)),
    number: index < 0 ? null : parseInt(words[index] ?? '', 10),
  }
}
