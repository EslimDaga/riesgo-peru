import { PMTiles, type RangeResponse } from 'pmtiles'
import { tilesUrl } from './data-url'
import { waitWhileFlying } from './flight'
import type { LayerId } from './layers'
import type { Manifest } from './manifest'
import {
  locateMarker,
  queryDistrict,
  queryLayer,
  queryZone,
  readDetails,
  type DrawnMarker,
  type NearbyMarker,
  type ReadLayer,
} from './point-query'
import { createRecentCache } from './recent-cache'
import { createTileReader } from './tile-reader'
import type { LngLat } from './url-state'

const CACHED_TILES = 256

const copyResponse = (response: RangeResponse | undefined) =>
  response && { ...response, data: response.data.slice(0) }

class CachedArchive extends PMTiles {
  private readonly tiles = createRecentCache<RangeResponse | undefined>(CACHED_TILES)

  override async getZxy(zoom: number, x: number, y: number, signal?: AbortSignal) {
    const load = () => super.getZxy(zoom, x, y, signal)
    return copyResponse(await this.tiles.read(`${zoom}/${x}/${y}`, load))
  }
}

class MapArchive extends PMTiles {
  private readonly archive: PMTiles

  constructor(archive: PMTiles) {
    super(archive.source, archive.cache)
    this.archive = archive
  }

  override async getZxy(zoom: number, x: number, y: number, signal?: AbortSignal) {
    await waitWhileFlying(signal)
    return this.archive.getZxy(zoom, x, y, signal)
  }
}

const opened = new Map<string, PMTiles>()

export const openArchive = (file: string): PMTiles => {
  const url = new URL(tilesUrl(file), window.location.origin).href
  const archive = opened.get(file) ?? new CachedArchive(url)
  opened.set(file, archive)
  return archive
}

export const openMapArchive = (file: string): PMTiles => new MapArchive(openArchive(file))

const readerOf = ({ boundaries, flood, landslide, hazards }: Manifest['files']): ReadLayer =>
  createTileReader({
    boundaries: openArchive(boundaries),
    flood: openArchive(flood),
    landslide: openArchive(landslide),
    hazards: openArchive(hazards),
  })

export const readDistrict = (files: Manifest['files'], point: LngLat) =>
  queryDistrict(point, readerOf(files))

export const readLayerAnswer = (files: Manifest['files'], layer: LayerId, point: LngLat) =>
  queryLayer(layer, point, readerOf(files))

export const readZone = (files: Manifest['files'], layer: LayerId, point: LngLat) =>
  queryZone(layer, point, readerOf(files))

export const findMarkerPosition = (files: Manifest['files'], marker: DrawnMarker) =>
  locateMarker(marker, readerOf(files))

export const readMarkerDetails = (files: Manifest['files'], marker: NearbyMarker) =>
  readDetails(marker, readerOf(files))
