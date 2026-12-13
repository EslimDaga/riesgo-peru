import { distanceInMeters, isInsideRings, type Ring } from './geometry.ts'
import { isHazardLevel, type HazardLevel } from './hazard-levels.ts'
import type { ArchiveId } from './hazards.ts'
import { archiveOf, isZoned, markersOf, type LayerId, type MarkedLayerId } from './layers.ts'
import { isSoilKind, type SoilKind } from './soils.ts'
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

export type NearbyMarker = {
  layer: MarkedLayerId
  distance: number
  position: LngLat
  details: Details
}

export type SoilAnswer = { kind: SoilKind; producer: string; year: number }

export type BlockAnswer = { study: string; year: number; distance: number }

export type LayerAnswer = {
  zone: ZoneAnswer | null
  nearest: NearbyMarker | null
  touched: readonly NearbyMarker[]
  soil: SoilAnswer | null
  block: BlockAnswer | null
}

export type DrawnMarker = { layer: MarkedLayerId; position: LngLat; ref: number | null }

type MarkerSearch = { zoom: number; radius: number }

export const DETAILS_ZOOM = 12

const ZONE_ZOOM = 14
const BOUNDARY_ZOOM = 12
const METERS_PER_DEGREE = 111_320
const TOUCH_DISTANCE = 20
const BLOCK_SEARCH: MarkerSearch = { zoom: ZONE_ZOOM, radius: 40 }

export const MARKER_SEARCH: Record<MarkedLayerId, MarkerSearch> = {
  'plate-coupling': { zoom: 8, radius: 100_000 },
  flood: { zoom: 10, radius: 2000 },
  landslide: { zoom: 10, radius: 2000 },
  'river-points': { zoom: 10, radius: 2000 },
  'landslide-records': { zoom: 10, radius: 2000 },
  'recent-earthquakes': { zoom: 8, radius: 50_000 },
  'past-earthquakes': { zoom: 8, radius: 50_000 },
  fault: { zoom: 8, radius: 50_000 },
  'active-volcanoes': { zoom: 8, radius: 100_000 },
  'potential-volcanoes': { zoom: 8, radius: 100_000 },
  'rain-stations': { zoom: 8, radius: 50_000 },
}

export const isTouched = ({ distance }: { distance: number }) => distance < TOUCH_DISTANCE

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
  layer: LayerId,
  point: LngLat,
  readLayer: ReadLayer,
): Promise<ZoneAnswer | null> => {
  if (!isZoned(layer)) return null
  const archive = archiveOf(layer)
  const [zones, gaps] = await Promise.all([
    featuresAt(readLayer, archive, `${layer}_zones`, point, ZONE_ZOOM),
    featuresAt(readLayer, archive, `${layer}_gaps`, point, ZONE_ZOOM),
  ])
  const level = highestLevel(zones)
  if (level) return { kind: 'level', level }
  return { kind: gaps.length > 0 ? 'no-data' : 'no-zone' }
}

