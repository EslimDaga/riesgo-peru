import { describe, expect, it } from 'vitest'
import { LAYER_ART } from '@/lib/layer-art'
import { markerLayers, SOIL_LAYER, zoneLayers } from '@/lib/layer-styles'
import { isMarkerLayer, LAYER_IDS, markersOf, SUMMARY_LAYERS, withoutLayer } from '@/lib/layers'
import { levelColor, levelsOf } from '@/lib/hazard-levels'
import { SOIL_MIN_ZOOM } from '@/lib/soils'

const drawn = (layer: (typeof LAYER_IDS)[number]) => {
  const options = { theme: 'light', layer, opacity: 80 } as const
  return [...zoneLayers(options), ...markerLayers(options)]
}

describe('map layers', () => {
  it.each(LAYER_IDS)('draws %s with its own data', (layer) => {
    const sources = drawn(layer).map((style) =>
      'source-layer' in style ? style['source-layer'] : `${layer}_overview`,
    )
    const allowed = [layer, ...markersOf(layer)]
    expect(sources.length).toBeGreaterThan(0)
    expect(sources.filter((source) => !allowed.some((id) => source?.startsWith(`${id}_`)))).toEqual(
      [],
    )
  })

  it.each(LAYER_IDS)('draws in %s the same markers that a touch finds', (layer) => {
    const sources = drawn(layer).flatMap((style) =>
      'source-layer' in style && style['source-layer']?.endsWith('_markers')
        ? [style['source-layer'].replace('_markers', '')]
        : [],
    )
    expect([...new Set(sources)].toSorted()).toEqual([...markersOf(layer)].toSorted())
    expect(isMarkerLayer(layer) ? markersOf(layer) : [layer]).toEqual([layer])
  })

  it('changes from the shaking to the soils at one zoom', () => {
    const limits = Object.fromEntries(
      drawn('earthquake').map(({ id, minzoom, maxzoom }) => [id, [minzoom, maxzoom]]),
    )
    expect(limits['earthquake-zones']).toEqual([undefined, SOIL_MIN_ZOOM])
    expect(limits['earthquake-surroundings']).toEqual([SOIL_MIN_ZOOM, undefined])
    expect(limits[SOIL_LAYER]).toEqual([SOIL_MIN_ZOOM, undefined])
  })

  it('paints only the land in the earthquake map and the sea in its own map', () => {
    expect(drawn('earthquake').map(({ id }) => id)).toEqual([
      'earthquake-zones',
      'earthquake-surroundings',
      'earthquake-soils',
      'earthquake-soil-edges',
    ])
    expect(drawn('plate-coupling').map(({ id }) => id)).toEqual([
      'plate-coupling-zones',
      'plate-coupling-markers',
      'plate-coupling-years',
      'plate-coupling-names',
    ])
  })

  it('has an icon for every map', () => {
    expect(Object.keys(LAYER_ART).toSorted()).toEqual([...LAYER_IDS].toSorted())
  })

  it('never repeats the selected map in the summary', () => {
    expect(withoutLayer(SUMMARY_LAYERS, 'tsunami')).not.toContain('tsunami')
    expect(withoutLayer(SUMMARY_LAYERS, 'fault')).toEqual(SUMMARY_LAYERS)
  })

  it('paints the five damage levels with different colors', () => {
    const colors = levelsOf('building-damage').map((level) =>
      levelColor('building-damage', 'light', level),
    )
    expect(new Set(colors).size).toBe(5)
  })
})
