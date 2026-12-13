import type { ExpressionSpecification, LayerSpecification } from 'mapbox-gl'
import { LEVEL_COLORS, type LevelColors } from './hazard-levels'
import {
  hasOverview,
  isDistrictLayer,
  isZoned,
  type DistrictLayerId,
  type LayerId,
  type OverviewId,
  type ZonedLayerId,
} from './layers'
import { ALERT_COLOR, FAULT_COLORS, MARKER_COLORS } from './marker-colors'
import { SOIL_COLORS, SOIL_MIN_ZOOM } from './soils'
import type { Theme } from './theme'

export type LayerStyleOptions = { theme: Theme; layer: LayerId; opacity: number }

type MarkerStyle = (theme: Theme, opacity: number) => LayerSpecification[]

export const DETAIL_SOURCE = 'detail'
export const SOIL_LAYER = 'earthquake-soils'
export const overviewSource = (id: OverviewId) => `overview-${id}`

const DETAIL_MIN_ZOOM = 11
const BADGE_MIN_ZOOM = 12
const SOIL_EDGE_MIN_ZOOM = 11
const FADE_MS = 260

const INK = { light: '#1B2322', dark: '#F2F1EE' }
const CARD = { light: '#FFFFFF', dark: '#181B1D' }
const HALO = { light: '#FFFDF8', dark: '#14171A' }

const LABEL_FONT = ['DIN Pro Medium', 'Arial Unicode MS Regular']
const LAYERS_WITH_GAPS: readonly LayerId[] = ['flood', 'landslide']

const colorByLevel = (colors: LevelColors): ExpressionSpecification => [
  'match',
  ['get', 'level'],
  1,
  colors[1],
  2,
  colors[2],
  3,
  colors[3],
  4,
  colors[4],
  colors[5] ?? colors[4],
]

const levelColor = (layer: ZonedLayerId, theme: Theme) => colorByLevel(LEVEL_COLORS[layer][theme])

type Part = 'zones' | 'gaps' | 'markers' | 'names' | 'soils' | 'surroundings'

const detail = (layer: LayerId, part: Part) => ({
  source: DETAIL_SOURCE,
  'source-layer': `${layer}_${part}`,
})

const overviewLayer = (id: OverviewId, opacity: number): LayerSpecification => ({
  id: `${id}-overview`,
  type: 'raster',
  source: overviewSource(id),
  maxzoom: DETAIL_MIN_ZOOM,
  paint: {
    'raster-opacity': opacity / 100,
    'raster-resampling': 'nearest',
    'raster-fade-duration': FADE_MS,
  },
})

const gapLayer = (layer: LayerId, theme: Theme): LayerSpecification => ({
  id: `${layer}-gaps`,
  type: 'fill',
  ...detail(layer, 'gaps'),
  paint: { 'fill-pattern': `hatch-${theme}`, 'fill-opacity': 0.55 },
})

const districtEdges = (layer: DistrictLayerId, theme: Theme): LayerSpecification => ({
  id: `${layer}-edges`,
  type: 'line',
  ...detail(layer, 'zones'),
  paint: {
    'line-color': HALO[theme],
    'line-width': ['interpolate', ['linear'], ['zoom'], 5, 0.2, 9, 1],
  },
})

const flatFill = (color: ExpressionSpecification, opacity: number) =>
  ({
    'fill-color': color,
    'fill-opacity': opacity / 100,
    'fill-antialias': false,
  }) as const

const fadeWhenClose = (opacity: number): ExpressionSpecification => [
  'interpolate',
  ['linear'],
  ['zoom'],
  9,
  opacity,
  12,
  opacity * 0.5,
]

const fadingFill = (color: ExpressionSpecification, opacity: number) => ({
  ...flatFill(color, opacity),
  'fill-opacity': fadeWhenClose(opacity / 100),
})

const shakingLayers = ({ theme, opacity }: LayerStyleOptions): LayerSpecification[] => [
  {
    id: 'earthquake-zones',
    type: 'fill',
    ...detail('earthquake', 'zones'),
    maxzoom: SOIL_MIN_ZOOM,
    paint: flatFill(levelColor('earthquake', theme), opacity),
  },
  {
    id: 'earthquake-surroundings',
    type: 'fill',
    ...detail('earthquake', 'surroundings'),
    minzoom: SOIL_MIN_ZOOM,
    paint: fadingFill(levelColor('earthquake', theme), opacity),
  },
  {
    id: SOIL_LAYER,
    type: 'fill',
    ...detail('earthquake', 'soils'),
    minzoom: SOIL_MIN_ZOOM,
    paint: flatFill(colorByLevel(SOIL_COLORS[theme]), opacity),
  },
  {
    id: 'earthquake-soil-edges',
    type: 'line',
    ...detail('earthquake', 'soils'),
    minzoom: SOIL_EDGE_MIN_ZOOM,
    paint: { 'line-color': HALO[theme], 'line-width': 1, 'line-opacity': 0.8 },
  },
]

