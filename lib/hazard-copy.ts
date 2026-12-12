import { formatCount, formatDate, formatDecimal, formatDistance } from './format.ts'
import { levelLabel, SCALES, type HazardLevel } from './hazard-levels.ts'
import { hasZones, type HazardId, type ZonedHazardId } from './hazards.ts'
import { mainLevel } from './level-summary.ts'
import type { PlaceHazard } from './places.ts'
import {
  MARKER_SEARCH,
  type Details,
  type District,
  type HazardAnswer,
  type NearbyMarker,
} from './point-query.ts'

export type Copy = { title: string; body: string }
export type HazardStatus = { text: string; level: HazardLevel | null }

const LEVEL_TITLES: Record<ZonedHazardId, (label: string) => string> = {
  flood: (label) => `Nivel ${label.toLowerCase()} de inundación`,
  landslide: (label) => `Nivel ${label.toLowerCase()} de deslizamientos`,
  earthquake: (label) => `Nivel ${label.toLowerCase()} de sismos`,
  volcano: (label) => `Peligro volcánico ${label.toLowerCase()}`,
  cold: (label) => `${label} días de helada al año`,
  rain: (label) => `${label} mm de lluvia al año`,
}

const LEVEL_BODIES: Record<ZonedHazardId, string> = {
  flood: 'Qué tan propenso es este terreno a inundarse por un río. No dice cuándo va a pasar.',
  landslide: 'Qué tan propenso es este terreno a deslizarse. No dice cuándo va a pasar.',
  earthquake:
    'Es el nivel de todo el distrito según CENEPRED. El suelo puede cambiar de una cuadra a otra.',
  volcano: 'Qué tan expuesto está este lugar si el volcán entra en erupción, según INGEMMET.',
  cold: 'Promedio de días al año con temperaturas de 0 °C o menos, según SENAMHI.',
  rain: 'Cuánta lluvia cae en un año promedio, según SENAMHI. No es un pronóstico.',
}

const UNMARKED_COPY: Record<ZonedHazardId, Copy> = {
  flood: {
    title: 'Sin zona marcada en este punto',
    body: 'INGEMMET no marcó aquí una zona de inundación por ríos. Eso no significa que no haya peligro.',
  },
  landslide: {
    title: 'Nivel muy bajo o sin marcar',
    body: 'INGEMMET marcó este terreno como muy poco propenso, o no lo marcó. No significa que no haya peligro.',
  },
  earthquake: {
    title: 'Este distrito no tiene nivel de sismos',
    body: 'CENEPRED no lo incluyó en su lista. En todo el Perú puede haber sismos.',
  },
  volcano: {
    title: 'Fuera de los mapas volcánicos',
    body: 'Solo tenemos mapas de peligro del Ubinas, Sabancaya, Misti y Ticsani.',
  },
  cold: {
    title: 'Menos de 5 días de helada al año',
    body: 'O SENAMHI no tiene el dato de este lugar.',
  },
  rain: {
    title: 'Menos de 200 mm de lluvia al año',
    body: 'Es una zona seca, pero una lluvia fuerte igual puede causar huaicos.',
  },
}

const NO_DATA_COPY: Partial<Record<HazardId, string>> = {
  flood: 'Sin datos de inundación',
  landslide: 'Sin datos de deslizamientos',
}

const NO_DATA_BODY =
  'INGEMMET casi no marcó zonas en este distrito. Que falte el dato no significa que sea seguro.'

const FAULT_ACTIVITY: Record<string, string> = {
  active: 'Es una falla activa: puede causar sismos.',
  possible: 'Podría ser una falla activa.',
  quaternary: 'Es una falla reciente en tiempo geológico. No está clasificada como activa.',
}

const text = (details: Details, key: string) => {
  const value = details[key]
  return value === undefined || value === '' ? null : String(value)
}

const number = (details: Details, key: string) => Number(details[key] ?? 0)

const sentences = (...parts: (string | null | false)[]) => parts.filter(Boolean).join(' ')

const describeYears = (years: string | null) => {
  if (!years) return 'Reportado por ANA.'
  const [first, last] = years.split('-')
  return last ? `ANA lo reportó de ${first} a ${last}.` : `ANA lo reportó en ${first}.`
}

const prefixed = (prefix: string, value: string | null) => value && `${prefix} ${value}.`

