import { copyFile, readdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import { CATALOG_COMPLETE_UNTIL } from '../../../lib/earthquake-catalog.ts'
import { NDJSON_DIR } from '../../lib/paths.ts'
import {
  correctMagnitude,
  parseCatalogDate,
  toLimaDay,
  type CatalogDate,
} from '../../normalize/earthquakes.ts'
import type { CatalogEarthquake } from '../../normalize/great-earthquakes.ts'
import {
  instrumentalEarthquakeSchema,
  oldEarthquakeSchema,
  reportedEarthquakeSchema,
} from '../../normalize/schemas.ts'
import { readLayer } from './source.ts'

export const OLD_EARTHQUAKES = 'igp-historic-earthquakes'
export const INSTRUMENTAL_EARTHQUAKES = 'igp-instrumental-earthquakes'
export const REPORTED_EARTHQUAKES = 'igp-reported-earthquakes'

export type ReportedEarthquake = {
  position: [number, number]
  magnitude: number
  depth: number
  occurredAt: string
  place: string | null
}

type CatalogRow = {
  position: [number, number]
  magnitude: number
  depth: number
  day: string
  clock: string
}

const createFilter = () => {
  const seen = new Set<string>()
  return (...parts: readonly (string | number)[]) => {
    const key = parts.join()
    return !seen.has(key) && Boolean(seen.add(key))
  }
}

const toRecord = ({ position, magnitude, depth, day, clock }: CatalogRow): CatalogEarthquake => {
  const date = parseCatalogDate(day, clock)
  return { ...date, position, depth, magnitude: correctMagnitude(date.date, magnitude) }
}

export const readOldEarthquakes = async function* (): AsyncGenerator<CatalogEarthquake> {
  for await (const { geometry, properties } of readLayer(OLD_EARTHQUAKES, oldEarthquakeSchema)) {
    const { fecha_utc, hora_utc, profundidad, magnitudmb, magnitudms, magnitudmw } = properties
    const magnitude = magnitudmw || magnitudms || magnitudmb
    if (magnitude)
      yield toRecord({
        position: geometry.coordinates,
        magnitude,
        depth: profundidad,
        day: fecha_utc,
        clock: hora_utc,
      })
  }
}

export const readInstrumentalEarthquakes = async function* (): AsyncGenerator<CatalogEarthquake> {
  const isNew = createFilter()
  for await (const { geometry, properties } of readLayer(
    INSTRUMENTAL_EARTHQUAKES,
    instrumentalEarthquakeSchema,
  )) {
    const { fecha_utc, hora_utc, profundidad, magnitud } = properties
    if (!isNew(fecha_utc, hora_utc, ...geometry.coordinates, magnitud)) continue
    const record = toRecord({
      position: geometry.coordinates,
      magnitude: magnitud,
      depth: profundidad,
      day: fecha_utc,
      clock: hora_utc,
    })
    if (record.year <= CATALOG_COMPLETE_UNTIL) yield record
  }
}

export const dayOfReport = ({ occurredAt }: ReportedEarthquake): CatalogDate => {
  const date = toLimaDay(Date.parse(occurredAt))
  return { year: Number(date.slice(0, 4)), date }
}

export const splitReports = (reports: readonly ReportedEarthquake[]) => {
  const dated = reports.map((report) => ({ report, day: dayOfReport(report) }))
  const currentYear = dated.reduce((latest, { day }) => Math.max(latest, day.year), 0)
  return {
    currentYear,
    current: dated.filter(({ day }) => day.year === currentYear).map(({ report }) => report),
    past: dated
      .filter(({ day }) => day.year < currentYear && day.year > CATALOG_COMPLETE_UNTIL)
      .map(({ report, day }): CatalogEarthquake => ({
        ...day,
        position: report.position,
        magnitude: report.magnitude,
        depth: report.depth,
      })),
  }
}

const KEPT_REPORTS = new RegExp(`^(${REPORTED_EARTHQUAKES}-\\d{4})\\.ndjson\\.gz$`)

const reportLayers = async () => {
  const kept = (await readdir(NDJSON_DIR)).flatMap((file) => KEPT_REPORTS.exec(file)?.[1] ?? [])
  return [REPORTED_EARTHQUAKES, ...kept]
}

const readReports = async (layers: readonly string[]) => {
  const isNew = createFilter()
  const reports: ReportedEarthquake[] = []
  for (const layer of layers)
    for await (const { geometry, properties } of readLayer(layer, reportedEarthquakeSchema)) {
      const { magnitud, fechaevento, prof, ref } = properties
      if (!magnitud || !fechaevento || !isNew(fechaevento, ...geometry.coordinates)) continue
      reports.push({
        position: geometry.coordinates,
        magnitude: magnitud,
        depth: prof ?? 0,
        occurredAt: new Date(fechaevento).toISOString(),
        place: ref,
      })
    }
  return splitReports(reports)
}

const reportFile = (layer: string) => resolve(NDJSON_DIR, `${layer}.ndjson.gz`)

export const keepReportsOfYear = async () => {
  const { currentYear } = await readReports([REPORTED_EARTHQUAKES])
  if (currentYear > 0)
    await copyFile(
      reportFile(REPORTED_EARTHQUAKES),
      reportFile(`${REPORTED_EARTHQUAKES}-${currentYear}`),
    )
}

export const readReportedEarthquakes = async function* (): AsyncGenerator<ReportedEarthquake> {
  yield* (await readReports([REPORTED_EARTHQUAKES])).current
}

export const readCatalog = async function* (): AsyncGenerator<CatalogEarthquake> {
  yield* readOldEarthquakes()
  yield* readInstrumentalEarthquakes()
  yield* (await readReports(await reportLayers())).past
}