export const zoneLayers = (options: LayerStyleOptions): LayerSpecification[] => {
  const { theme, layer, opacity } = options
  if (!isZoned(layer) || layer === 'plate-coupling') return []
  if (layer === 'earthquake') return shakingLayers(options)
  return [
    ...(hasOverview(layer) ? [overviewLayer(layer, opacity)] : []),
    {
      id: `${layer}-zones`,
      type: 'fill',
      ...detail(layer, 'zones'),
      minzoom: hasOverview(layer) ? DETAIL_MIN_ZOOM : 0,
      paint: flatFill(levelColor(layer, theme), opacity),
    },
    ...(LAYERS_WITH_GAPS.includes(layer) ? [gapLayer(layer, theme)] : []),
    ...(isDistrictLayer(layer) ? [districtEdges(layer, theme)] : []),
  ]
}

const badgeLayers =
  (layer: 'river-points' | 'landslide-records'): MarkerStyle =>
  (theme) => [
    {
      id: `${layer}-dots`,
      type: 'circle',
      ...detail(layer, 'markers'),
      maxzoom: BADGE_MIN_ZOOM,
      paint: {
        'circle-radius': ['interpolate', ['linear'], ['zoom'], 4, 1.7, 8, 3, 12, 6],
        'circle-color': MARKER_COLORS[layer][theme],
        'circle-stroke-color': CARD[theme],
        'circle-stroke-width': ['interpolate', ['linear'], ['zoom'], 5, 0, 8, 0.8, 12, 1.5],
      },
    },
    {
      id: `${layer}-markers`,
      type: 'symbol',
      ...detail(layer, 'markers'),
      minzoom: BADGE_MIN_ZOOM,
      layout: { 'icon-image': `${layer}-${theme}`, 'icon-allow-overlap': true },
    },
  ]

type DottedLayerId = 'flood' | 'river-points' | 'landslide-records'

const dotLayer =
  (layer: DottedLayerId, look: 'solid' | 'hollow'): MarkerStyle =>
  (theme) => {
    const color = MARKER_COLORS[layer][theme]
    const [fill, stroke] = look === 'solid' ? [color, CARD[theme]] : [CARD[theme], color]
    return [
      {
        id: `${layer}-markers`,
        type: 'circle',
        ...detail(layer, 'markers'),
        filter: ['!', ['has', 'critical']],
        paint: {
          'circle-radius': ['interpolate', ['linear'], ['zoom'], 4, 1.8, 7, 3, 10, 4.8, 14, 8],
          'circle-color': fill,
          'circle-stroke-color': stroke,
          'circle-stroke-width': [
            'interpolate',
            ['linear'],
            ['zoom'],
            4,
            0.5,
            7,
            1,
            10,
            1.6,
            14,
            2.6,
          ],
        },
      },
    ]
  }

