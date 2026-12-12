import { describe, expect, it } from 'vitest'
import { expandAbbreviations, parseAddresses } from '@/lib/server/addresses'

const feature = (properties: Record<string, string>, coordinates = [-77.03, -12.12]) => ({
  geometry: { coordinates },
  properties: { countrycode: 'PE', ...properties },
})

describe('expandAbbreviations', () => {
  it.each([
    ['Av. Larco 345', 'avenida Larco 345'],
    ['jr de la unión', 'jiron de la unión'],
    ['  Psje.  Los Pinos ', 'pasaje Los Pinos'],
    ['Avelino Cáceres', 'Avelino Cáceres'],
  ])('reads "%s" as "%s"', (text, expanded) => {
    expect(expandAbbreviations(text)).toBe(expanded)
  })
})

describe('parseAddresses', () => {
  it('builds a name with the house number and a short detail', () => {
    const [address] = parseAddresses({
      features: [
        feature({
          street: 'Avenida José Larco',
          housenumber: '345',
          district: 'Miraflores',
          city: 'Lima',
          state: 'Lima',
        }),
      ],
    })
    expect(address).toEqual({
      id: '-77.03,-12.12',
      name: 'Avenida José Larco 345',
      detail: 'Miraflores, Lima',
      lng: -77.03,
      lat: -12.12,
    })
  })

  it('skips other countries, nameless results and repeated streets', () => {
    const street = { name: 'Calle Bolívar', city: 'Ica' }
    const addresses = parseAddresses({
      features: [
        feature(street),
        feature(street, [-75.73, -14.06]),
        feature({ city: 'Ica' }),
        { ...feature(street), properties: { countrycode: 'BO', name: 'Calle Bolívar' } },
      ],
    })
    expect(addresses.map(({ name, lng }) => [name, lng])).toEqual([['Calle Bolívar', -77.03]])
  })

  it('rejects an unexpected answer', () => {
    expect(() => parseAddresses({ error: 'busy' })).toThrow()
  })
})
