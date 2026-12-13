import { createReadStream, createWriteStream } from 'node:fs'
import { mkdir, readdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { pipeline } from 'node:stream/promises'
import { promisify } from 'node:util'
import { gzip } from 'node:zlib'
import { z } from 'zod'
import type { Feature } from '../lib/arcgis.ts'
import { withoutPrivateFields } from './private-fields.ts'
import type { IdWindow } from './windows.ts'

const compress = promisify(gzip)
const PART_NAME = /^(\d+)-(\d+)\.(\d+)\.ndjson\.gz$/

const receiptSchema = z.object({ signature: z.string(), count: z.number().int() })

export type Part = IdWindow & { count: number; file: string }
export type Receipt = z.infer<typeof receiptSchema>

const parsePart = (file: string): Part[] => {
  const match = PART_NAME.exec(file)
  if (!match) return []
  return [{ file, start: Number(match[1]), end: Number(match[2]), count: Number(match[3]) }]
}

const writeAtomically = async (path: string, content: string | Buffer) => {
  await writeFile(`${path}.tmp`, content)
  await rename(`${path}.tmp`, path)
}

export const listParts = async (dir: string): Promise<Part[]> => {
  await mkdir(dir, { recursive: true })
  return (await readdir(dir)).flatMap(parsePart)
}

export const writePart = async (
  dir: string,
  { start, end }: IdWindow,
  features: readonly Feature[],
): Promise<Part> => {
  const file = `${start}-${end}.${features.length}.ndjson.gz`
  const lines = features
    .map((feature) => `${JSON.stringify(withoutPrivateFields(feature))}\n`)
    .join('')
  await writeAtomically(join(dir, file), await compress(lines))
  return { file, start, end, count: features.length }
}

export const mergeParts = async (dir: string, parts: readonly Part[], target: string) => {
  await rm(`${target}.tmp`, { force: true })
  for (const { file } of parts.toSorted((a, b) => a.start - b.start)) {
    await pipeline(
      createReadStream(join(dir, file)),
      createWriteStream(`${target}.tmp`, { flags: 'a' }),
    )
  }
  await rename(`${target}.tmp`, target)
}

export const dropOldParts = async (dir: string, current: string | null) => {
  const outdated = (await readdir(dir)).filter((signature) => signature !== current)
  await Promise.all(outdated.map((name) => rm(join(dir, name), { recursive: true })))
}

export const readReceipt = async (path: string): Promise<Receipt | null> => {
  try {
    return receiptSchema.parse(JSON.parse(await readFile(path, 'utf8')))
  } catch {
    return null
  }
}

export const writeReceipt = (path: string, receipt: Receipt) =>
  writeAtomically(path, `${JSON.stringify(receipt, null, 2)}\n`)
