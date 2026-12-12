import { createHash } from 'node:crypto'
import { mkdir, readFile, rename, stat, writeFile } from 'node:fs/promises'
import { basename, resolve } from 'node:path'
import { z } from 'zod'
import { BUILD_CACHE_DIR, MANUAL_DIR, NDJSON_DIR } from '../lib/paths.ts'
import { SEISMIC_DISTRICTS } from '../sources.ts'

const entrySchema = z.object({ signature: z.string(), value: z.unknown() })

const pathOf = (name: string) => resolve(BUILD_CACHE_DIR, `${name}.json`)

export const inputFile = (id: string) =>
  id === SEISMIC_DISTRICTS.id
    ? resolve(MANUAL_DIR, SEISMIC_DISTRICTS.archive)
    : resolve(NDJSON_DIR, `${id}.json`)

export const signatureOf = async (paths: readonly string[]) => {
  const stamps = await Promise.all(
    paths.map(async (path) => {
      const { mtimeMs, size } = await stat(path)
      return `${basename(path)}:${mtimeMs}:${size}`
    }),
  )
  return createHash('sha256').update(stamps.join()).digest('hex').slice(0, 16)
}

export const readEntry = async <T>(
  name: string,
  signature: string,
  schema: z.ZodType<T>,
): Promise<T | null> => {
  try {
    const entry = entrySchema.parse(JSON.parse(await readFile(pathOf(name), 'utf8')))
    return entry.signature === signature ? schema.parse(entry.value) : null
  } catch {
    return null
  }
}

export const writeEntry = async (name: string, signature: string, value: unknown) => {
  await mkdir(BUILD_CACHE_DIR, { recursive: true })
  await writeFile(`${pathOf(name)}.tmp`, JSON.stringify({ signature, value }))
  await rename(`${pathOf(name)}.tmp`, pathOf(name))
}
