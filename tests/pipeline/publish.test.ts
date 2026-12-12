import { describe, expect, it } from 'vitest'
import { assertFitsFreePlan, MAX_STORAGE_BYTES } from '@/scripts/lib/free-limits'
import {
  manifestFiles,
  outdatedNames,
  renameManifestFiles,
  versionedName,
} from '@/scripts/publish/files'
import { readManifest } from '@/lib/server/read-manifest'

const GIGABYTE = 1_000_000_000

describe('assertFitsFreePlan', () => {
  it('allows what fits and stops before paying', () => {
    expect(() => assertFitsFreePlan(GIGABYTE, GIGABYTE)).not.toThrow()
    expect(() => assertFitsFreePlan(MAX_STORAGE_BYTES, 1)).toThrow(/Nothing was uploaded/)
  })
})

describe('published names', () => {
  it('puts the version before the extension', () => {
    expect(versionedName('flood-detail.pmtiles', 'ab12')).toBe('flood-detail.ab12.pmtiles')
  })

  it('renames every archive and overview of the manifest', async () => {
    const manifest = renameManifestFiles(await readManifest(), (file) => versionedName(file, 'ab'))
    const names = manifestFiles(manifest)
    expect(names.length).toBeGreaterThan(10)
    expect(names.every((name) => name.endsWith('.ab.pmtiles'))).toBe(true)
  })

  it('removes only archives that no recent manifest uses', async () => {
    const local = await readManifest()
    const current = renameManifestFiles(local, (file) => versionedName(file, 'new'))
    const previous = renameManifestFiles(local, (file) => versionedName(file, 'old'))
    const stored = [
      'flood-detail.new.pmtiles',
      'flood-detail.old.pmtiles',
      'flood-detail.older.pmtiles',
      'places/150122.json',
      'manifest.json',
    ]
    expect(outdatedNames(stored, current, previous)).toEqual(['flood-detail.older.pmtiles'])
    expect(outdatedNames(stored, current, null)).toHaveLength(2)
  })
})
