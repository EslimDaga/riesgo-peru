import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { z } from 'zod'
import { BUILD_CACHE_DIR } from '../../lib/paths.ts'

const CHECKS_PATH = resolve(BUILD_CACHE_DIR, 'river-files.json')
const CONCURRENCY = 6
const TIMEOUT_MS = 20_000

const checksSchema = z.record(z.string(), z.boolean())

type Checks = Map<string, boolean>
type Fetch = (url: string, init: RequestInit) => Promise<Response>

export const fileCandidates = (link: string) => [
  ...new Set([
    encodeURI(link.replace(/\s+\.pdf$/i, '.pdf').replace(/\/\s+/g, '/')),
    encodeURI(link),
  ]),
]

const readChecks = async (): Promise<Checks> => {
  try {
    return new Map(
      Object.entries(checksSchema.parse(JSON.parse(await readFile(CHECKS_PATH, 'utf8')))),
    )
  } catch {
    return new Map()
  }
}

const writeChecks = async (checks: Checks) => {
  await mkdir(BUILD_CACHE_DIR, { recursive: true })
  await writeFile(CHECKS_PATH, JSON.stringify(Object.fromEntries(checks)))
}

export const createFileFinder =
  (checks: Checks, fetchImpl: Fetch = fetch) =>
  async (link: string): Promise<string | null> => {
    const candidates = fileCandidates(link)
    for (const url of candidates) {
      if (!checks.has(url)) {
        const response = await fetchImpl(url, {
          method: 'HEAD',
          signal: AbortSignal.timeout(TIMEOUT_MS),
        }).catch(() => null)
        if (response?.ok) checks.set(url, true)
        else if (response?.status === 404) checks.set(url, false)
        else return url
      }
      if (checks.get(url)) return url
    }
    return null
  }

export const findWorkingFiles = async (links: Iterable<string>) => {
  const checks = await readChecks()
  const findFile = createFileFinder(checks)
  const pending = [...new Set(links)]
  const files = new Map<string, string | null>()
  const work = async () => {
    for (let link = pending.pop(); link !== undefined; link = pending.pop())
      files.set(link, await findFile(link))
  }
  await Promise.all(Array.from({ length: CONCURRENCY }, work))
  await writeChecks(checks)
  return files
}
