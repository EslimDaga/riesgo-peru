import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { REMOTE_DATA_URL } from '@/lib/data-url'
import { manifestSchema } from '@/lib/manifest'

const REFRESH_SECONDS = 3600

const loadRemote = async (url: string): Promise<unknown> => {
  const response = await fetch(`${url}/manifest.json`, { next: { revalidate: REFRESH_SECONDS } })
  if (!response.ok) throw new Error(`The manifest failed with ${response.status}`)
  return response.json()
}

const loadLocal = async (): Promise<unknown> =>
  JSON.parse(await readFile(resolve(process.cwd(), 'data/manifest.json'), 'utf8'))

export const readManifest = async () =>
  manifestSchema.parse(await (REMOTE_DATA_URL ? loadRemote(REMOTE_DATA_URL) : loadLocal()))
