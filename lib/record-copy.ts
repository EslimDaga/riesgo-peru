import { formatCount, formatDecimal, joinNames } from './format.ts'
import { describeNearby, readNumber, readText, readYears } from './layer-copy.ts'
import type { MarkedLayerId } from './layers.ts'
import type { Details, NearbyMarker } from './point-query.ts'

export type Fact = { label: string; text: string }

export type RecordCopy = {
  title: string
  sector: string | null
  place: string | null
  body: string | null
  facts: readonly Fact[]
  source: string
  link: { label: string; url: string } | null
}

const SOURCES: Record<MarkedLayerId, string> = {
  flood: 'INGEMMET',
  landslide: 'INGEMMET',
  'plate-coupling': 'IGP',
  'river-points': 'ANA',
  'landslide-records': 'INGEMMET',
  'recent-earthquakes': 'IGP',
  'past-earthquakes': 'IGP',
  fault: 'INGEMMET',
  'active-volcanoes': 'INGEMMET',
  'potential-volcanoes': 'INGEMMET',
  'rain-stations': 'SENAMHI',
}

const DATE_LABEL = 'Fecha del registro'

const EVENT_LAYERS: readonly MarkedLayerId[] = ['flood', 'landslide', 'landslide-records']

const toFacts = (entries: Record<string, string | null>): Fact[] =>
  Object.entries(entries).flatMap(([label, text]) => (text ? [{ label, text }] : []))

const plural = (count: number, one: string, many: string) =>
  count > 0 ? `${formatCount(count)} ${count === 1 ? one : many}` : null

const atRisk = (details: Details) =>
  [
    plural(readNumber(details, 'homes'), 'vivienda', 'viviendas'),
    plural(readNumber(details, 'families'), 'familia', 'familias'),
  ]
    .filter(Boolean)
    .join(' y ') || null

const eventFacts = (details: Details) =>
  toFacts({
    Peligros: readText(details, 'hazards'),
    'Qué pasa aquí': readText(details, 'description'),
    'A qué afecta': readText(details, 'affected'),
    'Daños y medidas': readText(details, 'measures'),
    [DATE_LABEL]: readText(details, 'year'),
  })

const proposalFact = (details: Details, years: readonly string[]) => {
  const measures = readText(details, 'measures')
  const year = years.at(-1)
  if (!measures) return {}
  return {
    [`Qué propuso ANA${year ? ` en ${year}` : ''}`]: `${measures} No sabemos si ya se hizo.`,
  }
}

const riverFacts = (details: Details) => {
  const years = readYears(details)
  return toFacts({
    Peligros: readText(details, 'hazards'),
    'Nivel de peligro': readText(details, 'danger'),
    'En riesgo': atRisk(details),
    ...proposalFact(details, years),
    'Años en que ANA lo reportó': joinNames(years) || null,
  })
}

const depthFacts = (details: Details) => {
  const depth = readNumber(details, 'depth')
  return toFacts({
    Profundidad: depth > 0 ? `${formatDecimal(depth)} km` : null,
    Lugar: readText(details, 'place'),
  })
}

const factsOf = (layer: MarkedLayerId, details: Details) => {
  if (EVENT_LAYERS.includes(layer)) return eventFacts(details)
  return layer === 'river-points' ? riverFacts(details) : depthFacts(details)
}

const placeOf = (details: Details) => {
  const [district, region] = [readText(details, 'district'), readText(details, 'region')]
  if (!district) return null
  return region && region !== district ? `${district}, ${region}` : district
}

const VOLCANO_CENTER = {
  url: 'https://www.igp.gob.pe/servicios/centro-vulcanologico-nacional/',
  label: 'Ver en IGP cómo está hoy',
}

const linkOf = (layer: MarkedLayerId, details: Details) => {
  if (layer === 'active-volcanoes') return VOLCANO_CENTER
  const url = readText(details, 'link')
  if (!url) return null
  return { url, label: layer === 'river-points' ? 'Ver la ficha de ANA' : 'Ver el informe' }
}

const riverTitle = (details: Details) => {
  const river = readText(details, 'river')
  return river ? `Punto crítico: ${river}` : 'Punto crítico de río'
}

const isWritten = (layer: MarkedLayerId) => layer === 'river-points' || EVENT_LAYERS.includes(layer)

const NO_DETAILS = 'INGEMMET no publicó más detalles de este caso.'

const bodyOf = (marker: NearbyMarker, facts: readonly Fact[]) => {
  if (!isWritten(marker.layer)) return describeNearby(marker).body
  return facts.some(({ label }) => label !== DATE_LABEL) ? null : NO_DETAILS
}

export const describeRecord = (marker: NearbyMarker): RecordCopy => {
  const { layer, details } = marker
  const facts = factsOf(layer, details)
  return {
    title: layer === 'river-points' ? riverTitle(details) : describeNearby(marker).title,
    sector: isWritten(layer) ? readText(details, 'sector') : null,
    place: placeOf(details),
    body: bodyOf(marker, facts),
    facts,
    source: SOURCES[layer],
    link: linkOf(layer, details),
  }
}

export const nameMarker = (layer: MarkedLayerId, details: Details) => {
  const { title, sector } = describeRecord({
    layer,
    details,
    distance: 0,
    position: { lng: 0, lat: 0 },
  })
  return { title, detail: sector }
}
