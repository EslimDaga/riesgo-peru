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
  type HazardLayerOptions,
} from './hazard-layers'
import { hasZones } from './hazards'
import { FLAVORS } from './map-flavors'
import type { Theme } from './theme'

export type StyleOptions = HazardLayerOptions & {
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

const FIRST_LAYER_ABOVE_HAZARDS = 'water'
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
        'line-color': theme === 'dark' ? '#7FD3D3' : '#0B5C63',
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

const overviewSources = ({
  hazard,
  pixelRatio,
  urls,
}: StyleOptions): Record<string, SourceSpecification> =>
  hasZones(hazard) && urls.overview
    ? {
        [overviewSource(hazard)]: {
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
  const withHazards = insertBefore(base, FIRST_LAYER_ABOVE_HAZARDS, zoneLayers(options))
  return {
    version: 8,
    sources: {
      basemap: { type: 'vector', url: `pmtiles://${urls.basemap}` },
      boundaries: { type: 'vector', url: `pmtiles://${urls.boundaries}` },
      [DETAIL_SOURCE]: { type: 'vector', url: `pmtiles://${urls.detail}` },
      ...overviewSources(options),
      ...focusSources(outline),
    },
    layers: insertBefore(withHazards, FIRST_LABEL_LAYER, [
      districtLayer(theme),
      ...focusLayers(options),
      ...markerLayers(options),
    ]),
  }
}
