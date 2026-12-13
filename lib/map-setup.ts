import type { Map as MapboxMap } from 'mapbox-gl'
import { tilesUrl } from './data-url'
import { archiveOf, hasOverview, type LayerId } from './layers'
import { SOIL_LAYER } from './layer-styles'
import type { Manifest } from './manifest'
import { createMapImage } from './map-images'
import { buildMapStyle, type StyleOptions } from './map-style'
import type { Theme } from './theme'

const archiveUrl = (file: string) => new URL(tilesUrl(file), window.location.origin).href

const overviewFile = ({ overviews }: Manifest, layer: LayerId, theme: Theme) =>
  hasOverview(layer) ? overviews[layer][theme] : null

export const addImageResolver = (map: MapboxMap) =>
  map.on('styleimagemissing', ({ id }) => {
    const image = createMapImage(id)
    if (image && !map.hasImage(id)) map.addImage(id, image.data, { pixelRatio: image.pixelRatio })
  })

export const createStyle = (manifest: Manifest, options: Omit<StyleOptions, 'urls'>) => {
  const { files } = manifest
  const overview = overviewFile(manifest, options.layer, options.theme)
  return buildMapStyle({
    ...options,
    urls: {
      boundaries: archiveUrl(files.boundaries),
      detail: archiveUrl(files[archiveOf(options.layer)]),
      overview: overview && archiveUrl(overview),
    },
  })
}

export const showsSoils = (map: MapboxMap) =>
  Boolean(map.getLayer(SOIL_LAYER)) &&
  map.queryRenderedFeatures({ layers: [SOIL_LAYER] }).length > 0

const ignoreAbortedRequests = () => undefined

export const disposeMap = (map: MapboxMap) => {
  map.remove()
  map.on('error', ignoreAbortedRequests)
}
