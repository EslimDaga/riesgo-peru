import { PAST_EARTHQUAKES_FROM } from './earthquake-catalog.ts'
import { ARCHIVE_OF, type HazardId, type ZonedHazardId } from './hazards.ts'

export const LAYER_IDS = [
  'flood',
  'landslide',
  'earthquake',
  'building-damage',
  'tsunami',
  'river-points',
  'landslide-records',
  'plate-coupling',
  'recent-earthquakes',
  'past-earthquakes',
  'earthquake-districts',
  'fault',
  'volcano',
  'active-volcanoes',
  'potential-volcanoes',
  'cold',
  'rain',
  'rain-stations',
] as const

export type LayerId = (typeof LAYER_IDS)[number]

const HIDDEN_LAYER_IDS: readonly LayerId[] = ['rain-stations']

export const VISIBLE_LAYER_IDS = LAYER_IDS.filter((id) => !HIDDEN_LAYER_IDS.includes(id))

export const FEATURED_LAYER_IDS = [
  'flood',
  'landslide',
  'earthquake',
  'building-damage',
  'tsunami',
] as const satisfies readonly LayerId[]

export const isFeatured = (id: LayerId) => FEATURED_LAYER_IDS.some((featured) => featured === id)
export type DistrictLayerId = 'tsunami' | 'earthquake-districts'
export type CountedZoneId = 'tsunami' | 'plate-coupling'
export type ZonedLayerId = ZonedHazardId | DistrictLayerId | 'plate-coupling' | 'building-damage'
export type MarkerLayerId = Exclude<LayerId, ZonedLayerId>
export type MarkedLayerId = MarkerLayerId | 'plate-coupling' | 'flood' | 'landslide'

type LayerInfo = { hazard: HazardId; label: string; title: string; question: string }

export type Box = readonly [west: number, south: number, east: number, north: number]

export const PERU_BOX: Box = [-81.4, -18.4, -68.6, 0]
const VOLCANO_BOX: Box = [-74, -18.1, -69.4, -14.9]
const LIMA_BOX: Box = [-77.2, -12.52, -76.65, -11.72]
const SEA_BOX: Box = [-82.4, -18.6, -69.6, -4.6]

export const LAYERS: Record<LayerId, LayerInfo> = {
  flood: {
    hazard: 'flood',
    label: 'Inundación',
    title: 'Susceptibilidad a inundación de ríos',
    question: '¿Tu barrio se puede inundar?',
  },
  landslide: {
    hazard: 'landslide',
    label: 'Deslizamientos',
    title: 'Susceptibilidad a deslizamientos',
    question: '¿Tu barrio puede sufrir un deslizamiento?',
  },
  earthquake: {
    hazard: 'earthquake',
    label: 'Sismos',
    title: 'Sacudida esperada en 500 años',
    question: '¿Qué tan fuerte puede temblar en tu zona?',
  },
  'building-damage': {
    hazard: 'earthquake',
    label: 'Riesgo sísmico',
    title: 'Daño esperado en las casas, por manzana',
    question: '¿Cuánto daño tendría tu manzana en un sismo?',
  },
  tsunami: {
    hazard: 'earthquake',
    label: 'Tsunami',
    title: 'Susceptibilidad a tsunami, por distrito',
    question: '¿Tu distrito tiene peligro de tsunami?',
  },
  'river-points': {
    hazard: 'flood',
    label: 'Puntos críticos de ríos',
    title: 'Puntos críticos de ríos',
    question: '¿Qué tramos de río son críticos cerca de ti?',
  },
  'landslide-records': {
    hazard: 'landslide',
    label: 'Huaicos y derrumbes',
    title: 'Huaicos, derrumbes y deslizamientos registrados',
    question: '¿Dónde ya hubo huaicos y derrumbes?',
  },
  'plate-coupling': {
    hazard: 'earthquake',
    label: 'Energía en el mar',
    title: 'Energía acumulada frente a la costa',
    question: '¿Dónde se acumula energía en el mar?',
  },
  'recent-earthquakes': {
    hazard: 'earthquake',
    label: 'Sismos de este año',
    title: 'Sismos de este año, según su magnitud',
    question: '¿Dónde ha temblado este año?',
  },
  'past-earthquakes': {
    hazard: 'earthquake',
    label: 'Sismos históricos',
    title: `Sismos desde ${PAST_EARTHQUAKES_FROM} hasta el año pasado, según su magnitud`,
    question: '¿Dónde hubo sismos en el pasado?',
  },
  'earthquake-districts': {
    hazard: 'earthquake',
    label: 'Sismos por distrito',
    title: 'Susceptibilidad a sismos, por distrito',
    question: '¿Qué tan propenso es tu distrito a los sismos?',
  },
  fault: {
    hazard: 'fault',
    label: 'Fallas geológicas',
    title: 'Fallas geológicas',
    question: '¿Hay una falla geológica cerca de ti?',
  },
  volcano: {
    hazard: 'volcano',
    label: 'Peligro volcánico',
    title: 'Peligro por erupción',
    question: '¿Qué zonas están más expuestas a una erupción?',
  },
  'active-volcanoes': {
    hazard: 'volcano',
    label: 'Volcanes activos',
    title: 'Volcanes activos',
    question: '¿Qué volcanes del Perú son activos?',
  },
  'potential-volcanoes': {
    hazard: 'volcano',
    label: 'Volcanes potenciales',
    title: 'Volcanes potencialmente activos',
    question: '¿Qué volcanes podrían activarse?',
  },
  cold: {
    hazard: 'cold',
    label: 'Heladas',
    title: 'Días con helada al año',
    question: '¿Cuántos días de helada tiene tu zona?',
  },
  rain: {
    hazard: 'rain',
    label: 'Lluvia anual',
    title: 'Lluvia al año, en milímetros',
    question: '¿Cuánto llueve en tu zona?',
  },
  'rain-stations': {
    hazard: 'rain',
    label: 'Estaciones de lluvia',
    title: 'Estaciones de lluvia',
    question: '¿Cuánto llovió en la última hora cerca de ti?',
  },
}

