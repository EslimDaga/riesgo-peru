import type { R2Bucket, R2UploadedPart } from '@cloudflare/workers-types'
import { open } from 'node:fs/promises'
import type { PublishedFile } from './files.ts'
import { withRetries } from './retry.ts'

const PART_BYTES = 24 * 1024 * 1024
const CONTENT_TYPE = 'application/octet-stream'

const readPart = async (path: string, position: number, length: number) => {
  const file = await open(path)
  try {
    const { buffer } = await file.read(new Uint8Array(length), 0, length, position)
    return buffer
  } finally {
    await file.close()
  }
}

const uploadLarge = async (bucket: R2Bucket, { name, path, size }: PublishedFile) => {
  const upload = await bucket.createMultipartUpload(name, {
    httpMetadata: { contentType: CONTENT_TYPE },
  })
  try {
    const parts: R2UploadedPart[] = []
    for (let position = 0; position < size; position += PART_BYTES) {
      const part = await readPart(path, position, Math.min(PART_BYTES, size - position))
      parts.push(await withRetries(() => upload.uploadPart(parts.length + 1, part)))
    }
    await upload.complete(parts)
  } catch (error) {
    await upload.abort().catch(() => undefined)
    throw error
  }
}

export const uploadFile = async (bucket: R2Bucket, file: PublishedFile) => {
  if (file.size > PART_BYTES) return uploadLarge(bucket, file)
  const content = await readPart(file.path, 0, file.size)
  await withRetries(() =>
    bucket.put(file.name, content, { httpMetadata: { contentType: CONTENT_TYPE } }),
  )
}
