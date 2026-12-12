import { describe, expect, it } from 'vitest'
import { searchPlaces, type Place } from '@/lib/places'

const box = [0, 0, 1, 1] as const
const place = (name: string, detail: string): Place => ({
  code: '',
  name,
  detail,
  box,
})
const places = [
  place('Ica', 'Departamento'),
  place('Ica', 'Provincia de Ica'),
  place('Ica', 'Distrito de Ica, Ica'),
  place('Chiclayo', 'Distrito de Chiclayo, Lambayeque'),
  place('La Tinguiña', 'Distrito de Ica, Ica'),
  place('Ancón', 'Distrito de Lima, Lima'),
  place('San Juan de Miraflores', 'Distrito de Lima, Lima'),
  place('Miraflores', 'Distrito de Lima, Lima'),
  place('San Martín de Porres', 'Distrito de Lima, Lima'),
]

const names = (query: string) =>
  searchPlaces(places, query).map(({ name, detail }) => `${name}/${detail}`)

describe('searchPlaces', () => {
  it('ignores accents and case', () => {
    expect(names('TINGUINA')).toEqual(['La Tinguiña/Distrito de Ica, Ica'])
    expect(names('ancon')).toEqual(['Ancón/Distrito de Lima, Lima'])
  })

  it('puts exact names first, then names that start with the text', () => {
    expect(names('ica').slice(0, 3)).toEqual([
      'Ica/Departamento',
      'Ica/Provincia de Ica',
      'Ica/Distrito de Ica, Ica',
    ])
  })

  it('puts the named place first when the region is typed too', () => {
    expect(names('miraflores lima')).toEqual([
      'Miraflores/Distrito de Lima, Lima',
      'San Juan de Miraflores/Distrito de Lima, Lima',
    ])
  })

  it('matches words across name and region', () => {
    expect(names('porres lima')).toEqual(['San Martín de Porres/Distrito de Lima, Lima'])
  })

  it('returns nothing for blank or unknown text', () => {
    expect(names('  ')).toEqual([])
    expect(names('zzz')).toEqual([])
  })
})
