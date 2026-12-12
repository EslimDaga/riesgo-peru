import { resolve } from 'node:path'
import type { LineString, MultiLineString, Point } from 'geojson'
import type { z } from 'zod'
import type { HazardId } from '../../../lib/hazards.ts'
import { readFeatures } from '../../lib/ndjson.ts'
import { NDJSON_DIR } from '../../lib/paths.ts'
import type { AreaGeometry } from '../../normalize/geometry.ts'
import type { AssessedLevel } from '../../normalize/levels.ts'
import type { Area } from '../areas.ts'

export type Details = Record<string, string | number | boolean>

export type Zone = { geometry: AreaGeometry; level: AssessedLevel }

export type Marker = {
  geometry: Point | LineString | MultiLineString
  properties: Details
  firstZoom?: number
}

export type AreaOverlay = { geometry: AreaGeometry; properties: Details }

export type Stage = 'areas' | 'markers'

export type HazardInput = { id: string; title: string; stage: Stage }

export type HazardSource = {
  id: HazardId
  inputs: readonly HazardInput[]
  markerZooms: readonly [number, number]
  marksGaps: boolean
  readZones?: (districts: readonly Area[]) => AsyncIterable<Zone>
  readMarkers?: () => AsyncIterable<Marker>
  readOverlay?: (districts: readonly Area[]) => AsyncIterable<AreaOverlay>
}

export const readLayer = <T>(id: string, schema: z.ZodType<T>) =>
  readFeatures(resolve(NDJSON_DIR, `${id}.ndjson.gz`), schema)

export const withoutBlanks = (details: Record<string, Details[string] | null>): Details =>
  Object.fromEntries(
    Object.entries(details).flatMap(([key, value]) => (value === null ? [] : [[key, value]])),
  )
