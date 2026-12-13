import type { Feature } from '../lib/arcgis.ts'

const PRIVATE_FIELDS = new Set([
  'AUTOR',
  'CREATED_USER',
  'CREATOR',
  'E_MAIL',
  'EDITOR',
  'LAST_EDITED_USER',
  'NOM_RESPO',
  'OPERADOR',
  'USU_LOGEO',
])

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null

export const withoutPrivateFields = (feature: Feature): Feature => {
  if (!isRecord(feature.properties)) return feature
  const properties = Object.entries(feature.properties).filter(
    ([field]) => !PRIVATE_FIELDS.has(field.toUpperCase()),
  )
  return { ...feature, properties: Object.fromEntries(properties) }
}
