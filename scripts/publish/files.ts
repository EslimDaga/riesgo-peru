import { createHash } from 'node:crypto'
import { createReadStream } from 'node:fs'
import { stat } from 'node:fs/promises'
import { resolve } from 'node:path'
import type { Manifest, PublishedFiles } from '../../lib/manifest.ts'

export type PublishedFile = { name: string; path: string; size: number }

const HASH_LENGTH = 10

const hashFile = async (path: string) => {
  const hash = createHash('sha256')
  for await (const chunk of createReadStream(path)) hash.update(chunk as Buffer)
  return hash.digest('hex').slice(0, HASH_LENGTH)
}

export const manifestFiles = ({ files, overviews }: PublishedFiles) => [
  ...Object.values(files),
  ...Object.values(overviews).flatMap(({ light, dark }) => [light, dark]),
]

export const versionedName = (file: string, hash: string) =>
  file.replace(/\.pmtiles$/, `.${hash}.pmtiles`)

export const describeFiles = async (directory: string, files: readonly string[]) => {
  const described = new Map<string, PublishedFile>()
  for (const file of files) {
    const path = resolve(directory, file)
    const { size } = await stat(path)
    described.set(file, { name: versionedName(file, await hashFile(path)), path, size })
  }
  return described
}

export const renameManifestFiles = (
  manifest: Manifest,
  nameOf: (file: string) => string,
): Manifest => ({
  ...manifest,
  files: Object.fromEntries(
    Object.entries(manifest.files).map(([id, file]) => [id, nameOf(file)]),
  ) as Manifest['files'],
  overviews: Object.fromEntries(
    Object.entries(manifest.overviews).map(([id, { light, dark }]) => [
      id,
      { light: nameOf(light), dark: nameOf(dark) },
    ]),
  ) as Manifest['overviews'],
})

export const outdatedNames = (
  stored: readonly string[],
  ...manifests: readonly (PublishedFiles | null)[]
) => {
  const used = new Set(manifests.flatMap((manifest) => (manifest ? manifestFiles(manifest) : [])))
  return stored.filter((name) => name.endsWith('.pmtiles') && !used.has(name))
}
