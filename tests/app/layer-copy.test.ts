import { describe, expect, it } from 'vitest'
import { formatDistance, joinNames } from '@/lib/format'
import {
  answerLevel,
  answerStatus,
  countMarkers,
  damageStats,
  describeBlock,
  describeLayer,
  describeLocation,
  describeMissing,
  describeNearest,
  describePlace,
  describeSoil,
  hasAnswerOutside,
  nearbyStat,
  placeShare,
  placeStatus,
} from '@/lib/layer-copy'
import type { HazardLevel } from '@/lib/hazard-levels'
import { isZoned, LAYER_IDS, type MarkedLayerId } from '@/lib/layers'
import type { Details, LayerAnswer } from '@/lib/point-query'

const nothingNear: LayerAnswer = {
  zone: null,
  nearest: null,
  touched: [],
  soil: null,
  block: null,
}
const unmarked: LayerAnswer = { ...nothingNear, zone: { kind: 'no-zone' } }

const atLevel = (level: HazardLevel): LayerAnswer => ({
  ...nothingNear,
  zone: { kind: 'level', level },
})

const near = (distance: number, details: Details, layer: MarkedLayerId): LayerAnswer => {
  const nearest = { layer, distance, position: { lng: -75, lat: -14 }, details }
  return { ...nothingNear, nearest, touched: distance < 20 ? [nearest] : [] }
}

describe('describeLayer', () => {
  it('names the level in the words of each map', () => {
    expect(describeLayer('flood', atLevel(3)).title).toBe('Nivel alto de inundación')
    expect(describeLayer('tsunami', atLevel(4)).title).toBe('Nivel muy alto de tsunami')
    expect(describeLayer('volcano', atLevel(2)).title).toBe('Peligro volcánico moderado')
    expect(describeLayer('cold', atLevel(4)).title).toBe('Más de 180 días de helada al año')
    expect(describeLayer('rain', atLevel(1)).title).toBe('200 a 700 mm de lluvia al año')
  })

  it.each(LAYER_IDS)('never calls an unmarked point of %s safe', (layer) => {
    const { title, body } = describeLayer(layer, isZoned(layer) ? unmarked : nothingNear)
    expect(title).not.toBe('')
    expect(`${title} ${body}`).not.toMatch(/\b(es seguro|sin peligro|sin riesgo)\b/i)
  })

  it('says when there is no data', () => {
    const answer: LayerAnswer = { ...nothingNear, zone: { kind: 'no-data' } }
    expect(describeLayer('landslide', answer).title).toBe('Sin datos de deslizamientos')
    expect(answerStatus('landslide', answer)).toEqual({ text: 'Sin datos', level: null })
  })

  it('describes a point by its nearest marker', () => {
    const fault = near(4230, { name: 'Tambomachay', activity: 'active' }, 'fault')
    expect(describeLayer('fault', fault)).toEqual({
      title: 'Tambomachay a 4.2 km',
      body: 'Es una falla activa: puede causar sismos.',
    })
    const river = near(120, { river: 'Río Ica', years: '2017,2019,2020' }, 'river-points')
    expect(describeLayer('river-points', river)).toEqual({
      title: 'Punto crítico a 120 m',
      body: 'Río o quebrada: Río Ica. ANA lo reportó en 2017, 2019 y 2020.',
    })
  })

  it('says how far it looked when nothing is near', () => {
    expect(describeLayer('active-volcanoes', nothingNear).body).toBe(
      'No hay volcanes activos a menos de 100 km.',
    )
  })
})

describe('earthquake map', () => {
  it('explains the shaking that is expected on land', () => {
    expect(describeLayer('earthquake', atLevel(4))).toEqual({
      title: 'Sacudida severa',
      body: 'IGP calcula que una sacudida así, o más fuerte, ocurre aquí en promedio una vez cada 500 años. Puede pasar en cualquier momento. Puede causar daños graves, sobre todo en casas mal construidas.',
    })
    expect(answerLevel(atLevel(4))).toBe(4)
  })

  it('says what kind of soil the place has and who studied it', () => {
    const answer: LayerAnswer = {
      ...atLevel(4),
      soil: { kind: 'soft', producer: 'CISMID-UNI', year: 2025 },
    }
    expect(describeLayer('earthquake', answer).title).toBe('Sacudida severa')
    expect(answer.soil && describeSoil(answer.soil).body).toMatch(
      /El suelo es blando.*no cuenta tu tipo de suelo\. Estudio de CISMID-UNI, 2025\./,
    )
    expect(answerLevel(answer)).toBe(4)
  })

  it('does not contradict itself on firm soil', () => {
    expect(describeSoil({ kind: 'firm', producer: 'IGP', year: 2018 }).body).toContain(
      'ya es para un suelo firme como este',
    )
  })

  it('gives only the year when the catalog does not know the day', () => {
    const answer = near(0, { magnitude: 8, occurredAt: '1471' }, 'past-earthquakes')
    expect(describeLayer('past-earthquakes', answer).body).toBe('Ocurrió en 1471.')
  })

  it('does not say how far a touched epicenter is', () => {
    const answer = near(0, { magnitude: 5.1, occurredAt: '2026-03-02' }, 'recent-earthquakes')
    expect(describeLayer('recent-earthquakes', answer).title).toBe('Sismo de magnitud 5.1')
  })
})

