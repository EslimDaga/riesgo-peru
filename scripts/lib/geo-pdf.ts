import type { Position } from 'geojson'
import * as polyclip from 'polyclip-ts'
import type { GeoPdfLayer } from '../sources.ts'
import type { Feature } from './arcgis.ts'
import type { Http } from './http.ts'
import { readContentStreams, readMapPaths } from './pdf-paths.ts'
import { fromUtm, toUtm } from './utm.ts'

const COORDINATE_FACTOR = 1_000_000
const MINIMUM_RING = 3

const VIEWPORT = /\/BBox ?\[([^\]]+)\] ?\/Name ?\([^)]*\) ?\/Measure/
const CORNERS = /\/GPTS ?\[([^\]]+)\]/
const CORNER_SHARES = /\/LPTS ?\[([^\]]+)\]/
const CENTRAL_MERIDIAN = /PARAMETER\["Central_Meridian",(-?[\d.]+)\]/
const GROUP_LINKS = /\/(OC\d+) (\d+) 0 R/g
const GROUP_NAMES = /(\d+) 0 obj\s*<<[^>]*?\/Name ?\(((?:\\[\s\S]|[^\\)])*)\)/g
const UTF16_MARK = '\xFE\xFF'

const readNumbers = (text: string, pattern: RegExp) => {
  const found = pattern.exec(text)?.[1]
  if (!found) throw new Error(`The map has no ${pattern.source}`)
  return found.trim().split(/\s+/).map(Number)
}

const round = (value: number) => Math.round(value * COORDINATE_FACTOR) / COORDINATE_FACTOR

export const createLocator = (file: string) => {
  const [left = 0, start = 0, right = 0, end = 0] = readNumbers(file, VIEWPORT)
  const [firstLat = 0, firstLng = 0, , , lastLat = 0, lastLng = 0] = readNumbers(file, CORNERS)
  const [firstX = 0, firstY = 0, , , lastX = 0, lastY = 0] = readNumbers(file, CORNER_SHARES)
  const [meridian = 0] = readNumbers(file, CENTRAL_MERIDIAN)
  const first = toUtm([firstLng, firstLat], meridian)
  const last = toUtm([lastLng, lastLat], meridian)
  const shareOf = ([x = 0, y = 0]: Position) =>
    [
      ((x - left) / (right - left) - firstX) / (lastX - firstX),
      ((y - start) / (end - start) - firstY) / (lastY - firstY),
    ] as const
  return (position: Position): [number, number] => {
    const [east, north] = shareOf(position)
    const [lng, lat] = fromUtm(
      [first[0] + east * (last[0] - first[0]), first[1] + north * (last[1] - first[1])],
      meridian,
    )
    return [round(lng), round(lat)]
  }
}

const decodeText = (text: string) => {
  const plain = text.replace(/\\([\\()])/g, '$1')
  if (!plain.startsWith(UTF16_MARK)) return plain
  return Buffer.from(plain.slice(UTF16_MARK.length), 'latin1').swap16().toString('utf16le')
}

export const readGroupNames = (file: string): ReadonlyMap<string, string> => {
  const names = new Map(
    [...file.matchAll(GROUP_NAMES)].map(([, id = '', name = '']) => [id, decodeText(name)]),
  )
  return new Map(
    [...file.matchAll(GROUP_LINKS)].map(([, group = '', id = '']) => [
      group,
      names.get(id) ?? group,
    ]),
  )
}

export const fetchPdfAreas = async (http: Http, layer: GeoPdfLayer): Promise<Feature[]> => {
  const file = await http.pdf(layer.url)
  const text = file.toString('latin1')
  const locate = createLocator(text)
  const names = readGroupNames(text)
  const paths = readContentStreams(file).flatMap(readMapPaths)
  return paths.flatMap(({ color, groups, rings }) => {
    const zone = layer.colors[color]
    const group = groups.map((id) => names.get(id) ?? id).find((name) => layer.groups.test(name))
    if (!zone || !group) return []
    const [first, ...others] = rings
      .filter(({ length }) => length >= MINIMUM_RING)
      .map((ring): [[number, number][]] => [ring.map(locate)])
    if (!first) return []
    return [
      {
        type: 'Feature',
        geometry: { type: 'MultiPolygon', coordinates: polyclip.xor(first, ...others) },
        properties: { zone, group },
      },
    ]
  })
}
