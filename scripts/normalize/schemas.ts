import { z } from 'zod'

const position = z.tuple([z.number(), z.number()])
const rings = z.array(z.array(position))

const toPosition = z
  .array(z.number())
  .min(2)
  .transform(([lng = 0, lat = 0]): [number, number] => [lng, lat])

const areaGeometry = z.discriminatedUnion('type', [
  z.object({ type: z.literal('Polygon'), coordinates: rings }),
  z.object({ type: z.literal('MultiPolygon'), coordinates: z.array(rings) }),
])

const lineGeometry = z.discriminatedUnion('type', [
  z.object({ type: z.literal('LineString'), coordinates: z.array(position) }),
  z.object({ type: z.literal('MultiLineString'), coordinates: z.array(z.array(position)) }),
])

const pointGeometry = z.object({ type: z.literal('Point'), coordinates: toPosition })

const text = z
  .string()
  .nullish()
  .transform((value) => value?.replaceAll('­', '').trim() || null)

const area = <T extends z.ZodRawShape>(properties: T) =>
  z.object({ geometry: areaGeometry, properties: z.object(properties) })

const point = <T extends z.ZodRawShape>(properties: T) =>
  z.object({ geometry: pointGeometry, properties: z.object(properties) })

export const gridcodeSchema = area({ GRIDCODE: z.number() })

export const rangeSchema = area({ rango: z.string() })

export const criticalPointSchema = point({
  Sector: text,
  Rio_QDA: text,
  Periodo: z.number().int().nullish(),
})

export const landslideEventSchema = point({
  REGISTRO: text,
  TIP_PELIGRO: text,
  NM_SECTOR: text,
})

export const historicEarthquakeSchema = point({
  FECHA_UTC: z.number(),
  HORA_UTC: z.string(),
  PROFUNDIDA: z.number().nullable(),
  MAGNITUD__: z.number().nullable(),
  MAGNITUD_1: z.number().nullable(),
})

export const reportedEarthquakeSchema = point({
  fechaevento: z.number().nullable(),
  prof: z.number().nullable(),
  magnitud: z.number().nullable(),
  ref: text,
})

export const faultSchema = z.object({
  geometry: lineGeometry.nullable(),
  properties: z.object({ NOMBRE: text, SISTEMA_FA: text, SIMB_T_EST: z.string() }),
})

export const volcanoSchema = point({
  NOMBRE: z.string(),
  CATEGORIA: z.string(),
  ALTITUD: z.number().nullable(),
})

export const ubinasSchema = area({ zona: z.string() })

export const volcanoZoneSchema = area({ DESCRIP: z.string() })

export const anyAreaSchema = area({})

export const rainStationSchema = point({
  nombre: z.string(),
  pp: z.number().nullable(),
  umbral: z.number().nullable(),
  pp_acum: z.number().nullable(),
  umb_acum: z.number().nullable(),
  fecha: z.string(),
  hora: z.string(),
})

export const seismicDistrictSchema = z.object({
  ubigeo: z.string(),
  s_sismo: z.string(),
  s_tsunami: z.string(),
})

export const districtSchema = area({
  CD_DIST: z.string(),
  NM_DIST: z.string(),
  NM_PROV: z.string(),
  NM_DEPA: z.string(),
})

export const provinceSchema = area({
  CD_PROV: z.string(),
  NM_PROV: z.string(),
  NM_DEPA: z.string(),
})

export const departmentSchema = area({ CD_DEPA: z.string(), NM_DEPA: z.string() })
