import { describe, expect, it } from 'vitest'
import { formatDistance, joinNames } from '@/lib/format'
import {
  answerStatus,
  countMarkers,
  describeDistrict,
  describeHazard,
  describeMarker,
  placeStatus,
} from '@/lib/hazard-copy'
import { HAZARD_IDS } from '@/lib/hazards'
import type { HazardAnswer } from '@/lib/point-query'

const empty: HazardAnswer = { zone: { kind: 'no-zone' }, nearest: null, overlayLevel: null }
const atLevel = (level: 1 | 2 | 3 | 4): HazardAnswer => ({
  ...empty,
  zone: { kind: 'level', level },
})

describe('describeHazard', () => {
  it('names the level in the words of each hazard', () => {
    expect(describeHazard('flood', atLevel(3)).title).toBe('Nivel alto de inundación')
    expect(describeHazard('volcano', atLevel(2)).title).toBe('Peligro volcánico moderado')
    expect(describeHazard('cold', atLevel(4)).title).toBe('Más de 180 días de helada al año')
    expect(describeHazard('rain', atLevel(1)).title).toBe('200 a 700 mm de lluvia al año')
  })

  it('never calls an unmarked point safe', () => {
    for (const hazard of HAZARD_IDS) {
      const { title, body } = describeHazard(hazard, empty)
      expect(title).not.toBe('')
      expect(`${title} ${body}`).not.toMatch(/\b(es seguro|sin peligro|sin riesgo)\b/i)
    }
  })

  it('says when there is no data', () => {
    const answer: HazardAnswer = { ...empty, zone: { kind: 'no-data' } }
    expect(describeHazard('landslide', answer).title).toBe('Sin datos de deslizamientos')
    expect(answerStatus('landslide', answer)).toEqual({ text: 'Sin datos', level: null })
  })

  it('describes a point by its nearest fault', () => {
    const answer: HazardAnswer = {
      zone: null,
      overlayLevel: null,
      nearest: { distance: 4230, details: { name: 'Tambomachay', activity: 'active' } },
    }
    expect(describeHazard('fault', answer)).toEqual({
      title: 'Tambomachay a 4.2 km',
      body: 'Es una falla activa: puede causar sismos.',
    })
  })
})

describe('describeMarker', () => {
  it('writes the years of a critical point', () => {
    const details = { river: 'Río Ica', years: '2017-2020' }
    expect(describeMarker('flood', { ...empty, nearest: { distance: 120, details } })).toEqual({
      title: 'Punto crítico a 120 m',
      body: 'Río o quebrada: Río Ica. ANA lo reportó de 2017 a 2020.',
    })
  })

  it('says how far it looked when nothing is near', () => {
    expect(describeMarker('volcano', empty)?.body).toBe(
      'No hay volcanes activos a menos de 100 km.',
    )
    expect(describeMarker('cold', empty)).toBeNull()
  })
})

describe('placeStatus', () => {
  it('names the main level or the lack of one', () => {
    expect(placeStatus('flood', { levels: [5, 60, 10, 0] })).toEqual({
      text: 'Sobre todo medio',
      level: 2,
    })
    expect(placeStatus('flood', { levels: [5, 6, 10, 0] }).text).toBe('Sin zona marcada')
    expect(placeStatus('flood', { levels: null }).text).toBe('Sin datos')
  })

  it('counts the faults', () => {
    expect(placeStatus('fault', { markers: 1 }).text).toBe('1 tramo de falla')
    expect(placeStatus('fault', {}).text).toBe('Sin tramos de falla')
    expect(countMarkers('landslide', 1234)).toMatch(/^1.?234 movimientos registrados$/)
  })
})

describe('text helpers', () => {
  it('does not repeat the name of the region', () => {
    expect(describeDistrict({ code: '', name: 'Ica', region: 'Ica' })).toBe('Distrito de Ica')
  })

  it('rounds distances', () => {
    expect([3, 344, 1260].map(formatDistance)).toEqual(['menos de 10 m', '340 m', '1.3 km'])
  })

  it('joins names', () => {
    expect(joinNames(['IGP'])).toBe('IGP')
    expect(joinNames(['CENEPRED', 'INGEMMET', 'IGP'])).toBe('CENEPRED, INGEMMET e IGP')
  })
})
