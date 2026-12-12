import { describe, expect, it } from 'vitest'
import type { HazardId } from '@/lib/hazards'
import { queryDistrict, queryHazard, type ReadLayer, type TileFeature } from '@/lib/point-query'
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

const ask = (hazard: HazardId, layers: Record<string, TileFeature[]>) =>
  queryHazard(hazard, point, readerOf(layers))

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

describe('queryHazard', () => {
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

  it('reads the tsunami level only for earthquakes', async () => {
    const layers = { earthquake_overlay: [area({ level: 4 })] }
    expect((await ask('earthquake', layers)).overlayLevel).toBe(4)
    expect((await ask('flood', layers)).overlayLevel).toBeNull()
  })

  it('finds a critical point within 500 meters', async () => {
    const details = { sector: 'Mollendo', river: 'Ica', years: '2017-2020' }
    const readLayer = markerNorth('flood_markers', 14, 480, details)
    const { nearest } = await queryHazard('flood', point, readLayer)
    expect(nearest?.details).toEqual(details)
    expect(nearest?.distance).toBeGreaterThan(470)
    expect(nearest?.distance).toBeLessThan(490)
  })

  it('ignores critical points farther than 500 meters', async () => {
    const readLayer = markerNorth('flood_markers', 14, 540, {})
    expect((await queryHazard('flood', point, readLayer)).nearest).toBeNull()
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
    const { nearest } = await queryHazard('fault', point, readLayer)
    expect(nearest?.distance).toBeGreaterThan(1400)
    expect(nearest?.distance).toBeLessThan(1600)
  })

  it('does not hide a failed read', async () => {
    const failing: ReadLayer = () => Promise.reject(new Error('offline'))
    await expect(queryHazard('flood', point, failing)).rejects.toThrow('offline')
  })
})
