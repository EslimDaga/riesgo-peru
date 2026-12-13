import { z } from 'zod'
import { HAZARD_GROUPS } from '../sources.ts'

const catalogLayerSchema = z.object({
  id: z.string(),
  group: z.enum([...HAZARD_GROUPS, 'boundaries']),
  producer: z.enum(['INGEMMET', 'ANA', 'SENAMHI', 'IGP', 'CISMID-UNI']),
  name: z.string(),
  sourceName: z.string(),
  sourceUrl: z.url(),
  description: z.string().nullable(),
  copyright: z.string().nullable(),
  license: z.literal('no confirmada'),
  geometryType: z.string().nullable(),
  count: z.number().int().nonnegative(),
  idRange: z.object({ min: z.number(), max: z.number() }).nullable(),
  fields: z.array(z.object({ name: z.string(), type: z.string(), alias: z.string().optional() })),
  renderer: z.unknown(),
})

export const catalogSchema = z.object({ layers: z.array(catalogLayerSchema) })

export type CatalogLayer = z.infer<typeof catalogLayerSchema>
export type Catalog = z.infer<typeof catalogSchema>