describe('damage by block', () => {
  const study = { study: '150132', year: 2010, distance: 0 }

  it('names the level like the official map', () => {
    const { title, body } = describeLayer('building-damage', atLevel(5))
    expect(title).toBe('Nivel V: colapso')
    expect(body).toContain('podría colapsar')
    expect(answerStatus('building-damage', atLevel(2)).text).toBe('Nivel II, leve')
  })

  it('gives the repair cost and the year of the study', () => {
    expect(damageStats(5, study).map(({ value }) => value)).toEqual(['Más de 85 %', '2010'])
  })

  it('says when the answer is for the nearest block', () => {
    expect(describeBlock(study)).toBeNull()
    expect(describeBlock({ ...study, distance: 12 })?.body).toContain('a 10 m')
  })

  it('counts blocks instead of area in a district', () => {
    expect(placeShare('building-damage', [0, 1, 4, 20, 75])).toEqual({
      value: '75 %',
      label: 'de sus manzanas: nivel V, colapso',
    })
    expect(placeShare('flood', [5, 5, 70, 0])).toEqual({
      value: '70 %',
      label: 'de su área: nivel alto de inundación',
    })
    expect(placeShare('flood', [5, 5, 10, 0]).label).toBe('de su área: sin zona marcada')
    expect(placeShare('flood', [5, 5, 10, 0], 30).value).toBe('50 %')
    expect(placeShare('flood', [0, 0, 0.3, 0], 89.8)).toEqual({
      value: '89.8 %',
      label: 'de su área: sin datos',
    })
  })

  it('says a place without studies is not safe', () => {
    expect(describePlace('building-damage', {})?.body).toContain('no significa que sea seguro')
  })
})

describe('nearby tiles', () => {
  it('shows the distance, or the radius where nothing was found', () => {
    const fault = near(3_240, { activity: 'active' }, 'fault')
    expect(nearbyStat('fault', fault).value).toBe('3.2 km')
    expect(nearbyStat('fault', nothingNear).value).toMatch(/^Más de /)
  })
})

describe('energy at sea map', () => {
  const lima1746 = { year: 1746, occurredAt: '1746-10-28', magnitude: 8.8 }

  it('describes the great earthquake that was touched, even at sea', () => {
    const answer = near(0, lima1746, 'plate-coupling')
    const { title, body } = describeLayer('plate-coupling', answer)
    expect(title).toBe('Sismo de 1746')
    expect(body).toMatch(/^Ocurrió el 28 oct\.? 1746\. IGP le da magnitud 8\.8\.$/)
    expect([answerLevel(answer), hasAnswerOutside('plate-coupling', answer)]).toEqual([null, true])
  })

  it('skips the day when the catalog does not have it', () => {
    const answer = near(0, { year: 1471, magnitude: 8 }, 'plate-coupling')
    expect(describeLayer('plate-coupling', answer).body).toBe(
      'Ocurrió en 1471. IGP le da magnitud 8.',
    )
  })

  it('explains the energy stored at sea', () => {
    const answer = atLevel(4)
    expect(describeLayer('plate-coupling', answer).title).toBe('Energía acumulada muy alta')
    expect([answerLevel(answer), hasAnswerOutside('plate-coupling', answer)]).toEqual([4, true])
    expect(hasAnswerOutside('plate-coupling', unmarked)).toBe(false)
    expect(hasAnswerOutside('earthquake', answer)).toBe(false)
  })

  it('names the nearest great earthquake from the land', () => {
    const answer = { ...unmarked, nearest: near(21_300, lima1746, 'plate-coupling').nearest }
    expect(describeLayer('plate-coupling', answer).title).toBe('Este mapa es del mar')
    expect(describeNearest('plate-coupling', answer)?.title).toBe('Sismo de 1746 a 21.3 km')
    expect(answerStatus('plate-coupling', answer).text).toBe('Sismo de 1746 a 21.3 km')
  })
})

