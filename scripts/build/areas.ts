import { resolve } from 'node:path'
import { readFeatures } from '../lib/ndjson.ts'
import { NDJSON_DIR } from '../lib/paths.ts'
import type { AreaGeometry } from '../normalize/geometry.ts'
import { formatPlaceName } from '../normalize/places.ts'
import { departmentSchema, districtSchema, provinceSchema } from '../normalize/schemas.ts'

export type Area = {
  code: string
  name: string
  region: string
  detail: string
  geometry: AreaGeometry
}

const WATER_BODY_CODE = '99'

const source = (id: string) => resolve(NDJSON_DIR, `${id}.ndjson.gz`)
const isLand = ({ code }: Area) => !code.startsWith(WATER_BODY_CODE)

const readDepartments = async (): Promise<Area[]> => {
  const features = await Array.fromAsync(
    readFeatures(source('ingemmet-departments'), departmentSchema),
  )
  return features.map(({ geometry, properties }) => ({
    code: properties.CD_DEPA,
    name: formatPlaceName(properties.NM_DEPA),
    region: '',
    detail: 'Departamento',
    geometry,
  }))
}

const readProvinces = async (): Promise<Area[]> => {
  const features = await Array.fromAsync(readFeatures(source('ingemmet-provinces'), provinceSchema))
  return features.map(({ geometry, properties }) => {
    const region = formatPlaceName(properties.NM_DEPA)
    return {
      code: properties.CD_PROV,
      name: formatPlaceName(properties.NM_PROV),
      region,
      detail: `Provincia en ${region}`,
      geometry,
    }
  })
}

const readDistricts = async (): Promise<Area[]> => {
  const features = await Array.fromAsync(readFeatures(source('ingemmet-districts'), districtSchema))
  return features.map(({ geometry, properties }) => {
    const province = formatPlaceName(properties.NM_PROV)
    const department = formatPlaceName(properties.NM_DEPA)
    const region = province === department ? department : `${province}, ${department}`
    return {
      code: properties.CD_DIST,
      name: formatPlaceName(properties.NM_DIST),
      region,
      detail: `Distrito en ${region}`,
      geometry,
    }
  })
}

export const readAreas = async () => {
  const [departments, provinces, districts] = await Promise.all([
    readDepartments(),
    readProvinces(),
    readDistricts(),
  ])
  return {
    departments: departments.filter(isLand),
    provinces: provinces.filter(isLand),
    districts: districts.filter(isLand),
  }
}

export type Areas = Awaited<ReturnType<typeof readAreas>>