export const ZONED_LAYER_IDS = [
  'flood',
  'landslide',
  'earthquake',
  'building-damage',
  'tsunami',
  'plate-coupling',
  'earthquake-districts',
  'volcano',
  'cold',
  'rain',
] as const satisfies readonly ZonedLayerId[]

export const isVisibleLayerId = (value: unknown): value is LayerId =>
  VISIBLE_LAYER_IDS.some((id) => id === value)

export const isZoned = (id: LayerId): id is ZonedLayerId =>
  ZONED_LAYER_IDS.some((zoned) => zoned === id)

export const isMarkerLayer = (id: LayerId): id is MarkerLayerId => !isZoned(id)

export const isDistrictLayer = (id: LayerId): id is DistrictLayerId =>
  id === 'tsunami' || id === 'earthquake-districts'

export const isCountedZone = (id: LayerId): id is CountedZoneId =>
  id === 'tsunami' || id === 'plate-coupling'

const ZONED_MARKERS: Partial<Record<ZonedLayerId, readonly MarkedLayerId[]>> = {
  flood: ['river-points', 'flood'],
  landslide: ['landslide-records', 'landslide'],
  'plate-coupling': ['plate-coupling'],
}

export const markersOf = (id: LayerId): readonly MarkedLayerId[] =>
  isZoned(id) ? (ZONED_MARKERS[id] ?? []) : [id]

export const OVERVIEW_IDS = [
  'flood',
  'landslide',
  'building-damage',
  'volcano',
  'cold',
  'rain',
] as const satisfies readonly ZonedLayerId[]

export type OverviewId = (typeof OVERVIEW_IDS)[number]

export const hasOverview = (id: LayerId): id is OverviewId =>
  OVERVIEW_IDS.some((overview) => overview === id)

export const archiveOf = (id: LayerId) => ARCHIVE_OF[LAYERS[id].hazard]

export const boxOf = (id: LayerId) => {
  if (id === 'plate-coupling') return SEA_BOX
  if (id === 'building-damage') return LIMA_BOX
  return LAYERS[id].hazard === 'volcano' ? VOLCANO_BOX : PERU_BOX
}

export const toneOf = (id: LayerId) =>
  id === 'tsunami' || id === 'building-damage' ? id : LAYERS[id].hazard

export const SUMMARY_LAYERS = [
  'building-damage',
  'earthquake',
  'flood',
  'landslide',
  'tsunami',
  'volcano',
  'cold',
  'rain',
] as const satisfies readonly ZonedLayerId[]

export const NEARBY_LAYERS = [
  'fault',
  'river-points',
  'landslide-records',
  'recent-earthquakes',
] as const satisfies readonly MarkerLayerId[]

export const withoutLayer = <T extends LayerId>(layers: readonly T[], selected: LayerId) =>
  layers.filter((id) => id !== selected)

const SEA_POINT_ZOOM = 7

export const pointZoomOf = (id: LayerId, zoom: number) =>
  id === 'plate-coupling' ? SEA_POINT_ZOOM : zoom
