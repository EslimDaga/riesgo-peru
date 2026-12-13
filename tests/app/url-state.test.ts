import { describe, expect, it } from 'vitest'
import { DEFAULT_URL_STATE, parseUrlState, serializeUrlState } from '@/lib/url-state'

const parse = (query: string) => parseUrlState(new URLSearchParams(query))

describe('parseUrlState', () => {
  it('returns the defaults for an empty query', () => {
    expect(parse('')).toEqual(DEFAULT_URL_STATE)
  })

  it('reads a shared map', () => {
    expect(
      parse(
        'map=-14.0639,-75.7286,13.5&point=-14.0639,-75.7286&place=110101&layer=rain-stations&opacity=40',
      ),
    ).toEqual({
      view: { lat: -14.0639, lng: -75.7286, zoom: 13.5 },
      point: { lat: -14.0639, lng: -75.7286 },
      place: '110101',
      layer: 'rain-stations',
      opacity: 40,
    })
  })

  it('still opens links that name the hazard', () => {
    expect(parse('hazard=rain&layers=zones').layer).toBe('rain')
    expect(parse('hazard=earthquake').layer).toBe('earthquake')
  })

  it.each([
    'point=abc',
    'point=-14',
    'point=-140,-75',
    'point=,',
    'map=-14,-75',
    'map=-14,-75,99',
    'opacity=500',
    'opacity=x',
    'layer=meteor',
    'hazard=meteor',
    'place=abc',
    'place=1',
  ])('ignores the invalid value in %s', (query) => {
    expect(parse(query)).toEqual(DEFAULT_URL_STATE)
  })
})

describe('serializeUrlState', () => {
  it('omits the defaults', () => {
    expect(serializeUrlState(DEFAULT_URL_STATE)).toBe('')
  })

  it('round-trips every field', () => {
    const state = {
      view: { lat: -14.0639, lng: -75.7286, zoom: 13.5 },
      point: { lat: -14.06391, lng: -75.72861 },
      place: '1101',
      layer: 'active-volcanoes' as const,
      opacity: 40,
    }
    expect(parse(serializeUrlState(state))).toEqual(state)
  })
})
