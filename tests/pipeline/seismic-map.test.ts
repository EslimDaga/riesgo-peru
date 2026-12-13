import { describe, expect, it } from 'vitest'
import { readBitmap } from '../../scripts/lib/bitmap.ts'
import { fetchColoredCells } from '../../scripts/lib/map-image.ts'
import {
  keepInside,
  keepOutside,
  mergeAreas,
  toBands,
  toShape,
  keepLarge,
  withoutIslets,
  type Band,
} from '../../scripts/normalize/bands.ts'
import { couplingStep } from '../../scripts/normalize/coupling.ts'
import {
  boundingBox,
  type AreaGeometry,
  type BoundingBox,
} from '../../scripts/normalize/geometry.ts'
import {
  parseCatalogDate,
  selectGreatEarthquakes,
  type GreatEarthquake,
} from '../../scripts/normalize/great-earthquakes.ts'
import { cellIndex, interpolateContours, type Surface } from '../../scripts/normalize/surface.ts'
import { createTerritory, keepAtSea } from '../../scripts/normalize/territory.ts'
import type { RasterLayer } from '../../scripts/sources.ts'
import { isInsideRings } from '../../lib/geometry.ts'

const bitmap = (rows: readonly (readonly [number, number, number])[][], topDown = true) => {
  const width = rows[0]?.length ?? 0
  const data = Buffer.alloc(54 + width * rows.length * 4)
  data.write('BM', 0, 'latin1')
  data.writeUInt32LE(54, 10)
  data.writeInt32LE(width, 18)
  data.writeInt32LE(topDown ? -rows.length : rows.length, 22)
  data.writeUInt16LE(32, 28)
  const stored = topDown ? rows : rows.toReversed()
  stored.flat().forEach(([red, green, blue], index) => {
    data.set([blue, green, red, 255], 54 + index * 4)
  })
  return data
}

const RED = [255, 0, 0] as const
const WHITE = [253, 253, 253] as const

describe('readBitmap', () => {
  it.each([true, false])('reads the colors from the top, stored top down: %s', (topDown) => {
    const { width, height, colorAt } = readBitmap(bitmap([[[...RED]], [[...WHITE]]], topDown))
    expect([width, height]).toEqual([1, 2])
    expect([colorAt(0, 0), colorAt(0, 1)]).toEqual([RED, WHITE])
  })

  it('rejects other formats', () => {
    expect(() => readBitmap(Buffer.from('not a bitmap'))).toThrow('Unknown bitmap format')
  })
})

describe('fetchColoredCells', () => {
  it('turns the painted pixels into cells and skips the background', async () => {
    const layer: RasterLayer = {
      kind: 'raster',
      id: 'demo',
      group: 'earthquake_tsunami',
      producer: 'IGP',
      name: 'Demo',
      url: 'https://gis.test/MapServer',
      sublayer: 3,
      box: [-80, -12, -78, -11],
      cell: 1,
    }
    const requested: string[] = []
    const image = async (url: string) => {
      requested.push(url)
      return bitmap([[[...WHITE], [...RED]]])
    }
    const unused = () => Promise.reject(new Error('unused'))
    const cells = await fetchColoredCells({ json: unused, pdf: unused, image }, layer)
    expect(cells).toEqual([
      {
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [-78.5, -11.5] },
        properties: { color: '#ff0000' },
      },
    ])
    expect(new URL(requested[0] ?? '').searchParams.get('size')).toBe('2,1')
  })
})

const valueAt = (surface: Surface, position: [number, number]) =>
  surface.values[cellIndex(surface, position) ?? -1] ?? 0

const line = (lng: number) => [
  [lng, 0],
  [lng, 10],
]

const SLOPE = interpolateContours([0, 0, 10, 10], 0.1, [
  { value: 100, lines: [line(2)] },
  { value: 200, lines: [line(8)] },
])

describe('interpolateContours', () => {
  it('fills the space between two contours and keeps the last value outside', () => {
    expect(valueAt(SLOPE, [2, 5])).toBe(100)
    expect(valueAt(SLOPE, [5, 5])).toBeGreaterThan(145)
    expect(valueAt(SLOPE, [5, 5])).toBeLessThan(155)
    expect(valueAt(SLOPE, [0.5, 5])).toBeCloseTo(100, 1)
    expect(valueAt(SLOPE, [9.5, 5])).toBeCloseTo(200, 1)
  })

  it('needs at least one contour', () => {
    expect(() => interpolateContours([0, 0, 1, 1], 0.1, [])).toThrow('No contour')
  })
})

const square = (west: number, east: number): AreaGeometry => ({
  type: 'Polygon',
  coordinates: [
    [
      [west, 1],
      [east, 1],
      [east, 9],
      [west, 9],
      [west, 1],
    ],
  ],
})

const box = ([west, south, east, north]: BoundingBox): AreaGeometry => ({
  type: 'Polygon',
  coordinates: [
    [
      [west, south],
      [east, south],
      [east, north],
      [west, north],
      [west, south],
    ],
  ],
})

const MINIMUMS = { 1: -1, 2: 125, 3: 150, 4: 175 }

