import { cp, lstat, mkdir, readFile, rm, symlink } from 'node:fs/promises'
import { resolve } from 'node:path'
import { z } from 'zod'

const ROOT = resolve(import.meta.dirname, '..')
const MAPLIBRE_DIR = resolve(ROOT, 'node_modules/maplibre-gl')
const WORKER_FILE = 'maplibre-gl-worker.mjs'

const { version } = z
  .object({ version: z.string() })
  .parse(JSON.parse(await readFile(resolve(MAPLIBRE_DIR, 'package.json'), 'utf8')))

const vendorDir = resolve(ROOT, 'public/vendor')
const workerDir = resolve(vendorDir, `maplibre-${version}`)
await rm(vendorDir, { recursive: true, force: true })
await mkdir(workerDir, { recursive: true })
await cp(resolve(MAPLIBRE_DIR, 'dist', WORKER_FILE), resolve(workerDir, WORKER_FILE))

const tilesLink = resolve(ROOT, 'public/tiles')
const linkExists = await lstat(tilesLink).then(
  () => true,
  () => false,
)
if (!process.env.NEXT_PUBLIC_TILES_URL && !linkExists) await symlink('../data/tiles', tilesLink)
