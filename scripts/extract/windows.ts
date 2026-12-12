export type IdWindow = { start: number; end: number }

export const rangeWindows = (min: number, max: number, size: number): IdWindow[] =>
  Array.from({ length: Math.ceil((max - min + 1) / size) }, (_, index) => {
    const start = min + index * size
    return { start, end: Math.min(start + size - 1, max) }
  })

export const idWindows = (ids: readonly number[], size: number): IdWindow[] => {
  const sorted = ids.toSorted((a, b) => a - b)
  return Array.from({ length: Math.ceil(sorted.length / size) }, (_, index) => {
    const page = sorted.slice(index * size, (index + 1) * size)
    return { start: page.at(0) ?? 0, end: page.at(-1) ?? 0 }
  })
}

export const splitWindow = ({ start, end }: IdWindow): [IdWindow, IdWindow] | null => {
  if (start >= end) return null
  const middle = Math.floor((start + end) / 2)
  return [
    { start, end: middle },
    { start: middle + 1, end },
  ]
}