const levelsAt = (bands: ReturnType<typeof toBands>, [lng, lat]: [number, number]) =>
  bands
    .filter(({ geometry }) =>
      geometry.coordinates.some((rings) => isInsideRings(lng, lat, rings as [number, number][][])),
    )
    .map(({ level }) => level)

describe('toBands', () => {
  const land = mergeAreas([square(1, 5), square(5, 9)])

  it('gives each place inside the area exactly one level', () => {
    const bands = toBands(SLOPE, MINIMUMS, keepInside(land))
    expect([2.5, 4.2, 5.7, 7.5].map((lng) => levelsAt(bands, [lng, 5]))).toEqual([
      [1],
      [2],
      [3],
      [4],
    ])
    expect(levelsAt(bands, [0.5, 5])).toEqual([])
  })

  it('can keep only what is outside the area', () => {
    const bands = toBands(SLOPE, MINIMUMS, keepOutside(land))
    expect(levelsAt(bands, [5, 5])).toEqual([])
    expect(levelsAt(bands, [9.5, 5])).toEqual([4])
  })
})

describe('couplingStep', () => {
  it('orders the colors of the map from free to locked plates', () => {
    expect(['#feffb9', '#afff06', '#ff8000', '#9b0000'].map(couplingStep)).toEqual([1, 4, 6, 9])
  })

  it('tolerates small color changes', () => {
    expect(couplingStep('#990203')).toBe(9)
  })
})

describe('parseCatalogDate', () => {
  it.each([
    ['29/10/1746', { year: 1746, date: '1746-10-29' }],
    ['15/8/2007', { year: 2007, date: '2007-08-15' }],
    ['2024-06-28', { year: 2024, date: '2024-06-28' }],
    ['-/-/1471', { year: 1471, date: null }],
  ])('reads %s', (text, expected) => {
    expect(parseCatalogDate(text)).toEqual(expected)
  })
})

describe('selectGreatEarthquakes', () => {
  const record = (change: Partial<GreatEarthquake>): GreatEarthquake => ({
    position: [-77, -12],
    magnitude: 8,
    depth: 30,
    year: 1746,
    date: '1746-10-29',
    ...change,
  })

  it('keeps the strongest record of each day', () => {
    const found = selectGreatEarthquakes([
      record({ magnitude: 7.2 }),
      record({ magnitude: 8.8 }),
      record({ date: '2007-08-15', year: 2007 }),
    ])
    expect(found.map(({ year, magnitude }) => [year, magnitude])).toEqual([
      [1746, 8.8],
      [2007, 8],
    ])
  })

  it('uses the magnitude of the report for 1604', () => {
    const typo = record({ magnitude: 9.4, year: 1604, date: '1604-11-24' })
    expect(selectGreatEarthquakes([typo])[0]?.magnitude).toBe(8.4)
  })

  it('skips small and deep earthquakes and those without depth', () => {
    expect(
      selectGreatEarthquakes([
        record({ magnitude: 6.9 }),
        record({ depth: 600 }),
        record({ depth: 0 }),
      ]),
    ).toEqual([])
  })
})

describe('createTerritory', () => {
  const isPeruvian = createTerritory(
    mergeAreas([box([-78, -14, -70, -4]), box([-81, -9, -80, -8])]),
  )

  it.each([
    ['inland', [-74, -10], true],
    ['in the sea in front of the coast', [-79.5, -12], true],
    ['behind an island', [-79, -8.5], true],
    ['in the neighbor to the east', [-69, -10], false],
    ['in the sea of the neighbor to the south', [-80, -19], false],
    ['in the sea of the neighbor to the north', [-82, -2], false],
  ] as const)('places an earthquake %s', (_where, position, expected) => {
    expect(isPeruvian(position)).toBe(expected)
  })
})

describe('keepAtSea', () => {
  it('cuts what is on land and outside the sea of Peru', () => {
    const shape = toShape(box([-80, -25, -70, -5]))
    const found = keepAtSea(toShape(box([-75, -30, -70, 0])))(shape)
    expect(boundingBox(found.flatMap(([outer = []]) => outer))).toEqual([-80, -18.35, -75, -5])
  })
})

describe('keepLarge', () => {
  it('drops the tiny pieces that are left between zones', () => {
    const pieces = mergeAreas([box([-77, -12, -76.9, -11.9]), box([-76, -12, -75.9999, -11.9999])])
    expect(pieces).toHaveLength(2)
    expect(keepLarge(pieces, 20_000)).toHaveLength(1)
  })
})

describe('withoutIslets', () => {
  const core = box([-77.1, -13.1, -77, -13])
  const around = keepOutside(toShape(core))(toShape(box([-78, -14, -76, -12])))
  const toBand = (level: Band['level'], coordinates: typeof around): Band => ({
    level,
    geometry: { type: 'MultiPolygon', coordinates },
  })
  const bands = [
    toBand(3, around),
    toBand(4, toShape(core)),
    toBand(2, toShape(box([-81, -5.1, -80.9, -5]))),
  ]

  it('drops loose spots but keeps the small core of a big one', () => {
    const found = withoutIslets(bands, 1_000_000_000)
    expect(found.map(({ level, geometry }) => [level, geometry.coordinates.length])).toEqual([
      [3, 1],
      [4, 1],
      [2, 0],
    ])
  })
})
