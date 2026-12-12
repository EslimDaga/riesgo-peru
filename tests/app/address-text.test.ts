import { describe, expect, it } from 'vitest'
import { expandAbbreviations, readAddressText } from '@/lib/server/address-text'

describe('expandAbbreviations', () => {
  it.each([
    ['Av. Larco 345', 'avenida Larco 345'],
    ['av.larco 345', 'avenida larco 345'],
    ['jr de la unión', 'jiron de la unión'],
    ['  Psje.  Los Pinos ', 'pasaje Los Pinos'],
    ['Avelino Cáceres', 'Avelino Cáceres'],
    ['av próceres 1500 SJL', 'avenida próceres 1500 san juan de lurigancho'],
    ['Av. Brasil cdra. 25', 'avenida Brasil 2500'],
    ['Calle Lima N° 200, Ica', 'Calle Lima 200 Ica'],
    ['Mz B Lote 5 Villa El Salvador', 'Villa El Salvador'],
  ])('reads "%s" as "%s"', (text, expanded) => {
    expect(expandAbbreviations(text)).toBe(expanded)
  })
})

describe('readAddressText', () => {
  it.each([
    ['av larco 345 miraflores', 345, 'avenida larco miraflores', ['larco']],
    ['av 28 de julio 800 miraflores', 800, 'avenida 28 de julio miraflores', ['28', 'julio']],
    ['calle San Martín 550-A', 550, 'calle San Martín', ['san', 'martin']],
    ['calle 7 san borja', null, 'calle 7 san borja', ['7', 'san', 'borja']],
    ['av larco 345b', 345, 'avenida larco', ['larco']],
  ])('splits the street and the number of "%s"', (text, number, street, streetWords) => {
    expect(readAddressText(text)).toMatchObject({ number, street, streetWords })
  })
})
