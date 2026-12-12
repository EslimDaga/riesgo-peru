import { distanceInMeters, isInsideRings, type Ring } from './geometry.ts'
import { isHazardLevel, type HazardLevel } from './hazard-levels.ts'
import { ARCHIVE_OF, hasZones, type ArchiveId, type HazardId } from './hazards.ts'
import { fromTilePosition, toTilePosition, type TileAddress } from './tile-math.ts'
import type { LngLat } from './url-state.ts'

export type Details = Readonly<Record<string, string | number | boolean>>

export type TileFeature = {
  kind: 'point' | 'line' | 'area'
  rings: readonly Ring[]
  properties: Details
}

export type ReadLayer = (
  archive: ArchiveId | 'boundaries',
  layer: string,
  tile: TileAddress,
) => Promise<readonly TileFeature[]>

export type District = { code: string; name: string; region: string }

export type ZoneAnswer =
  { kind: 'level'; level: HazardLevel } | { kind: 'no-zone' } | { kind: 'no-data' }

export type NearbyMarker = { distance: number; details: Details }

export type HazardAnswer = {
  zone: ZoneAnswer | null
  nearest: NearbyMarker | null
  overlayLevel: HazardLevel | null
}

type MarkerSearch = { zoom: number; radius: number }

const ZONE_ZOOM = 14
const BOUNDARY_ZOOM = 12
const METERS_PER_DEGREE = 111_320

export const MARKER_SEARCH: Record<HazardId, MarkerSearch | null> = {
  flood: { zoom: 14, radius: 500 },
  landslide: { zoom: 14, radius: 1000 },
  earthquake: { zoom: 8, radius: 50_000 },
  fault: { zoom: 8, radius: 50_000 },
  volcano: { zoom: 8, radius: 100_000 },
  cold: null,
  rain: { zoom: 8, radius: 50_000 },
}

const textOf = ({ properties }: TileFeature, key: string) => String(properties[key] ?? '')

const featuresAt = async (
  readLayer: ReadLayer,
  archive: ArchiveId | 'boundaries',
  layer: string,
  point: LngLat,
  zoom: number,
) => {
  const position = toTilePosition(point, zoom)
  const features = await readLayer(archive, layer, position)
  return features.filter(({ rings }) => isInsideRings(position.u, position.v, rings))
}

export const queryDistrict = async (
  point: LngLat,
  readLayer: ReadLayer,
): Promise<District | null> => {
  const [feature] = await featuresAt(readLayer, 'boundaries', 'districts', point, BOUNDARY_ZOOM)
  if (!feature) return null
  return {
    code: textOf(feature, 'code'),
    name: textOf(feature, 'name'),
    region: textOf(feature, 'region'),
  }
}

const highestLevel = (features: readonly TileFeature[]): HazardLevel | null =>
  features
    .map(({ properties }) => properties.level)
    .filter(isHazardLevel)
    .toSorted((a, b) => b - a)[0] ?? null

export const queryZone = async (
  hazard: HazardId,
  point: LngLat,
  readLayer: ReadLayer,
): Promise<ZoneAnswer | null> => {
  if (!hasZones(hazard)) return null
  const archive = ARCHIVE_OF[hazard]
  const [zones, gaps] = await Promise.all([
    featuresAt(readLayer, archive, `${hazard}_zones`, point, ZONE_ZOOM),
    featuresAt(readLayer, archive, `${hazard}_gaps`, point, ZONE_ZOOM),
  ])
  const level = highestLevel(zones)
  if (level) return { kind: 'level', level }
  return { kind: gaps.length > 0 ? 'no-data' : 'no-zone' }
}

const tilesAround = ({ lng, lat }: LngLat, { zoom, radius }: MarkerSearch): TileAddress[] => {
  const deltaLat = radius / METERS_PER_DEGREE
  const deltaLng = deltaLat / Math.cos((lat * Math.PI) / 180)
  const first = toTilePosition({ lng: lng - deltaLng, lat: lat + deltaLat }, zoom)
  const last = toTilePosition({ lng: lng + deltaLng, lat: lat - deltaLat }, zoom)
  return Array.from({ length: last.x - first.x + 1 }, (_, column) =>
    Array.from({ length: last.y - first.y + 1 }, (_, row) => ({
      zoom,
      x: first.x + column,
      y: first.y + row,
    })),
  ).flat()
}

const closestOnSegment = (
  point: readonly number[],
  start: readonly number[],
  end: readonly number[],
): readonly [number, number] => {
  const [x = 0, y = 0] = point
  const [ax = 0, ay = 0] = start
  const [bx = 0, by = 0] = end
  const length = (bx - ax) ** 2 + (by - ay) ** 2
  const progress = length === 0 ? 0 : ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / length
  const clamped = Math.min(1, Math.max(0, progress))
  return [ax + (bx - ax) * clamped, ay + (by - ay) * clamped]
}

const positionsOf = ({ kind, rings }: TileFeature, target: readonly number[]) =>
  rings.flatMap((ring) =>
    kind === 'line'
      ? ring.slice(1).map((end, index) => closestOnSegment(target, ring[index] ?? end, end))
      : ring,
  )

const distanceTo = (feature: TileFeature, tile: TileAddress, point: LngLat) => {
  const origin = toTilePosition(point, tile.zoom)
  const target = [origin.x + origin.u - tile.x, origin.y + origin.v - tile.y]
  const distances = positionsOf(feature, target).map(([u = 0, v = 0]) =>
    distanceInMeters(point, fromTilePosition({ ...tile, u, v })),
  )
  return Math.min(...distances)
}

const queryNearest = async (
  hazard: HazardId,
  point: LngLat,
  readLayer: ReadLayer,
): Promise<NearbyMarker | null> => {
  const search = MARKER_SEARCH[hazard]
  if (!search) return null
  const markers = await Promise.all(
    tilesAround(point, search).map(async (tile) => {
      const features = await readLayer(ARCHIVE_OF[hazard], `${hazard}_markers`, tile)
      return features.map((feature) => ({
        distance: distanceTo(feature, tile, point),
        details: feature.properties,
      }))
    }),
  )
  return (
    markers
      .flat()
      .filter(({ distance }) => distance <= search.radius)
      .toSorted((a, b) => a.distance - b.distance)[0] ?? null
  )
}

const queryOverlay = async (hazard: HazardId, point: LngLat, readLayer: ReadLayer) =>
  hazard === 'earthquake'
    ? highestLevel(
        await featuresAt(readLayer, ARCHIVE_OF[hazard], `${hazard}_overlay`, point, ZONE_ZOOM),
      )
    : null

export const queryHazard = async (
  hazard: HazardId,
  point: LngLat,
  readLayer: ReadLayer,
): Promise<HazardAnswer> => {
  const [zone, nearest, overlayLevel] = await Promise.all([
    queryZone(hazard, point, readLayer),
    queryNearest(hazard, point, readLayer),
    queryOverlay(hazard, point, readLayer),
  ])
  return { zone, nearest, overlayLevel }
}
