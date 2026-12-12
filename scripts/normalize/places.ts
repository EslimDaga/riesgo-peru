const LOWERCASE_WORDS = new Set(['de', 'del', 'la', 'las', 'los', 'el', 'y'])

const ACCENTED_NAMES = new Map([
  ['Ancash', 'Áncash'],
  ['Apurimac', 'Apurímac'],
  ['Huanuco', 'Huánuco'],
  ['Junin', 'Junín'],
  ['San Martin', 'San Martín'],
])

const capitalize = (word: string) => word.charAt(0).toLocaleUpperCase('es') + word.slice(1)

export const formatPlaceName = (raw: string): string => {
  const name = raw
    .trim()
    .toLocaleLowerCase('es')
    .split(/\s+/)
    .map((word, index) => (index > 0 && LOWERCASE_WORDS.has(word) ? word : capitalize(word)))
    .join(' ')
  return ACCENTED_NAMES.get(name) ?? name
}
