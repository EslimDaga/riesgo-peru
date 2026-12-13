import { constants, inflateSync } from 'node:zlib'

type Matrix = readonly [number, number, number, number, number, number]
type Point = [x: number, y: number]

export type PaintedPath = { color: string; groups: readonly string[]; rings: Point[][] }

const IDENTITY: Matrix = [1, 0, 0, 1, 0, 0]
const STREAM_START = /obj\s*<<((?:(?!endobj)[\s\S]){0,600}?)>>\s*stream\r?\n/g
const FILLING = new Set(['B', 'B*', 'f', 'f*'])
const DISCARDING = new Set(['S', 's', 'n'])
const COLORING = new Set(['scn', 'rg'])

const multiply = (a: Matrix, b: Matrix): Matrix => [
  a[0] * b[0] + a[1] * b[2],
  a[0] * b[1] + a[1] * b[3],
  a[2] * b[0] + a[3] * b[2],
  a[2] * b[1] + a[3] * b[3],
  a[4] * b[0] + a[5] * b[2] + b[4],
  a[4] * b[1] + a[5] * b[3] + b[5],
]

const transform = ([a, b, c, d, e, f]: Matrix, x: number, y: number): Point => [
  a * x + c * y + e,
  b * x + d * y + f,
]

const toMatrix = (values: readonly number[]): Matrix => {
  const [a = 1, b = 0, c = 0, d = 1, e = 0, f = 0] = values
  return [a, b, c, d, e, f]
}

export const readContentStreams = (file: Buffer): string[] => {
  const text = file.toString('latin1')
  return [...text.matchAll(STREAM_START)].flatMap((match) => {
    const [whole, dictionary = ''] = match
    if (!dictionary.includes('/FlateDecode') || dictionary.includes('/Image')) return []
    const start = match.index + whole.length
    const packed = file.subarray(start, text.indexOf('endstream', start))
    return [inflateSync(packed, { finishFlush: constants.Z_SYNC_FLUSH }).toString('latin1')]
  })
}

export const readMapPaths = (content: string): PaintedPath[] => {
  const paths: PaintedPath[] = []
  const saved: { matrix: Matrix; color: string }[] = []
  const groups: string[] = []
  let matrix = IDENTITY
  let color = ''
  let rings: Point[][] = []
  let operands: string[] = []
  let writing = false

  const numbers = () => operands.map(Number)
  const addPoint = () => {
    const [x = 0, y = 0] = numbers().slice(-2)
    rings.at(-1)?.push(transform(matrix, x, y))
  }

  const operate = (operator: string) => {
    if (operator === 'q') saved.push({ matrix, color })
    else if (operator === 'Q') ({ matrix, color } = saved.pop() ?? { matrix, color })
    else if (operator === 'cm') matrix = multiply(toMatrix(numbers()), matrix)
    else if (COLORING.has(operator)) color = operands.join(' ')
    else if (operator === 'BDC') groups.push(operands.at(-1)?.slice(1) ?? '')
    else if (operator === 'EMC') groups.pop()
    else if (operator === 'm') rings.push([])
    if (operator === 'm' || operator === 'l' || operator === 'c') addPoint()
    if (FILLING.has(operator) && groups.length > 0)
      paths.push({ color, groups: [...groups], rings })
    if (FILLING.has(operator) || DISCARDING.has(operator)) rings = []
  }

  for (const token of content.split(/\s+/)) {
    if (token === 'BT' || token === 'ET') writing = token === 'BT'
    else if (writing) continue
    else if (/^[A-Za-z]+\*?$/.test(token)) {
      operate(token)
      operands = []
    } else if (token) operands.push(token)
  }
  return paths
}
