import { addProtocol, getVersion, setWorkerUrl, type Map as MapLibreMap } from 'maplibre-gl'
import { Protocol } from 'pmtiles'
import { openArchive, openMapArchive } from './archives'
import { ARCHIVE_OF, hasZones, type HazardId } from './hazards'
import type { Manifest } from './manifest'
import { createMapImage } from './map-images'
import { buildMapStyle, OVERVIEW_TILE_PIXELS, type StyleOptions } from './map-style'
import type { Theme } from './theme'
import type { MapView } from './url-state'
import { visibleTiles, type Viewport } from './visible-tiles'

const VECTOR_TILE_PIXELS = 512
const LAST_VECTOR_ZOOM = 14
const FIRST_DETAIL_ZOOM = 11

const protocol = new Protocol()

setWorkerUrl(
  new URL(`/vendor/maplibre-${getVersion()}/maplibre-gl-worker.mjs`, window.location.origin).href,
)
addProtocol('pmtiles', protocol.tile)

const register = (file: string) => {
  const archive = openMapArchive(file)
  protocol.add(archive)
  return archive.source.getKey()
}

const overviewFile = ({ overviews }: Manifest, hazard: HazardId, theme: Theme) =>
  hasZones(hazard) ? overviews[hazard][theme] : null

export const addImageResolver = (map: MapLibreMap) =>
  map.setMissingStyleImageResolver((id) => {
    const image = createMapImage(id)
    if (image && !map.hasImage(id)) map.addImage(id, image.data, { pixelRatio: image.pixelRatio })
  })

export const createStyle = (manifest: Manifest, options: Omit<StyleOptions, 'urls'>) => {
  const { files } = manifest
  const overview = overviewFile(manifest, options.hazard, options.theme)
  return buildMapStyle({
    ...options,
    urls: {
      basemap: register(files.basemap),
      boundaries: register(files.boundaries),
      detail: register(files[ARCHIVE_OF[options.hazard]]),
      overview: overview && register(overview),
    },
  })
}

type Destination = { view: MapView; viewport: Viewport; hazard: HazardId; theme: Theme }

const hazardTiles = (manifest: Manifest, { view, viewport, hazard, theme }: Destination) => {
  const overview = overviewFile(manifest, hazard, theme)
  if (view.zoom >= FIRST_DETAIL_ZOOM || !overview)
    return {
      file: manifest.files[ARCHIVE_OF[hazard]],
      tiles: visibleTiles(view, viewport, {
        tilePixels: VECTOR_TILE_PIXELS,
        maxZoom: LAST_VECTOR_ZOOM,
        rounded: false,
      }),
    }
  return {
    file: overview,
    tiles: visibleTiles(view, viewport, {
      tilePixels: OVERVIEW_TILE_PIXELS / (window.devicePixelRatio > 1 ? 2 : 1),
      maxZoom: FIRST_DETAIL_ZOOM,
      rounded: true,
    }),
  }
}

export const preloadDestination = (manifest: Manifest, destination: Destination) => {
  const basemap = {
    file: manifest.files.basemap,
    tiles: visibleTiles(destination.view, destination.viewport, {
      tilePixels: VECTOR_TILE_PIXELS,
      maxZoom: LAST_VECTOR_ZOOM,
      rounded: false,
    }),
  }
  ;[basemap, hazardTiles(manifest, destination)].forEach(({ file, tiles }) =>
    tiles.forEach(({ zoom, x, y }) => {
      openArchive(file)
        .getZxy(zoom, x, y)
        .catch(() => undefined)
    }),
  )
}
