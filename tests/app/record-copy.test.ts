import { describe, expect, it } from 'vitest'
import type { MarkedLayerId } from '@/lib/layers'
import type { Details } from '@/lib/point-query'
import { describeRecord, nameMarker } from '@/lib/record-copy'

const record = (layer: MarkedLayerId, details: Details) =>
  describeRecord({ layer, details, distance: 0, position: { lng: -75, lat: -14 } })

describe('describeRecord', () => {
  it('tells what happened in a registered case', () => {
    expect(
      record('flood', {
        ref: 4,
        type: 'Inundación de río',
        sector: 'Puente Huaylanga',
        district: 'Huaura',
        region: 'Huaura, Lima',
        description: 'El río se desbordó.',
        year: 2017,
      }),
    ).toEqual({
      title: 'Inundación de río',
      sector: 'Puente Huaylanga',
      place: 'Huaura, Huaura, Lima',
      body: null,
      facts: [
        { label: 'Qué pasa aquí', text: 'El río se desbordó.' },
        { label: 'Fecha del registro', text: '2017' },
      ],
      source: 'INGEMMET',
      link: null,
    })
  })

  it('says when there is nothing more to tell', () => {
    const { body } = record('landslide-records', { ref: 1, type: 'Huaico', year: 2010 })
    expect(body).toBe('INGEMMET no publicó más detalles de este caso.')
  })

  it('lists who is at risk next to a river and links the report', () => {
    const { title, facts, source, link } = record('river-points', {
      river: 'Río Ica',
      homes: 1200,
      families: 1,
      years: '2017,2020',
      measures: 'Descolmatar el cauce.',
      link: 'https://example.com/a.pdf',
    })
    expect(title).toBe('Punto crítico: Río Ica')
    expect(facts.map(({ label }) => label)).toEqual([
      'En riesgo',
      'Qué propuso ANA en 2020',
      'Años en que ANA lo reportó',
    ])
    expect(facts[0]?.text).toMatch(/^1.?200 viviendas y 1 familia$/)
    expect(facts[1]?.text).toBe('Descolmatar el cauce. No sabemos si ya se hizo.')
    expect(facts[2]?.text).toBe('2017 y 2020')
    expect([source, link?.label]).toEqual(['ANA', 'Ver la ficha de ANA'])
  })

  it('reuses the words of the map for an earthquake', () => {
    const { title, body, source } = record('plate-coupling', { year: 1746, magnitude: 8.8 })
    expect([title, body, source]).toEqual([
      'Sismo de 1746',
      'Ocurrió en 1746. IGP le da magnitud 8.8.',
      'IGP',
    ])
  })
})

describe('nameMarker', () => {
  it('names a point in two short lines', () => {
    expect(nameMarker('landslide', { type: 'Zona crítica', sector: 'Cantagallo' })).toEqual({
      title: 'Zona crítica',
      detail: 'Cantagallo',
    })
  })
})
