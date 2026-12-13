const MIN_LENGTH = 4
const SHOUTING_SHARE = 0.6

const REPAIRS: readonly (readonly [pattern: RegExp, replacement: string])[] = [
  [/(\p{L})-\s*\n\s*(\p{Ll})/gu, '$1$2'],
  [/\s*\/\/\s*/g, '. '],
  [/\s+/g, ' '],
  [/([,;:])(?=\p{L})/gu, '$1 '],
  [/[\s,;:]+\./g, '.'],
  [/\.(\s*\.)+/g, '.'],
]

const SENTENCE_START = /(\p{L}{3}[.!?]\s+)(\p{Ll})/gu

const capitalize = (text: string) => `${text.charAt(0).toLocaleUpperCase('es')}${text.slice(1)}`

const isShouting = (text: string) => {
  const letters = text.match(/\p{L}/gu) ?? []
  const capitals = letters.filter((letter) => letter !== letter.toLocaleLowerCase('es'))
  return capitals.length > letters.length * SHOUTING_SHARE
}

const lowerVoice = (text: string) =>
  text
    .toLocaleLowerCase('es')
    .replace(SENTENCE_START, (_match, end: string, letter: string) => `${end}${capitalize(letter)}`)

const shorten = (text: string, limit: number) => {
  if (text.length <= limit) return text
  const cut = text.slice(0, limit)
  return `${cut.slice(0, cut.lastIndexOf(' ')).replace(/[\s,;:.]+$/, '')}…`
}

const clean = (raw: string | null) => {
  const text = REPAIRS.reduce(
    (current, [pattern, replacement]) => current.replace(pattern, replacement),
    raw ?? '',
  ).trim()
  return capitalize(isShouting(text) ? lowerVoice(text) : text)
}

const isMeaningful = (text: string) => text.length >= MIN_LENGTH && /\p{L}{3}/u.test(text)

export const toSentence = (raw: string | null, limit: number): string | null => {
  const text = clean(raw)
  if (!isMeaningful(text)) return null
  const sentence = shorten(text, limit)
  return /[.!?…]$/.test(sentence) ? sentence : `${sentence}.`
}

export const toLabel = (raw: string | null, limit: number): string | null => {
  const text = clean(raw).replace(/[.,;:]+$/, '')
  return isMeaningful(text) ? shorten(text, limit) : null
}