const querySoil = async (
  layer: LayerId,
  point: LngLat,
  readLayer: ReadLayer,
): Promise<SoilAnswer | null> => {
  if (layer !== 'earthquake') return null
  const [soil] = await featuresAt(readLayer, archiveOf(layer), 'earthquake_soils', point, ZONE_ZOOM)
  const kind = soil?.properties.kind
  if (!soil || !isSoilKind(kind)) return null
  return { kind, producer: textOf(soil, 'producer'), year: Number(soil.properties.year) }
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

const pointInTile = (point: LngLat, tile: TileAddress) => {
  const { x, y, u, v } = toTilePosition(point, tile.zoom)
  return [x + u - tile.x, y + v - tile.y] as const
}

const distanceToArea = ({ rings }: TileFeature, tile: TileAddress, point: LngLat) => {
  const target = pointInTile(point, tile)
  if (isInsideRings(...target, rings)) return 0
  const distances = rings.flatMap((ring) =>
    ring.slice(1).map((end, index) => {
      const [u, v] = closestOnSegment(target, ring[index] ?? end, end)
      return distanceInMeters(point, fromTilePosition({ ...tile, u, v }))
    }),
  )
  return Math.min(...distances)
}

const closestTo = (
  layer: MarkedLayerId,
  feature: TileFeature,
  tile: TileAddress,
  point: LngLat,
): NearbyMarker[] => {
  return positionsOf(feature, pointInTile(point, tile))
    .map(([u = 0, v = 0]) => {
      const position = fromTilePosition({ ...tile, u, v })
      const distance = distanceInMeters(point, position)
      return { layer, distance, position, details: feature.properties }
    })
    .toSorted(byDistance)
    .slice(0, 1)
}

const byDistance = (a: NearbyMarker, b: NearbyMarker) => a.distance - b.distance

const refOf = ({ ref }: Details) => (typeof ref === 'number' ? ref : null)

const uniqueMarkers = (markers: readonly NearbyMarker[]) => {
  const seen = new Set<string>()
  return markers.filter(({ layer, position, details }) => {
    const key = `${layer}/${refOf(details) ?? `${position.lng}/${position.lat}`}`
    return !seen.has(key) && seen.add(key)
  })
}

const queryMarkers = async (
  layers: readonly MarkedLayerId[],
  point: LngLat,
  readLayer: ReadLayer,
): Promise<NearbyMarker[]> => {
  const found = await Promise.all(
    layers.flatMap((layer) =>
      tilesAround(point, MARKER_SEARCH[layer]).map(async (tile) => {
        const features = await readLayer(archiveOf(layer), `${layer}_markers`, tile)
        return features.flatMap((feature) => closestTo(layer, feature, tile, point))
      }),
    ),
  )
  return uniqueMarkers(
    found
      .flat()
      .filter(({ layer, distance }) => distance <= MARKER_SEARCH[layer].radius)
      .toSorted(byDistance),
  )
}

export const locateMarker = async (
  { layer, position, ref }: DrawnMarker,
  readLayer: ReadLayer,
): Promise<LngLat> => {
  const markers = await queryMarkers([layer], position, readLayer)
  const same = ref === null ? undefined : markers.find(({ details }) => refOf(details) === ref)
  return (same ?? markers[0])?.position ?? position
}

export const readDetails = async (
  { layer, position, details }: NearbyMarker,
  readLayer: ReadLayer,
): Promise<Details> => {
  const ref = refOf(details)
  if (ref === null) return details
  const tile = toTilePosition(position, DETAILS_ZOOM)
  const features = await readLayer(archiveOf(layer), `${layer}_details`, tile)
  const found = features.find(({ properties }) => properties.ref === ref)
  return { ...details, ...found?.properties }
}

const findBlock = async (point: LngLat, readLayer: ReadLayer) => {
  const found = await Promise.all(
    tilesAround(point, BLOCK_SEARCH).map(async (tile) => {
      const blocks = await readLayer('hazards', 'building-damage_zones', tile)
      return blocks.map((block) => ({ block, distance: distanceToArea(block, tile, point) }))
    }),
  )
  return found
    .flat()
    .filter(({ distance }) => distance <= BLOCK_SEARCH.radius)
    .reduce<{ block: TileFeature; distance: number } | null>(
      (best, next) => (best && best.distance < next.distance ? best : next),
      null,
    )
}

const queryDamage = async (point: LngLat, readLayer: ReadLayer): Promise<LayerAnswer> => {
  const found = await findBlock(point, readLayer)
  const level = found?.block.properties.level
  const answer = { nearest: null, touched: [], soil: null }
  if (!found || !isHazardLevel(level)) return { ...answer, zone: { kind: 'no-zone' }, block: null }
  const { block, distance } = found
  return {
    ...answer,
    zone: { kind: 'level', level },
    block: { study: textOf(block, 'study'), year: Number(block.properties.year), distance },
  }
}

export const queryLayer = async (
  layer: LayerId,
  point: LngLat,
  readLayer: ReadLayer,
): Promise<LayerAnswer> => {
  if (layer === 'building-damage') return queryDamage(point, readLayer)
  const [zone, markers, soil] = await Promise.all([
    queryZone(layer, point, readLayer),
    queryMarkers(markersOf(layer), point, readLayer),
    querySoil(layer, point, readLayer),
  ])
  return {
    zone,
    nearest: markers[0] ?? null,
    touched: markers.filter(isTouched),
    soil,
    block: null,
  }
}
