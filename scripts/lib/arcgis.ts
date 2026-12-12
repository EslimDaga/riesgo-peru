import { z } from 'zod'
import type { IdWindow } from '../extract/windows.ts'
import type { Http } from './http.ts'

export const SMALL_LAYER_LIMIT = 50_000

const fieldSchema = z.object({
  name: z.string(),
  type: z.string(),
  alias: z.string().optional(),
})

const layerInfoSchema = z.object({
  name: z.string(),
  description: z.string().nullish(),
  copyrightText: z.string().nullish(),
  geometryType: z.string().nullish(),
  maxRecordCount: z.number().int().positive(),
  fields: z.array(fieldSchema),
  drawingInfo: z.object({ renderer: z.unknown() }).nullish(),
})

const countSchema = z.object({ count: z.number().int().nonnegative() })
const idsSchema = z.object({ objectIds: z.array(z.number().int()).nullable() })
const statsSchema = z.object({
  features: z.array(z.object({ attributes: z.record(z.string(), z.number().nullable()) })).min(1),
})

export const featureSchema = z.looseObject({ type: z.literal('Feature') })

const pageSchema = z.object({
  features: z.array(featureSchema),
  exceededTransferLimit: z.boolean().optional(),
  properties: z.object({ exceededTransferLimit: z.boolean().optional() }).nullish(),
})

export type Feature = z.infer<typeof featureSchema>
export type LayerInfo = z.infer<typeof layerInfoSchema>
export type IdRange = { min: number; max: number }
export type FeaturePage = { features: Feature[]; truncated: boolean }

const queryUrl = (layerUrl: string, params: Record<string, string>) =>
  `${layerUrl}/query?${new URLSearchParams(params)}`

export const objectIdField = (info: LayerInfo): string => {
  const field = info.fields.find(({ type }) => type === 'esriFieldTypeOID')
  if (!field) throw new Error(`${info.name}: no object id field`)
  return field.name
}

export const fetchLayerInfo = (http: Http, layerUrl: string) =>
  http.json(`${layerUrl}?f=json`, layerInfoSchema)

export const fetchCount = async (http: Http, layerUrl: string) => {
  const params = { where: '1=1', returnCountOnly: 'true', f: 'json' }
  return (await http.json(queryUrl(layerUrl, params), countSchema)).count
}

export const fetchIds = async (http: Http, layerUrl: string) => {
  const params = { where: '1=1', returnIdsOnly: 'true', f: 'json' }
  return (await http.json(queryUrl(layerUrl, params), idsSchema)).objectIds ?? []
}

const statistic = (statisticType: 'min' | 'max', idField: string) => ({
  statisticType,
  onStatisticField: idField,
  outStatisticFieldName: `${statisticType}_id`,
})

export const fetchIdRange = async (
  http: Http,
  layerUrl: string,
  idField: string,
): Promise<IdRange> => {
  const outStatistics = JSON.stringify([statistic('min', idField), statistic('max', idField)])
  const { features } = await http.json(
    queryUrl(layerUrl, { where: '1=1', outStatistics, f: 'json' }),
    statsSchema,
  )
  const values = new Map(
    Object.entries(features[0]?.attributes ?? {}).map(([key, value]) => [key.toLowerCase(), value]),
  )
  const min = values.get('min_id')
  const max = values.get('max_id')
  if (min == null || max == null) throw new Error(`${layerUrl}: no object id range`)
  return { min, max }
}

export const resolveIdRange = async (
  http: Http,
  layerUrl: string,
  idField: string,
  count: number,
): Promise<IdRange | null> => {
  if (count === 0) return null
  if (count > SMALL_LAYER_LIMIT) return fetchIdRange(http, layerUrl, idField)
  const ids = (await fetchIds(http, layerUrl)).toSorted((a, b) => a - b)
  return { min: ids.at(0) ?? 0, max: ids.at(-1) ?? 0 }
}

export const fetchFeatures = async (
  http: Http,
  layerUrl: string,
  idField: string,
  fields: readonly string[],
  { start, end }: IdWindow,
): Promise<FeaturePage> => {
  const page = await http.json(
    queryUrl(layerUrl, {
      where: `${idField}>=${start} AND ${idField}<=${end}`,
      outFields: fields.join(','),
      outSR: '4326',
      geometryPrecision: '6',
      f: 'geojson',
    }),
    pageSchema,
  )
  const truncated = page.exceededTransferLimit ?? page.properties?.exceededTransferLimit ?? false
  return { features: page.features, truncated }
}
