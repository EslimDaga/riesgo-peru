import type { LayerSpecification, SourceSpecification, StyleSpecification } from 'mapbox-gl'
import { BRAND_INK } from './brand'
import { outlineLines, outlineMask, traceGradient, type Outline } from './focus'
import {
  DETAIL_SOURCE,
  markerLayers,
  overviewSource,
  zoneLayers,
  type LayerStyleOptions,
} from './layer-styles'
import { hasOverview } from './layers'
import type { Theme } from './theme'

export type StyleOptions = LayerStyleOptions & {
  basemapTheme?: Theme
  pixelRatio: number
  outline: Outline | null
  revealed: boolean
  urls: { boundaries: string; detail: string; overview: string | null }
}

export const OVERVIEW_TILE_PIXELS = 512
export const FOCUS_MASK_OPACITY = 0.6
export const FOCUS_HALO_OPACITY = 0.28

export const BASEMAP_ID = 'basemap'

const BASEMAP_URL = 'mapbox://styles/mapbox/standard'
const GLYPHS_URL = 'mapbox://fonts/mapbox/{fontstack}/{range}.pbf'
export const LIGHT_PRESETS: Record<Theme, string> = { light: 'day', dark: 'night' }
const BORDERS: Record<Theme, string> = { light: '#8A8171', dark: '#7C858A' }
const BACKDROP: Record<Theme, string> = { light: '#F4F1EA', dark: '#1B1F22' }
const FOCUS_INK: Record<Theme, string> = { light: '#1B2322', dark: '#F2F1EE' }

type Slot = 'bottom' | 'middle' | 'top'

const glow = ({ type }: LayerSpecification): Record<string, number> =>
  type === 'symbol'
    ? { 'icon-emissive-strength': 1, 'text-emissive-strength': 1 }
    : { [`${type}-emissive-strength`]: 1 }

const placeIn =
  (slot: Slot) =>
  (layer: LayerSpecification): LayerSpecification =>
    ({ ...layer, slot, paint: { ...layer.paint, ...glow(layer) } }) as LayerSpecification

const districtLayer = (theme: Theme): LayerSpecification => ({
  id: 'district-borders',
  type: 'line',
  source: 'boundaries',
  'source-layer': 'districts',
  minzoom: 8,
  paint: {
    'line-color': BORDERS[theme],
    'line-width': 1,
    'line-opacity': 0.6,
    'line-dasharray': [3, 2],
  },
})

export const focusColor = (theme: Theme) => FOCUS_INK[theme]

const focusLayers = ({ theme, outline, revealed }: StyleOptions): LayerSpecification[] => {
  if (!outline) return []
  return [
    {
      id: 'focus-mask',
      type: 'fill',
      source: 'focus-mask',
      paint: {
        'fill-color': BACKDROP[theme],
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

const overviewSources = ({
  layer,
  pixelRatio,
  urls,
}: StyleOptions): Record<string, SourceSpecification> =>
  hasOverview(layer) && urls.overview
    ? {
        [overviewSource(layer)]: {
          type: 'raster',
          url: urls.overview,
          tileSize: OVERVIEW_TILE_PIXELS / (pixelRatio > 1 ? 2 : 1),
        },
      }
    : {}

export const buildMapStyle = (options: StyleOptions): StyleSpecification => {
  const { theme, basemapTheme = theme, urls, outline } = options
  return {
    version: 8,
    glyphs: GLYPHS_URL,
    imports: [
      {
        id: BASEMAP_ID,
        url: BASEMAP_URL,
        config: {
          lightPreset: LIGHT_PRESETS[basemapTheme],
          showPointOfInterestLabels: false,
          showTransitLabels: false,
          show3dObjects: false,
        },
      },
    ],
    sources: {
      boundaries: { type: 'vector', url: urls.boundaries },
      [DETAIL_SOURCE]: { type: 'vector', url: urls.detail },
      ...overviewSources(options),
      ...focusSources(outline),
    },
    layers: [
      ...zoneLayers(options).map(placeIn('bottom')),
      placeIn('middle')(districtLayer(theme)),
      ...[...markerLayers(options), ...focusLayers(options)].map(placeIn('top')),
    ],
  }
}
