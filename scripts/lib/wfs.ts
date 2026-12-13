import { z } from 'zod'
import { featureSchema } from './arcgis.ts'
import type { WfsLayer } from '../sources.ts'
import type { Http } from './http.ts'

const describeSchema = z.object({
  featureTypes: z
    .array(z.object({ properties: z.array(z.object({ name: z.string(), type: z.string() })) }))
    .min(1),
})

const collectionSchema = z.object({
  totalFeatures: z.number().int().nonnegative(),
  features: z.array(featureSchema),
})

const wfsUrl = (root: string, request: string, params: Record<string, string>) =>
  `${root}?${new URLSearchParams({ service: 'WFS', version: '2.0.0', request, outputFormat: 'application/json', ...params })}`

export const fetchWfsFields = async (http: Http, root: string, typeName: string) => {
  const url = wfsUrl(root, 'DescribeFeatureType', { typeNames: typeName })
  return (await http.json(url, describeSchema)).featureTypes[0]?.properties ?? []
}

export type WfsPage = { start: number; size: number }

export const fetchWfsFeatures = (
  http: Http,
  { url, typeName, filter }: Pick<WfsLayer, 'url' | 'typeName' | 'filter'>,
  { start, size }: WfsPage,
) =>
  http.json(
    wfsUrl(url, 'GetFeature', {
      typeNames: typeName,
      srsName: 'EPSG:4326',
      ...(filter ? { cql_filter: filter } : {}),
      count: String(size),
      ...(start > 0 ? { startIndex: String(start) } : {}),
    }),
    collectionSchema,
  )
