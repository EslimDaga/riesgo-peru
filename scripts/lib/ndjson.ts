import { createReadStream, createWriteStream } from 'node:fs'
import { mkdir, rename } from 'node:fs/promises'
import { dirname } from 'node:path'
import { createInterface } from 'node:readline'
import { Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import { createGunzip } from 'node:zlib'
import type { z } from 'zod'

export async function* readFeatures<T>(path: string, schema: z.ZodType<T>): AsyncGenerator<T> {
  const input = createReadStream(path).pipe(createGunzip())
  for await (const line of createInterface({ input, crlfDelay: Infinity })) {
    if (line) yield schema.parse(JSON.parse(line))
  }
}

export const writeLines = async (
  path: string,
  records: AsyncIterable<unknown> | Iterable<unknown>,
) => {
  await mkdir(dirname(path), { recursive: true })
  const lines = async function* () {
    for await (const record of records) yield `${JSON.stringify(record)}\n`
  }
  await pipeline(Readable.from(lines()), createWriteStream(`${path}.tmp`))
  await rename(`${path}.tmp`, path)
}