const MARKER_COPY: Record<HazardId, (marker: NearbyMarker) => Copy> = {
  flood: ({ distance, details }) => ({
    title: `Punto crítico a ${formatDistance(distance)}`,
    body: sentences(
      prefixed('Río o quebrada:', text(details, 'river')),
      describeYears(text(details, 'years')),
    ),
  }),
  landslide: ({ distance, details }) => ({
    title: `${text(details, 'type') ?? 'Movimiento en masa'} a ${formatDistance(distance)}`,
    body: sentences(prefixed('Sector:', text(details, 'sector')), 'Registrado por INGEMMET.'),
  }),
  earthquake: ({ distance, details }) => ({
    title: `Sismo de magnitud ${formatDecimal(number(details, 'magnitude'))} a ${formatDistance(distance)}`,
    body: `Es el epicentro más cercano. Ocurrió el ${formatDate(String(details.occurredAt))}.`,
  }),
  fault: ({ distance, details }) => ({
    title: `${text(details, 'name') ?? 'Falla geológica'} a ${formatDistance(distance)}`,
    body: FAULT_ACTIVITY[String(details.activity)] ?? '',
  }),
  volcano: ({ distance, details }) => ({
    title: `Volcán ${text(details, 'name') ?? ''} a ${formatDistance(distance)}`,
    body: details.activity === 'active' ? 'Está activo.' : 'Es potencialmente activo.',
  }),
  cold: () => ({ title: '', body: '' }),
  rain: ({ distance, details }) => ({
    title: `Estación ${text(details, 'name') ?? ''} a ${formatDistance(distance)}`,
    body: sentences(
      `${formatDecimal(number(details, 'today'))} mm en el día y ${formatDecimal(number(details, 'recent'))} mm acumulados.`,
      details.alert === true
        ? 'Está por encima del límite de SENAMHI.'
        : 'Está por debajo del límite de SENAMHI.',
    ),
  }),
}

const NOTHING_NEAR: Partial<Record<HazardId, Copy>> = {
  flood: { title: 'Sin puntos críticos cerca', body: 'ANA no reporta puntos críticos de ríos a' },
  landslide: { title: 'Sin registros cerca', body: 'INGEMMET no registra movimientos a' },
  earthquake: { title: 'Sin epicentros cerca', body: 'No hay sismos registrados a' },
  fault: { title: 'Sin fallas cerca', body: 'INGEMMET no registra fallas a' },
  volcano: { title: 'Sin volcanes cerca', body: 'No hay volcanes activos a' },
  rain: { title: 'Sin estaciones cerca', body: 'La lista de SENAMHI no trae estaciones a' },
}

const searchRadius = (hazard: HazardId) => formatDistance(MARKER_SEARCH[hazard]?.radius ?? 0)

export const describeMarker = (hazard: HazardId, { nearest }: HazardAnswer): Copy | null => {
  if (nearest) return MARKER_COPY[hazard](nearest)
  const nothing = NOTHING_NEAR[hazard]
  return nothing
    ? { title: nothing.title, body: `${nothing.body} menos de ${searchRadius(hazard)}.` }
    : null
}

export const describeHazard = (hazard: HazardId, answer: HazardAnswer): Copy => {
  const { zone } = answer
  if (!hasZones(hazard) || !zone) return describeMarker(hazard, answer) ?? { title: '', body: '' }
  if (zone.kind === 'level')
    return {
      title: LEVEL_TITLES[hazard](levelLabel(hazard, zone.level)),
      body: LEVEL_BODIES[hazard],
    }
  if (zone.kind === 'no-data')
    return { title: NO_DATA_COPY[hazard] ?? 'Sin datos', body: NO_DATA_BODY }
  return UNMARKED_COPY[hazard]
}

export const describeTsunami = (level: HazardLevel): Copy => ({
  title: `Distrito con nivel ${levelLabel('earthquake', level).toLowerCase()} de tsunami`,
  body: 'El dato es de todo el distrito: no dice hasta qué calle llega el agua. Busca el mapa de evacuación de tu municipalidad.',
})

export const answerStatus = (hazard: HazardId, answer: HazardAnswer): HazardStatus => {
  const { zone } = answer
  if (!hasZones(hazard) || !zone)
    return { text: describeMarker(hazard, answer)?.title ?? '', level: null }
  if (zone.kind === 'level')
    return {
      text: `${levelLabel(hazard, zone.level)}${UNITS[hazard] ?? ''}`,
      level: zone.level,
    }
  return { text: zone.kind === 'no-data' ? 'Sin datos' : SCALES[hazard].unmarked, level: null }
}

const UNITS: Partial<Record<HazardId, string>> = {
  cold: ' días de helada al año',
  rain: ' mm al año',
}

const MARKER_NOUNS: Partial<Record<HazardId, readonly [one: string, many: string]>> = {
  flood: ['punto crítico de ríos', 'puntos críticos de ríos'],
  landslide: ['movimiento registrado', 'movimientos registrados'],
  earthquake: ['epicentro registrado', 'epicentros registrados'],
  fault: ['tramo de falla', 'tramos de falla'],
  volcano: ['volcán', 'volcanes'],
  rain: ['estación de lluvia', 'estaciones de lluvia'],
}

export const countMarkers = (hazard: HazardId, count: number) => {
  const nouns = MARKER_NOUNS[hazard]
  if (!nouns) return null
  return count === 0 ? `Sin ${nouns[1]}` : `${formatCount(count)} ${nouns[count === 1 ? 0 : 1]}`
}

export const placeStatus = (
  hazard: HazardId,
  { levels, markers = 0 }: PlaceHazard,
): HazardStatus => {
  if (!hasZones(hazard)) return { text: countMarkers(hazard, markers) ?? '', level: null }
  if (!levels) return { text: 'Sin datos', level: null }
  const level = mainLevel(levels)
  return {
    text: level
      ? `Sobre todo ${levelLabel(hazard, level).toLowerCase()}${UNITS[hazard] ?? ''}`
      : SCALES[hazard].unmarked,
    level,
  }
}

export const describeDistrict = ({ name, region }: District) =>
  name === region ? `Distrito de ${name}` : `Distrito de ${name}, ${region}`
