import type { ExpressionSpecification, LayerSpecification } from 'maplibre-gl'
import { LEVEL_COLORS } from './hazard-levels'
import { hasZones, type HazardId, type ZonedHazardId } from './hazards'
import type { Theme } from './theme'
import type { LayerId } from './url-state'

export type HazardLayerOptions = {
  theme: Theme
  hazard: HazardId
  layers: readonly LayerId[]
  opacity: number
}

export const DETAIL_SOURCE = 'detail'
export const overviewSource = (hazard: ZonedHazardId) => `overview-${hazard}`

const DETAIL_MIN_ZOOM = 11
const FADE_MS = 260

const INK = { light: '#1B2322', dark: '#F2F1EE' }
const CARD = { light: '#FFFFFF', dark: '#181B1D' }
const ACCENT = { light: '#0B5C63', dark: '#7FD3D3' }
const HALO = { light: '#FFFDF8', dark: '#14171A' }
const ALERT = { light: '#C2352B', dark: '#F0705C' }
const FAULT_COLORS = {
  light: { active: '#B3261E', possible: '#D9731A', quaternary: '#6B6455' },
  dark: { active: '#FF8A75', possible: '#F0A84E', quaternary: '#9BA3A7' },
}

const LABEL_FONT = ['Bricolage Grotesque Medium', 'Bricolage Grotesque']

const levelColor = (hazard: ZonedHazardId, theme: Theme): ExpressionSpecification => {
  const colors = LEVEL_COLORS[hazard][theme]
  return ['match', ['get', 'level'], 1, colors[1], 2, colors[2], 3, colors[3], colors[4]]
}

const detail = (hazard: HazardId, part: 'zones' | 'gaps' | 'markers' | 'overlay') => ({
  source: DETAIL_SOURCE,
  'source-layer': `${hazard}_${part}`,
})

const gapLayer = (hazard: HazardId, theme: Theme): LayerSpecification => ({
  id: `${hazard}-gaps`,
  type: 'fill',
  ...detail(hazard, 'gaps'),
  paint: { 'fill-pattern': `hatch-${theme}`, 'fill-opacity': 0.55 },
})

const HAZARDS_WITH_GAPS: readonly HazardId[] = ['flood', 'landslide']

export const zoneLayers = ({
  theme,
  hazard,
  layers,
  opacity,
}: HazardLayerOptions): LayerSpecification[] => {
  if (!hasZones(hazard) || !layers.includes('zones')) return []
  return [
    {
      id: `${hazard}-overview`,
      type: 'raster',
      source: overviewSource(hazard),
      maxzoom: DETAIL_MIN_ZOOM,
      paint: {
        'raster-opacity': opacity / 100,
        'raster-resampling': 'nearest',
        'raster-fade-duration': FADE_MS,
      },
    },
    {
      id: `${hazard}-zones`,
      type: 'fill',
      ...detail(hazard, 'zones'),
      minzoom: DETAIL_MIN_ZOOM,
      paint: {
        'fill-color': levelColor(hazard, theme),
        'fill-opacity': opacity / 100,
        'fill-antialias': false,
      },
    },
    ...(HAZARDS_WITH_GAPS.includes(hazard) ? [gapLayer(hazard, theme)] : []),
  ]
}

const badgeLayers = (hazard: 'flood' | 'landslide', theme: Theme): LayerSpecification[] => [
  {
    id: `${hazard}-markers-far`,
    type: 'circle',
    ...detail(hazard, 'markers'),
    minzoom: 8,
    maxzoom: 12,
    paint: {
      'circle-radius': ['interpolate', ['linear'], ['zoom'], 8, 1.5, 12, 4],
      'circle-color': CARD[theme],
      'circle-stroke-color': ACCENT[theme],
      'circle-stroke-width': 1.5,
    },
  },
  {
    id: `${hazard}-markers`,
    type: 'symbol',
    ...detail(hazard, 'markers'),
    minzoom: 12,
    layout: { 'icon-image': `${hazard}-badge-${theme}`, 'icon-allow-overlap': true },
  },
]

const magnitudeRadius = (scale: number): ExpressionSpecification => [
  'interpolate',
  ['exponential', 1.7],
  ['get', 'magnitude'],
  3,
  2 * scale,
  5,
  4 * scale,
  7,
  12 * scale,
  9,
  30 * scale,
]

const earthquakeLayers = (theme: Theme): LayerSpecification[] => [
  {
    id: 'earthquake-markers',
    type: 'circle',
    ...detail('earthquake', 'markers'),
    layout: { 'circle-sort-key': ['case', ['get', 'reported'], 100, ['get', 'magnitude']] },
    paint: {
      'circle-radius': [
        'interpolate',
        ['linear'],
        ['zoom'],
        4,
        magnitudeRadius(0.55),
        10,
        magnitudeRadius(1.5),
      ],
      'circle-color': ['case', ['get', 'reported'], ACCENT[theme], CARD[theme]],
      'circle-opacity': ['case', ['get', 'reported'], 0.85, 0.35],
      'circle-stroke-color': ['case', ['get', 'reported'], CARD[theme], INK[theme]],
      'circle-stroke-width': 1,
      'circle-stroke-opacity': ['case', ['get', 'reported'], 1, 0.55],
    },
  },
]

