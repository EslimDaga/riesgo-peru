import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { manifestSchema } from '@/lib/manifest'

const TILES_URL = process.env.NEXT_PUBLIC_TILES_URL
const REFRESH_SECONDS = 3600

const loadRemote = async (url: string): Promise<unknown> => {
  const response = await fetch(`${url}/manifest.json`, { next: { revalidate: REFRESH_SECONDS } })
  if (!response.ok) throw new Error(`The manifest failed with ${response.status}`)
  return response.json()
}

const loadLocal = async (): Promise<unknown> =>
  JSON.parse(await readFile(resolve(process.cwd(), 'data/manifest.json'), 'utf8'))

export const readManifest = async () =>
  manifestSchema.parse(await (TILES_URL ? loadRemote(TILES_URL) : loadLocal()))
