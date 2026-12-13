import type { R2Bucket, R2Object } from '@cloudflare/workers-types'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { getPlatformProxy } from 'wrangler'
import { manifestSchema, publishedFilesSchema, type PublishedFiles } from '../lib/manifest.ts'
import { assertFitsFreePlan, describeStorage } from './lib/free-limits.ts'
import { MANIFEST_PATH, TILES_DIR } from './lib/paths.ts'
import {
  describeFiles,
  manifestFiles,
  outdatedNames,
  renameManifestFiles,
  type PublishedFile,
} from './publish/files.ts'
import { findChangedProfiles, uploadProfiles } from './publish/profiles.ts'
import { uploadFile } from './publish/upload.ts'

const MANIFEST_NAME = 'manifest.json'
const WORKER_CONFIG = resolve(import.meta.dirname, '../worker/wrangler.jsonc')

const listObjects = async (bucket: R2Bucket, cursor?: string): Promise<R2Object[]> => {
  const page = await bucket.list({ cursor })
  return page.truncated
    ? [...page.objects, ...(await listObjects(bucket, page.cursor))]
    : page.objects
}

const readPublished = async (bucket: R2Bucket): Promise<PublishedFiles | null> => {
  const object = await bucket.get(MANIFEST_NAME)
  return object && publishedFilesSchema.parse(await object.json())
}

const sumSizes = (files: readonly { size: number }[]) =>
  files.reduce((total, { size }) => total + size, 0)

const uploadAll = async (bucket: R2Bucket, files: readonly PublishedFile[]) => {
  for (const file of files) {
    const startedAt = performance.now()
    await uploadFile(bucket, file)
    const seconds = Math.round((performance.now() - startedAt) / 1000)
    console.log(`${file.name} uploaded in ${seconds} s`)
  }
}

const publish = async (bucket: R2Bucket) => {
  const local = manifestSchema.parse(JSON.parse(await readFile(MANIFEST_PATH, 'utf8')))
  const files = await describeFiles(TILES_DIR, manifestFiles(local))
  const manifest = renameManifestFiles(local, (file) => files.get(file)?.name ?? file)
  const previous = await readPublished(bucket)

  const before = await listObjects(bucket)
  const abandoned = outdatedNames(
    before.map(({ key }) => key),
    manifest,
    previous,
  )
  if (abandoned.length) await bucket.delete(abandoned)

  const stored = before.filter(({ key }) => !abandoned.includes(key))
  const storedNames = new Set(stored.map(({ key }) => key))
  const missing = [...files.values()].filter(({ name }) => !storedNames.has(name))
  const profiles = await findChangedProfiles(stored)
  const newBytes = sumSizes(missing) + sumSizes(profiles)
  assertFitsFreePlan(sumSizes(stored), newBytes)
  await uploadAll(bucket, missing)
  await uploadProfiles(bucket, profiles)

  await bucket.put(MANIFEST_NAME, JSON.stringify(manifest), {
    httpMetadata: { contentType: 'application/json' },
  })
  console.log(
    `${missing.length} files and ${profiles.length} places uploaded, ${abandoned.length} removed`,
  )
  console.log(describeStorage(sumSizes(stored) + newBytes))
}

const { env, dispose } = await getPlatformProxy<{ TILES: R2Bucket }>({
  configPath: WORKER_CONFIG,
  persist: false,
})
try {
  await publish(env.TILES)
} finally {
  await dispose()
}
