import { BRAND_INK } from './brand'
import { layers as basemapLayers } from '@protomaps/basemaps'
import type {
  ExpressionSpecification,
  LayerSpecification,
  SourceSpecification,
  StyleSpecification,
} from 'maplibre-gl'
import { outlineLines, outlineMask, traceGradient, type Outline } from './focus'
import {
  DETAIL_SOURCE,
  markerLayers,
  overviewSource,
  zoneLayers,
  type LayerStyleOptions,
} from './layer-styles'
import { hasOverview, type LayerId } from './layers'
import { FLAVORS } from './map-flavors'
import type { Theme } from './theme'

export type StyleOptions = LayerStyleOptions & {
  pixelRatio: number
  outline: Outline | null
  revealed: boolean
  urls: { basemap: string; boundaries: string; detail: string; overview: string | null }
}

export const OVERVIEW_TILE_PIXELS = 512
export const FOCUS_MASK_OPACITY = 0.6
export const FOCUS_HALO_OPACITY = 0.28

const OMITTED_LAYERS = new Set([
  'landuse_pedestrian',
  'landuse_pier',
  'roads_shields',
  'roads_oneway',
  'pois',
  'address_label',
])

const FIRST_LAYER_ABOVE_ZONES = 'water'
const LAYERS_WITH_NAMES: readonly LayerId[] = [
  'active-volcanoes',
  'potential-volcanoes',
  'rain-stations',
]
const FIRST_LABEL_LAYER = 'water_waterway_label'
const LABEL_FONT = ['Bricolage Grotesque Medium', 'Bricolage Grotesque']
const LABEL_TEXT: ExpressionSpecification = ['coalesce', ['get', 'name:es'], ['get', 'name']]

const simplifyLabel = (layer: LayerSpecification): LayerSpecification => {
  if (layer.type !== 'symbol') return layer
  const { 'icon-image': _icon, ...layout } = layer.layout ?? {}
  return { ...layer, layout: { ...layout, 'text-font': LABEL_FONT, 'text-field': LABEL_TEXT } }
}

const districtLayer = (theme: Theme): LayerSpecification => ({
  id: 'district-borders',
  type: 'line',
  source: 'boundaries',
  'source-layer': 'districts',
  minzoom: 8,
  paint: {
    'line-color': FLAVORS[theme].boundaries,
    'line-width': 1,
    'line-opacity': 0.6,
    'line-dasharray': [3, 2],
  },
})

export const focusColor = (theme: Theme) => FLAVORS[theme].city_label

const focusLayers = ({ theme, outline, revealed }: StyleOptions): LayerSpecification[] => {
  if (!outline) return []
  return [
    {
      id: 'focus-mask',
      type: 'fill',
      source: 'focus-mask',
      paint: {
        'fill-color': FLAVORS[theme].background,
        'fill-opacity': revealed ? FOCUS_MASK_OPACITY : 0,
        'fill-opacity-transition': { duration: 0 },
        'fill-antialias': false,
      },
    },
    {
      id: 'focus-halo',
      type: 'line',
      source: 'focus-line',
      layout: { 'line-join': 'round' },
      paint: {
        'line-color': BRAND_INK[theme],
        'line-width': 12,
        'line-blur': 8,
        'line-opacity': revealed ? FOCUS_HALO_OPACITY : 0,
        'line-opacity-transition': { duration: 0 },
      },
    },
    {
      id: 'focus-line',
      type: 'line',
      source: 'focus-line',
      layout: { 'line-join': 'round', 'line-cap': 'round' },
      paint: {
        'line-gradient': traceGradient(focusColor(theme), revealed ? 1 : 0),
        'line-width': 2.8,
      },
    },
  ]
}

const focusSources = (outline: Outline | null): Record<string, SourceSpecification> =>
  outline
    ? {
        'focus-mask': { type: 'geojson', data: outlineMask(outline) },
        'focus-line': { type: 'geojson', data: outlineLines(outline), lineMetrics: true },
      }
    : {}

const insertBefore = (
  layers: readonly LayerSpecification[],
  id: string,
  added: readonly LayerSpecification[],
) => {
  const index = layers.findIndex((layer) => layer.id === id)
  return index < 0 ? [...layers, ...added] : layers.toSpliced(index, 0, ...added)
}

const moveBefore = (layers: readonly LayerSpecification[], id: string, moved: string) =>
  insertBefore(
    layers.filter((layer) => layer.id !== moved),
    id,
    layers.filter((layer) => layer.id === moved),
  )

const overviewSources = ({
  layer,
  pixelRatio,
  urls,
}: StyleOptions): Record<string, SourceSpecification> =>
  hasOverview(layer) && urls.overview
    ? {
        [overviewSource(layer)]: {
          type: 'raster',
          url: `pmtiles://${urls.overview}`,
          tileSize: OVERVIEW_TILE_PIXELS / (pixelRatio > 1 ? 2 : 1),
        },
      }
    : {}

export const buildMapStyle = (options: StyleOptions): StyleSpecification => {
  const { theme, urls, outline } = options
  const base = basemapLayers('basemap', FLAVORS[theme], { lang: 'es' })
    .filter(({ id }) => !OMITTED_LAYERS.has(id))
    .map(simplifyLabel)
  const markers = markerLayers(options)
  const namesMarkers = LAYERS_WITH_NAMES.includes(options.layer)
  const ground = moveBefore(base, FIRST_LAYER_ABOVE_ZONES, 'buildings')
  const withZones = insertBefore(ground, FIRST_LAYER_ABOVE_ZONES, zoneLayers(options))
  return {
    version: 8,
    sources: {
      basemap: { type: 'vector', url: `pmtiles://${urls.basemap}` },
      boundaries: { type: 'vector', url: `pmtiles://${urls.boundaries}` },
      [DETAIL_SOURCE]: { type: 'vector', url: `pmtiles://${urls.detail}` },
      ...overviewSources(options),
      ...focusSources(outline),
    },
    layers: [
      ...insertBefore(withZones, FIRST_LABEL_LAYER, [
        districtLayer(theme),
        ...(namesMarkers ? [] : markers),
        ...focusLayers(options),
      ]),
      ...(namesMarkers ? markers : []),
    ],
  }
}
