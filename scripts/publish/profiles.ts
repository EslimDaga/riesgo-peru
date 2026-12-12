import type { R2Bucket, R2Object } from '@cloudflare/workers-types'
import { createHash } from 'node:crypto'
import { readdir, readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { PROFILES_DIR } from '../lib/paths.ts'
import { withRetries } from './retry.ts'

type Profile = { name: string; content: string; size: number }

const FOLDER = 'places'
const PARALLEL_UPLOADS = 16

const md5 = (content: string) => createHash('md5').update(content).digest('hex')

const readProfiles = async (): Promise<Profile[]> => {
  const files = (await readdir(PROFILES_DIR)).filter((file) => file.endsWith('.json'))
  return Promise.all(
    files.map(async (file) => {
      const content = await readFile(resolve(PROFILES_DIR, file), 'utf8')
      return { name: `${FOLDER}/${file}`, content, size: Buffer.byteLength(content) }
    }),
  )
}

export const findChangedProfiles = async (stored: readonly Pick<R2Object, 'key' | 'etag'>[]) => {
  const etags = new Map(stored.map(({ key, etag }) => [key, etag]))
  return (await readProfiles()).filter(({ name, content }) => etags.get(name) !== md5(content))
}

export const uploadProfiles = async (bucket: R2Bucket, profiles: readonly Profile[]) => {
  const queue = profiles.values()
  const work = async () => {
    for (const { name, content } of queue)
      await withRetries(() =>
        bucket.put(name, content, { httpMetadata: { contentType: 'application/json' } }),
      )
  }
  await Promise.all(Array.from({ length: PARALLEL_UPLOADS }, work))
}
