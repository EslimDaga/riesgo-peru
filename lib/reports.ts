import { withBasePath } from './base-path.ts'
import type { LayerId } from './layers.ts'
import type { LayerAnswer } from './point-query.ts'

export type Report = { id: number; title: string; author: string; year: number }

const LIBRARY = 'https://sigrid.cenepred.gob.pe/sigridv3/documento'
const CISMID = 'CISMID-UNI'

const study = (id: number, title: string, year: number): Report => ({
  id,
  title,
  year,
  author: CISMID,
})

const riskStudy = (id: number, place: string, year: number) =>
  study(id, `Análisis de riesgo en zonas urbanas del distrito de ${place}`, year)

const vulnerabilityStudy = (id: number, place: string, year: number, hazards = 'sismo') =>
  study(
    id,
    `Análisis de vulnerabilidad y riesgo ante ${hazards} en zonas urbanas, distrito de ${place}`,
    year,
  )

const buildingStudy = (id: number, place: string, year: number) =>
  study(
    id,
    `Microzonificación sísmica y evaluación de la vulnerabilidad de edificaciones en el distrito de ${place}`,
    year,
  )

export const DAMAGE_REPORTS: Readonly<Record<string, Report>> = {
  '070101': study(
    14511,
    'Microzonificación sísmica y análisis de riesgo en el Cercado del Callao, tomo III',
    2020,
  ),
  '150102': vulnerabilityStudy(2685, 'Ancón', 2014, 'sismo y tsunami'),
  '150103': vulnerabilityStudy(2686, 'Ate', 2014),
  '150105': study(2690, 'Evaluación del riesgo sísmico del distrito de Breña', 2012),
  '150106': {
    id: 23,
    title:
      'Microzonificación geotécnica sísmica y evaluación del riesgo en el distrito de Carabayllo, tomo III',
    author: 'SIGRID no indica el autor',
    year: 2013,
  },
  '150108': study(348, 'Evaluación de la vulnerabilidad de edificaciones en Chorrillos', 2010),
  '150109': study(
    14510,
    'Microzonificación sísmica y análisis de riesgo, Cieneguilla, tomo III',
    2019,
  ),
  '150110': buildingStudy(93, 'Comas', 2011),
  '150111': study(
    61,
    'Microzonificación sísmica y evaluación del riesgo en El Agustino, tomo III',
    2013,
  ),
  '150112': vulnerabilityStudy(2687, 'Independencia', 2013, 'sismo y tsunami'),
  '150113': riskStudy(6991, 'Jesús María', 2017),
  '150114': study(322, 'Evaluación de la vulnerabilidad de edificaciones en La Molina', 2010),
  '150117': vulnerabilityStudy(2688, 'Los Olivos', 2014),
  '150119': vulnerabilityStudy(2689, 'Lurín', 2013, 'sismo y tsunami'),
  '150120': riskStudy(6992, 'Magdalena', 2017),
  '150125': buildingStudy(58, 'Puente Piedra', 2011),
  '150126': riskStudy(6993, 'Punta Hermosa', 2016),
  '150127': riskStudy(6994, 'Punta Negra', 2017),
  '150131': riskStudy(14899, 'San Isidro', 2019),
  '150132': buildingStudy(28, 'San Juan de Lurigancho', 2011),
  '150134': riskStudy(6995, 'San Luis', 2016),
  '150135': riskStudy(6996, 'San Martín de Porres', 2016),
  '150142': buildingStudy(34, 'Villa El Salvador', 2011),
}

export const CITY_DAMAGE_REPORT = study(21621, 'Mapa de riesgo sísmico de la ciudad de Lima', 2021)

export const LIMA_SOIL_REPORT = study(
  21520,
  'Mapa de microzonificación sísmica de la ciudad de Lima',
  2025,
)

export const SHAKING_REPORT: Report = {
  id: 2589,
  title: 'Re-evaluación del peligro sísmico probabilístico para el Perú',
  author: 'IGP',
  year: 2014,
}

export const DISTRICT_LEVELS_REPORT: Report = {
  id: 18969,
  title: 'Escenarios de riesgo por sismos y peligros asociados, Plan Multisectorial 2026-2028',
  author: 'CENEPRED',
  year: 2025,
}

export const COUPLING_REPORT: Report = {
  id: 388,
  title: 'Escenario de sismo y tsunami en el borde occidental de la región central del Perú',
  author: 'IGP',
  year: 2014,
}

const LIMA_PREFIXES = ['1501', '07']

export const isInLima = (code: string) => LIMA_PREFIXES.some((prefix) => code.startsWith(prefix))

const damageReport = (code: string) => DAMAGE_REPORTS[code] ?? CITY_DAMAGE_REPORT

const reportsOf = (layer: LayerId, study: string, hasLimaSoil: boolean): readonly Report[] => {
  if (layer === 'building-damage') return [damageReport(study)]
  if (layer === 'plate-coupling') return [COUPLING_REPORT]
  if (layer === 'earthquake')
    return hasLimaSoil ? [SHAKING_REPORT, LIMA_SOIL_REPORT] : [SHAKING_REPORT]
  return layer === 'tsunami' || layer === 'earthquake-districts' ? [DISTRICT_LEVELS_REPORT] : []
}

export const answerReports = (layer: LayerId, { soil, block }: LayerAnswer) =>
  reportsOf(layer, block?.study ?? '', soil?.producer === CISMID)

export const placeReports = (layer: LayerId, code: string) => reportsOf(layer, code, isInLima(code))

export const reportUrl = ({ id }: Report) => `${LIBRARY}/${id}`

export const coverUrl = ({ id }: Report) => withBasePath(`/reports/${id}.webp`)
