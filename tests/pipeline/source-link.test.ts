import { describe, expect, it } from 'vitest'
import { viewerUrl } from '../../scripts/lib/source-link.ts'

describe('viewerUrl', () => {
  it('opens GeoServer layers as a map', () => {
    const link = new URL(
      viewerUrl({
        sourceUrl: 'https://maps.test/geoserver/ows',
        sourceName: 'g_08_01:frost',
      }),
    )
    expect(link.pathname).toBe('/geoserver/g_08_01/wms')
    expect(link.searchParams.get('layers')).toBe('g_08_01:frost')
    expect(link.searchParams.get('format')).toBe('application/openlayers')
  })

  it('keeps the links that already open as a page', () => {
    const sourceUrl = 'https://maps.test/arcgis/rest/services/Flood/MapServer/0'
    expect(viewerUrl({ sourceUrl, sourceName: 'Flood' })).toBe(sourceUrl)
  })
})