const criticalLayer =
  (layer: 'flood' | 'landslide'): MarkerStyle =>
  (theme) => [
    {
      id: `${layer}-critical`,
      type: 'symbol',
      ...detail(layer, 'markers'),
      filter: ['has', 'critical'],
      layout: {
        'icon-image': `critical-${theme}`,
        'icon-size': [
          'interpolate',
          ['linear'],
          ['zoom'],
          4,
          0.26,
          6,
          0.36,
          8,
          0.55,
          10,
          0.75,
          14,
          1,
        ],
        'icon-allow-overlap': true,
        'icon-ignore-placement': true,
      },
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

const earthquakeLayers =
  (layer: 'recent-earthquakes' | 'past-earthquakes', opacity: number): MarkerStyle =>
  (theme) => [
    {
      id: `${layer}-markers`,
      type: 'circle',
      ...detail(layer, 'markers'),
      layout: { 'circle-sort-key': ['get', 'magnitude'] },
      paint: {
        'circle-radius': [
          'interpolate',
          ['linear'],
          ['zoom'],
          4,
          magnitudeRadius(0.75),
          10,
          magnitudeRadius(1.7),
        ],
        'circle-color': MARKER_COLORS[layer][theme],
        'circle-opacity': opacity,
        'circle-stroke-color': CARD[theme],
        'circle-stroke-width': 0.8,
      },
    },
  ]

const couplingLayers: MarkerStyle = (theme, opacity) => [
  {
    id: 'plate-coupling-zones',
    type: 'fill',
    ...detail('plate-coupling', 'zones'),
    paint: flatFill(levelColor('plate-coupling', theme), opacity),
  },
  {
    id: 'plate-coupling-markers',
    type: 'circle',
    ...detail('plate-coupling', 'markers'),
    layout: { 'circle-sort-key': ['get', 'magnitude'] },
    paint: {
      'circle-radius': ['interpolate', ['linear'], ['zoom'], 4, 2.6, 6, 4.2, 10, 7],
      'circle-color': CARD[theme],
      'circle-stroke-color': INK[theme],
      'circle-stroke-width': ['interpolate', ['linear'], ['zoom'], 4, 1.3, 8, 2.4],
    },
  },
  {
    id: 'plate-coupling-years',
    type: 'symbol',
    ...detail('plate-coupling', 'markers'),
    layout: {
      'symbol-sort-key': ['-', ['/', ['get', 'year'], -10_000], ['get', 'magnitude']],
      'text-field': ['to-string', ['get', 'year']],
      'text-font': LABEL_FONT,
      'text-size': ['interpolate', ['linear'], ['zoom'], 4, 10.5, 8, 14],
      'text-variable-anchor': [
        'left',
        'right',
        'bottom',
        'top',
        'bottom-left',
        'bottom-right',
        'top-left',
        'top-right',
      ],
      'text-radial-offset': 0.6,
      'text-justify': 'auto',
      'text-padding': 1,
    },
    paint: {
      'text-color': INK[theme],
      'text-halo-color': HALO[theme],
      'text-halo-width': 1.5,
    },
  },
  {
    id: 'plate-coupling-names',
    type: 'symbol',
    ...detail('plate-coupling', 'names'),
    maxzoom: 9,
    layout: {
      'text-field': ['get', 'name'],
      'text-font': LABEL_FONT,
      'text-size': ['interpolate', ['linear'], ['zoom'], 4, 17, 7, 30],
      'text-allow-overlap': true,
    },
    paint: {
      'text-color': INK[theme],
      'text-halo-color': HALO[theme],
      'text-halo-width': 2.2,
    },
  },
]

const faultColor = (theme: Theme): ExpressionSpecification => {
  const { active, possible, quaternary } = FAULT_COLORS
  return [
    'match',
    ['get', 'activity'],
    'active',
    active[theme],
    'possible',
    possible[theme],
    quaternary[theme],
  ]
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

const faultLayers: MarkerStyle = (theme) => [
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

const volcanoLayers =
  (layer: 'active-volcanoes' | 'potential-volcanoes'): MarkerStyle =>
  (theme) => [
    {
      id: `${layer}-markers`,
      type: 'symbol',
      ...detail(layer, 'markers'),
      layout: {
        'icon-image': `${layer}-${theme}`,
        'icon-size': ['interpolate', ['linear'], ['zoom'], 4, 0.7, 8, 1.1],
        'icon-allow-overlap': true,
        'text-field': ['step', ['zoom'], '', 5, ['get', 'name']],
        'text-font': LABEL_FONT,
        'text-size': 13,
        'text-variable-anchor': ['top', 'right', 'left', 'bottom'],
        'text-radial-offset': 1.1,
        'text-justify': 'auto',
        'text-optional': true,
      },
      paint: {
        'text-color': INK[theme],
        'text-halo-color': HALO[theme],
        'text-halo-width': 1.6,
      },
    },
  ]

const stationLayers: MarkerStyle = (theme) => [
  {
    id: 'rain-stations-markers',
    type: 'circle',
    ...detail('rain-stations', 'markers'),
    paint: {
      'circle-radius': ['interpolate', ['linear'], ['zoom'], 4, 4, 9, 8],
      'circle-color': [
        'case',
        ['get', 'alert'],
        ALERT_COLOR[theme],
        MARKER_COLORS['rain-stations'][theme],
      ],
      'circle-stroke-color': CARD[theme],
      'circle-stroke-width': 1.5,
    },
  },
  {
    id: 'rain-stations-amounts',
    type: 'symbol',
    ...detail('rain-stations', 'markers'),
    minzoom: 7.5,
    layout: {
      'text-field': [
        'concat',
        ['get', 'name'],
        '\n',
        ['to-string', ['get', 'lastHour']],
        ' mm en 1 h',
      ],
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

const MAP_MARKERS: Partial<Record<LayerId, readonly MarkerStyle[]>> = {
  flood: [dotLayer('river-points', 'hollow'), dotLayer('flood', 'solid'), criticalLayer('flood')],
  landslide: [dotLayer('landslide-records', 'solid'), criticalLayer('landslide')],
  'plate-coupling': [couplingLayers],
  'river-points': [badgeLayers('river-points')],
  'landslide-records': [badgeLayers('landslide-records')],
  'recent-earthquakes': [earthquakeLayers('recent-earthquakes', 0.7)],
  'past-earthquakes': [earthquakeLayers('past-earthquakes', 0.5)],
  fault: [faultLayers],
  'active-volcanoes': [volcanoLayers('active-volcanoes')],
  'potential-volcanoes': [volcanoLayers('potential-volcanoes')],
  'rain-stations': [stationLayers],
}

export const markerLayers = ({ theme, layer, opacity }: LayerStyleOptions): LayerSpecification[] =>
  (MAP_MARKERS[layer] ?? []).flatMap((style) => style(theme, opacity))
