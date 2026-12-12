import { PMTiles, type RangeResponse } from 'pmtiles'
import { waitWhileFlying } from './flight'
import type { HazardId } from './hazards'
import type { Manifest } from './manifest'
import { queryDistrict, queryHazard, queryZone, type ReadLayer } from './point-query'
import { createRecentCache } from './recent-cache'
import { createTileReader } from './tile-reader'
import type { LngLat } from './url-state'

const TILES_URL = process.env.NEXT_PUBLIC_TILES_URL ?? '/tiles'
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
  const url = new URL(`${TILES_URL}/${file}`, window.location.origin).href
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

export const readHazard = (files: Manifest['files'], hazard: HazardId, point: LngLat) =>
  queryHazard(hazard, point, readerOf(files))

export const readZone = (files: Manifest['files'], hazard: HazardId, point: LngLat) =>
  queryZone(hazard, point, readerOf(files))
