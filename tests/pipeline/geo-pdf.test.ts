import { deflateSync } from 'node:zlib'
import { describe, expect, it } from 'vitest'
import { createLocator, fetchPdfAreas } from '../../scripts/lib/geo-pdf.ts'
import { readMapPaths } from '../../scripts/lib/pdf-paths.ts'
import { fromUtm, toUtm } from '../../scripts/lib/utm.ts'
import type { GeoPdfLayer } from '../../scripts/sources.ts'

const MERIDIAN = -75

describe('utm', () => {
  it('matches the known length of the meridian from the equator to 10 degrees', () => {
    const [east, north] = toUtm([MERIDIAN, -10], MERIDIAN)
    expect(east).toBeCloseTo(500_000, 3)
    expect(north).toBeCloseTo(10_000_000 - 0.9996 * 1_105_854.833, 1)
  })

  it('comes back to the same place', () => {
    const [lng, lat] = fromUtm(toUtm([-77.03, -12.05], MERIDIAN), MERIDIAN)
    expect(lng).toBeCloseTo(-77.03, 7)
    expect(lat).toBeCloseTo(-12.05, 7)
  })
})

const SQUARE = '10 10 m 20 10 l 20 20 l 10 20 l'

describe('readMapPaths', () => {
  it('reads the filled shapes of the map and ignores the rest of the sheet', () => {
    const content = `0 0 1 scn ${SQUARE} f /OC /Map_Zones BDC 1 0 0 scn ${SQUARE} f* ${SQUARE} S EMC`
    expect(readMapPaths(content)).toEqual([
      {
        color: '1 0 0',
        groups: ['Map_Zones'],
        rings: [
          [
            [10, 10],
            [20, 10],
            [20, 20],
            [10, 20],
          ],
        ],
      },
    ])
  })

  it('reads colors written as red, green and blue', () => {
    const content = `/OC /MC0 BDC 1 0 0 rg ${SQUARE} f EMC`
    expect(readMapPaths(content)).toMatchObject([{ color: '1 0 0', groups: ['MC0'] }])
  })

  it('applies the scale and restores it', () => {
    const content = `/OC /Map_Zones BDC q 2 0 0 2 1 1 cm 5 5 m f Q 5 5 m f EMC`
    expect(readMapPaths(content).map(({ rings }) => rings)).toEqual([[[[11, 11]]], [[[5, 5]]]])
  })
})

const pdfOf = (content: string) => {
  const packed = deflateSync(content)
  return Buffer.concat([
    Buffer.from(
      `%PDF /BBox [0 0 100 100]/Name (Map)/Measure /GPTS [-12.2 -77.2 -12.1 -77.2 -12.1 -77.1 -12.2 -77.1]/LPTS [0 0 0 1 1 1 1 0] PARAMETER["Central_Meridian",-75.0]\n1 0 obj <</Filter /FlateDecode/Length ${packed.length}>> stream\n`,
      'latin1',
    ),
    packed,
    Buffer.from('\nendstream endobj'),
  ])
}

describe('createLocator', () => {
  it('places the corners of the sheet', () => {
    const locate = createLocator(pdfOf('').toString('latin1'))
    expect(locate([0, 0])).toEqual([-77.2, -12.2])
    expect(locate([100, 100])).toEqual([-77.1, -12.1])
  })

  it('rejects a sheet without coordinates', () => {
    expect(() => createLocator('%PDF')).toThrow('The map has no')
  })
})

describe('fetchPdfAreas', () => {
  it('turns the known colors into zones and keeps their holes', async () => {
    const layer: GeoPdfLayer = {
      kind: 'geo-pdf',
      id: 'demo',
      group: 'earthquake_tsunami',
      producer: 'CISMID-UNI',
      name: 'Demo',
      url: 'https://maps.test/demo.pdf',
      groups: /^Map_/,
      colors: { '1 0 0': 'IV' },
      count: 1,
    }
    const hole = '12 12 m 15 12 l 15 15 l 12 15 l'
    const content = `/OC /Map_Zones BDC 1 0 0 scn ${SQUARE} ${hole} f 0 1 0 scn ${SQUARE} f EMC`
    const unused = () => Promise.reject(new Error('unused'))
    const pdf = () => Promise.resolve(pdfOf(content))
    const [zone, ...others] = await fetchPdfAreas({ json: unused, image: unused, pdf }, layer)
    expect(others).toEqual([])
    expect(zone?.properties).toEqual({ zone: 'IV', group: 'Map_Zones' })
    expect(zone?.geometry).toMatchObject({ type: 'MultiPolygon' })
    expect((zone?.geometry as { coordinates: unknown[][] }).coordinates[0]).toHaveLength(2)
  })
})
