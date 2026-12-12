import { z } from 'zod'
import { HAZARD_IDS, ZONED_HAZARD_IDS } from './hazards.ts'

const layerSchema = z.object({
  id: z.string(),
  hazard: z.enum(HAZARD_IDS),
  title: z.string(),
  producer: z.string(),
  sourceUrl: z.url(),
  retrievedAt: z.iso.date(),
  count: z.number().int().nonnegative(),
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
  overviews: z.record(z.enum(ZONED_HAZARD_IDS), overviewSchema),
  layers: z.array(layerSchema).min(1),
  latestEarthquake: latestEarthquakeSchema.nullable(),
  suggestions: z.record(z.enum(HAZARD_IDS), z.array(suggestionSchema)),
})

export type ManifestLayer = z.infer<typeof layerSchema>
export type Suggestion = z.infer<typeof suggestionSchema>
export type LatestEarthquake = z.infer<typeof latestEarthquakeSchema>
export type Manifest = z.infer<typeof manifestSchema>
