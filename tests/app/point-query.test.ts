import { describe, expect, it } from 'vitest'
import type { LayerId } from '@/lib/layers'
import {
  DETAILS_ZOOM,
  locateMarker,
  queryDistrict,
  queryLayer,
  readDetails,
  type ReadLayer,
  type TileFeature,
} from '@/lib/point-query'
import { toTilePosition } from '@/lib/tile-math'

const point = { lng: -75.7286, lat: -14.0639 }
const everywhere = [
  [
    [-1, -1],
    [2, -1],
    [2, 2],
    [-1, 2],
    [-1, -1],
  ],
]
const nowhere = [
  [
    [5, 5],
    [6, 5],
    [6, 6],
    [5, 5],
  ],
]

const area = (
  properties: TileFeature['properties'],
  rings: TileFeature['rings'] = everywhere,
): TileFeature => ({ kind: 'area', rings, properties })

const ica = area({ code: '110101', name: 'Ica', region: 'Ica' })

const readerOf =
  (layers: Record<string, TileFeature[]>): ReadLayer =>
  (_archive, layer) =>
    Promise.resolve(layers[layer] ?? [])

const ask = (layer: LayerId, layers: Record<string, TileFeature[]>) =>
  queryLayer(layer, point, readerOf(layers))

const markerNorth = (
  layerName: string,
  zoom: number,
  meters: number,
  properties: TileFeature['properties'],
): ReadLayer => {
  const position = toTilePosition({ ...point, lat: point.lat + meters / 111_320 }, zoom)
  return (_archive, layer, tile) =>
    Promise.resolve(
      layer === layerName && tile.x === position.x && tile.y === position.y
        ? [{ kind: 'point', rings: [[[position.u, position.v]]], properties }]
        : [],
    )
}

describe('queryDistrict', () => {
  it('returns the district of the point', async () => {
    expect(await queryDistrict(point, readerOf({ districts: [ica] }))).toEqual(ica.properties)
  })

  it('reports no district outside the country', async () => {
    expect(await queryDistrict(point, readerOf({}))).toBeNull()
  })
})

describe('queryLayer', () => {
  it('returns the level of the zone that holds the point', async () => {
    const layers = {
      flood_zones: [area({ level: 1 }, nowhere), area({ level: 3 })],
      cold_zones: [area({ level: 2 })],
    }
    expect((await ask('flood', layers)).zone).toEqual({ kind: 'level', level: 3 })
    expect((await ask('cold', layers)).zone).toEqual({ kind: 'level', level: 2 })
    expect((await ask('rain', layers)).zone).toEqual({ kind: 'no-zone' })
  })

  it('has no zones for faults', async () => {
    expect((await ask('fault', {})).zone).toBeNull()
  })

  it('uses the highest level when zones overlap', async () => {
    const { zone } = await ask('flood', { flood_zones: [area({ level: 3 }), area({ level: 1 })] })
    expect(zone).toEqual({ kind: 'level', level: 3 })
  })

  it('separates a point without a zone from a district without data', async () => {
    expect((await ask('flood', {})).zone?.kind).toBe('no-zone')
    expect((await ask('flood', { flood_gaps: [area({})] })).zone?.kind).toBe('no-data')
  })

  it('keeps the tsunami map apart from the earthquake map', async () => {
    const layers = { tsunami_zones: [area({ level: 4 })] }
    expect((await ask('tsunami', layers)).zone).toEqual({ kind: 'level', level: 4 })
    expect((await ask('earthquake', layers)).zone).toEqual({ kind: 'no-zone' })
  })

  it('keeps the energy at sea apart from the shaking on land', async () => {
    const layers = { 'plate-coupling_zones': [area({ level: 3 })] }
    expect((await ask('plate-coupling', layers)).zone).toEqual({ kind: 'level', level: 3 })
    expect((await ask('earthquake', layers)).zone).toEqual({ kind: 'no-zone' })
  })

  it('finds the nearest great earthquake', async () => {
    const readLayer = markerNorth('plate-coupling_markers', 8, 40_000, { year: 2007 })
    const { nearest } = await queryLayer('plate-coupling', point, readLayer)
    expect(nearest?.details).toEqual({ year: 2007 })
    expect(nearest?.distance).toBeGreaterThan(39_000)
  })

  it('finds a critical point within two kilometers and says where it is', async () => {
    const details = { sector: 'Mollendo', river: 'Ica', years: '2017-2020' }
    const readLayer = markerNorth('river-points_markers', 10, 1900, details)
    const { zone, nearest } = await queryLayer('river-points', point, readLayer)
    expect(zone).toBeNull()
    expect(nearest?.details).toEqual(details)
    expect(nearest?.distance).toBeGreaterThan(1880)
    expect(nearest?.distance).toBeLessThan(1920)
    expect(nearest?.position.lng).toBeCloseTo(point.lng, 5)
    expect(nearest?.position.lat).toBeCloseTo(point.lat + 1900 / 111_320, 5)
  })

  it('ignores critical points farther than two kilometers', async () => {
    const readLayer = markerNorth('river-points_markers', 10, 2100, {})
    expect((await queryLayer('river-points', point, readLayer)).nearest).toBeNull()
  })

  it('measures the distance to the line of a fault, not to its vertices', async () => {
    const { x, y, v } = toTilePosition(point, 8)
    const line: TileFeature = {
      kind: 'line',
      rings: [
        [
          [-1, v + 0.01],
          [2, v + 0.01],
        ],
      ],
      properties: { activity: 'active' },
    }
    const readLayer: ReadLayer = (_archive, layer, tile) =>
      Promise.resolve(layer === 'fault_markers' && tile.x === x && tile.y === y ? [line] : [])
    const { nearest } = await queryLayer('fault', point, readLayer)
    expect(nearest?.distance).toBeGreaterThan(1400)
    expect(nearest?.distance).toBeLessThan(1600)
  })

  it('does not hide a failed read', async () => {
    const failing: ReadLayer = () => Promise.reject(new Error('offline'))
    await expect(queryLayer('flood', point, failing)).rejects.toThrow('offline')
  })

  it('reads the soil only in the earthquake map', async () => {
    const properties = { kind: 'soft', producer: 'CISMID-UNI', year: 2025 }
    const layers = { earthquake_soils: [area({ level: 3, ...properties })] }
    expect((await ask('earthquake', layers)).soil).toEqual(properties)
    expect((await ask('earthquake', {})).soil).toBeNull()
    expect((await ask('flood', layers)).soil).toBeNull()
  })

  it('finds every point that was touched, from both lists of the map', async () => {
    const readers = [
      markerNorth('river-points_markers', 10, 4, { ref: 1 }),
      markerNorth('flood_markers', 10, 2, { ref: 1 }),
      markerNorth('flood_markers', 10, 900, { ref: 2 }),
    ]
    const readLayer: ReadLayer = async (...request) =>
      (await Promise.all(readers.map((read) => read(...request)))).flat()
    const { nearest, touched } = await queryLayer('flood', point, readLayer)
    expect(touched.map(({ layer }) => layer)).toEqual(['flood', 'river-points'])
    expect(nearest).toEqual(touched[0])
  })
})