describe('points inside a map of zones', () => {
  const huaico = { type: 'Huaico', sector: 'Quebrada Pedregal' }

  it('keeps the level of the zone when a point is touched', () => {
    const answer = { ...near(5, huaico, 'landslide-records'), zone: atLevel(3).zone }
    expect(describeLayer('landslide', answer).title).toMatch(/alto/)
    expect([answerLevel(answer), hasAnswerOutside('landslide', answer)]).toEqual([3, true])
    expect(describeNearest('landslide', answer)).toBeNull()
  })

  it('mentions the nearest case when none is touched', () => {
    const answer = { ...near(340, huaico, 'landslide-records'), zone: atLevel(3).zone }
    expect(describeNearest('landslide', answer)).toEqual({
      title: 'Huaico a 340 m',
      body: 'Sector: Quebrada Pedregal. Registrado por INGEMMET.',
    })
    expect(describeNearest('earthquake', answer)).toBeNull()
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

  it('counts markers', () => {
    expect(placeStatus('fault', { count: 1 }).text).toBe('1 tramo de falla')
    expect(placeStatus('fault', {}).text).toBe('Sin tramos de falla')
    expect(countMarkers('landslide-records', 1234)).toMatch(/^1.?234 casos registrados$/)
  })

  it('shows the tsunami level of a district and the count of a region', () => {
    expect(placeStatus('tsunami', { level: 4 })).toEqual({ text: 'Muy alto', level: 4 })
    expect(placeStatus('tsunami', {}).text).toBe('Sin nivel de tsunami')
    expect(placeStatus('tsunami', { count: 7 }).text).toBe('7 distritos con nivel de tsunami')
  })
})

describe('describePlace', () => {
  it('warns that a count of zero does not mean safe', () => {
    const none = describePlace('recent-earthquakes', { count: 0 })
    expect(none?.title).toBe('Sin sismos este año con epicentro aquí')
    expect(none?.body).toContain('no significa que aquí no haya sismos fuertes')
    expect(describePlace('active-volcanoes', { count: 0 })?.body).toContain('están en el sur')
  })

  it('uses the singular when there is one', () => {
    expect(describePlace('active-volcanoes', { count: 1 })?.body).toBe('Está en el mapa.')
    expect(describePlace('active-volcanoes', { count: 2 })?.body).toBe('Están en el mapa.')
  })

  it('separates the latest list of ANA from the total', () => {
    const body = (count: number) =>
      describePlace('river-points', { count: 100, latest: { year: 2026, count } })?.body
    expect(body(6)).toBe('Contamos todo lo que ANA reportó desde 2016. En su lista de 2026 hay 6.')
    expect(body(0)).toContain('no hay ninguno, pero eso no significa que ya esté resuelto')
  })

  it('tells how many districts lack data', () => {
    expect(describeMissing('flood', { share: 30, districts: 15, total: 78 })).toBe(
      '15 de 78 distritos no tienen datos de inundación. Que falte el dato no significa que sean seguros.',
    )
  })

  it('leaves the levels of an area to the breakdown', () => {
    expect(describePlace('flood', { levels: [5, 60, 10, 0] })).toBeNull()
  })

  it('explains a district by its tsunami level', () => {
    expect(describePlace('tsunami', { level: 3 })?.title).toBe('Nivel alto de tsunami')
    expect(describePlace('tsunami', { level: 3 })?.body).toContain('No te confíes')
    expect(describePlace('tsunami', {})?.title).toBe('Este distrito no tiene nivel de tsunami')
    expect(describePlace('earthquake-districts', { level: 4 })?.title).toBe(
      'Nivel muy alto de sismos',
    )
    expect(describePlace('earthquake-districts', { levels: [0, 0, 40, 60] })).toBeNull()
  })
})

describe('text helpers', () => {
  it('does not repeat the name of the region', () => {
    expect(describeLocation({ code: '', name: 'Ica', region: 'Ica' })).toBe('Distrito de Ica')
  })

  it('names a point without a district', () => {
    expect(describeLocation(null)).toBe('En el mar o fuera del Perú')
  })

  it('rounds distances', () => {
    expect([3, 344, 1260].map(formatDistance)).toEqual(['menos de 10 m', '340 m', '1.3 km'])
  })

  it('joins names', () => {
    expect(joinNames(['IGP'])).toBe('IGP')
    expect(joinNames(['CENEPRED', 'INGEMMET', 'IGP'])).toBe('CENEPRED, INGEMMET e IGP')
  })
})
