import { describe, expect, it } from 'vitest'
import { withoutPrivateFields } from '../../scripts/extract/private-fields.ts'

describe('withoutPrivateFields', () => {
  it('drops the people behind a record and keeps its data', () => {
    const feature = {
      type: 'Feature' as const,
      geometry: null,
      properties: { AUTOR: 'A', creator: 'B', e_mail: 'C', NM_DIST: 'Puno', REGISTRO: '2019' },
    }
    expect(withoutPrivateFields(feature)).toEqual({
      ...feature,
      properties: { NM_DIST: 'Puno', REGISTRO: '2019' },
    })
  })

  it('accepts features without properties', () => {
    const feature = { type: 'Feature' as const, properties: null }
    expect(withoutPrivateFields(feature)).toEqual(feature)
  })
})
