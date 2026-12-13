import { describe, expect, it } from 'vitest'
import { belongsTo } from '../../scripts/normalize/critical-zones.ts'
import { floodType } from '../../scripts/normalize/floods.ts'
import { toLabel, toSentence } from '../../scripts/normalize/texts.ts'
import { thinOut } from '../../scripts/normalize/thinning.ts'

describe('toSentence', () => {
  it.each([
    ['AFECTA  CARRETERA\nY CULTIVOS', 'Afecta carretera y cultivos.'],
    ['Desborde del río Ica.  ', 'Desborde del río Ica.'],
    ['Afecta viviendas,canales', 'Afecta viviendas, canales.'],
    ['material incon-\nsolidado', 'Material inconsolidado.'],
    ['ERODE EL CAUCE. AFECTA PUENTES', 'Erode el cauce. Afecta puentes.'],
    ['Afecta 300 m. de carretera', 'Afecta 300 m. de carretera.'],
    ['Valle inundable // lluvias intensas //.', 'Valle inundable. lluvias intensas.'],
    ['Suelo hacia la carretera,. Salto de 1,0m', 'Suelo hacia la carretera. Salto de 1,0m.'],
  ])('cleans "%s"', (raw, expected) => {
    expect(toSentence(raw, 200)).toBe(expected)
  })

  it.each([null, '', ' - ', 'S/N', '1234'])('drops a text that says nothing: %s', (raw) => {
    expect(toSentence(raw, 200)).toBeNull()
  })

  it('cuts long texts at a word', () => {
    expect(toSentence('Afecta terrenos de cultivo y viviendas', 25)).toBe('Afecta terrenos de…')
  })
})

describe('toLabel', () => {
  it('has no final period', () => {
    expect(toLabel('quebrada Seca.', 70)).toBe('Quebrada Seca')
  })
})

describe('floodType', () => {
  it('names the flood cases and skips the other hazards', () => {
    expect(floodType('3000|3200|3201')).toBe('Inundación de río')
    expect(floodType('3000|3100')).toBe('Erosión de ribera')
    expect(floodType('4000|4100')).toBeNull()
    expect(floodType(null)).toBeNull()
  })
})

describe('belongsTo', () => {
  it('puts a critical zone in the maps of its hazards', () => {
    const maps = (hazards: string) =>
      (['flood', 'landslide'] as const).filter((map) => belongsTo(map, hazards))
    expect(maps('Inundación lagunar')).toEqual(['flood'])
    expect(maps('Inudación fluvial')).toEqual(['flood'])
    expect(maps('Deslizamiento, erosión de ladera y flujo de detritos')).toEqual(['landslide'])
    expect(maps('Flujo de detritos, inundación fluvial')).toEqual(['flood', 'landslide'])
  })
})

describe('thinOut', () => {
  it('shows one point of a crowd from afar and the rest up close', async () => {
    const markers = async function* () {
      for (const offset of [0, 0.001, 0.002])
        yield { geometry: { type: 'Point', coordinates: [-77 + offset, -12] } }
    }
    const zooms = await Array.fromAsync(thinOut(markers()))
    expect(zooms.map((marker) => 'firstZoom' in marker && marker.firstZoom)).toEqual([3, 8, 8])
  })
})
