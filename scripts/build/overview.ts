import { execFile } from 'node:child_process'
import { rename, rm } from 'node:fs/promises'
import { resolve } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { promisify } from 'node:util'
import { levelColor, levelsOf } from '../../lib/hazard-levels.ts'
import type { OverviewId } from '../../lib/layers.ts'
import { TILE_CACHE_DIR, TILES_DIR } from '../lib/paths.ts'
import { encodeIndexedPng } from '../lib/png.ts'
import { shrinkGrid, TILE_SIZE, type LevelTiles } from '../lib/raster.ts'

const run = promisify(execFile)

export const GRID_ZOOM = 11

const MIN_ZOOM = 4
const PERU_BOUNDS = '-81.5,-18.5,-68.5,0.1'

type ZoomLevel = { zoom: number; tiles: LevelTiles }

const buildPyramid = (grid: LevelTiles): ZoomLevel[] => {
  const levels: ZoomLevel[] = [{ zoom: GRID_ZOOM, tiles: grid }]
  let tiles = grid
  for (let zoom = GRID_ZOOM - 1; zoom >= MIN_ZOOM; zoom -= 1) {
    tiles = shrinkGrid(tiles)
    levels.push({ zoom, tiles })
  }
  return levels
}

const writeArchive = async (name: string, pyramid: ZoomLevel[], colors: readonly string[]) => {
  const path = resolve(TILE_CACHE_DIR, `${name}.mbtiles`)
  await rm(path, { force: true })
  const database = new DatabaseSync(path)
  database.exec(`
    create table metadata (name text, value text);
    create table tiles (zoom_level integer, tile_column integer, tile_row integer, tile_data blob);
    create unique index tile_index on tiles (zoom_level, tile_column, tile_row);
    begin;
  `)
  const addMetadata = database.prepare('insert into metadata values (?, ?)')
  Object.entries({
    name,
    format: 'png',
    type: 'overlay',
    minzoom: String(MIN_ZOOM),
    maxzoom: String(GRID_ZOOM),
    bounds: PERU_BOUNDS,
  }).forEach(([key, value]) => addMetadata.run(key, value))
  const addTile = database.prepare('insert into tiles values (?, ?, ?, ?)')
  for (const { zoom, tiles } of pyramid)
    for (const [key, pixels] of tiles) {
      const [x = 0, y = 0] = key.split('/').map(Number)
      addTile.run(zoom, x, 2 ** zoom - 1 - y, encodeIndexedPng(pixels, TILE_SIZE, colors))
    }
  database.exec('commit')
  database.close()
  const file = `${name}.pmtiles`
  const draft = resolve(TILE_CACHE_DIR, file)
  await rm(draft, { force: true })
  await run('pmtiles', ['convert', path, draft])
  await rename(draft, resolve(TILES_DIR, file))
  await rm(path)
}

export const overviewFiles = (name: string) => ({
  light: `${name}-overview-light.pmtiles`,
  dark: `${name}-overview-dark.pmtiles`,
})

export const buildOverview = async (layer: OverviewId, grid: LevelTiles) => {
  const pyramid = buildPyramid(grid)
  for (const theme of ['light', 'dark'] as const)
    await writeArchive(
      `${layer}-overview-${theme}`,
      pyramid,
      levelsOf(layer).map((level) => levelColor(layer, theme, level)),
    )
}
