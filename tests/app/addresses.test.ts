import { afterEach, describe, expect, it, vi } from 'vitest'
import { estimateHouse, findAddresses } from '@/lib/server/addresses'
import { parsePhoton } from '@/lib/server/photon'
import { pickCenter } from '@/lib/server/place-centers'

type Properties = Record<string, string>

const feature = (properties: Properties, coordinates = [-70.25, -18.012]) => ({
  geometry: { coordinates },
  properties: { countrycode: 'PE', ...properties },
})

const answerWith = (layers: Partial<Record<'any' | 'street' | 'house', unknown[]>>) =>
  vi.stubGlobal('fetch', (input: string) => {
    const layer = new URL(input).searchParams.get('layer') ?? 'any'
    return Promise.resolve(
      Response.json({ features: layers[layer as 'any' | 'street' | 'house'] ?? [] }),
    )
  })

const tacna = { city: 'Tacna', state: 'Tacna' }

afterEach(() => vi.unstubAllGlobals())

describe('findAddresses', () => {
  it('returns the house when its number exists', async () => {
    answerWith({
      any: [feature({ ...tacna, street: 'Avenida San Martín', housenumber: '550' })],
    })
    expect(await findAddresses('av san martin 550 tacna')).toEqual([
      {
        id: '-70.25,-18.012',
        name: 'Avenida San Martín 550',
        detail: 'Tacna',
        lng: -70.25,
        lat: -18.012,
        precision: 'exact',
      },
    ])
  })

  it('never answers with another street that has the same number', async () => {
    answerWith({
      any: [feature({ ...tacna, street: 'Calle Hermanos Reynoso', housenumber: '550' })],
    })
    expect(await findAddresses('av san martin 550 tacna')).toEqual([])
  })

  it('places a missing number between its neighbours and says it is approximate', async () => {
    const house = (housenumber: string, lng: number) =>
      feature({ ...tacna, street: 'Avenida San Martín', housenumber }, [lng, -18.012])
    answerWith({
      street: [feature({ ...tacna, name: 'Avenida San Martín' })],
      house: [house('500', -70.25), house('600', -70.252)],
    })
    const [address, street] = await findAddresses('av san martin 550 tacna')
    expect(address).toMatchObject({ name: 'Avenida San Martín 550', precision: 'approximate' })
    expect(address?.lng).toBeCloseTo(-70.251, 6)
    expect(street).toMatchObject({ name: 'Avenida San Martín', precision: 'street' })
  })

  it('offers the street when no neighbour is known', async () => {
    answerWith({ street: [feature({ ...tacna, name: 'Avenida San Martín' })] })
    const addresses = await findAddresses('av san martin 550 tacna')
    expect(addresses.map(({ precision }) => precision)).toEqual(['street'])
  })

  it('keeps the best of repeated results and skips nameless ones', async () => {
    const plaza = { ...tacna, name: 'Plaza de Armas' }
    answerWith({
      any: [
        feature(plaza),
        feature(tacna),
        feature({ ...tacna, name: 'Plaza Zela' }),
        feature(plaza, [-70, -18]),
      ],
    })
    const addresses = await findAddresses('plaza tacna')
    expect(addresses.map(({ name, lng }) => [name, lng])).toEqual([
      ['Plaza de Armas', -70.25],
      ['Plaza Zela', -70.25],
    ])
  })
})

describe('estimateHouse', () => {
  it('ignores neighbours that are too far to guess between', () => {
    const houses = [
      { number: 100, lng: -77, lat: -12 },
      { number: 900, lng: -77.05, lat: -12 },
    ]
    expect(estimateHouse(500, houses)).toBeNull()
  })

  it('uses the nearest house when the number is past the last one', () => {
    const last = { number: 900, lng: -77, lat: -12 }
    expect(estimateHouse(930, [last])).toEqual(last)
    expect(estimateHouse(1400, [last])).toBeNull()
  })
})

describe('pickCenter', () => {
  const centers = [
    { code: '2101', name: 'puno', lng: -70, lat: -15.9 },
    { code: '210101', name: 'puno', lng: -70.02, lat: -15.84 },
    { code: '150122', name: 'miraflores', lng: -77.03, lat: -12.12 },
    { code: '040110', name: 'miraflores', lng: -71.52, lat: -16.39 },
  ]
  const lima = { lng: -77.04, lat: -12.05 }

  it('prefers the district and then the closest one', () => {
    expect(pickCenter(centers, 'jiron lima puno', lima)?.code).toBe('210101')
    expect(pickCenter(centers, 'avenida larco miraflores', lima)?.code).toBe('150122')
  })

  it('does not take the street name for a city', () => {
    expect(pickCenter(centers, 'jiron puno', lima)).toBeNull()
  })
})

describe('parsePhoton', () => {
  it('skips other countries and rejects an unexpected answer', () => {
    const bolivia = { ...feature({}), properties: { countrycode: 'BO', name: 'Calle Bolívar' } }
    expect(parsePhoton({ features: [bolivia] })).toEqual([])
    expect(() => parsePhoton({ error: 'busy' })).toThrow()
  })
})