const tsunamiLayers = (theme: Theme): LayerSpecification[] => [
  {
    id: 'earthquake-tsunami',
    type: 'fill',
    ...detail('earthquake', 'overlay'),
    paint: { 'fill-pattern': `waves-${theme}`, 'fill-opacity': 0.5 },
  },
  {
    id: 'earthquake-tsunami-edge',
    type: 'line',
    ...detail('earthquake', 'overlay'),
    paint: {
      'line-color': ACCENT[theme],
      'line-width': ['interpolate', ['linear'], ['zoom'], 5, 0.3, 9, 1.2],
    },
  },
]

const faultColor = (theme: Theme): ExpressionSpecification => {
  const { active, possible, quaternary } = FAULT_COLORS[theme]
  return ['match', ['get', 'activity'], 'active', active, 'possible', possible, quaternary]
}

const faultWidth = (extra: number): ExpressionSpecification => [
  'interpolate',
  ['linear'],
  ['zoom'],
  4,
  1.2 + extra / 2,
  9,
  2.4 + extra,
  14,
  4 + extra,
]

const faultLayers = (theme: Theme): LayerSpecification[] => [
  {
    id: 'fault-casing',
    type: 'line',
    ...detail('fault', 'markers'),
    layout: { 'line-cap': 'round', 'line-join': 'round' },
    paint: { 'line-color': HALO[theme], 'line-width': faultWidth(2), 'line-opacity': 0.8 },
  },
  {
    id: 'fault-markers',
    type: 'line',
    ...detail('fault', 'markers'),
    layout: { 'line-cap': 'round', 'line-join': 'round' },
    paint: { 'line-color': faultColor(theme), 'line-width': faultWidth(0) },
  },
  {
    id: 'fault-names',
    type: 'symbol',
    ...detail('fault', 'markers'),
    minzoom: 9,
    filter: ['has', 'name'],
    layout: {
      'symbol-placement': 'line',
      'symbol-spacing': 420,
      'text-field': ['get', 'name'],
      'text-font': LABEL_FONT,
      'text-size': 12,
      'text-offset': [0, -1],
    },
    paint: {
      'text-color': faultColor(theme),
      'text-halo-color': HALO[theme],
      'text-halo-width': 1.6,
    },
  },
]

const volcanoLayers = (theme: Theme): LayerSpecification[] => [
  {
    id: 'volcano-markers',
    type: 'symbol',
    ...detail('volcano', 'markers'),
    layout: {
      'icon-image': ['concat', 'volcano-', ['get', 'activity'], `-${theme}`],
      'icon-size': ['interpolate', ['linear'], ['zoom'], 4, 0.6, 8, 1],
      'icon-allow-overlap': true,
      'text-field': ['step', ['zoom'], '', 6.5, ['get', 'name']],
      'text-font': LABEL_FONT,
      'text-size': 13,
      'text-anchor': 'top',
      'text-offset': [0, 1.1],
      'text-optional': true,
    },
    paint: {
      'text-color': INK[theme],
      'text-halo-color': HALO[theme],
      'text-halo-width': 1.6,
    },
  },
]

const rainLayers = (theme: Theme): LayerSpecification[] => [
  {
    id: 'rain-markers',
    type: 'circle',
    ...detail('rain', 'markers'),
    paint: {
      'circle-radius': ['interpolate', ['linear'], ['zoom'], 4, 3, 9, 7],
      'circle-color': ['case', ['get', 'alert'], ALERT[theme], CARD[theme]],
      'circle-stroke-color': ['case', ['get', 'alert'], CARD[theme], ACCENT[theme]],
      'circle-stroke-width': 1.8,
    },
  },
  {
    id: 'rain-amounts',
    type: 'symbol',
    ...detail('rain', 'markers'),
    minzoom: 7.5,
    layout: {
      'text-field': ['concat', ['get', 'name'], '\n', ['to-string', ['get', 'today']], ' mm hoy'],
      'text-font': LABEL_FONT,
      'text-size': 12,
      'text-anchor': 'top',
      'text-offset': [0, 0.9],
    },
    paint: {
      'text-color': INK[theme],
      'text-halo-color': HALO[theme],
      'text-halo-width': 1.6,
    },
  },
]

const MARKER_LAYERS: Record<HazardId, (theme: Theme) => LayerSpecification[]> = {
  flood: (theme) => badgeLayers('flood', theme),
  landslide: (theme) => badgeLayers('landslide', theme),
  earthquake: earthquakeLayers,
  fault: faultLayers,
  volcano: volcanoLayers,
  cold: () => [],
  rain: rainLayers,
}

export const markerLayers = ({
  theme,
  hazard,
  layers,
}: HazardLayerOptions): LayerSpecification[] => [
  ...(hazard === 'earthquake' && layers.includes('tsunami') ? tsunamiLayers(theme) : []),
  ...(layers.includes('markers') ? MARKER_LAYERS[hazard](theme) : []),
]