describe('locateMarker', () => {
  it('finds the exact position of the point drawn on the map, not of its neighbor', async () => {
    const readers = [
      markerNorth('flood_markers', 10, 30, { ref: 7 }),
      markerNorth('flood_markers', 10, 400, { ref: 8 }),
    ]
    const readLayer: ReadLayer = async (...request) =>
      (await Promise.all(readers.map((read) => read(...request)))).flat()
    const { lng, lat } = await locateMarker({ layer: 'flood', position: point, ref: 8 }, readLayer)
    expect(lng).toBeCloseTo(point.lng, 5)
    expect(lat).toBeCloseTo(point.lat + 400 / 111_320, 5)
  })

  it('keeps the position when the point is not found', async () => {
    const marker = { layer: 'flood', position: point, ref: 8 } as const
    expect(await locateMarker(marker, readerOf({}))).toEqual(point)
  })
})

describe('readDetails', () => {
  const marker = { layer: 'flood', distance: 0, position: point } as const

  it('joins the long texts of the same point', async () => {
    const readLayer: ReadLayer = (_archive, layer, { zoom }) =>
      Promise.resolve(
        layer === 'flood_details' && zoom === DETAILS_ZOOM
          ? [area({ ref: 1, description: 'Otro' }), area({ ref: 2, description: 'El río subió.' })]
          : [],
      )
    const details = { ref: 2, type: 'Inundación de río' }
    expect(await readDetails({ ...marker, details }, readLayer)).toEqual({
      ...details,
      description: 'El río subió.',
    })
  })

  it('does not look for texts when the point has none', async () => {
    const failing: ReadLayer = () => Promise.reject(new Error('unexpected'))
    expect(await readDetails({ ...marker, details: { year: 1746 } }, failing)).toEqual({
      year: 1746,
    })
  })
})

describe('damage by block', () => {
  const block = (level: number, rings = everywhere) =>
    area({ level, study: '150132', year: 2010 }, rings)

  it('answers with the block painted on top', async () => {
    const layers = { 'building-damage_zones': [block(1), block(5)] }
    expect(await ask('building-damage', layers)).toMatchObject({
      zone: { kind: 'level', level: 5 },
      block: { study: '150132', year: 2010, distance: 0 },
    })
  })

  it('uses the nearest block from the street, but not a far one', async () => {
    const { u, v } = toTilePosition(point, 14)
    const beside = (gap: number) => [
      [
        [u + gap, v - 0.01],
        [u + gap + 0.01, v - 0.01],
        [u + gap + 0.01, v + 0.01],
        [u + gap, v + 0.01],
        [u + gap, v - 0.01],
      ],
    ]
    const near = await ask('building-damage', {
      'building-damage_zones': [block(3, beside(0.004))],
    })
    expect(near.zone).toEqual({ kind: 'level', level: 3 })
    expect(near.block?.distance).toBeGreaterThan(5)
    expect(near.block?.distance).toBeLessThan(15)
    const far = await ask('building-damage', {
      'building-damage_zones': [block(3, beside(0.05))],
    })
    expect(far).toMatchObject({ zone: { kind: 'no-zone' }, block: null })
  })
})
