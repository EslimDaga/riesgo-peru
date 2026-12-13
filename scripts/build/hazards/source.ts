import { resolve } from 'node:path'
import type { LineString, MultiLineString, Point } from 'geojson'
import type { z } from 'zod'
import type { HazardLevel } from '../../../lib/hazard-levels.ts'
import type { HazardId } from '../../../lib/hazards.ts'
import {
  isZoned,
  type DistrictLayerId,
  type LayerId,
  type MarkedLayerId,
  type OverviewId,
} from '../../../lib/layers.ts'
import { readFeatures } from '../../lib/ndjson.ts'
import { NDJSON_DIR } from '../../lib/paths.ts'
import type { AreaGeometry } from '../../normalize/geometry.ts'
import type { AssessedLevel } from '../../normalize/levels.ts'
import type { Areas } from '../areas.ts'

export const LABEL_LENGTH = 70
export const TEXT_LENGTH = 360

export type Details = Record<string, string | number | boolean>

export type Zone = { geometry: AreaGeometry; level: AssessedLevel }

export type Marker = {
  geometry: Point | LineString | MultiLineString
  properties: Details
  details?: Details
  firstZoom?: number
  year?: number
}

export type HazardInput = {
  id: string
  title: string
  layers: readonly LayerId[]
  markers?: readonly MarkedLayerId[]
  shown?: () => AsyncIterable<unknown>
}

export type MarkerSource = {
  layer: MarkedLayerId
  hasDetails?: boolean
  read: (areas: Areas) => AsyncIterable<Marker>
}

export type DistrictLevels = ReadonlyMap<DistrictLayerId, ReadonlyMap<string, HazardLevel>>

export type LevelShape = { geometry: AreaGeometry; properties: Details & { level: HazardLevel } }

export type ShapeSource = {
  name: string
  firstZoom?: number
  read: (areas: Areas) => AsyncIterable<object>
}

export type DetailedSource = {
  layer: OverviewId
  read: () => AsyncIterable<LevelShape>
}

export type HazardSource = {
  id: HazardId
  inputs: readonly HazardInput[]
  marksGaps: boolean
  readZones?: (areas: Areas) => AsyncIterable<Zone>
  shapes?: readonly ShapeSource[]
  detailed?: readonly DetailedSource[]
  markers: readonly MarkerSource[]
}

export const areaInputs = ({ inputs }: HazardSource) =>
  inputs.filter(({ layers, markers }) => !markers && layers.some(isZoned)).map(({ id }) => id)

export const markerInputs = ({ inputs }: HazardSource, layer: MarkedLayerId) =>
  inputs
    .filter(({ layers, markers = layers }) => markers.some((id) => id === layer))
    .map(({ id }) => id)

export const readLayer = <T>(id: string, schema: z.ZodType<T>) =>
  readFeatures(resolve(NDJSON_DIR, `${id}.ndjson.gz`), schema)

export const withoutBlanks = (details: Record<string, Details[string] | null>): Details =>
  Object.fromEntries(
    Object.entries(details).flatMap(([key, value]) => (value === null ? [] : [[key, value]])),
  )
