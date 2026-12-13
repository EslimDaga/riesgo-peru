import { formatCount, formatDate, formatDecimal, formatDistance } from './format.ts'
import { levelLabel, SCALES, type BaseLevel, type HazardLevel } from './hazard-levels.ts'
import {
  isCountedZone,
  isDistrictLayer,
  isMarkerLayer,
  isZoned,
  type CountedZoneId,
  type DistrictLayerId,
  type LayerId,
  type MarkedLayerId,
  type MarkerLayerId,
  type NEARBY_LAYERS,
  type ZonedLayerId,
} from './layers.ts'
import { formatPercent, mainLevel, unmarkedShare, type LevelSummary } from './level-summary.ts'
import type { PlaceLayer } from './places.ts'
import {
  isTouched,
  MARKER_SEARCH,
  type BlockAnswer,
  type Details,
  type District,
  type LayerAnswer,
  type NearbyMarker,
  type SoilAnswer,
} from './point-query.ts'
import type { SoilKind } from './soils.ts'

export type Copy = { title: string; body: string }
export type LayerStatus = { text: string; level: HazardLevel | null }

const DAMAGE_GRADES: Record<HazardLevel, string> = { 1: 'I', 2: 'II', 3: 'III', 4: 'IV', 5: 'V' }

const damageGrade = (level: HazardLevel) => `Nivel ${DAMAGE_GRADES[level]}`

const LEVEL_TITLES: Record<ZonedLayerId, (label: string, level: HazardLevel) => string> = {
  flood: (label) => `Nivel ${label.toLowerCase()} de inundación`,
  landslide: (label) => `Nivel ${label.toLowerCase()} de deslizamientos`,
  earthquake: (label) => `Sacudida ${label.toLowerCase()}`,
  'building-damage': (label, level) => `${damageGrade(level)}: ${label.toLowerCase()}`,
  'plate-coupling': (label) => `Energía acumulada ${label.toLowerCase()}`,
  'earthquake-districts': (label) => `Nivel ${label.toLowerCase()} de sismos`,
  tsunami: (label) => `Nivel ${label.toLowerCase()} de tsunami`,
  volcano: (label) => `Peligro volcánico ${label.toLowerCase()}`,
  cold: (label) => `${label} días de helada al año`,
  rain: (label) => `${label} mm de lluvia al año`,
}

const BLOCK_DAMAGE: Record<HazardLevel, string> = {
  1: 'tendría daños superficiales o ninguno',
  2: 'tendría daños leves',
  3: 'tendría daños moderados',
  4: 'tendría daños severos',
  5: 'podría colapsar',
}

const LEVEL_BODIES: Record<Exclude<ZonedLayerId, 'building-damage'>, string> = {
  flood: 'Qué tan propenso es este terreno a inundarse por un río. No dice cuándo va a pasar.',
  landslide: 'Qué tan propenso es este terreno a deslizarse. No dice cuándo va a pasar.',
  earthquake: 'Es lo más fuerte que IGP espera aquí, en promedio, una vez cada 500 años.',
  'plate-coupling':
    'Es qué tan trabadas están las placas en esta parte del mar, según IGP. Donde se acumula más energía puede haber un sismo grande, pero nadie sabe cuándo.',
  'earthquake-districts':
    'Es el nivel de todo el distrito según CENEPRED. El suelo puede cambiar de una cuadra a otra.',
  tsunami:
    'Es el nivel de todo el distrito según CENEPRED. No dice hasta qué calle llega el agua: busca el mapa de evacuación de tu municipalidad.',
  volcano: 'Qué tan expuesto está este lugar si el volcán entra en erupción, según INGEMMET.',
  cold: 'Promedio de días al año con temperaturas de 0 °C o menos, según SENAMHI.',
  rain: 'Cuánta lluvia cae en un año promedio, según SENAMHI. No es un pronóstico.',
}

const DAMAGE_NOTE =
  'El daño que tendría la casa típica de cada manzana en un sismo severo, según CISMID-UNI.'

export const legendNote = (layer: LayerId) => {
  if (layer === 'building-damage') return DAMAGE_NOTE
  return isZoned(layer) ? LEVEL_BODIES[layer] : null
}

export const levelNote = (layer: ZonedLayerId, level: HazardLevel) =>
  layer === 'building-damage' ? `La casa típica ${BLOCK_DAMAGE[level]}.` : null

