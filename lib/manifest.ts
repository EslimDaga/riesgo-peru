import { z } from 'zod'
import { HAZARD_IDS } from './hazards.ts'
import { LAYER_IDS, OVERVIEW_IDS } from './layers.ts'

const sourceSchema = z.object({
  id: z.string(),
  hazard: z.enum(HAZARD_IDS),
  layers: z.array(z.enum(LAYER_IDS)).min(1),
  title: z.string(),
  producer: z.string(),
  sourceUrl: z.url(),
  retrievedAt: z.iso.date(),
  count: z.number().int().nonnegative(),
  shown: z.number().int().nonnegative().optional(),
})

const overviewSchema = z.object({ light: z.string(), dark: z.string() })

const suggestionSchema = z.object({ code: z.string(), name: z.string(), reason: z.string() })

const latestEarthquakeSchema = z.object({
  lng: z.number(),
  lat: z.number(),
  magnitude: z.number(),
  depth: z.number(),
  place: z.string(),
  occurredAt: z.iso.datetime(),
})

export const manifestSchema = z.object({
  updatedAt: z.iso.datetime(),
  files: z.object({
    basemap: z.string(),
    boundaries: z.string(),
    flood: z.string(),
    landslide: z.string(),
    hazards: z.string(),
  }),
  overviews: z.record(z.enum(OVERVIEW_IDS), overviewSchema),
  sources: z.array(sourceSchema).min(1),
  latestEarthquake: latestEarthquakeSchema.nullable(),
  suggestions: z.record(z.enum(LAYER_IDS), z.array(suggestionSchema)),
})

export const publishedFilesSchema = manifestSchema
  .pick({ files: true })
  .extend({ overviews: z.record(z.string(), overviewSchema) })

export type DataSource = z.infer<typeof sourceSchema>
export type Suggestion = z.infer<typeof suggestionSchema>
export type LatestEarthquake = z.infer<typeof latestEarthquakeSchema>
export type Manifest = z.infer<typeof manifestSchema>
export type PublishedFiles = z.infer<typeof publishedFilesSchema>
