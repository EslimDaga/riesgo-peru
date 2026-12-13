import { describe, expect, it } from 'vitest'
import { parseRecentSearches, withRecentSearch } from '@/lib/recent-searches'
import { toAddressOption, toPlaceOption, type PlaceOption } from '@/lib/search-options'
import { mostMarked, suggestionReason } from '@/lib/suggestions'

const place = (code: string): PlaceOption =>
  toPlaceOption({ code, name: `Place ${code}`, detail: 'Distrito en Lima', box: [0, 0, 1, 1] })

const address = { id: 'a', name: 'Avenida El Sol 400', detail: 'Cusco', lng: -71.97, lat: -13.52 }

describe('toAddressOption', () => {
  it('says when the number is a guess', () => {
    const option = toAddressOption({ ...address, precision: 'approximate' })
    expect(option.detail).toBe('Ubicación aproximada · Cusco')
    expect(option.label).toBe('Avenida El Sol 400 (aproximado)')
  })

  it('adds no note to an exact address', () => {
    const option = toAddressOption({ ...address, precision: 'exact' })
    expect([option.detail, option.label]).toEqual(['Cusco', 'Avenida El Sol 400'])
  })
})

describe('recent searches', () => {
  it('keeps the three latest without repeating', () => {
    const recent = ['1', '2', '3'].map(place)
    expect(withRecentSearch(recent, place('3')).map(({ id }) => id)).toEqual(['3', '1', '2'])
    expect(withRecentSearch(recent, place('4')).map(({ id }) => id)).toEqual(['4', '1', '2'])
  })

  it('ignores broken or foreign data', () => {
    expect(parseRecentSearches(null)).toEqual([])
    expect(parseRecentSearches('{oops')).toEqual([])
    expect(parseRecentSearches('{"a":1}')).toEqual([])
    const saved = JSON.stringify([place('1'), null, { kind: 'address', id: 'x' }])
    expect(parseRecentSearches(saved)).toEqual([place('1')])
  })
})

describe('suggestionReason', () => {
  it.each([
    ['flood', { levels: [2.6, 0, 34.8, 0] }, '35 % de su área en nivel alto o muy alto'],
    ['river-points', { count: 119 }, '119 puntos críticos de ríos'],
    ['earthquake', { levels: [0, 0, 0, 100] }, 'Sacudida severa'],
    ['tsunami', { level: 4 }, 'Nivel muy alto de tsunami'],
    ['earthquake-districts', { level: 3 }, 'Nivel alto de sismos'],
    ['fault', { count: 270 }, '270 tramos de falla'],
  ] as const)('explains %s with real numbers', (layer, summary, reason) => {
    expect(suggestionReason(layer, summary)).toBe(reason)
  })
})

describe('mostMarked', () => {
  it('picks the districts with most markers, at most two per region', () => {
    const counts = new Map([
      ['150101', 9],
      ['150102', 8],
      ['150103', 7],
      ['110101', 3],
      ['080101', 5],
    ])
    expect(mostMarked(counts)).toEqual(['150101', '150102', '080101', '110101'])
  })
})
