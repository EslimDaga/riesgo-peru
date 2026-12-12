import { execFile } from 'node:child_process'
import { mkdir, rm } from 'node:fs/promises'
import { resolve } from 'node:path'
import { promisify } from 'node:util'
import { TILE_CACHE_DIR, TILES_DIR } from './lib/paths.ts'

const run = promisify(execFile)

const REGION = { bbox: '-110,-40,-40,20', zooms: [0, 7] }
const PERU = { bbox: '-81.5,-18.5,-68.5,0.1', zooms: [8, 14] }

const yesterday = () => new Date(Date.now() - 86_400_000).toISOString().slice(0, 10)
const build = (process.argv[2] ?? yesterday()).replaceAll('-', '')
const source = `https://build.protomaps.com/${build}.pmtiles`

const extract = async (name: string, { bbox, zooms: [min, max] }: typeof REGION) => {
  const path = resolve(TILE_CACHE_DIR, `${name}.pmtiles`)
  await run('pmtiles', [
    'extract',
    source,
    path,
    `--bbox=${bbox}`,
    `--minzoom=${min}`,
    `--maxzoom=${max}`,
  ])
  return path
}

await Promise.all([TILE_CACHE_DIR, TILES_DIR].map((path) => mkdir(path, { recursive: true })))
const parts = [await extract('basemap-region', REGION), await extract('basemap-peru', PERU)]
await run('pmtiles', ['merge', ...parts, resolve(TILES_DIR, 'peru-basemap.pmtiles')])
await Promise.all(parts.map((path) => rm(path)))