const UNMARKED_COPY: Record<ZonedLayerId, Copy> = {
  flood: {
    title: 'Sin zona marcada en este punto',
    body: 'INGEMMET no marcó aquí una zona de inundación por ríos. Eso no significa que no haya peligro.',
  },
  landslide: {
    title: 'Nivel muy bajo o sin marcar',
    body: 'INGEMMET marcó este terreno como muy poco propenso, o no lo marcó. No significa que no haya peligro.',
  },
  earthquake: {
    title: 'Sin dato de sacudida',
    body: 'El mapa de IGP no cubre este punto. En todo el Perú puede haber sismos.',
  },
  'building-damage': {
    title: 'Sin estudio en este punto',
    body: 'CISMID-UNI solo evaluó manzanas con casas de Lima y Callao. Que falte el dato no significa que sea seguro.',
  },
  'plate-coupling': {
    title: 'Este mapa es del mar',
    body: 'Muestra dónde se acumula energía frente a la costa. Toca una zona pintada o un sismo para ver qué es. En todo el Perú puede haber sismos.',
  },
  'earthquake-districts': {
    title: 'Este distrito no tiene nivel de sismos',
    body: 'CENEPRED no lo incluyó en su lista. En todo el Perú puede haber sismos.',
  },
  tsunami: {
    title: 'Este distrito no tiene nivel de tsunami',
    body: 'CENEPRED solo le puso nivel a distritos de la costa. Si estás junto al mar y sientes un sismo fuerte, aléjate de la playa.',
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

const NO_DATA_COPY: Partial<Record<LayerId, string>> = {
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

export const readText = (details: Details, key: string) => {
  const value = details[key]
  return value === undefined || value === '' ? null : String(value)
}

export const readNumber = (details: Details, key: string) => Number(details[key] ?? 0)

const sentences = (...parts: (string | null | false)[]) => parts.filter(Boolean).join(' ')

const describeYears = (years: string | null) => {
  if (!years) return 'Reportado por ANA.'
  const [first, last] = years.split('-')
  return last ? `ANA lo reportó de ${first} a ${last}.` : `ANA lo reportó en ${first}.`
}

const prefixed = (prefix: string, value: string | null) => value && `${prefix} ${value}.`

type MarkerCopy = (marker: NearbyMarker) => Copy

const withDistance = (title: string, marker: NearbyMarker) =>
  isTouched(marker) ? title : `${title} a ${formatDistance(marker.distance)}`

const describeEarthquake: MarkerCopy = (marker) => {
  const title = `Sismo de magnitud ${formatDecimal(readNumber(marker.details, 'magnitude'))}`
  const body = `Ocurrió el ${formatDate(String(marker.details.occurredAt))}.`
  if (isTouched(marker)) return { title, body }
  return {
    title: `${title} a ${formatDistance(marker.distance)}`,
    body: `Es el epicentro más cercano. ${body}`,
  }
}

const DAMAGE: Record<BaseLevel, string> = {
  1: 'Suele causar daños muy leves o ninguno.',
  2: 'Puede causar daños leves.',
  3: 'Puede causar daños en muchas casas, sobre todo en las mal construidas.',
  4: 'Puede causar daños graves, sobre todo en casas mal construidas.',
}

const describeGreatEarthquake: MarkerCopy = (marker) => {
  const { details } = marker
  const date = readText(details, 'occurredAt')
  return {
    title: withDistance(`Sismo de ${readNumber(details, 'year')}`, marker),
    body: sentences(
      date && `Ocurrió el ${formatDate(date)}.`,
      `IGP le da magnitud ${formatDecimal(readNumber(details, 'magnitude'))}.`,
    ),
  }
}

export const SOIL_NAMES: Record<SoilKind, string> = {
  rock: 'roca',
  firm: 'suelo firme',
  medium: 'suelo intermedio',
  soft: 'suelo blando',
  unstable: 'suelo muy delicado',
  slope: 'una ladera',
  debris: 'zona de huaicos',
  floodable: 'zona inundable',
  amplified: 'suelo que la aumenta',
  fill: 'relleno',
}

const SOIL_BODIES: Record<SoilKind, string> = {
  rock: 'El terreno es roca, que es lo que menos se sacude.',
  firm: 'El suelo es firme, de grava o arena densa, y se sacude menos que uno blando.',
  medium: 'El suelo es de dureza media y se sacude más que uno firme.',
  soft: 'El suelo es blando, de arena suelta o arcilla, y aquí el sismo se siente más fuerte.',
  unstable:
    'El suelo es muy delicado, como arena muy suelta, terreno pantanoso o ladera inestable. Aquí el sismo se siente mucho más fuerte.',
  slope: 'Estás en una ladera, y la forma del terreno hace que el sismo se sienta más fuerte.',
  debris: 'Por aquí pasan huaicos, y ese material suelto se sacude más.',
  floodable: 'Es una zona inundable, con suelo suelto que se sacude más.',
  amplified: 'Este suelo puede aumentar la sacudida más de 2.5 veces.',
  fill: 'El terreno es relleno, como escombros o canteras tapadas. Aquí el sismo se siente mucho más fuerte.',
}

const levelTitle = (layer: ZonedLayerId, level: HazardLevel) =>
  LEVEL_TITLES[layer](levelLabel(layer, level), level)

export const describeSoil = ({ kind, producer, year }: SoilAnswer): Copy => ({
  title: 'El suelo de aquí',
  body: `${SOIL_BODIES[kind]} Estudio de ${producer}, ${year}.`,
})

const describeShaking = (level: HazardLevel, soil: SoilAnswer | null): Copy => ({
  title: sentences(levelTitle('earthquake', level), soil && `en ${SOIL_NAMES[soil.kind]}`),
  body: sentences(LEVEL_BODIES.earthquake, level !== 5 && DAMAGE[level]),
})

const describeDamage = (level: HazardLevel): Copy => ({
  title: levelTitle('building-damage', level),
  body: `En un sismo severo, la casa típica de esta manzana ${BLOCK_DAMAGE[level]}. Es un cálculo por manzana, no una revisión de tu casa.`,
})

const describeVolcano =
  (activity: string): MarkerCopy =>
  (marker) => ({
    title: withDistance(`Volcán ${readText(marker.details, 'name') ?? ''}`, marker),
    body: `${activity}. Mide ${formatCount(readNumber(marker.details, 'altitude'))} metros de altura.`,
  })

const describeRiverPoint: MarkerCopy = (marker) => ({
  title: withDistance('Punto crítico', marker),
  body: sentences(
    prefixed('Río o quebrada:', readText(marker.details, 'river')),
    describeYears(readText(marker.details, 'years')),
  ),
})

const describeRecord: MarkerCopy = (marker) => ({
  title: withDistance(readText(marker.details, 'type') ?? 'Caso registrado', marker),
  body: sentences(
    prefixed('Sector:', readText(marker.details, 'sector')),
    'Registrado por INGEMMET.',
  ),
})

const describeFault: MarkerCopy = (marker) => ({
  title: withDistance(readText(marker.details, 'name') ?? 'Falla geológica', marker),
  body: FAULT_ACTIVITY[String(marker.details.activity)] ?? '',
})

const describeStation: MarkerCopy = (marker) => ({
  title: withDistance(`Estación ${readText(marker.details, 'name') ?? ''}`, marker),
  body: sentences(
    `${formatDecimal(readNumber(marker.details, 'today'))} mm en el día y ${formatDecimal(readNumber(marker.details, 'recent'))} mm acumulados.`,
    marker.details.alert === true
      ? 'Está por encima del límite de SENAMHI.'
      : 'Está por debajo del límite de SENAMHI.',
  ),
})

const MARKER_COPY: Record<MarkedLayerId, MarkerCopy> = {
  flood: describeRecord,
  landslide: describeRecord,
  'plate-coupling': describeGreatEarthquake,
  'river-points': describeRiverPoint,
  'landslide-records': describeRecord,
  'recent-earthquakes': describeEarthquake,
  'past-earthquakes': describeEarthquake,
  fault: describeFault,
  'active-volcanoes': describeVolcano('Está activo'),
  'potential-volcanoes': describeVolcano('Es potencialmente activo'),
  'rain-stations': describeStation,
}

export const describeNearby = (marker: NearbyMarker) => MARKER_COPY[marker.layer](marker)

const NOTHING_NEAR: Record<MarkerLayerId, Copy> = {
  'river-points': {
    title: 'Sin puntos críticos cerca',
    body: 'ANA no reporta puntos críticos de ríos a',
  },
  'landslide-records': {
    title: 'Sin casos registrados cerca',
    body: 'INGEMMET no registra huaicos ni derrumbes a',
  },
  'recent-earthquakes': {
    title: 'Sin sismos cerca este año',
    body: 'IGP no reporta sismos de este año a',
  },
  'past-earthquakes': {
    title: 'Sin sismos históricos cerca',
    body: 'INGEMMET no registra sismos hasta 2023 a',
  },
  fault: { title: 'Sin fallas cerca', body: 'INGEMMET no registra fallas a' },
  'active-volcanoes': { title: 'Sin volcanes activos cerca', body: 'No hay volcanes activos a' },
  'potential-volcanoes': {
    title: 'Sin volcanes potenciales cerca',
    body: 'No hay volcanes potencialmente activos a',
  },
  'rain-stations': {
    title: 'Sin estaciones cerca',
    body: 'La lista de SENAMHI no trae estaciones a',
  },
}

const describeMarker = (layer: MarkerLayerId, nearest: NearbyMarker | null): Copy => {
  if (nearest) return describeNearby(nearest)
  const { title, body } = NOTHING_NEAR[layer]
  return { title, body: `${body} menos de ${formatDistance(MARKER_SEARCH[layer].radius)}.` }
}

const replacesZone = ({ layer }: NearbyMarker) => layer === 'plate-coupling'

export const describeLayer = (layer: LayerId, answer: LayerAnswer): Copy => {
  const { zone, nearest, touched, soil } = answer
  if (!isZoned(layer)) return describeMarker(layer, nearest)
  const [marker] = touched
  if (marker && replacesZone(marker)) return describeNearby(marker)
  if (zone?.kind === 'level') {
    if (layer === 'earthquake') return describeShaking(zone.level, soil)
    if (layer === 'building-damage') return describeDamage(zone.level)
    return { title: levelTitle(layer, zone.level), body: LEVEL_BODIES[layer] }
  }
  if (zone?.kind === 'no-data')
    return { title: NO_DATA_COPY[layer] ?? 'Sin datos', body: NO_DATA_BODY }
  return UNMARKED_COPY[layer]
}

const LAYERS_WITH_NEAREST: readonly LayerId[] = ['flood', 'landslide', 'plate-coupling']

export const describeNearest = (layer: LayerId, { nearest, touched }: LayerAnswer): Copy | null =>
  nearest && touched.length === 0 && LAYERS_WITH_NEAREST.includes(layer)
    ? describeNearby(nearest)
    : null

export const answerLevel = ({ zone, touched }: LayerAnswer): HazardLevel | null => {
  if (touched.some(replacesZone)) return null
  return zone?.kind === 'level' ? zone.level : null
}

export const hasAnswerOutside = (layer: LayerId, { zone, touched }: LayerAnswer) =>
  touched.length > 0 || (layer === 'plate-coupling' && zone?.kind === 'level')

const UNITS: Partial<Record<LayerId, string>> = {
  cold: ' días de helada al año',
  rain: ' mm al año',
}

export const levelText = (layer: ZonedLayerId, level: HazardLevel) => {
  const label = levelLabel(layer, level)
  if (layer === 'building-damage') return `${damageGrade(level)}, ${label.toLowerCase()}`
  return `${label}${UNITS[layer] ?? ''}`
}

const inSentence = (text: string) => `${text.charAt(0).toLowerCase()}${text.slice(1)}`

export const answerStatus = (layer: LayerId, answer: LayerAnswer): LayerStatus => {
  const { zone, nearest } = answer
  if (!isZoned(layer)) return { text: describeMarker(layer, nearest).title, level: null }
  if (zone?.kind === 'level') return { text: levelText(layer, zone.level), level: zone.level }
  if (layer === 'plate-coupling' && nearest)
    return { text: describeNearby(nearest).title, level: null }
  return { text: zone?.kind === 'no-data' ? 'Sin datos' : SCALES[layer].unmarked, level: null }
}

export type Stat = { value: string; label: string }

const REPAIR_COSTS: Record<HazardLevel, string> = {
  1: 'Menos de 15 %',
  2: '15 a 30 %',
  3: '30 a 60 %',
  4: '60 a 85 %',
  5: 'Más de 85 %',
}

export const damageStats = (level: HazardLevel, { year }: BlockAnswer): Stat[] => [
  { value: REPAIR_COSTS[level], label: 'de lo que vale la casa costaría repararla' },
  { value: String(year), label: 'año del estudio de esta manzana' },
]

export const describeBlock = ({ distance }: BlockAnswer): Copy | null =>
  distance > 0
    ? {
        title: 'Tocaste fuera de una manzana',
        body: `Te mostramos la más cercana, a ${formatDistance(distance)}.`,
      }
    : null

const NEARBY_LABELS: Record<(typeof NEARBY_LAYERS)[number], string> = {
  fault: 'Falla geológica',
  'river-points': 'Punto crítico de río',
  'landslide-records': 'Huaico o derrumbe',
  'recent-earthquakes': 'Sismo de este año',
}

const nearbyDistance = (layer: MarkerLayerId, nearest: NearbyMarker | null) => {
  if (!nearest) return `Más de ${formatDistance(MARKER_SEARCH[layer].radius)}`
  return isTouched(nearest) ? 'Aquí mismo' : formatDistance(nearest.distance)
}

export const nearbyStat = (
  layer: (typeof NEARBY_LAYERS)[number],
  { nearest }: LayerAnswer,
): Stat => ({ value: nearbyDistance(layer, nearest), label: NEARBY_LABELS[layer] })

const COUNT_NOUNS: Record<MarkerLayerId | CountedZoneId, readonly [one: string, many: string]> = {
  tsunami: ['distrito con nivel de tsunami', 'distritos con nivel de tsunami'],
  'plate-coupling': ['sismo grande', 'sismos grandes'],
  'river-points': ['punto crítico de ríos', 'puntos críticos de ríos'],
  'landslide-records': ['caso registrado', 'casos registrados'],
  'recent-earthquakes': ['sismo este año', 'sismos este año'],
  'past-earthquakes': ['sismo histórico', 'sismos históricos'],
  fault: ['tramo de falla', 'tramos de falla'],
  'active-volcanoes': ['volcán activo', 'volcanes activos'],
  'potential-volcanoes': ['volcán potencial', 'volcanes potenciales'],
  'rain-stations': ['estación de lluvia', 'estaciones de lluvia'],
}

export const countMarkers = (layer: keyof typeof COUNT_NOUNS, count: number) => {
  const [one, many] = COUNT_NOUNS[layer]
  return count === 0 ? `Sin ${many}` : `${formatCount(count)} ${count === 1 ? one : many}`
}

export const countStat = (layer: keyof typeof COUNT_NOUNS, count: number): Stat => {
  const [one, many] = COUNT_NOUNS[layer]
  return { value: formatCount(count), label: count === 1 ? one : many }
}

const shareUnit = (layer: ZonedLayerId) =>
  layer === 'building-damage' ? 'de sus manzanas' : 'de su área'

const shareTitle = (layer: ZonedLayerId, level: HazardLevel) =>
  inSentence(layer === 'building-damage' ? levelText(layer, level) : levelTitle(layer, level))

export const placeShare = (layer: ZonedLayerId, summary: LevelSummary): Stat => {
  const level = mainLevel(summary)
  const share = level ? (summary[level - 1] ?? 0) : unmarkedShare(summary)
  const title = level ? shareTitle(layer, level) : inSentence(SCALES[layer].unmarked)
  return { value: formatPercent(share), label: `${shareUnit(layer)}: ${title}` }
}

const levelsStatus = (layer: ZonedLayerId, levels: PlaceLayer['levels']): LayerStatus => {
  if (levels === null) return { text: 'Sin datos', level: null }
  const level = levels ? mainLevel(levels) : null
  return {
    text: level ? `Sobre todo ${inSentence(levelText(layer, level))}` : SCALES[layer].unmarked,
    level,
  }
}

export const placeStatus = (layer: LayerId, { levels, level, count }: PlaceLayer): LayerStatus => {
  if (isMarkerLayer(layer)) return { text: countMarkers(layer, count ?? 0), level: null }
  if (isCountedZone(layer) && count !== undefined)
    return { text: countMarkers(layer, count), level: null }
  return level ? { text: levelText(layer, level), level } : levelsStatus(layer, levels)
}

const UNMARKED_PLACE: Copy = {
  title: 'Sin estudio por manzana',
  body: 'CISMID-UNI solo evaluó Lima y Callao. Que falte el dato no significa que sea seguro.',
}

export const describePlace = (layer: LayerId, summary: PlaceLayer): Copy | null => {
  const { level, count } = summary
  if (count !== undefined)
    return {
      title: placeStatus(layer, summary).text,
      body: count > 0 ? 'Los ves marcados en el mapa.' : '',
    }
  if (layer === 'building-damage' && !summary.levels) return UNMARKED_PLACE
  if (!isDistrictLayer(layer) || summary.levels) return null
  return describeLayer(layer, {
    zone: level ? { kind: 'level', level } : { kind: 'no-zone' },
    nearest: null,
    touched: [],
    soil: null,
    block: null,
  })
}

export const describeLocation = (district: District | null) => {
  if (!district) return 'En el mar o fuera del Perú'
  const { name, region } = district
  return name === region ? `Distrito de ${name}` : `Distrito de ${name}, ${region}`
}

const DISTRICT_LEVEL_NAMES: Record<DistrictLayerId, string> = {
  tsunami: 'de tsunami',
  'earthquake-districts': 'de sismos',
}

export const describeDistrictLevel = (layer: DistrictLayerId, text: string) =>
  `Nivel ${text.toLowerCase()} ${DISTRICT_LEVEL_NAMES[layer]}`
